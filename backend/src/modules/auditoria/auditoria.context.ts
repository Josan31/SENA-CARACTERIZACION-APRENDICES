import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import type { ContextoAuditoria } from './auditoria.types.js';

@Injectable()
export class AuditoriaContextService {
  private readonly almacenamiento =
    new AsyncLocalStorage<ContextoAuditoria>();

  ejecutar<T>(contexto: ContextoAuditoria, callback: () => T): T {
    return this.almacenamiento.run(contexto, callback);
  }

  obtener(): ContextoAuditoria | undefined {
    return this.almacenamiento.getStore();
  }
}
