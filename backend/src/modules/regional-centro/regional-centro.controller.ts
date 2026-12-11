import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import type { JwtPayload } from '../../common/strategies/jwt.strategy.js';
import { ROLES } from '../../common/constants/roles.constant.js';
import { RegionalCentroService } from './regional-centro.service.js';
import { ImportarRegionalCentroDto } from './dto/importar-regional-centro.dto.js';

@ApiTags('Regional / Centro')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('regional-centro')
export class RegionalCentroController {
  constructor(private readonly regionalCentro: RegionalCentroService) {}

  @Get('regionales')
  @ApiOperation({ summary: 'Listar Regionales activas' })
  async regionales() {
    return this.regionalCentro.listarRegionales();
  }

  @Get('centros')
  @ApiOperation({ summary: 'Listar Centros activos, opcionalmente por Regional' })
  async centros(@Query('regionalId') regionalId?: string) {
    const id = regionalId?.trim() || undefined;
    return this.regionalCentro.listarCentros(id);
  }

  @Post('importar-csv')
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN)
  @ApiOperation({ summary: 'Importar Regional/Centro por CSV (solo administrador)' })
  async importarCsv(
    @Body() dto: ImportarRegionalCentroDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.regionalCentro.importarCsv(dto, user);
  }
}
