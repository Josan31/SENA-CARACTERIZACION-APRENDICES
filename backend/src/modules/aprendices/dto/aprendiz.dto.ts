import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class AprendizItemDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsOptional()
  @IsString()
  documento?: string;

  @IsOptional()
  @IsString()
  numeroDocumento?: string;

  @IsOptional()
  @IsString()
  nombre?: string;

  @IsOptional()
  @IsString()
  nombreCompleto?: string;

  @IsOptional()
  @IsString()
  ficha?: string;

  @IsOptional()
  @IsString()
  numeroFicha?: string;

  @IsOptional()
  @IsString()
  tipoDoc?: string;

  @IsOptional()
  @IsString()
  tipoDocumento?: string;

  @IsOptional()
  @IsString()
  sexo?: string;

  @IsOptional()
  @IsString()
  genero?: string;

  @IsOptional()
  @IsString()
  correo?: string;

  @IsOptional()
  @IsString()
  telefono?: string;

  @IsOptional()
  @IsString()
  fechaNacimiento?: string;

  @IsOptional()
  @IsString()
  programa?: string;
}

export class CrearAprendicesDto extends AprendizItemDto {
  @IsOptional()
  @IsIn(['generate', 'bulk', 'single'])
  mode?: 'generate' | 'bulk' | 'single';

  @IsOptional()
  @ValidateNested()
  @Type(() => AprendizItemDto)
  aprendiz?: AprendizItemDto;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AprendizItemDto)
  aprendices?: AprendizItemDto[];

  @IsOptional()
  @IsString()
  fichaNumero?: string;

  @IsOptional()
  @IsString()
  programaNombre?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  count?: number;
}

export class ActualizarAprendizDto extends AprendizItemDto {}

export class EliminarAprendizQueryDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsOptional()
  @IsString()
  documento?: string;
}

export class VerificarDuplicadosDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  documents?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  emails?: string[];
}
