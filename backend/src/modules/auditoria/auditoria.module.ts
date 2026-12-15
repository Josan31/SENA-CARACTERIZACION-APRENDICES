import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AuditoriaContextService } from './auditoria.context.js';
import { AuditoriaContextInterceptor } from './auditoria.interceptor.js';
import { AuditoriaService } from './auditoria.service.js';

@Global()
@Module({
  providers: [
    AuditoriaContextService,
    AuditoriaService,
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditoriaContextInterceptor,
    },
  ],
  exports: [AuditoriaContextService, AuditoriaService],
})
export class AuditoriaModule {}
