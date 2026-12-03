import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AuthUserDto {
  @ApiProperty({ description: 'ID único del usuario', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ description: 'Nombre completo', example: 'Nombre Apellido' })
  nombre: string;

  @ApiProperty({ description: 'Correo electrónico', example: 'carestrepo@sena.edu.co' })
  correo: string;

  @ApiPropertyOptional({ description: 'Teléfono de contacto' })
  telefono?: string | null;

  @ApiProperty({ description: 'Rol asignado', example: 'admin' })
  rol: string;

  @ApiProperty({ description: 'Tipo de cuenta', enum: ['funcionario', 'aprendiz'], example: 'funcionario' })
  tipo: 'funcionario' | 'aprendiz';

  @ApiPropertyOptional({ description: 'Tipo de documento (CC, TI, etc.)', example: 'CC' })
  tipoDocumento?: string;

  @ApiPropertyOptional({ description: 'Número de documento', example: '109989001' })
  numeroDocumento?: string;

  @ApiPropertyOptional({ description: 'Ficha de formación activa', example: '2670142' })
  ficha?: string;

  @ApiPropertyOptional({ description: 'Programa de formación', example: 'ADSO - Análisis y Desarrollo de Software' })
  programa?: string;

  @ApiPropertyOptional({ description: 'Centro de formación', example: 'Centro de Teleinformática y Producción Industrial - Cauca' })
  centro?: string;

  @ApiPropertyOptional({ description: 'Nombre de la persona de contacto' })
  contactoEmergenciaNombre?: string | null;

  @ApiPropertyOptional({ description: 'Teléfono de la persona de contacto' })
  contactoEmergenciaTelefono?: string | null;

  @ApiPropertyOptional({
    description: 'Indica si el usuario debe restablecer la contraseña',
    example: false,
  })
  debeRestablecerPassword?: boolean;
}

export class AuthResponseDto {
  @ApiProperty({ description: 'Código de acceso', example: '' })
  accessToken: string;

  @ApiProperty({ description: 'Tiempo de vigencia de tu sesión', example: '8h' })
  expiresIn: string;

  @ApiProperty({ description: 'Información del usuario autenticado', type: AuthUserDto })
  user: AuthUserDto;
}
