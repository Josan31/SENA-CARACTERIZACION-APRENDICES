import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { GENERIC_ERROR_MESSAGE } from '../constants/error.constant.js';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    this.logger.error(
      `Unhandled exception on ${request.method} ${request.url}`,
      this.detalleCompleto(exception),
    );

    const message = this.mensajeSeguro(exception, status);

    response.status(status).json({
      success: false,
      statusCode: status,
      message,
      errors: null,
      timestamp: new Date().toISOString(),
    });
  }

  private mensajeSeguro(exception: unknown, status: number): string {
    if (status >= 500) return GENERIC_ERROR_MESSAGE;

    if (!(exception instanceof HttpException)) return GENERIC_ERROR_MESSAGE;

    const exceptionResponse = exception.getResponse();
    let rawMessage = exception.message;

    if (typeof exceptionResponse === 'string') {
      rawMessage = exceptionResponse;
    } else if (
      typeof exceptionResponse === 'object' &&
      exceptionResponse !== null
    ) {
      const resObj = exceptionResponse as Record<string, unknown>;
      const resMessage = resObj.message;
      if (typeof resMessage === 'string') rawMessage = resMessage;
      // Mensajes de validación (class-validator) ya vienen en español: devolverlos.
      if (Array.isArray(resMessage)) {
        const msgs = resMessage.filter((m): m is string => typeof m === 'string').map((m) => this.traducirValidacion(m));
        if (msgs.length > 0) return msgs.join('. ');
        return 'Por favor revisa los datos enviados.';
      }
    }

    if (!rawMessage || this.esMensajeTecnico(rawMessage)) {
      return GENERIC_ERROR_MESSAGE;
    }

    return rawMessage;
  }

  private traducirValidacion(mensaje: string): string {
    const m = mensaje.match(/^property (.+) should not exist$/i);
    if (m) return `El campo "${m[1]}" no está permitido.`;
    return mensaje;
  }

  private esMensajeTecnico(message: string): boolean {
    return       /prisma|supabase|postgres|postgresql|sql|database|base de datos|transaction|transacci[oó]n|db\.|historialcambio|uuid|\bid\b|identificador t[eé]cnico|token|endpoint|\bapi\b|ruta|archivo|\.ts\b|\.js\b|node_modules|connection_limit|pool_timeout|ECONN|EPIPE|Cannot GET|Cannot POST|Cannot PUT|Cannot PATCH|Cannot DELETE/i.test(
      message,
    );
  }

  private detalleCompleto(exception: unknown): string {
    if (exception instanceof Error) {
      return JSON.stringify({
        name: exception.name,
        message: exception.message,
        stack: exception.stack,
      });
    }

    try {
      return JSON.stringify(exception);
    } catch {
      return String(exception);
    }
  }
}
