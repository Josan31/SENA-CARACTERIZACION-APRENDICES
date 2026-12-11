import { describe, expect, it, vi } from 'vitest';
import { BadRequestException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RegionalCentroService, parsearCsvRegionalCentro, validarRegionalCentro } from './regional-centro.service.js';
import { RegionalCentroController } from './regional-centro.controller.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { ROLES_KEY } from '../../common/decorators/roles.decorator.js';
import { ROLES } from '../../common/constants/roles.constant.js';
import type { JwtPayload } from '../../common/strategies/jwt.strategy.js';

const user: JwtPayload = { sub: 'u-1', nombre: 'Admin', correo: 'a@sena.edu.co', rol: 'admin', tipo: 'funcionario' };

function buildService(over: { regionales?: unknown[]; centros?: unknown[] } = {}) {
  const regionalCreate = vi.fn().mockImplementation(({ data }) => ({ id: `regional-${data.nombre}`, ...data }));
  const centroCreate = vi.fn().mockResolvedValue({ id: 'centro-1' });
  const centroFindFirst = vi.fn().mockResolvedValue(null);
  const auditoriaRegistrar = vi.fn().mockResolvedValue(undefined);
  const tx = {
    regional: { create: regionalCreate },
    centroFormacion: { create: centroCreate, findFirst: centroFindFirst },
  };
  const prisma = {
    regional: { findMany: vi.fn().mockResolvedValue(over.regionales ?? []) },
    centroFormacion: { findMany: vi.fn().mockResolvedValue(over.centros ?? []) },
    $transaction: vi.fn(async (cb: (t: typeof tx) => Promise<unknown>) => cb(tx)),
  };
  const service = new RegionalCentroService(prisma as never, { registrar: auditoriaRegistrar } as never);
  return { service, regionalCreate, centroCreate, auditoriaRegistrar, prisma };
}

describe('RegionalCentro CSV', () => {
  it('parsea encabezado regional,centro, comillas y CRLF; rechaza errores por línea', () => {
    const ok = parsearCsvRegionalCentro('regional,centro\r\n"Regional X","Centro, con coma"\r\nRegional X,Centro 2\n');
    expect(ok.errores).toEqual([]);
    expect(ok.filas).toMatchObject([
      { linea: 2, regional: 'Regional X', centro: 'Centro, con coma' },
      { linea: 3, regional: 'Regional X', centro: 'Centro 2' },
    ]);

    const mal = parsearCsvRegionalCentro('regional,centro\nRegional X,Centro 1\n,Centro sin regional\nRegional X,\nRegional X,Centro 1');
    expect(mal.errores.map((e) => e.linea)).toEqual([3, 4]);
    expect(mal.errores[0].motivo).toContain('Regional');
    expect(mal.errores[1].motivo).toContain('Centro');
  });

  it('rechaza encabezado incorrecto, CSV vacío, tamaño excesivo', async () => {
    expect(parsearCsvRegionalCentro('').errores[0].motivo).toContain('vacío');
    expect(parsearCsvRegionalCentro('regional;centro\nA;B').errores[0].motivo).toContain('Encabezado');
    const { service } = buildService();
    await expect(service.importarCsv({ csv: `regional,centro\nA,B`, dryRun: true })).resolves.toMatchObject({ ok: true });
    await expect(service.importarCsv({ csv: 'x'.repeat(300 * 1024), dryRun: true })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('dry-run muestra qué se crearía y NO escribe; vínculo dentro del CSV por coincidencia exacta', async () => {
    const { service, prisma, auditoriaRegistrar } = buildService();
    const res = await service.importarCsv({ csv: 'regional,centro\nRegional X,Centro 1\nRegional X,Centro 2\nregional x,Centro 1', dryRun: true }, user);
    expect(res.ok).toBe(true);
    expect(res.regionalesACrear).toEqual(['Regional X', 'regional x']); // matching exacto, no normalización silenciosa
    expect(res.centrosACrear).toEqual([
      { regional: 'Regional X', centro: 'Centro 1' },
      { regional: 'Regional X', centro: 'Centro 2' },
      { regional: 'regional x', centro: 'Centro 1' },
    ]);
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(auditoriaRegistrar).not.toHaveBeenCalled();
  });

  it('importa en transacción; Centro pertenece a Regional; UN evento de historial por importación', async () => {
    const { service, regionalCreate, centroCreate, auditoriaRegistrar } = buildService();
    const res = await service.importarCsv({ csv: 'regional,centro\nRegional X,Centro 1\nRegional X,Centro 2', dryRun: false }, user);
    expect(res.ok).toBe(true);
    expect(regionalCreate).toHaveBeenCalledTimes(1); // Regional repetida para varios Centros
    expect(centroCreate).toHaveBeenCalledTimes(2);
    expect(centroCreate.mock.calls[0][0].data.regionalId).toBe(centroCreate.mock.calls[1][0].data.regionalId);
    expect(auditoriaRegistrar).toHaveBeenCalledTimes(1);
    expect(auditoriaRegistrar.mock.calls[0][1].datosNuevos).toMatchObject({ totalLineas: 2, centrosCreados: 2, origen: 'CSV' });
  });

  it('lo que no coincide exactamente no se vincula; duplicado en CSV no importa', async () => {
    const { service } = buildService({ regionales: [{ id: 'r1', nombre: 'Regional X' }], centros: [] });
    const dry = await service.importarCsv({ csv: 'regional,centro\nregional x,Centro 1', dryRun: true });
    expect(dry.regionalesExistentes).toEqual([]); // no match insensitive/accent folding
    expect(dry.regionalesACrear).toEqual(['regional x']);

    const duplicado = await service.importarCsv({ csv: 'regional,centro\nRegional X,Centro 1\nRegional X,Centro 1', dryRun: true });
    expect(duplicado.ok).toBe(false);
    expect(duplicado.errores[0].motivo).toContain('Duplicado');
  });

  it('si hay errores por línea no se aplica nada', async () => {
    const { service, prisma, auditoriaRegistrar } = buildService();
    const res = await service.importarCsv({ csv: 'regional,centro\nRegional X,Centro 1\n,Centro sin regional', dryRun: false });
    expect(res.ok).toBe(false);
    expect(res.errores[0].linea).toBe(3);
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(auditoriaRegistrar).not.toHaveBeenCalled();
  });
});

describe('validarRegionalCentro', () => {
  it('centro vacío permite regional opcional; centro requiere regional', async () => {
    const db = { regional: { findUnique: vi.fn() }, centroFormacion: { findUnique: vi.fn() } };
    await expect(validarRegionalCentro(db, null, null)).resolves.toBeUndefined();
    await expect(validarRegionalCentro(db, 'regional-1', null)).rejects.toThrow('La Regional seleccionada no existe.');
    db.regional.findUnique.mockResolvedValueOnce({ id: 'regional-1' });
    await expect(validarRegionalCentro(db, 'regional-1', null)).resolves.toBeUndefined();
    await expect(validarRegionalCentro(db, null, 'centro-1')).rejects.toThrow('Elige una Regional');
  });

  it('centro pertenece a la Regional elegida; ids inexistentes se rechazan', async () => {
    const db = { regional: { findUnique: vi.fn().mockResolvedValue({ id: 'regional-1' }) }, centroFormacion: { findUnique: vi.fn().mockResolvedValue({ id: 'centro-1', regionalId: 'regional-1' }) } };
    await expect(validarRegionalCentro(db, 'regional-1', 'centro-1')).resolves.toBeUndefined();

    db.centroFormacion.findUnique.mockResolvedValueOnce({ id: 'centro-1', regionalId: 'regional-2' });
    await expect(validarRegionalCentro(db, 'regional-1', 'centro-1')).rejects.toThrow('no pertenece a la Regional');

    db.centroFormacion.findUnique.mockResolvedValueOnce(null);
    await expect(validarRegionalCentro(db, 'regional-1', 'centro-1')).rejects.toThrow('El Centro seleccionado no existe.');

    db.regional.findUnique.mockResolvedValueOnce(null);
    await expect(validarRegionalCentro(db, 'regional-1', 'centro-1')).rejects.toThrow('La Regional seleccionada no existe.');
  });
});

describe('RegionalCentroController permisos', () => {
  it('rutas requieren sesión (JwtAuthGuard) y CSV/admin requiere rol administrador', async () => {
    const handler = RegionalCentroController.prototype.importarCsv;
    const klass = RegionalCentroController;
    const guards = Reflect.getMetadata('__guards__', klass) ?? [];
    expect(guards).toContain(JwtAuthGuard);
    const guardsMetodo = Reflect.getMetadata('__guards__', handler) ?? [];
    expect(guardsMetodo).toContain(RolesGuard);
    expect(Reflect.getMetadata(ROLES_KEY, handler)).toEqual([ROLES.ADMIN]);

    const jwt = new JwtAuthGuard(new Reflector());
    expect(() => jwt.handleRequest(null, null, null, {} as never)).toThrow(UnauthorizedException);
    try { jwt.handleRequest(null, null, null, {} as never); } catch (e) { expect((e as UnauthorizedException).getStatus()).toBe(401); }

    const rolesGuard = new RolesGuard(new Reflector());
    const ctx = (rol: string) => ({
      getHandler: () => handler,
      getClass: () => klass,
      switchToHttp: () => ({ getRequest: () => ({ user: { rol } }) }),
    }) as never;
    Reflect.defineMetadata(ROLES_KEY, [ROLES.ADMIN], handler); // metadata real también presente por @Roles
    let err403: unknown = null;
    try { rolesGuard.canActivate(ctx('aprendiz')); } catch (e) { err403 = e; }
    expect(err403).toBeInstanceOf(ForbiddenException);
    expect((err403 as ForbiddenException).getStatus()).toBe(403);
    expect(rolesGuard.canActivate(ctx('admin'))).toBe(true);
  });
});
