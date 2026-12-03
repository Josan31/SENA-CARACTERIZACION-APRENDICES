import { Body, Controller, Get, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  JwtAuthGuard,
  Roles,
  RolesGuard,
  ROLES,
} from '../../common/index.js';
import type { JwtPayload } from '../../common/index.js';
import { FichasService } from './fichas.service.js';
import { CrearFichaDto } from './dto/crear-ficha.dto.js';
import { ActualizarFichaDto } from './dto/actualizar-ficha.dto.js';
import { ListarFichasQueryDto } from './dto/listar-fichas-query.dto.js';

@ApiTags('Fichas')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('fichas')
export class FichasController {
  constructor(private readonly fichasService: FichasService) {}

  @Get()
  @ApiOperation({ summary: 'Listar fichas con búsqueda, paginación y filtro de activas' })
  listar(@Query() query: ListarFichasQueryDto) {
    return this.fichasService.listar(query);
  }

  @Get('activas')
  @ApiOperation({ summary: 'Listar fichas activas reales para selectores' })
  listarActivas() {
    return this.fichasService.listarActivas();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una ficha por id' })
  obtenerPorId(@Param('id') id: string) {
    return this.fichasService.obtenerPorId(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN)
  @ApiOperation({ summary: 'Crear una ficha (solo admin). Código único y numérico; programa obligatorio.' })
  crear(@Body() dto: CrearFichaDto, @CurrentUser() user: JwtPayload) {
    return this.fichasService.crear(dto, user);
  }

  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN)
  @ApiOperation({ summary: 'Editar una ficha (solo admin).' })
  actualizar(@Param('id') id: string, @Body() dto: ActualizarFichaDto, @CurrentUser() user: JwtPayload) {
    return this.fichasService.actualizar(id, dto, user);
  }

  @Patch(':id/desactivar')
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN)
  @ApiOperation({ summary: 'Desactivar una ficha (borrado lógico, sin eliminar). Solo admin.' })
  desactivar(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.fichasService.desactivar(id, user);
  }

  @Patch(':id/activar')
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN)
  @ApiOperation({ summary: 'Reactivar una ficha desactivada. Solo admin.' })
  activar(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.fichasService.activar(id, user);
  }
}
