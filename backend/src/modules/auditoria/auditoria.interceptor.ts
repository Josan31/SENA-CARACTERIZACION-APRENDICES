import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Observable } from 'rxjs';
import { AuditoriaContextService } from './auditoria.context.js';
import type { ContextoAuditoria } from './auditoria.types.js';

interface RequestConUsuario {
  user?: { sub?: string; rol?: string } | null;
  ip?: string;
  headers?: Record<string, string | string[] | undefined>;
  originalUrl?: string;
  url?: string;
}

function primerValor(valor?: string | string[]): string | undefined {
  if (Array.isArray(valor)) return valor[0];
  return valor;
}

function recortar(valor: string | undefined, max: number): string | null {
  if (!valor) return null;
  return valor.length > max ? valor.slice(0, max) : valor;
}

function esRutaSalud(request: RequestConUsuario): boolean {
  const url = request.originalUrl || request.url || '';
  const ruta = (url.split('?')[0] ?? '').replace(/\/+$/, '').toLowerCase();
  return ruta === '/api/v1/health';
}

@Injectable()
export class AuditoriaContextInterceptor implements NestInterceptor {
  constructor(private readonly contextoAuditoria: AuditoriaContextService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<RequestConUsuario>();

    if (esRutaSalud(request)) return next.handle();

    const response = http.getResponse<{
      setHeader?: (k: string, v: string) => void;
    }>();

    const requestId =
      primerValor(request.headers?.['x-request-id']) ?? randomUUID();

    const forwardedFor = primerValor(request.headers?.['x-forwarded-for']);
    const ip = forwardedFor?.split(',')[0]?.trim() || request.ip;

    const contexto: ContextoAuditoria = {
      usuarioId: request.user?.sub ?? null,
      usuarioRol: request.user?.rol ?? null,
      ip: recortar(ip, 45),
      userAgent: recortar(primerValor(request.headers?.['user-agent']), 512),
      requestId: recortar(requestId, 64),
    };

    response.setHeader?.('x-request-id', requestId);

    return this.contextoAuditoria.ejecutar(contexto, () => next.handle());
  }
}
