import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CambiarPasswordDto {
  @ApiProperty({
    description: 'Contraseña actual del usuario',
    example: 'Contraseña actual',
  })
  @IsString({ message: 'La contraseña actual debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'La contraseña actual es obligatoria' })
  passwordActual: string;

  @ApiProperty({
    description: 'Nueva contraseña de acceso',
    example: 'Contraseña nueva segura',
    minLength: 8,
    maxLength: 72,
  })
  @IsString({ message: 'La nueva contraseña debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'La nueva contraseña es obligatoria' })
  @MinLength(8, {
    message: 'La nueva contraseña debe tener mínimo 8 caracteres',
  })
  @MaxLength(72, {
    message: 'La nueva contraseña debe tener máximo 72 caracteres',
  })
  passwordNueva: string;
}
