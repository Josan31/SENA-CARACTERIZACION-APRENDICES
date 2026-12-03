import { describe, expect, it, vi } from 'vitest';
import type { HistorialCambio } from '@prisma/client';
import { agruparHistorial } from './historial-grouping.js';
import { HistorialService } from './historial.service.js';
import type { PrismaService } from '../../database/prisma.service.js';
import type { AuditoriaService } from '../auditoria/auditoria.service.js';
import { PRISMA_TRANSACTION_OPTIONS } from '../../database/prisma.constants.js';

function registro(parcial: Partial<HistorialCambio>): HistorialCambio {
  return {
    id: parcial.id ?? 'id-' + Math.random().toString(36).slice(2),
    createdAt: parcial.createdAt ?? new Date('2026-12-01T16:13:00.000Z'),
    entidad: parcial.entidad ?? 'Aprendiz',
    entidadId: parcial.entidadId ?? 'aprendiz-1',
    accion: parcial.accion ?? 'CREAR',
    datosAnteriores: parcial.datosAnteriores ?? null,
    datosNuevos: parcial.datosNuevos ?? null,
    camposModificados: parcial.camposModificados ?? [],
    usuarioId: parcial.usuarioId ?? null,
    usuarioRol: parcial.usuarioRol ?? 'admin',
    ip: parcial.ip ?? null,
    userAgent: parcial.userAgent ?? null,
    requestId: parcial.requestId ?? 'request-1',
    restauradoDeId: parcial.restauradoDeId ?? null,
    motivo: parcial.motivo ?? null,
  } as HistorialCambio;
}

describe('agruparHistorial', () => {
  it('agrupa por petición en un solo evento sin perder registros', () => {
    const eventos = agruparHistorial([
      registro({ id: 'a', entidad: 'Aprendiz', datosNuevos: { nombreCompleto: 'Juanito', numeroDocumento: '10567984' } }),
      registro({ id: 'b', entidad: 'Caracterizacion', entidadId: 'caracterizacion-1', datosNuevos: { estado: 'en_curso' } }),
      registro({ id: 'c', entidad: 'Formacion', entidadId: 'formacion-1', datosNuevos: { fichaId: 'ficha-1' } }),
      registro({ id: 'd', entidad: 'AceptacionPolitica', entidadId: 'aceptacion-1', datosNuevos: { aceptado: true } }),
    ], 'admin', new Map([['usuario', 'Administrador del Sistema']]));

    expect(eventos).toHaveLength(1);
    expect(eventos[0].entidad).toBe('Aprendiz');
    expect(eventos[0].registros).toHaveLength(4);
    expect(eventos[0].registros.map((registro) => registro.nombreCotidiano)).toEqual([
      'Datos del aprendiz',
      'Formulario de caracterización',
      'Información de formación',
      'Aceptación de la política de datos',
    ]);
  });
});

describe('HistorialService.restaurar', () => {
  it('restaura la acción completa en una sola transacción y registra una restauración', async () => {
    const base = registro({ id: 'a', entidad: 'Aprendiz', datosAnteriores: null, datosNuevos: { id: 'aprendiz-1', nombreCompleto: 'Juanito' } });
    const grupo = [
      base,
      registro({ id: 'b', entidad: 'Caracterizacion', entidadId: 'caracterizacion-1', datosAnteriores: null, datosNuevos: { id: 'caracterizacion-1' } }),
      registro({ id: 'c', entidad: 'Formacion', entidadId: 'formacion-1', datosAnteriores: null, datosNuevos: { id: 'formacion-1' } }),
      registro({ id: 'd', entidad: 'AceptacionPolitica', entidadId: 'aceptacion-1', datosAnteriores: null, datosNuevos: { id: 'aceptacion-1' } }),
    ];

    const tx = {
      aprendiz: { findUnique: vi.fn().mockResolvedValue({ id: 'aprendiz-1' }), update: vi.fn().mockResolvedValue({}) },
      caracterizacion: { findUnique: vi.fn().mockResolvedValue({ id: 'caracterizacion-1' }), delete: vi.fn().mockResolvedValue({}) },
      formacion: { findUnique: vi.fn().mockResolvedValue({ id: 'formacion-1' }), delete: vi.fn().mockResolvedValue({}) },
      aceptacionPolitica: { findUnique: vi.fn().mockResolvedValue({ id: 'aceptacion-1' }), delete: vi.fn().mockResolvedValue({}) },
    };

    const registrar = vi.fn().mockResolvedValue(undefined);
    const transaction = vi.fn(async (callback: (client: typeof tx) => Promise<unknown>, options?: unknown) => {
      const resultado = await callback(tx);
      expect(options).toEqual(PRISMA_TRANSACTION_OPTIONS);
      return resultado;
    });
    const prisma = {
      historialCambio: {
        findUnique: vi.fn().mockResolvedValue(base),
        findMany: vi.fn().mockResolvedValue(grupo),
      },
      $transaction: transaction,
    } as unknown as PrismaService;

    const service = new HistorialService(prisma, { registrar } as unknown as AuditoriaService);
    await service.restaurar('a', { motivo: 'Restauración completa solicitada' }, 'admin');

    expect(transaction).toHaveBeenCalledTimes(1);
    expect(registrar).toHaveBeenCalledTimes(1);
    expect(registrar).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ accion: 'RESTAURAR' }));
    expect(tx.aprendiz.update).toHaveBeenCalled();
    expect(tx.caracterizacion.delete).toHaveBeenCalled();
    expect(tx.formacion.delete).toHaveBeenCalled();
    expect(tx.aceptacionPolitica.delete).toHaveBeenCalled();
  });
});


describe('frase clara de actualización', () => {
  it('"Didier Aragon actualizó su teléfono" como UNA fila', () => {
    const eventos = agruparHistorial(
      [
        registro({
          id: 'h-1',
          entidad: 'Usuario',
          accion: 'ACTUALIZAR',
          usuarioId: 'u-1',
          requestId: 'req-x',
          camposModificados: ['telefono'],
          datosAnteriores: { nombre: 'Didier Aragon', telefono: '3001112222' },
          datosNuevos: { nombre: 'Didier Aragon', telefono: '3009998888' },
        }),
      ],
      'admin',
      new Map([['u-1', 'Didier Aragon']]),
    );
    expect(eventos).toHaveLength(1);
    expect(eventos[0].resumen).toBe('Didier Aragon actualizó su teléfono');
  });

  it('nombre + telefono juntos en una frase', () => {
    const eventos = agruparHistorial(
      [
        registro({
          entidad: 'Usuario',
          accion: 'ACTUALIZAR',
          usuarioId: 'u-1',
          camposModificados: ['nombre', 'telefono'],
          datosAnteriores: { nombre: 'Didier Aragon' },
          datosNuevos: { nombre: 'Didier Aragon' },
        }),
      ],
      'admin',
      new Map([['u-1', 'Didier Aragon']]),
    );
    expect(eventos[0].resumen).toContain('actualizó');
    expect(eventos[0].resumen).toContain('su nombre');
    expect(eventos[0].resumen).toContain('su teléfono');
  });
});

describe('mensaje de historial para fichas', () => {
  it('"X creó la ficha N de Programa"', () => {
    const eventos = agruparHistorial(
      [
        registro({
          entidad: 'Ficha',
          accion: 'CREAR',
          datosNuevos: { numeroFicha: '2807893', programa: 'Contabilidad y Finanzas', programaId: 'p1' },
          usuarioId: 'u1',
        }),
      ],
      'admin',
      new Map([['u1', 'Didier Aragon']]),
    );
    expect(eventos[0].resumen).toBe('Didier Aragon creó la ficha 2807893 de Contabilidad y Finanzas');
  });

  it('desactivar ficha', () => {
    const eventos = agruparHistorial(
      [registro({ entidad: 'Ficha', accion: 'ELIMINAR', datosNuevos: { numeroFicha: '2807893', programa: 'Contabilidad y Finanzas' }, usuarioId: 'u1' })],
      'admin',
      new Map([['u1', 'Didier Aragon']]),
    );
    expect(eventos[0].resumen).toBe('Didier Aragon desactivó la ficha 2807893 de Contabilidad y Finanzas');
  });
});
