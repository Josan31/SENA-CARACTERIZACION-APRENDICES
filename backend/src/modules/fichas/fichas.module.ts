import { Module } from '@nestjs/common';
import { PrismaModule } from '../../database/prisma.module.js';
import { FichasController } from './fichas.controller.js';
import { FichasService } from './fichas.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [FichasController],
  providers: [FichasService],
  exports: [FichasService],
})
export class FichasModule {}
