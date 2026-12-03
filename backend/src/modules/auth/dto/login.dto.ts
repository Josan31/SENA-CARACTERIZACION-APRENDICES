import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: 'Documento de identidad del aprendiz, usuario del sistema o correo electrónico institucional',
    example: '<correo>',
  })
  @IsNotEmpty({ message: 'El identificador (documento/correo) es obligatorio' })
  @IsString({ message: 'El identificador debe ser una cadena de texto' })
  identificador: string;

  @ApiProperty({
    description: 'Contraseña de acceso',
    example: '<contraseña>',
  })
  @IsNotEmpty({ message: 'La contraseña es obligatoria' })
  @IsString({ message: 'La contraseña debe ser una cadena de texto' })
  @MinLength(4, { message: 'La contraseña debe tener al menos 4 caracteres' })
  password: string;

  @ApiPropertyOptional({
    description: 'Tipo de documento (CC, TI, CE, PEP, PPT, PAS)',
    example: 'CC',
  })
  @IsOptional()
  @IsString({ message: 'El tipo de documento debe ser una cadena de texto' })
  tipoDocumento?: string;
}
