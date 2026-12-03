import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEmail,
  IsOptional,
  IsString,
  ValidateIf,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

/**
 * Campos editables por la propia persona (self-edit).
 * El id se toma SIEMPRE de la sesión, nunca del cuerpo. Si `id` viene en el
 * cuerpo y no coincide con la sesión, se responde 403. Campos no editables
 * (documento, tipo de documento, rol, correo de inicio de sesión, ficha…)
 * no existen aquí: con `forbidNonWhitelisted` se rechazan con 400.
 */
const TELEFONO_REGEX = /^\+?[\d\s().-]{7,20}$/;
const TELEFONO_MSG = 'El teléfono tiene un formato inválido. Usa solo números, espacios y los signos + ( ) - .';
const UUID_MSG = 'Selecciona una opción válida.';

export class EditarPerfilDto {
  @ApiPropertyOptional({
    description:
      'Si se envía, debe coincidir con tu propio id de sesión. Nunca se usa para elegir a quién editar.',
  })
  @IsOptional()
  @IsString({ message: 'El id debe ser texto.' })
  id?: string;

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
  @ValidateIf((_o, v) => v !== undefined && v !== null && String(v).trim() !== '')
  @Matches(TELEFONO_REGEX, { message: TELEFONO_MSG })
  telefono?: string;

  @ApiPropertyOptional({ description: 'Correo de contacto (no es el correo de inicio de sesión)' })
  @IsOptional()
  @ValidateIf((_o, v) => v !== undefined && v !== null && String(v).trim() !== '')
  @IsEmail({}, { message: 'El correo electrónico no tiene un formato válido.' })
  @MaxLength(100, { message: 'El correo no puede superar 100 caracteres.' })
  correoPersonal?: string;

  @ApiPropertyOptional({ description: 'Nombre de la persona de contacto' })
  @IsOptional()
  @IsString({ message: 'El nombre de contacto debe ser texto.' })
  @MaxLength(150, { message: 'El nombre de contacto no puede superar 150 caracteres.' })
  contactoNombre?: string;

  @ApiPropertyOptional({ description: 'Teléfono de la persona de contacto' })
  @IsOptional()
  @IsString({ message: 'El teléfono de contacto debe ser texto.' })
  @MaxLength(30, { message: 'El teléfono de contacto no puede superar 30 caracteres.' })
  @ValidateIf((_o, v) => v !== undefined && v !== null && String(v).trim() !== '')
  @Matches(TELEFONO_REGEX, { message: TELEFONO_MSG })
  contactoTelefono?: string;

  @ApiPropertyOptional({ description: 'Parentesco de la persona de contacto (catálogo)' })
  @IsOptional()
  @IsUUID('4', { message: UUID_MSG })
  contactoParentescoId?: string;

  @ApiPropertyOptional({ description: 'Fecha de nacimiento (AAAA-MM-DD)' })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha de nacimiento no tiene un formato válido (AAAA-MM-DD).' })
  fechaNacimiento?: string;

  // ── Datos de residencia (tabla Localizacion de la caracterización activa) ──
  @ApiPropertyOptional({ description: 'Dirección de residencia' })
  @IsOptional()
  @IsString({ message: 'La dirección debe ser texto.' })
  @MaxLength(200, { message: 'La dirección no puede superar 200 caracteres.' })
  direccion?: string;

  @ApiPropertyOptional({ description: 'Ciudad / municipio (catálogo)' })
  @IsOptional()
  @IsUUID('4', { message: UUID_MSG })
  ciudadId?: string;

  @ApiPropertyOptional({ description: 'Barrio (catálogo)' })
  @IsOptional()
  @IsUUID('4', { message: UUID_MSG })
  barrioId?: string;

  @ApiPropertyOptional({ description: 'Estrato socioeconómico (catálogo)' })
  @IsOptional()
  @IsUUID('4', { message: UUID_MSG })
  estratoId?: string;

  @ApiPropertyOptional({ description: 'Zona (urbana/rural, catálogo)' })
  @IsOptional()
  @IsUUID('4', { message: UUID_MSG })
  zonaId?: string;

  @ApiPropertyOptional({ description: 'Tenencia de vivienda (catálogo)' })
  @IsOptional()
  @IsUUID('4', { message: UUID_MSG })
  tenenciaViviendaId?: string;

  @ApiPropertyOptional({ description: 'Medio de transporte (catálogo)' })
  @IsOptional()
  @IsUUID('4', { message: UUID_MSG })
  medioTransporteId?: string;
}

/** Campos que NUNCA se editan por la propia persona (solo administrador). */
export const CAMPOS_NO_EDITABLES_SELF = [
  'numeroDocumento',
  'tipoDocumento',
  'tipoDocumentoId',
  'rol',
  'usuario',
  'correo',
  'correoInstitucional',
  'ficha',
  'programa',
  'activo',
  'password',
  'deletedAt',
  'deletedBy',
  'id',
] as const;
