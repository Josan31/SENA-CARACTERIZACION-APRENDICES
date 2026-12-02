import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class EditarPerfilDto {
  @ApiPropertyOptional({ description: 'Nombre completo' })
  @IsOptional()
  @IsString({ message: 'El nombre debe ser texto.' })
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres.' })
  @MaxLength(150, { message: 'El nombre no puede superar 150 caracteres.' })
  nombre?: string;

  @ApiPropertyOptional({ description: 'Teléfono de contacto' })
  @IsOptional()
  @IsString({ message: 'El teléfono debe ser texto.' })
  @MaxLength(30, { message: 'El teléfono no puede superar 30 caracteres.' })
  telefono?: string;

  @ApiPropertyOptional({ description: 'Nombre de la persona de contacto' })
  @IsOptional()
  @IsString({ message: 'El nombre de contacto debe ser texto.' })
  @MaxLength(150, { message: 'El nombre de contacto no puede superar 150 caracteres.' })
  contactoNombre?: string;

  @ApiPropertyOptional({ description: 'Teléfono de la persona de contacto' })
  @IsOptional()
  @IsString({ message: 'El teléfono de contacto debe ser texto.' })
  @MaxLength(30, { message: 'El teléfono de contacto no puede superar 30 caracteres.' })
  contactoTelefono?: string;
}
