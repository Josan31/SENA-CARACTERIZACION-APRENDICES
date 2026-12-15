import { Injectable } from '@nestjs/common';
import { AuditoriaContextService } from './auditoria.context.js';
import type {
  ClienteAuditoria,
  EntradaAuditoria,
} from './auditoria.types.js';
import {
  calcularCamposModificados,
  enmascararHistorial,
  normalizarJson,
} from './auditoria.utils.js';

@Injectable()
export class AuditoriaService {
  constructor(
    private readonly contextoAuditoria: AuditoriaContextService,
  ) {}

  async registrar(
    db: ClienteAuditoria,
    entrada: EntradaAuditoria,
  ): Promise<void> {
    const contexto = this.contextoAuditoria.obtener();

    const anteriores = normalizarJson(
      enmascararHistorial(entrada.entidad, entrada.datosAnteriores, 'admin'),
    );
    const nuevos = normalizarJson(
      enmascararHistorial(entrada.entidad, entrada.datosNuevos, 'admin'),
    );

    const camposModificados =
      entrada.camposModificados ??
      calcularCamposModificados(
        entrada.datosAnteriores,
        entrada.datosNuevos,
      );

    await db.historialCambio.create({
      data: {
        entidad: entrada.entidad,
        entidadId: entrada.entidadId,
        accion: entrada.accion,
        datosAnteriores: anteriores,
        datosNuevos: nuevos,
        camposModificados,
        usuarioId: contexto?.usuarioId ?? null,
        usuarioRol: contexto?.usuarioRol ?? null,
        ip: contexto?.ip ?? null,
        userAgent: contexto?.userAgent ?? null,
        requestId: contexto?.requestId ?? null,
        restauradoDeId: entrada.restauradoDeId ?? null,
        motivo: entrada.motivo ?? null,
      },
    });
  }
}
