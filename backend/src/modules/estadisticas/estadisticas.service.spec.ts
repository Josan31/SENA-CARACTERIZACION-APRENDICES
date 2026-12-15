import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../database/prisma.service.js';
import { EstadisticasService } from './estadisticas.service.js';

function makePrisma(overrides: Partial<PrismaService> = {}): PrismaService {
  return {
    aprendiz: { findMany: vi.fn().mockResolvedValue([]) },
    ficha: { count: vi.fn().mockResolvedValue(0) },
    usuario: { count: vi.fn().mockResolvedValue(0) },
    ...overrides,
  } as unknown as PrismaService;
}

describe('EstadisticasService', () => {
  it('cuenta aprendices activos excluyendo eliminados y caracterizaciones reales', async () => {
    const prisma = makePrisma({
      aprendiz: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'a1', caracterizaciones: [] },
          { id: 'a2', caracterizaciones: [{ estado: 'completa', version: 1 }] },
          { id: 'a3', caracterizaciones: [{ estado: 'en_curso', version: 1 }] },
          { id: 'a4', caracterizaciones: [{ estado: 'pendiente_actualizar', version: 1 }] },
          {
            id: 'a5',
            caracterizaciones: [
              { estado: 'completa', version: 2 },
              { estado: 'en_curso', version: 1 },
            ],
          },
        ]),
      } as never,
      ficha: { count: vi.fn().mockResolvedValue(3) } as never,
      usuario: { count: vi.fn().mockResolvedValue(2) } as never,
    });

    const svc = new EstadisticasService(prisma);
    const res = await svc.obtenerPanel();

    expect(res.aprendicesActivos).toBe(5);
    expect(res.fichasActivas).toBe(3);
    expect(res.usuariosActivos).toBe(2);

    // filas totales
    expect(res.caracterizacionesCompletas).toBe(2); // a2 + a5 v2
    expect(res.caracterizacionesEnCurso).toBe(2); // a3 + a5 v1
    expect(res.caracterizacionesPendienteActualizar).toBe(1);

    // partición por aprendiz (última versión)
    expect(res.aprendicesSinIniciar).toBe(1); // a1
    expect(res.aprendicesConCaracterizacionCompleta).toBe(2); // a2 + a5
    expect(res.aprendicesConCaracterizacionEnCurso).toBe(1); // a3
    expect(res.aprendicesConCaracterizacionPendienteActualizar).toBe(1); // a4

    const suma =
      res.aprendicesSinIniciar +
      res.aprendicesConCaracterizacionCompleta +
      res.aprendicesConCaracterizacionEnCurso +
      res.aprendicesConCaracterizacionPendienteActualizar;
    expect(suma).toBe(res.aprendicesActivos);

    // excluye eliminados
    const findMany = (prisma.aprendiz.findMany as unknown as ReturnType<typeof vi.fn>);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { deletedAt: null } }));
    const fichaCount = prisma.ficha.count as unknown as ReturnType<typeof vi.fn>;
    expect(fichaCount).toHaveBeenCalledWith({ where: { activo: true } });
    const usuarioCount = prisma.usuario.count as unknown as ReturnType<typeof vi.fn>;
    expect(usuarioCount).toHaveBeenCalledWith({ where: { deletedAt: null, activo: true } });
  });

  it('usa caché corta y no re-consulta dentro del TTL', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const prisma = makePrisma({ aprendiz: { findMany } as never });
    const svc = new EstadisticasService(prisma);

    await svc.obtenerPanel();
    await svc.obtenerPanel();
    expect(findMany).toHaveBeenCalledTimes(1);

    svc.invalidarCache();
    await svc.obtenerPanel();
    expect(findMany).toHaveBeenCalledTimes(2);
  });

  it('no inventa datos: sin registros devuelve ceros', async () => {
    const svc = new EstadisticasService(makePrisma());
    const res = await svc.obtenerPanel();
    expect(res.aprendicesActivos).toBe(0);
    expect(res.fichasActivas).toBe(0);
    expect(res.caracterizacionesCompletas).toBe(0);
    expect(res.aprendicesSinIniciar).toBe(0);
    expect(res.cacheTtlSegundos).toBeGreaterThanOrEqual(30);
    expect(res.cacheTtlSegundos).toBeLessThanOrEqual(60);
  });
});
