import { IsNotEmpty, IsString, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RestaurarHistorialDto {
  @ApiProperty({
    description: 'Justificación obligatoria de la restauración',
    example: 'Se restauró el registro por solicitud de la coordinación académica.',
  })
  @IsString()
  @IsNotEmpty()
  @Length(10, 500)
  motivo: string;
}
