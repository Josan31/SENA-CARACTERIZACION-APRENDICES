import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, Logger } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { HttpExceptionFilter } from '../../common/filters/http-exception.filter.js';
import { TransformInterceptor } from '../../common/interceptors/transform.interceptor.js';
import { AuditoriaContextService } from '../auditoria/auditoria.context.js';
import { AuditoriaContextInterceptor } from '../auditoria/auditoria.interceptor.js';
import { SaludModule } from './salud.module.js';

describe('SaludController', () => {
  let app: INestApplication<App>;
  let auditoriaEjecutar: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [SaludModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new HttpExceptionFilter());
    auditoriaEjecutar = vi.fn();
    const auditoriaContext = {
      ejecutar: auditoriaEjecutar,
    } as unknown as AuditoriaContextService;
    app.useGlobalInterceptors(
      new AuditoriaContextInterceptor(auditoriaContext),
      new TransformInterceptor(app.get(Reflector)),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.restoreAllMocks();
  });

  it('GET /api/v1/health responde {"status":"ok"} sin autenticación, base de datos, auditoría ni logs', async () => {
    const logSpy = vi
      .spyOn(Logger.prototype, 'log')
      .mockImplementation(() => undefined);
    const errorSpy = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    const warnSpy = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    const debugSpy = vi
      .spyOn(Logger.prototype, 'debug')
      .mockImplementation(() => undefined);
    const verboseSpy = vi
      .spyOn(Logger.prototype, 'verbose')
      .mockImplementation(() => undefined);

    const response = await request(app.getHttpServer()).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.text).toBe('{"status":"ok"}');
    expect(Buffer.byteLength(response.text, 'utf8')).toBeLessThan(100);
    expect(response.headers['set-cookie']).toBeUndefined();
    expect(auditoriaEjecutar).not.toHaveBeenCalled();
    expect(logSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
    expect(debugSpy).not.toHaveBeenCalled();
    expect(verboseSpy).not.toHaveBeenCalled();
  });
});
