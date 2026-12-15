import { ApiProperty } from '@nestjs/swagger';

export class CatalogoItemDto {
  @ApiProperty({ description: 'Código de la opción' })
  id: string;

  @ApiProperty({ description: 'Categoría a la que pertenece la opción', example: 'tipo_documento' })
  categoria: string;

  @ApiProperty({ description: 'Texto visible de la opción para el aprendiz/usuario', example: 'CC - Cédula de Ciudadanía' })
  valor: string;

  @ApiProperty({ description: 'Orden de visualización en selectores o formularios', example: 1, required: false })
  orden?: number | null;

  @ApiProperty({ description: 'Indica si la opción se encuentra activa', example: true })
  activo: boolean;
}
