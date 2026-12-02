import type { Prisma } from '@prisma/client';
import type { AccionAuditoria } from './auditoria.constants.js';

export interface ContextoAuditoria {
  usuarioId?: string | null;
  usuarioRol?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}

export interface EntradaAuditoria {
  entidad: string;
  entidadId: string;
  accion: AccionAuditoria;
  datosAnteriores?: unknown;
  datosNuevos?: unknown;
  camposModificados?: string[];
  restauradoDeId?: string | null;
  motivo?: string | null;
}

export type ClienteAuditoria = Pick<
  Prisma.TransactionClient,
  'historialCambio'
>;
