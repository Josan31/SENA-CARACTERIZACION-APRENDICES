import { describe, expect, it, vi } from 'vitest';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { CaracterizacionesService } from './caracterizaciones.service.js';
import type { JwtPayload } from '../../common/strategies/jwt.strategy.js';

describe('CaracterizacionesService aislamiento por usuario autenticado', () => {
  it('un aprendiz solo consulta por SU id / SU número de documento, nunca por otro', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const prisma = { aprendiz: { findFirst }, caracterizacion: { findFirst: vi.fn() } };
    const service = new CaracterizacionesService(prisma as never, {} as never, {} as never);

    const userA: JwtPayload = { sub: 'aprendiz-a', nombre: 'A', correo: 'a@x.co', rol: 'aprendiz', tipo: 'aprendiz', numeroDocumento: '111' };
    await expect(service.obtenerMiCaracterizacion(userA)).rejects.toBeInstanceOf(NotFoundException);

    const args = findFirst.mock.calls[0][0];
    expect(args.where.OR).toEqual([
      { id: 'aprendiz-a' },
      { numeroDocumento: '111' },
      { usuario: '111' },
    ]);
    expect(JSON.stringify(args)).not.toContain('aprendiz-b');
    expect(JSON.stringify(args)).not.toContain('222');
  });

  it('no permite registrar caracterización a nombre de otro aprendiz', async () => {
    const service = new CaracterizacionesService({} as never, {} as never, {} as never);
    const userA: JwtPayload = { sub: 'a', nombre: 'A', correo: 'a@x.co', rol: 'aprendiz', tipo: 'aprendiz', numeroDocumento: '111' };
    await expect(
      service.crearCaracterizacion({ numero_documento: '222', modulos: {} } as never, userA),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
