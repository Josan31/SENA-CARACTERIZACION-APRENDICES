import {
  ArgumentsHost,
  BadRequestException,
  ForbiddenException,
  HttpException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';
import {
  FORBIDDEN_ERROR_MESSAGE,
  GENERIC_ERROR_MESSAGE,
  NOT_FOUND_ERROR_MESSAGE,
  UNAUTHORIZED_ERROR_MESSAGE,
} from '../constants/error.constant.js';
import { HttpExceptionFilter } from './http-exception.filter.js';

interface ResponseMock {
  status: Mock<(code: number) => ResponseMock>;
  json: Mock<(body: unknown) => ResponseMock>;
  end: Mock<() => ResponseMock>;
}

interface ErrorPayload {
  success: boolean;
  statusCode: number;
  message: string;
  errors: null;
  timestamp: string;
}

function createHost(url = '/api/v1/recurso') {
  const response = {} as ResponseMock;
  response.status = vi.fn().mockReturnValue(response);
  response.json = vi.fn().mockReturnValue(response);
  response.end = vi.fn().mockReturnValue(response);

  const request = { method: 'GET', url, originalUrl: url };
  const host = {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost;

  return { host, response };
}

function errorPayload(response: ResponseMock): ErrorPayload {
  const payload = response.json.mock.calls[0]?.[0];
  return payload as ErrorPayload;
}

describe('HttpExceptionFilter', () => {
  let filter: HttpExceptionFilter;
  let loggerErrorSpy: Mock;

  beforeEach(() => {
    filter = new HttpExceptionFilter();
    loggerErrorSpy = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined) as unknown as Mock;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('404 responde "No se encontró lo que buscas."', () => {
    const { host, response } = createHost();

    filter.catch(new NotFoundException('Cannot GET /api/v1/recurso'), host);

    expect(response.status).toHaveBeenCalledWith(404);
    expect(errorPayload(response).message).toBe(NOT_FOUND_ERROR_MESSAGE);
    expect(errorPayload(response).message).toBe(
      'No se encontró lo que buscas.',
    );
  });

  it('401 responde que la sesión expiró o no es válida', () => {
    const { host, response } = createHost();

    filter.catch(
      new UnauthorizedException('Token JWT inválido o malformado.'),
      host,
    );

    expect(response.status).toHaveBeenCalledWith(401);
    expect(errorPayload(response).message).toBe(UNAUTHORIZED_ERROR_MESSAGE);
    expect(errorPayload(response).message).toBe(
      'Tu sesión expiró o no es válida. Inicia sesión de nuevo.',
    );
  });

  it('403 responde que el rol no tiene permiso', () => {
    const { host, response } = createHost();

    filter.catch(
      new ForbiddenException(
        'Acceso denegado: se requiere uno de los siguientes roles: [admin]',
      ),
      host,
    );

    expect(response.status).toHaveBeenCalledWith(403);
    expect(errorPayload(response).message).toBe(FORBIDDEN_ERROR_MESSAGE);
    expect(errorPayload(response).message).toBe(
      'Tu rol no tiene permiso para realizar esta acción.',
    );
  });

  it('400 responde con el mensaje de validación en español', () => {
    const { host, response } = createHost();

    filter.catch(
      new BadRequestException([
        'El nombre es obligatorio',
        'El correo no es válido',
      ]),
      host,
    );

    expect(response.status).toHaveBeenCalledWith(400);
    expect(errorPayload(response).message).toBe(
      'El nombre es obligatorio. El correo no es válido',
    );
  });

  it('400 traduce validaciones de class-validator al español', () => {
    const { host, response } = createHost();

    filter.catch(new BadRequestException(['nombre must be a string']), host);

    expect(errorPayload(response).message).toBe(
      'El campo nombre debe ser una cadena de texto.',
    );
  });

  it('422 responde con el mensaje de validación en español', () => {
    const { host, response } = createHost();

    filter.catch(
      new UnprocessableEntityException('El correo no es válido'),
      host,
    );

    expect(response.status).toHaveBeenCalledWith(422);
    expect(errorPayload(response).message).toBe('El correo no es válido');
  });

  it('422 acepta listas de validación en español', () => {
    const { host, response } = createHost();

    filter.catch(
      new UnprocessableEntityException({
        message: ['El correo no es válido', 'El nombre es obligatorio'],
        error: 'Unprocessable Entity',
      }),
      host,
    );

    expect(errorPayload(response).message).toBe(
      'El correo no es válido. El nombre es obligatorio',
    );
  });

  it('5xx responde el mensaje genérico actual sin detalle y registra el detalle en el log del servidor', () => {
    const { host, response } = createHost();
    const detalleSensible =
      'Prisma P1001 connection failed for postgresql://user:password@db';

    filter.catch(new InternalServerErrorException(detalleSensible), host);

    const payload = errorPayload(response);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(payload.message).toBe(GENERIC_ERROR_MESSAGE);
    expect(JSON.stringify(payload)).not.toContain(detalleSensible);
    expect(JSON.stringify(payload)).not.toContain(
      'postgresql://user:password@db',
    );
    expect(loggerErrorSpy.mock.calls.flat().join('\n')).toContain(
      detalleSensible,
    );
  });

  it('5xx no revela errores no controlados y registra stack en el servidor', () => {
    const { host, response } = createHost();
    const error = new Error('Detalle interno sensible');
    error.stack = 'Error: Detalle interno sensible\n    at prisma.query';

    filter.catch(error, host);

    const payload = errorPayload(response);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(payload.message).toBe(GENERIC_ERROR_MESSAGE);
    expect(JSON.stringify(payload)).not.toContain('Detalle interno sensible');
    expect(loggerErrorSpy.mock.calls.flat().join('\n')).toContain(
      'Detalle interno sensible',
    );
    expect(loggerErrorSpy.mock.calls.flat().join('\n')).toContain(
      'prisma.query',
    );
  });

  it('5xx conserva el mensaje genérico para otros estados de servidor', () => {
    const { host, response } = createHost();

    filter.catch(new HttpException('Falló una dependencia interna', 503), host);

    expect(response.status).toHaveBeenCalledWith(503);
    expect(errorPayload(response).message).toBe(GENERIC_ERROR_MESSAGE);
    expect(JSON.stringify(errorPayload(response))).not.toContain(
      'Falló una dependencia interna',
    );
  });

  it('la ruta health queda excluida del filtro de excepciones', () => {
    const { host, response } = createHost('/api/v1/health');

    filter.catch(new InternalServerErrorException('Detalle sensible'), host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).not.toHaveBeenCalled();
    expect(response.end).toHaveBeenCalled();
    expect(loggerErrorSpy).not.toHaveBeenCalled();
  });
});
