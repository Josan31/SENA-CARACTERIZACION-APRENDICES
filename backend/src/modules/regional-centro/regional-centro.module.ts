import { Module } from '@nestjs/common';
import { PrismaModule } from '../../database/prisma.module.js';
import { RegionalCentroController } from './regional-centro.controller.js';
import { RegionalCentroService } from './regional-centro.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [RegionalCentroController],
  providers: [RegionalCentroService],
  exports: [RegionalCentroService],
})
export class RegionalCentroModule {}
