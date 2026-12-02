import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ACCIONES_AUDITORIA } from '../../auditoria/auditoria.constants.js';

export class ListarHistorialQueryDto {
  @ApiPropertyOptional({ example: 'Aprendiz' })
  @IsOptional()
  @IsString()
  entidad?: string;

  @ApiPropertyOptional({ example: 'ea337ef3-a6fd-4801-a83b-e615320f9984' })
  @IsOptional()
  @IsUUID()
  entidadId?: string;

  @ApiPropertyOptional({
    enum: Object.values(ACCIONES_AUDITORIA),
    example: 'ACTUALIZAR',
  })
  @IsOptional()
  @IsIn(Object.values(ACCIONES_AUDITORIA))
  accion?: string;

  @ApiPropertyOptional({ example: 'ea337ef3-a6fd-4801-a83b-e615320f9984' })
  @IsOptional()
  @IsString()
  usuarioId?: string;

  @ApiPropertyOptional({ example: '2026-01-01T00:00:00.000Z' })
  @IsOptional()
  @IsISO8601()
  desde?: string;

  @ApiPropertyOptional({ example: '2026-12-31T23:59:59.999Z' })
  @IsOptional()
  @IsISO8601()
  hasta?: string;

  @ApiPropertyOptional({ description: 'Búsqueda por entidad, usuario o motivo' })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
