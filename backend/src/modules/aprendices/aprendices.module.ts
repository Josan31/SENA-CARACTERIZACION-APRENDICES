import { Module } from '@nestjs/common';
import { PrismaModule } from '../../database/prisma.module.js';
import { AprendicesController } from './aprendices.controller.js';
import { AprendicesService } from './aprendices.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [AprendicesController],
  providers: [AprendicesService],
  exports: [AprendicesService],
})
export class AprendicesModule {}
