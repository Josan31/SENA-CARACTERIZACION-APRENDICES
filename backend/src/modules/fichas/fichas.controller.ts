import { Controller, Delete, Query, UseGuards } from '@nestjs/common';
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
import { EliminarFichaQueryDto } from './dto/eliminar-ficha-query.dto.js';

@ApiTags('Fichas')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('fichas')
export class FichasController {
  constructor(private readonly fichasService: FichasService) {}

  @Delete()
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN)
  @ApiOperation({
    summary: 'Eliminar una ficha o todas las fichas',
    description:
      'En modo preview retorna el conteo sin borrar. La eliminación desactiva los aprendices y conserva el historial de auditoría.',
  })
  eliminar(
    @Query() query: EliminarFichaQueryDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.fichasService.eliminar(query, user);
  }
}
