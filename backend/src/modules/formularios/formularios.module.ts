import { Module } from '@nestjs/common';
import { PrismaModule } from '../../database/prisma.module.js';
import { FormulariosController } from './formularios.controller.js';
import { FormulariosService } from './formularios.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [FormulariosController],
  providers: [FormulariosService],
  exports: [FormulariosService],
})
export class FormulariosModule {}
