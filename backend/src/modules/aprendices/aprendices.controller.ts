import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  JwtAuthGuard,
  Roles,
  RolesGuard,
  ROLES,
} from '../../common/index.js';
import type { JwtPayload } from '../../common/index.js';
import { AprendicesService } from './aprendices.service.js';
import {
  ActualizarAprendizDto,
  CrearAprendicesDto,
  EliminarAprendizQueryDto,
  VerificarDuplicadosDto,
} from './dto/aprendiz.dto.js';

@ApiTags('Aprendices')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('aprendices')
export class AprendicesController {
  constructor(private readonly aprendicesService: AprendicesService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN, ROLES.LIDER_BIENESTAR)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Crear o cargar aprendices',
    description:
      'Registra aprendices de forma individual, masiva o mediante el generador de prueba. Cada escritura queda auditada.',
  })
  @ApiResponse({ status: 201, description: 'Aprendices procesados correctamente' })
  crear(@Body() dto: CrearAprendicesDto) {
    return this.aprendicesService.crear(dto);
  }

  @Post('check-duplicates')
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN, ROLES.LIDER_BIENESTAR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verificar documentos y correos duplicados',
    description:
      'Consulta aprendices activos por número de documento o correo institucional/personal.',
  })
  verificarDuplicados(@Body() dto: VerificarDuplicadosDto) {
    return this.aprendicesService.verificarDuplicados(dto);
  }

  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN, ROLES.LIDER_BIENESTAR)
  @ApiOperation({
    summary: 'Actualizar un aprendiz',
    description:
      'Actualiza datos básicos y la ficha asociada del aprendiz, registrando la auditoría correspondiente.',
  })
  actualizar(
    @Param('id') id: string,
    @Body() dto: ActualizarAprendizDto,
  ) {
    return this.aprendicesService.actualizar(id, dto);
  }

  @Delete()
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN)
  @ApiOperation({
    summary: 'Eliminar lógicamente un aprendiz',
    description:
      'Marca el aprendiz como eliminado sin borrar su historial ni sus caracterizaciones.',
  })
  eliminar(
    @Query() query: EliminarAprendizQueryDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.aprendicesService.eliminar(query, user);
  }
}
