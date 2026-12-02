import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { HistorialService } from './historial.service.js';
import { ListarHistorialQueryDto } from './dto/listar-historial-query.dto.js';
import { ExportarHistorialQueryDto } from './dto/exportar-historial-query.dto.js';
import { RestaurarHistorialDto } from './dto/restaurar-historial.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { SkipTransform } from '../../common/decorators/skip-transform.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { ROLES } from '../../common/constants/roles.constant.js';
import type { JwtPayload } from '../../common/strategies/jwt.strategy.js';

@ApiTags('Historial de cambios')
@ApiBearerAuth()
@Controller('historial')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ROLES.ADMIN, ROLES.COORDINACION, ROLES.DIRECCION_REGIONAL, ROLES.CALIDAD)
export class HistorialController {
  constructor(private readonly historialService: HistorialService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar el historial de cambios',
    description:
      'Disponible para admin, dirección regional y calidad. Los snapshots no se incluyen en el listado.',
  })
  async listar(
    @Query() query: ListarHistorialQueryDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.historialService.listar(query, user.rol);
  }

  @Get('exportar')
  @SkipTransform()
  @Roles(ROLES.ADMIN)
  @ApiOperation({
    summary: 'Exportar el historial filtrado a Excel',
    description:
      'Roles autorizados. Aplica el mismo enmascarado que la API, limita filas y registra la exportación en el historial.',
  })
  async exportar(
    @Query() query: ExportarHistorialQueryDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<StreamableFile> {
    const { buffer, filename } = await this.historialService.exportar(
      query,
      user,
    );

    return new StreamableFile(buffer, {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      disposition: `attachment; filename="${filename}"`,
    });
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Obtener un registro del historial con snapshots',
    description:
      'Los campos sensibles se enmascaran para roles distintos de admin.',
  })
  @ApiResponse({ status: 404, description: 'Registro no encontrado' })
  async obtenerPorId(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.historialService.obtenerPorId(id, user.rol);
  }

  @Post(':id/restaurar')
  @HttpCode(HttpStatus.OK)
  @Roles(ROLES.ADMIN)
  @ApiOperation({
    summary: 'Restaurar un registro desde una versión del historial',
    description:
      'Solo admin. Registra una nueva entrada RESTAURAR con el motivo y el evento de origen.',
  })
  @ApiResponse({ status: 404, description: 'Registro o entidad no encontrada' })
  @ApiResponse({ status: 409, description: 'El registro no es restaurable en su estado actual' })
  async restaurar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RestaurarHistorialDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.historialService.restaurar(id, dto, user.rol);
  }
}
