import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UsuarioResponseDto {
  @ApiProperty({ example: 'ea337ef3-a6fd-4801-a83b-e615320f9984' })
  id: string;

  @ApiProperty({ example: 'Nombre completo' })
  nombre: string;

  @ApiProperty({ example: 'correo@sena.edu.co' })
  correo: string;

  @ApiPropertyOptional({ description: 'Teléfono de contacto' })
  telefono?: string | null;

  @ApiProperty({ example: 'coordinacion' })
  rol: string;

  @ApiProperty({ example: true })
  activo: boolean;

  @ApiPropertyOptional()
  regionalId?: string | null;

  @ApiPropertyOptional()
  centroId?: string | null;

  @ApiPropertyOptional()
  regional?: string | null;

  @ApiPropertyOptional()
  centro?: string | null;

  @ApiProperty({
    example: false,
    description: 'Si es true, el usuario debe cambiar la contraseña al iniciar sesión',
  })
  debeRestablecerPassword: boolean;

  @ApiProperty({ example: '2026-11-02T22:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-11-02T22:00:00.000Z' })
  updatedAt: Date;
}
