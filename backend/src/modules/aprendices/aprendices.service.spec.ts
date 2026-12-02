import { describe, expect, it, vi } from 'vitest';
import type { Prisma, Aprendiz } from '@prisma/client';
import { AprendicesService } from './aprendices.service.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';
import { AuditoriaContextService } from '../auditoria/auditoria.context.js';
import { ACCIONES_AUDITORIA } from '../auditoria/auditoria.constants.js';
import { PRISMA_TRANSACTION_OPTIONS } from '../../database/prisma.constants.js';
import type { PrismaService } from '../../database/prisma.service.js';
import type { JwtPayload } from '../../common/strategies/jwt.strategy.js';

describe('AprendicesService con auditoría transaccional', () => {
  it('registra el borrado lógico y el historial en la misma transacción', async () => {
    const aprendizAnterior = {
      id: 'aprendiz-1',
      numeroDocumento: '123',
      nombreCompleto: 'Ana Pérez',
      deletedAt: null,
      deletedBy: null,
    } as unknown as Aprendiz;

    const historialCreate = vi.fn().mockResolvedValue({ id: 'historial-1' });
    const aprendizUpdate = vi.fn().mockResolvedValue({
      ...aprendizAnterior,
      deletedAt: new Date(),
      deletedBy: 'usuario-1',
    });

    const tx = {
      aprendiz: {
        findFirst: vi.fn().mockResolvedValue(aprendizAnterior),
        update: aprendizUpdate,
      },
      historialCambio: {
        create: historialCreate,
      },
    } as unknown as Prisma.TransactionClient;

    let committed = false;
    let receivedOptions: unknown;
    const transaction = vi.fn(
      async (
        callback: (client: Prisma.TransactionClient) => Promise<unknown>,
        options?: unknown,
      ) => {
        receivedOptions = options;
        const result = await callback(tx);
        committed = true;
        return result;
      },
    );
    const prisma = {
      $transaction: transaction,
    } as unknown as PrismaService;

    const auditoria = new AuditoriaService(new AuditoriaContextService());
    const service = new AprendicesService(prisma, auditoria);
    const user: JwtPayload = {
      sub: 'usuario-1',
      nombre: 'Admin',
      correo: 'admin@example.com',
      rol: 'admin',
      tipo: 'funcionario',
    };

    await service.eliminar({ documento: '123' }, user);

    expect(transaction).toHaveBeenCalledTimes(1);
    expect(receivedOptions).toEqual(PRISMA_TRANSACTION_OPTIONS);
    expect(PRISMA_TRANSACTION_OPTIONS).toEqual({
      maxWait: 10000,
      timeout: 20000,
    });
    expect(aprendizUpdate).toHaveBeenCalledTimes(1);
    expect(historialCreate).toHaveBeenCalledTimes(1);
    expect(historialCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          accion: ACCIONES_AUDITORIA.ELIMINAR,
          entidadId: aprendizAnterior.id,
        }),
      }),
    );
    expect(committed).toBe(true);
  });

  it('no confirma la transacción si falla el historial', async () => {
    const tx = {
      aprendiz: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'aprendiz-1',
          numeroDocumento: '123',
          nombreCompleto: 'Ana Pérez',
          deletedAt: null,
          deletedBy: null,
        }),
        update: vi.fn().mockResolvedValue({ id: 'aprendiz-1' }),
      },
      historialCambio: {
        create: vi.fn().mockRejectedValue(new Error('historial falló')),
      },
    } as unknown as Prisma.TransactionClient;

    let committed = false;
    const prisma = {
      $transaction: vi.fn(
        async (callback: (client: Prisma.TransactionClient) => Promise<unknown>) => {
          const result = await callback(tx);
          committed = true;
          return result;
        },
      ),
    } as unknown as PrismaService;

    const auditoria = new AuditoriaService(new AuditoriaContextService());
    const service = new AprendicesService(prisma, auditoria);

    await expect(
      service.eliminar(
        { documento: '123' },
        {
          sub: 'usuario-1',
          nombre: 'Admin',
          correo: 'admin@example.com',
          rol: 'admin',
          tipo: 'funcionario',
        },
      ),
    ).rejects.toThrow('historial falló');

    expect(committed).toBe(false);
  });
});
