import { Module } from '@nestjs/common';
import { PrismaModule } from '../../database/prisma.module.js';
import { HistorialController } from './historial.controller.js';
import { HistorialService } from './historial.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [HistorialController],
  providers: [HistorialService],
  exports: [HistorialService],
})
export class HistorialModule {}
