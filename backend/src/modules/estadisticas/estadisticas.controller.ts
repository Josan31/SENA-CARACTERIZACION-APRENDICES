import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, RolesGuard, Roles } from '../../common/index.js';
import { ROLES_USUARIOS } from '../../common/constants/roles.constant.js';
import { EstadisticasService } from './estadisticas.service.js';

@ApiTags('Estadísticas')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ROLES_USUARIOS)
@Controller('admin/estadisticas')
export class EstadisticasController {
  constructor(private readonly estadisticasService: EstadisticasService) {}

  @Get()
  @ApiOperation({
    summary: 'Conteos reales del panel de administración',
    description:
      'Cuenta datos reales excluyendo registros eliminados (aprendices/usuarios con deletedAt y fichas inactivas). Caché corta de 45 s. Rol protegido.',
  })
  obtener() {
    return this.estadisticasService.obtenerPanel();
  }
}
