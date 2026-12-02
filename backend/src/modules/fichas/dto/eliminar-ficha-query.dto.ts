import { IsIn, IsOptional, IsString } from 'class-validator';

export class EliminarFichaQueryDto {
  @IsOptional()
  @IsString()
  numeroFicha?: string;

  @IsOptional()
  @IsIn(['true', 'false'])
  preview?: string;

  @IsOptional()
  @IsIn(['true', 'false'])
  all?: string;
}
