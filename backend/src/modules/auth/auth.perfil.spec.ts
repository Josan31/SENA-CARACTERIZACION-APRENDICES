import { describe, expect, it, vi } from 'vitest';
import type { Prisma } from '@prisma/client';
import { ForbiddenException } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';
import { AuditoriaContextService } from '../auditoria/auditoria.context.js';
import type { PrismaService } from '../../database/prisma.service.js';
import type { JwtPayload } from '../../common/strategies/jwt.strategy.js';

function buildService(prismaPartial: unknown, ctx?: AuditoriaContextService) {
  const prisma = prismaPartial as PrismaService;
  const auditoria = new AuditoriaService(ctx ?? new AuditoriaContextService());
  const jwt = { sign: vi.fn(), verify: vi.fn() } as never;
  const config = { get: vi.fn(), getOrThrow: vi.fn() } as never;
  return new AuthService(prisma, jwt, config, auditoria);
}

const usuarioBase = {
  id: 'u-1',
  nombre: 'Didier Aragon',
  correo: 'didier@sena.edu.co',
  password: 'hash',
  rol: 'admin',
  telefono: '3001112222',
  activo: true,
  debeRestablecerPassword: false,
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
  deletedBy: null,
};

const aprendizBase = {
  id: 'a-1',
  usuario: '109989001',
  nombreCompleto: 'Aprendiz Uno Demo',
  tipoDocumentoId: 'tipo-1',
  numeroDocumento: '109989001',
  fechaNacimiento: new Date('2004-03-12'),
  sexoId: 's-1',
  seReconoceLgbtiq: false,
  orientacionSexualId: null,
  estadoCivilId: 'ec-1',
  correoPersonal: 'demo1@ejemplo.com',
  correoInstitucional: 'demo1@soy.sena.edu.co',
  telefono: '3001110001',
  contactoEmergenciaNombre: 'Acudiente',
  contactoEmergenciaTelefono: '3001111001',
  contactoEmergenciaParentescoId: 'p-1',
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
  deletedBy: null,
};

function txMock(over: Record<string, unknown>) {
  return over as unknown as Prisma.TransactionClient;
}

describe('AuthService.editarPerfil', () => {
  it('editar el propio perfil (funcionario) funciona y registra UNA fila', async () => {
    const historialCreate = vi.fn().mockResolvedValue({ id: 'h-1' });
    const usuarioUpdate = vi.fn().mockImplementation(({ data }) => ({ ...usuarioBase, ...data }));

    const tx = txMock({
      usuario: {
        update: usuarioUpdate,
        findUnique: vi.fn().mockResolvedValue({ ...usuarioBase, nombre: 'Didier Aragón', telefono: '3009998888', regionalCatalogo: null, centroCatalogo: null }),
      },
      historialCambio: { create: historialCreate },
    });
    const prisma = {
      usuario: { findFirst: vi.fn().mockResolvedValue({ ...usuarioBase, regionalCatalogo: null, centroCatalogo: null }) },
      $transaction: vi.fn(async (cb: (t: Prisma.TransactionClient) => Promise<unknown>) => cb(tx)),
    };

    const auditoriaCtx = new AuditoriaContextService();
    const service = buildService(prisma, auditoriaCtx);
    const user: JwtPayload = { sub: 'u-1', nombre: 'Didier Aragon', correo: 'didier@sena.edu.co', rol: 'admin', tipo: 'funcionario' };

    const res = await auditoriaCtx.ejecutar(
      { usuarioId: 'u-1', usuarioRol: 'admin', ip: null, userAgent: null, requestId: 'req-1' },
      () => service.editarPerfil(user, { nombre: 'Didier Aragón', telefono: '3009998888' }),
    );

    expect(usuarioUpdate).toHaveBeenCalledTimes(1);
    expect(usuarioUpdate.mock.calls[0][0].data).toEqual({ nombre: 'Didier Aragón', telefono: '3009998888' });
    expect(historialCreate).toHaveBeenCalledTimes(1);
    expect(res.nombre).toBe('Didier Aragón');
    const fila = historialCreate.mock.calls[0][0].data;
    expect(fila.accion).toBe('ACTUALIZAR');
    expect(fila.camposModificados).toEqual(['nombre', 'telefono']);
    expect(fila.datosAnteriores).toMatchObject({ nombre: 'Didier Aragon', telefono: '3001112222' });
    expect(fila.datosNuevos).toMatchObject({ nombre: 'Didier Aragón', telefono: '3009998888' });
    expect(fila.usuarioId).toBe('u-1');
  });

  it('si no cambia nada no escribe ni registra evento', async () => {
    const historialCreate = vi.fn();
    const usuarioUpdate = vi.fn();
    const tx = txMock({ usuario: { update: usuarioUpdate }, historialCambio: { create: historialCreate } });
    const prisma = {
      usuario: { findFirst: vi.fn().mockResolvedValue({ ...usuarioBase }) },
      $transaction: vi.fn(async (cb: (t: Prisma.TransactionClient) => Promise<unknown>) => cb(tx)),
    };
    const service = buildService(prisma);
    const user: JwtPayload = { sub: 'u-1', nombre: 'Didier Aragon', correo: 'x', rol: 'admin', tipo: 'funcionario' };

    await service.editarPerfil(user, { nombre: 'Didier Aragon', telefono: '3001112222' });

    expect(usuarioUpdate).not.toHaveBeenCalled();
    expect(historialCreate).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('responde 403 si se intenta editar otro id (body)', async () => {
    const prisma = { usuario: { findFirst: vi.fn() }, $transaction: vi.fn() };
    const service = buildService(prisma);
    const user: JwtPayload = { sub: 'u-1', nombre: 'Didier', correo: 'x', rol: 'admin', tipo: 'funcionario' };

    await expect(service.editarPerfil(user, { id: 'u-2', telefono: '3009999999' })).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('no edita campos no editables aunque vengan en el objeto', async () => {
    const historialCreate = vi.fn().mockResolvedValue({ id: 'h' });
    const usuarioUpdate = vi.fn().mockImplementation(({ data }) => ({ ...usuarioBase, ...data }));
    const tx = txMock({
      usuario: { update: usuarioUpdate, findUnique: vi.fn().mockResolvedValue({ ...usuarioBase, regionalCatalogo: null, centroCatalogo: null }) },
      historialCambio: { create: historialCreate },
    });
    const prisma = {
      usuario: { findFirst: vi.fn().mockResolvedValue({ ...usuarioBase, regionalCatalogo: null, centroCatalogo: null }) },
      $transaction: vi.fn(async (cb: (t: Prisma.TransactionClient) => Promise<unknown>) => cb(tx)),
    };
    const service = buildService(prisma);
    const user: JwtPayload = { sub: 'u-1', nombre: 'Didier', correo: 'x', rol: 'admin', tipo: 'funcionario' };

    await service.editarPerfil(user, {
      telefono: '3000000000',
      // campos no editables inyectados (el pipe global los rechazaría con 400; aquí se ignoran)
      ...( { rol: 'superadmin', correo: 'otro@x.com', activo: false } as object ),
    } as never);

    const data = usuarioUpdate.mock.calls[0][0].data;
    expect(data).toEqual({ telefono: '3000000000' });
    expect(data).not.toHaveProperty('rol');
    expect(data).not.toHaveProperty('correo');
    expect(data).not.toHaveProperty('activo');
  });

  it('administrador puede editar documento, fecha de nacimiento, regional y centro', async () => {
    const historialCreate = vi.fn().mockResolvedValue({ id: 'h' });
    const usuarioUpdate = vi.fn().mockImplementation(({ data }) => ({ ...usuarioBase, ...data }));
    const findFirstUsuario = vi.fn().mockResolvedValue({ ...usuarioBase }); // primera: sesión
    const tx = txMock({
      usuario: { update: usuarioUpdate, findFirst: vi.fn().mockResolvedValue(null), findUnique: vi.fn().mockResolvedValue({ ...usuarioBase, regionalCatalogo: null, centroCatalogo: null }) },
      aprendiz: { findFirst: vi.fn().mockResolvedValue(null) },
      historialCambio: { create: historialCreate },
    });
    const prisma = {
      usuario: { findFirst: findFirstUsuario },
      $transaction: vi.fn(async (cb: (t: Prisma.TransactionClient) => Promise<unknown>) => cb(tx)),
    };
    const service = buildService(prisma);
    const user: JwtPayload = { sub: 'u-1', nombre: 'Didier', correo: 'x', rol: 'admin', tipo: 'funcionario' };

    await service.editarPerfil(user, {
      tipoDocumento: 'CC',
      numeroDocumento: '999',
      fechaNacimiento: '2004-03-12',
      regional: 'Regional X',
      centro: 'Centro X',
    });

    const data = usuarioUpdate.mock.calls[0][0].data;
    expect(data).toMatchObject({
      tipoDocumento: 'CC',
      numeroDocumento: '999',
      regional: 'Regional X',
      centro: 'Centro X',
    });
    expect(data.fechaNacimiento).toBeInstanceOf(Date);
    expect((data.fechaNacimiento as Date).toISOString().slice(0, 10)).toBe('2004-03-12');
    expect(historialCreate).toHaveBeenCalledTimes(1);
  });

  it('rechaza número de documento repetido', async () => {
    const historialCreate = vi.fn();
    const usuarioUpdate = vi.fn();
    const tx = txMock({
      usuario: { update: usuarioUpdate, findFirst: vi.fn().mockResolvedValue({ id: 'u-2' }) },
      aprendiz: { findFirst: vi.fn().mockResolvedValue(null) },
      historialCambio: { create: historialCreate },
    });
    const prisma = {
      usuario: { findFirst: vi.fn().mockResolvedValue({ ...usuarioBase }) },
      $transaction: vi.fn(async (cb: (t: Prisma.TransactionClient) => Promise<unknown>) => cb(tx)),
    };
    const service = buildService(prisma);
    const user: JwtPayload = { sub: 'u-1', nombre: 'Didier', correo: 'x', rol: 'admin', tipo: 'funcionario' };

    await expect(service.editarPerfil(user, { numeroDocumento: '999' })).rejects.toThrow(
      'Ya existe una persona registrada con este número de documento.',
    );
    expect(usuarioUpdate).not.toHaveBeenCalled();
    expect(historialCreate).not.toHaveBeenCalled();
  });

  it('roles no administradores NO pueden cambiar documento ni tipo de documento', async () => {
    const prisma = { usuario: { findFirst: vi.fn() }, aprendiz: { findFirst: vi.fn() }, $transaction: vi.fn() };
    const service = buildService(prisma);

    for (const rol of ['coordinacion', 'calidad', 'lider_bienestar', 'direccion_regional']) {
      const user: JwtPayload = { sub: 'u-1', nombre: 'X', correo: 'x', rol, tipo: 'funcionario' };
      await expect(service.editarPerfil(user, { numeroDocumento: '999' })).rejects.toBeInstanceOf(ForbiddenException);
      await expect(service.editarPerfil(user, { tipoDocumento: 'CC' })).rejects.toThrow(
        'Este dato solo lo puede cambiar un administrador.',
      );
    }
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('aprendiz NO puede cambiar documento ni tipo de documento', async () => {
    const prisma = { aprendiz: { findFirst: vi.fn() }, $transaction: vi.fn() };
    const service = buildService(prisma);
    const user: JwtPayload = { sub: 'a-1', nombre: 'A', correo: 'x', rol: 'aprendiz', tipo: 'aprendiz' };

    await expect(service.editarPerfil(user, { numeroDocumento: '999' })).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.editarPerfil(user, { tipoDocumento: 'CC' })).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('aprendiz puede editar nombre, teléfono, fecha de nacimiento, regional y centro', async () => {
    const historialCreate = vi.fn().mockResolvedValue({ id: 'h' });
    const aprendizUpdate = vi.fn().mockImplementation(({ data }) => ({ ...aprendizBase, ...data }));
    const tx = txMock({
      aprendiz: { update: aprendizUpdate, findUnique: vi.fn().mockResolvedValue({ ...aprendizBase, regionalCatalogo: { nombre: 'Regional X' }, centroCatalogo: { nombre: 'Centro X' } }) },
      regional: { findUnique: vi.fn().mockResolvedValue({ id: 'regional-1' }) },
      centroFormacion: { findUnique: vi.fn().mockResolvedValue({ id: 'centro-1', regionalId: 'regional-1' }) },
      historialCambio: { create: historialCreate },
    });
    const prisma = {
      aprendiz: { findFirst: vi.fn().mockResolvedValue({ ...aprendizBase, regionalId: null, centroId: null, regionalCatalogo: null, centroCatalogo: null }) },
      $transaction: vi.fn(async (cb: (t: Prisma.TransactionClient) => Promise<unknown>) => cb(tx)),
    };
    const service = buildService(prisma);
    const user: JwtPayload = { sub: 'a-1', nombre: 'A', correo: 'x', rol: 'aprendiz', tipo: 'aprendiz', numeroDocumento: '109989001' };

    await service.editarPerfil(user, {
      nombre: 'Aprendiz Dos',
      telefono: '3009990000',
      fechaNacimiento: '2004-04-12',
      regionalId: 'regional-1',
      centroId: 'centro-1',
    });

    const data = aprendizUpdate.mock.calls[0][0].data;
    expect(data).toMatchObject({
      nombreCompleto: 'Aprendiz Dos',
      telefono: '3009990000',
      regionalId: 'regional-1',
      centroId: 'centro-1',
    });
    expect((data.fechaNacimiento as Date).toISOString().slice(0, 10)).toBe('2004-04-12');
    expect(historialCreate).toHaveBeenCalledTimes(1); // UNA fila clara en el historial
  });

  it('aprendiz edita teléfono y dirección; auditoría en la misma transacción', async () => {
    const historialCreate = vi.fn().mockResolvedValue({ id: 'h' });
    const aprendizUpdate = vi.fn().mockImplementation(({ data }) => ({ ...aprendizBase, ...data }));
    const localizacionUpdate = vi.fn().mockImplementation(({ data }) => ({ id: 'loc-1', ...data }));
    const tx = txMock({
      aprendiz: { update: aprendizUpdate, findUnique: vi.fn().mockResolvedValue({ ...aprendizBase, regionalCatalogo: null, centroCatalogo: null }) },
      caracterizacion: { findFirst: vi.fn().mockResolvedValue({ id: 'c-1' }) },
      localizacion: { findFirst: vi.fn().mockResolvedValue({ id: 'loc-1', caracterizacionId: 'c-1', direccion: 'Calle 1', ciudadId: 'ci-1', estratoId: 'e-1', barrioId: null, zonaId: null, tenenciaViviendaId: null, medioTransporteId: null, aprendizId: 'a-1' }), update: localizacionUpdate },
      historialCambio: { create: historialCreate },
    });
    const prisma = {
      aprendiz: { findFirst: vi.fn().mockResolvedValue({ ...aprendizBase }) },
      $transaction: vi.fn(async (cb: (t: Prisma.TransactionClient) => Promise<unknown>) => cb(tx)),
    };
    const service = buildService(prisma);
    const user: JwtPayload = { sub: 'a-1', nombre: 'Aprendiz', correo: 'x', rol: 'aprendiz', tipo: 'aprendiz', numeroDocumento: '109989001' };

    await service.editarPerfil(user, { telefono: '3009990000', direccion: 'Calle 2 #3-4' });

    expect(aprendizUpdate.mock.calls[0][0].data).toEqual({ telefono: '3009990000' });
    expect(localizacionUpdate.mock.calls[0][0].data).toEqual({ direccion: 'Calle 2 #3-4' });
    // no se toca documento/tipo/rol
    expect(aprendizUpdate.mock.calls[0][0].data).not.toHaveProperty('numeroDocumento');
    expect(historialCreate).toHaveBeenCalled();
    const entidades = historialCreate.mock.calls.map((c) => c[0].data.entidad);
    expect(entidades).toContain('Aprendiz');
    expect(entidades).toContain('Localizacion');
  });

  it('aprendiz sin cambios no registra evento', async () => {
    const historialCreate = vi.fn();
    const tx = txMock({
      aprendiz: { update: vi.fn() },
      caracterizacion: { findFirst: vi.fn().mockResolvedValue(null) },
      localizacion: { findFirst: vi.fn().mockResolvedValue(null), update: vi.fn() },
      historialCambio: { create: historialCreate },
    });
    const prisma = {
      aprendiz: { findFirst: vi.fn().mockResolvedValue({ ...aprendizBase }) },
      $transaction: vi.fn(async (cb: (t: Prisma.TransactionClient) => Promise<unknown>) => cb(tx)),
    };
    const service = buildService(prisma);
    const user: JwtPayload = { sub: 'a-1', nombre: 'A', correo: 'x', rol: 'aprendiz', tipo: 'aprendiz', numeroDocumento: '109989001' };

    await service.editarPerfil(user, { telefono: aprendizBase.telefono });

    expect(historialCreate).not.toHaveBeenCalled();
  });
});


describe('Validación DTO y 403', () => {
  it('forbidNonWhitelisted rechaza campos no editables (rol/correo/ficha/...)', async () => {
    const { ValidationPipe } = await import('@nestjs/common');
    const { EditarPerfilDto } = await import('./dto/editar-perfil.dto.js');
    const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });

    for (const campo of ['rol', 'correo', 'usuario', 'ficha', 'password', 'activo']) {
      await expect(
        pipe.transform({ telefono: '3001234567', [campo]: 'x' }, { type: 'body', metatype: EditarPerfilDto }),
      ).rejects.toThrow();
    }
  });

  it('documento y tipo de documento pasan la validación de forma (permiso lo decide el servicio)', async () => {
    const { ValidationPipe } = await import('@nestjs/common');
    const { EditarPerfilDto } = await import('./dto/editar-perfil.dto.js');
    const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });

    const dto = await pipe.transform(
      { numeroDocumento: '999', tipoDocumento: 'CC' },
      { type: 'body', metatype: EditarPerfilDto },
    );
    expect(dto).toMatchObject({ numeroDocumento: '999', tipoDocumento: 'CC' });
  });

  it('mensaje de validacion de telefono/correo en español', async () => {
    const { ValidationPipe } = await import('@nestjs/common');
    const { EditarPerfilDto } = await import('./dto/editar-perfil.dto.js');
    const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });

    const errTel = await pipe.transform({ telefono: 'no-es-telefono!!' }, { type: 'body', metatype: EditarPerfilDto }).catch((e) => e);
    expect(JSON.stringify((errTel as { response?: unknown }).response ?? errTel)).toMatch(/teléfono/i);
    const errCor = await pipe.transform({ correoPersonal: 'no-es-correo' }, { type: 'body', metatype: EditarPerfilDto }).catch((e) => e);
    expect(JSON.stringify((errCor as { response?: unknown }).response ?? errCor)).toMatch(/correo/i);
  });

  it('PATCH /auth/perfil/:id con id ajeno responde 403', async () => {
    const { AuthController } = await import('./auth.controller.js');
    const { ForbiddenException } = await import('@nestjs/common');
    const svc = { editarPerfil: vi.fn() };
    const controller = new AuthController(svc as never);
    const user = { sub: 'u-1', nombre: 'A', correo: 'x', rol: 'admin', tipo: 'funcionario' } as never;

    await expect(controller.editarPerfilConId(user, 'u-2', { telefono: '3001234567' })).rejects.toBeInstanceOf(ForbiddenException);
    expect(svc.editarPerfil).not.toHaveBeenCalled();

    await controller.editarPerfilConId(user, 'u-1', { telefono: '3001234567' });
    expect(svc.editarPerfil).toHaveBeenCalled();
  });
});
