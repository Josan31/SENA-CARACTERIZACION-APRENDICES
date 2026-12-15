import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FormulariosService } from './formularios.service.js';
import { CrearFormularioDto, GuardarPreguntasDto } from './dto/formulario.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ROLES } from '../../common/constants/roles.constant.js';

@ApiTags('Formularios')
@Controller('formularios')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ROLES.ADMIN, ROLES.LIDER_BIENESTAR, ROLES.COORDINACION, ROLES.DIRECCION_REGIONAL, ROLES.CALIDAD, ROLES.APRENDIZ)
export class FormulariosController {
  constructor(private readonly formulariosService: FormulariosService) {}

  @Get()
  listar() {
    return this.formulariosService.listar();
  }

  @Get(':id')
  obtener(@Param('id') id: string) {
    return this.formulariosService.obtener(id);
  }

  @Get(':moduloId/preguntas')
  listarPreguntas(@Param('moduloId') moduloId: string) {
    return this.formulariosService.listarPreguntas(moduloId);
  }

  @Post()
  @Roles(ROLES.ADMIN)
  crear(@Body() dto: CrearFormularioDto) {
    return this.formulariosService.crear(dto);
  }

  @Put(':moduloId/preguntas')
  @Roles(ROLES.ADMIN)
  guardarPreguntas(@Param('moduloId') moduloId: string, @Body() dto: GuardarPreguntasDto) {
    return this.formulariosService.guardarPreguntas(moduloId, dto);
  }

  @Delete(':id')
  @Roles(ROLES.ADMIN)
  eliminar(@Param('id') id: string) {
    return this.formulariosService.eliminar(id);
  }
}
