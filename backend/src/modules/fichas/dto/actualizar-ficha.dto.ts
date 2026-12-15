import { IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

const NUMERO_FICHA_REGEX = /^\d+$/;

export class ActualizarFichaDto {
  @IsOptional()
  @IsString({ message: 'El código de ficha debe ser texto numérico.' })
  @Matches(NUMERO_FICHA_REGEX, { message: 'El código de ficha debe ser numérico.' })
  @MaxLength(20, { message: 'El código de ficha no puede superar 20 dígitos.' })
  numeroFicha?: string;

  @IsOptional()
  @IsUUID('4', { message: 'El programa no es válido.' })
  programaId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'La jornada no es válida.' })
  jornadaId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'La modalidad no es válida.' })
  modalidadId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'El nivel de formación no es válido.' })
  nivelFormacionId?: string;

  @IsOptional()
  @IsString({ message: 'El instructor responsable debe ser texto.' })
  @MaxLength(150, { message: 'El instructor responsable no puede superar 150 caracteres.' })
  instructorResponsable?: string;
}
