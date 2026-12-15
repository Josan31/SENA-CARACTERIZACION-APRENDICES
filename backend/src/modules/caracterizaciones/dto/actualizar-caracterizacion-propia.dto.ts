import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

/**
 * Actualización parcial de la caracterización PROPIA del aprendiz.
 * No permite cambiar documento, rol, ficha ni aprendizId. Si no cambia nada,
 * no se registra evento. Las secciones completas se guardan por el formulario
 * (POST /caracterizaciones, con auditoría).
 */
export class ActualizarCaracterizacionPropiaDto {
  @ApiPropertyOptional({ description: 'Fecha de la caracterización (AAAA-MM-DD)' })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha no tiene un formato válido (AAAA-MM-DD).' })
  fecha?: string;

  // Contacto de emergencia (Aprendiz) — no edita documento/tipo/rol.
  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'El nombre de contacto debe ser texto.' })
  @MaxLength(150, { message: 'El nombre de contacto no puede superar 150 caracteres.' })
  contactoEmergenciaNombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'El teléfono de contacto debe ser texto.' })
  @MaxLength(30, { message: 'El teléfono de contacto no puede superar 30 caracteres.' })
  contactoEmergenciaTelefono?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4', { message: 'Selecciona una opción válida.' })
  contactoEmergenciaParentescoId?: string;

  // Localización (residencia)
  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'La dirección debe ser texto.' })
  @MaxLength(200, { message: 'La dirección no puede superar 200 caracteres.' })
  direccion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4', { message: 'Selecciona una opción válida.' })
  ciudadId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4', { message: 'Selecciona una opción válida.' })
  estratoId?: string;
}
