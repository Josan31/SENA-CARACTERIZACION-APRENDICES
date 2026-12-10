import { describe, expect, it, vi } from 'vitest';
import { BadRequestException, ConflictException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { FichasService } from './fichas.service.js';
import type { PrismaService } from '../../database/prisma.service.js';
import type { AuditoriaService } from '../auditoria/auditoria.service.js';
import { ACCIONES_AUDITORIA, ENTIDADES_AUDITORIA } from '../auditoria/auditoria.constants.js';
import type { JwtPayload } from '../../common/strategies/jwt.strategy.js';

const user = { sub: 'admin-1', rol: 'admin' } as JwtPayload;

function makeTx(overrides: Record<string, unknown> = {}): Prisma.TransactionClient {
  return {
    ficha: {
      findUnique: vi.fn().mockResolvedValue(null),
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue(fichaRow()),
      update: vi.fn().mockResolvedValue(fichaRow()),
    },
    catalogo: { findFirst: vi.fn().mockResolvedValue({ id: 'cat-1', valor: 'Contabilidad y Finanzas', categoria: 'programa', activo: true }) },
    ...overrides,
  } as unknown as Prisma.TransactionClient;
}

function fichaRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'ficha-1',
    numeroFicha: '2807893',
    programaId: 'prog-1',
    jornadaId: 'jor-1',
    modalidadId: 'mod-1',
    nivelFormacionId: 'niv-1',
    instructorResponsable: null,
    activo: true,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    programa: { valor: 'Contabilidad y Finanzas' },
    jornada: { valor: 'Diurna' },
    modalidad: { valor: 'Presencial' },
    nivelFormacion: { valor: 'Tecnólogo' },
    ...overrides,
  };
}

function makePrisma(tx: Prisma.TransactionClient): PrismaService {
  return {
    $transaction: vi.fn(async (cb: (t: Prisma.TransactionClient) => Promise<unknown>) => cb(tx)),
  } as unknown as PrismaService;
}

function makeAuditoria(): AuditoriaService {
  return { registrar: vi.fn().mockResolvedValue(undefined) } as unknown as AuditoriaService;
}

const dto = {
  numeroFicha: '2807893',
  programaId: '00000000-0000-4000-8000-000000000001',
  jornadaId: '00000000-0000-4000-8000-000000000002',
  modalidadId: '00000000-0000-4000-8000-000000000003',
  nivelFormacionId: '00000000-0000-4000-8000-000000000004',
  instructorResponsable: '',
};

describe('FichasService', () => {
  it('rechaza código de ficha no numérico', async () => {
    const svc = new FichasService(makePrisma(makeTx()), makeAuditoria());
    await expect(svc.crear({ ...dto, numeroFicha: '28A7893' }, user)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza código de ficha vacío', async () => {
    const svc = new FichasService(makePrisma(makeTx()), makeAuditoria());
    await expect(svc.crear({ ...dto, numeroFicha: '' }, user)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza programa inválido (obligatorio + debe existir)', async () => {
    const tx = makeTx({ catalogo: { findFirst: vi.fn().mockResolvedValue(null) } });
    const svc = new FichasService(makePrisma(tx), makeAuditoria());
    await expect(svc.crear(dto, user)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza código de ficha duplicado', async () => {
    const tx = makeTx({
      ficha: { findUnique: vi.fn().mockResolvedValue(fichaRow()), create: vi.fn() },
    });
    const svc = new FichasService(makePrisma(tx), makeAuditoria());
    await expect(svc.crear(dto, user)).rejects.toBeInstanceOf(ConflictException);
  });

  it('crea ficha y registra un evento de auditoría CREAR con programa', async () => {
    const tx = makeTx();
    const auditoria = makeAuditoria();
    const svc = new FichasService(makePrisma(tx), auditoria);

    const res = await svc.crear(dto, user);

    expect(res.numeroFicha).toBe('2807893');
    expect(res.programa).toBe('Contabilidad y Finanzas');
    expect(res.activo).toBe(true);
    expect(auditoria.registrar).toHaveBeenCalledTimes(1);
    const evento = (auditoria.registrar as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1];
    expect(evento.entidad).toBe(ENTIDADES_AUDITORIA.FICHA);
    expect(evento.accion).toBe(ACCIONES_AUDITORIA.CREAR);
    expect(evento.datosNuevos.numeroFicha).toBe('2807893');
    expect(evento.datosNuevos.programa).toBe('Contabilidad y Finanzas');
  });

  it('desactiva (borrado lógico) sin eliminar y registra auditoría', async () => {
    const tx = makeTx({
      ficha: {
        findUnique: vi.fn().mockResolvedValue(fichaRow()),
        update: vi.fn().mockResolvedValue(fichaRow({ activo: false })),
      },
    });
    const auditoria = makeAuditoria();
    const svc = new FichasService(makePrisma(tx), auditoria);

    const res = await svc.desactivar('ficha-1', user);

    expect(res.activo).toBe(false);
    const update = (tx.ficha.update as unknown as ReturnType<typeof vi.fn>);
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ data: { activo: false } }));
    expect(update).not.toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ delete: true }) }));
    const evento = (auditoria.registrar as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1];
    expect(evento.accion).toBe(ACCIONES_AUDITORIA.ELIMINAR);
    expect(evento.entidad).toBe(ENTIDADES_AUDITORIA.FICHA);
  });

  it('edita ficha y registra auditoría ACTUALIZAR', async () => {
    const tx = makeTx({
      ficha: {
        findUnique: vi.fn().mockResolvedValue(fichaRow()),
        update: vi.fn().mockResolvedValue(fichaRow({ numeroFicha: '2807894' })),
      },
    });
    const auditoria = makeAuditoria();
    const svc = new FichasService(makePrisma(tx), auditoria);

    await svc.actualizar('ficha-1', { numeroFicha: '2807894' }, user);

    const evento = (auditoria.registrar as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1];
    expect(evento.accion).toBe(ACCIONES_AUDITORIA.ACTUALIZAR);
    expect(evento.datosNuevos.numeroFicha).toBe('2807894');
  });
});
