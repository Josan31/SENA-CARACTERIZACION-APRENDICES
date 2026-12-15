import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  FORBIDDEN_ERROR_MESSAGE,
  GENERIC_ERROR_MESSAGE,
  NOT_FOUND_ERROR_MESSAGE,
  UNAUTHORIZED_ERROR_MESSAGE,
  VALIDATION_ERROR_MESSAGE,
} from '../constants/error.constant.js';

const HEALTH_CHECK_PATH = '/api/v1/health';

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

    if (esRutaSalud(request)) {
      response.status(status).end();
      return;
    }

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

    if (status === HttpStatus.NOT_FOUND) return NOT_FOUND_ERROR_MESSAGE;

    if (status === HttpStatus.UNAUTHORIZED) return UNAUTHORIZED_ERROR_MESSAGE;

    if (status === HttpStatus.FORBIDDEN) return FORBIDDEN_ERROR_MESSAGE;

    if (
      status === HttpStatus.BAD_REQUEST ||
      status === HttpStatus.UNPROCESSABLE_ENTITY
    ) {
      return this.mensajeValidacion(exception);
    }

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
    }

    if (!rawMessage || this.esMensajeTecnico(rawMessage)) {
      return GENERIC_ERROR_MESSAGE;
    }

    return rawMessage;
  }

  private mensajeValidacion(exception: unknown): string {
    if (!(exception instanceof HttpException)) return VALIDATION_ERROR_MESSAGE;

    const exceptionResponse = exception.getResponse();
    let rawMessages: string[] = [];

    if (typeof exceptionResponse === 'string') {
      rawMessages = [exceptionResponse];
    } else if (
      typeof exceptionResponse === 'object' &&
      exceptionResponse !== null
    ) {
      const resObj = exceptionResponse as Record<string, unknown>;
      const resMessage = resObj.message;
      if (Array.isArray(resMessage)) {
        rawMessages = resMessage.filter(
          (m): m is string => typeof m === 'string',
        );
      } else if (typeof resMessage === 'string') {
        rawMessages = [resMessage];
      }
    }

    if (rawMessages.length === 0 && typeof exception.message === 'string') {
      rawMessages = [exception.message];
    }

    const msgs = rawMessages
      .map((m) => m.trim())
      .filter((m) => m.length > 0)
      .map((m) => this.traducirValidacion(m));

    if (msgs.length > 0) return msgs.join('. ');

    return VALIDATION_ERROR_MESSAGE;
  }

  private traducirValidacion(mensaje: string): string {
    const original = mensaje.trim();

    if (
      /^(bad request|unprocessable entity|validation failed)$/i.test(original)
    ) {
      return VALIDATION_ERROR_MESSAGE;
    }

    const propertyMatch = original.match(/^property (.+) should not exist$/i);
    if (propertyMatch) {
      return `El campo "${propertyMatch[1]}" no está permitido.`;
    }

    const patrones: Array<[RegExp, string]> = [
      [/^(.+?) should not be empty$/i, 'El campo $1 no debe estar vacío.'],
      [/^(.+?) must not be empty$/i, 'El campo $1 no debe estar vacío.'],
      [/^(.+?) is required$/i, 'El campo $1 es obligatorio.'],
      [
        /^(.+?) must be a string$/i,
        'El campo $1 debe ser una cadena de texto.',
      ],
      [/^(.+?) must be a number$/i, 'El campo $1 debe ser numérico.'],
      [
        /^(.+?) must be a number conforming to the specified constraints$/i,
        'El campo $1 debe ser numérico y cumplir las restricciones.',
      ],
      [
        /^(.+?) must be an integer number$/i,
        'El campo $1 debe ser un número entero.',
      ],
      [
        /^(.+?) must be a boolean value$/i,
        'El campo $1 debe ser verdadero o falso.',
      ],
      [
        /^(.+?) must be an email$/i,
        'El campo $1 debe ser un correo electrónico válido.',
      ],
      [
        /^(.+?) must be a valid email$/i,
        'El campo $1 debe ser un correo electrónico válido.',
      ],
      [
        /^(.+?) must be longer than or equal to (\d+) characters$/i,
        'El campo $1 debe tener al menos $2 caracteres.',
      ],
      [
        /^(.+?) must be shorter than or equal to (\d+) characters$/i,
        'El campo $1 debe tener como máximo $2 caracteres.',
      ],
      [
        /^(.+?) must match .+ regular expression$/i,
        'El campo $1 no tiene el formato válido.',
      ],
      [
        /^(.+?) must be one of the following values: (.+)$/i,
        'El campo $1 debe ser uno de los siguientes valores: $2',
      ],
      [/^(.+?) must be a UUID$/i, 'El campo $1 debe ser un UUID válido.'],
      [/^(.+?) must be an array$/i, 'El campo $1 debe ser una lista.'],
      [
        /^(.+?) must be a valid ISO 8601 date string$/i,
        'El campo $1 debe ser una fecha válida.',
      ],
    ];

    for (const [patron, reemplazo] of patrones) {
      if (patron.test(original)) return original.replace(patron, reemplazo);
    }

    return original;
  }

  private esMensajeTecnico(message: string): boolean {
    return /prisma|supabase|postgres|postgresql|sql|database|base de datos|transaction|transacci[oó]n|db\.|historialcambio|uuid|\bid\b|identificador t[eé]cnico|token|endpoint|\bapi\b|ruta|archivo|\.ts\b|\.js\b|node_modules|connection_limit|pool_timeout|ECONN|EPIPE|Cannot GET|Cannot POST|Cannot PUT|Cannot PATCH|Cannot DELETE/i.test(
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

function esRutaSalud(request: Request): boolean {
  const url = request.originalUrl || request.url || '';
  const ruta = (url.split('?')[0] ?? '').replace(/\/+$/, '').toLowerCase();
  return ruta === HEALTH_CHECK_PATH;
}
