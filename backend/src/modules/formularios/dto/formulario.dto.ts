import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, MinLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class CrearFormularioDto {
  @ApiProperty({ description: 'Nombre del formulario' })
  @IsString({ message: 'El nombre debe ser texto.' })
  @IsNotEmpty({ message: 'El nombre es obligatorio.' })
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres.' })
  @MaxLength(150, { message: 'El nombre no puede superar 150 caracteres.' })
  nombre: string;

  @ApiPropertyOptional({ description: 'Código interno del módulo' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  moduloId?: string;

  @ApiPropertyOptional({ description: 'Descripción del formulario' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  descripcion?: string;
}

export class PreguntaFormularioDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty({ description: 'Texto de la pregunta' })
  @IsString({ message: 'La pregunta debe ser texto.' })
  @IsNotEmpty({ message: 'La pregunta es obligatoria.' })
  @MaxLength(500)
  label: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(150)
  seccion?: string;

  @ApiProperty({ description: 'Tipo de pregunta' })
  @IsString()
  @IsNotEmpty()
  tipo: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  placeholder?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  requerido?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  orden?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  opciones?: unknown[];
}

export class GuardarPreguntasDto {
  @ApiProperty({ type: [PreguntaFormularioDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PreguntaFormularioDto)
  preguntas: PreguntaFormularioDto[];
}
