import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { MAX_CSV_BYTES } from '../regional-centro.constants.js';

export class ImportarRegionalCentroDto {
  @ApiPropertyOptional({ description: 'Contenido CSV con encabezado regional,centro' })
  @IsString({ message: 'El CSV debe ser texto.' })
  @MaxLength(MAX_CSV_BYTES, { message: `El CSV no puede superar ${Math.floor(MAX_CSV_BYTES / 1024)} KB.` })
  csv: string;

  @ApiPropertyOptional({ description: 'Simulación previa sin guardar', default: false })
  @IsOptional()
  @IsBoolean({ message: 'dryRun debe ser verdadero o falso.' })
  dryRun?: boolean;
}
