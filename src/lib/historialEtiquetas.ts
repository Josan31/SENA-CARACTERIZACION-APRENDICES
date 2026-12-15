import { rolLabel } from "./roles";

export const FIELD_LABELS = {
  id: "ID",
  nombre: "Nombre",
  nombreCompleto: "Nombre completo",
  nombreUsuario: "Nombre de usuario",
  apellido: "Apellido",
  correo: "Correo electrónico",
  correoPersonal: "Correo personal",
  correoInstitucional: "Correo institucional",
  password: "Contraseña",
  contrasena: "Contraseña",
  contraseña: "Contraseña",
  rol: "Rol",
  activo: "Estado",
  estado: "Estado",
  tipo: "Tipo",
  tipoDocumento: "Tipo de documento",
  tipoDocumentoId: "Tipo de documento",
  numeroDocumento: "Número de documento",
  numeroFicha: "Número de ficha",
  ficha: "Ficha",
  programa: "Programa",
  programaId: "Programa",
  centro: "Centro de formación",
  regional: "Regional",
  telefono: "Teléfono",
  telefonoContacto: "Teléfono de contacto",
  contactoEmergenciaTelefono: "Teléfono de emergencia",
  contactoEmergenciaNombre: "Nombre de emergencia",
  direccion: "Dirección",
  ciudad: "Ciudad",
  ciudadId: "Ciudad",
  fechaNacimiento: "Fecha de nacimiento",
  fecha: "Fecha",
  fechaAceptacion: "Fecha de aceptación",
  createdAt: "Fecha de creación",
  updatedAt: "Fecha de actualización",
  deletedAt: "Fecha de eliminación",
  deletedBy: "Eliminado por",
  debeRestablecerPassword: "Debe cambiar la contraseña",
  nivelAcceso: "Nivel de acceso",
  modulo: "Módulo",
  motivo: "Motivo",
  usuario: "Usuario",
  usuarioId: "Usuario",
  aprendiz: "Aprendiz",
  aprendizId: "Aprendiz",
  caracterizacionId: "Caracterización",
  fichaId: "Ficha",
  jornadaId: "Jornada",
  modalidadId: "Modalidad",
  nivelFormacionId: "Nivel de formación",
  instructorResponsable: "Instructor responsable",
  categoria: "Categoría",
  valor: "Valor",
  orden: "Orden",
  sexo: "Sexo",
  sexoId: "Sexo",
  seReconoceLgbtiq: "Se reconoce LGBTIQ",
  orientacionSexualId: "Orientación sexual",
  estadoCivil: "Estado civil",
  estadoCivilId: "Estado civil",
  radicado: "Radicado",
  version: "Versión",
  afiliadoSalud: "Afiliado a salud",
  epsId: "EPS",
  regimenSaludId: "Régimen de salud",
  sisbenEstadoId: "Estado Sisbén",
  grupoSisbenId: "Grupo Sisbén",
  enfermedadId: "Enfermedad",
  enfermedadOtra: "Otra enfermedad",
  trastornoMental: "Trastorno mental",
  trastornoDetalle: "Detalle de trastorno",
  psicoterapia: "Psicoterapia",
  requiereMedicamento: "Requiere medicamento",
  medicamentoDetalle: "Detalle de medicamento",
  discapacidadCertificada: "Discapacidad certificada",
  presentaDiscapacidad: "Presenta discapacidad",
  tipoDiscapacidadId: "Tipo de discapacidad",
  discapacidadDetalle: "Detalle de discapacidad",
  alergia: "Alergia",
  alergiaDetalle: "Detalle de alergia",
  consumeSustancias: "Consume sustancias",
  medicamentoPermanente: "Medicamento permanente",
  medicamentoPermanenteNombre: "Nombre de medicamento",
  barrioId: "Barrio",
  estratoId: "Estrato",
  zonaId: "Zona",
  tenenciaViviendaId: "Tenencia de vivienda",
  medioTransporteId: "Medio de transporte",
  servicioId: "Servicio",
  tieneServicio: "Tiene servicio",
  enGestacion: "En gestación",
  semanaGestacion: "Semana de gestación",
  enLactancia: "En lactancia",
  cabezaFamilia: "Cabeza de familia",
  numHijos: "Número de hijos",
  numPersonasHogar: "Número de personas en el hogar",
  metodoAnticonceptivoId: "Método anticonceptivo",
  anticonceptivoDetalle: "Detalle anticonceptivo",
  deseaAsesoria: "Desea asesoría",
  parentescoId: "Parentesco",
  vacunado: "Vacunado",
  vacunaId: "Vacuna",
  dosis: "Dosis",
  esquemaCompleto: "Esquema completo",
  jefeHogar: "Jefe de hogar",
  sostieneHogar: "Sostiene el hogar",
  sustentoPrincipalId: "Sustento principal",
  personasACargo: "Personas a cargo",
  rangoIngresosId: "Rango de ingresos",
  fuenteIngresosId: "Fuente de ingresos",
  grupoEtnicoId: "Grupo étnico",
  poblacionId: "Población reconocida",
  tipoApoyoId: "Tipo de apoyo",
  detalleOtra: "Detalle",
  situacionId: "Situación",
  problematicaId: "Problemática",
  nivelFormacionPrevioId: "Nivel de formación previo",
  formacionPreviaSena: "Formación previa SENA",
  motivacionId: "Motivación",
  trabajaActualmente: "Trabaja actualmente",
  lugarHorarioTrabajo: "Lugar y horario de trabajo",
  aceptado: "Aceptado",
  textoVersion: "Versión del texto",
  formato: "Formato",
  archivo: "Archivo",
  filas: "Filas",
  limite: "Límite",
  filtros: "Filtros",
  restauradoDeId: "Restaurado de",
  camposModificados: "Campos modificados",
  usuarioRol: "Rol del usuario",
  requestId: "ID de petición",
  ip: "IP",
  userAgent: "Navegador",
  datosAnteriores: "Datos anteriores",
  datosNuevos: "Datos nuevos",
  accion: "Acción",
  entidad: "Entidad",
  entidadId: "ID del registro",
} as const;

export const INTERNAL_FIELDS = new Set([
  "id",
  "createdAt",
  "updatedAt",
  "deletedAt",
  "deletedBy",
  "debeRestablecerPassword",
  "created_at",
  "updated_at",
  "deleted_at",
  "deleted_by",
  "debe_restablecer_password",
]);

const PASSWORD_FIELDS = new Set([
  "password",
  "contrasena",
  "contraseña",
  "clave",
  "passwordHash",
  "password_hash",
  "passwordhash",
  "hashPassword",
]);

const COLOMBIA_TIMEZONE = "America/Bogota";

export function isInternalField(field: string): boolean {
  return INTERNAL_FIELDS.has(field);
}

export function isPasswordField(field: string): boolean {
  return PASSWORD_FIELDS.has(field) || PASSWORD_FIELDS.has(field.toLowerCase());
}

export function formatFieldLabel(field: string): string {
  const key = field.trim();
  const labels = FIELD_LABELS as Record<string, string>;
  if (labels[key]) return labels[key];

  const readable = key
    .replace(/^_+|_+$/g, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const withoutId = readable.replace(/\s+(id|ID)$/i, "");
  const finalText = (withoutId || readable).toLowerCase();
  return finalText.replace(/\b\w/g, (letra) => letra.toUpperCase());
}

export function formatColombiaDate(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  const text = String(value).trim();
  if (text === "") return "—";

  const dateOnly = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]) - 1;
    const day = Number(dateOnly[3]);
    return new Intl.DateTimeFormat("es-CO", {
      timeZone: COLOMBIA_TIMEZONE,
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(year, month, day));
  }

  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return text;

  return new Intl.DateTimeFormat("es-CO", {
    timeZone: COLOMBIA_TIMEZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatColombiaDateTime(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  const text = String(value).trim();
  if (text === "") return "—";

  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return text;

  const parts = new Intl.DateTimeFormat("es-CO", {
    timeZone: COLOMBIA_TIMEZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(date);

  const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const dia = pick("day");
  const mes = pick("month");
  const anio = pick("year");
  const hora = pick("hour");
  const minuto = pick("minute");
  const periodoRaw = pick("dayPeriod").toLowerCase();
  const periodo = periodoRaw.includes("p") ? "p. m." : "a. m.";

  return `${dia} de ${mes} de ${anio}, ${hora}:${minuto} ${periodo}`;
}

function looksLikeDate(field: string, value: unknown): boolean {
  if (typeof value !== "string") return false;
  if (value.trim() === "") return false;
  if (/^\d{4}-\d{2}-\d{2}(T.*)?$/.test(value.trim())) return true;
  return /fecha|date|at$/i.test(field);
}

export function formatFieldValue(field: string, value: unknown): string {
  if (isPasswordField(field)) return "Protegida";
  if (value === null || value === undefined) return "—";
  if (typeof value === "string" && value.trim() === "") return "—";
  if (value === "") return "—";

  if (field === "activo") {
    if (typeof value === "boolean") return value ? "Activo" : "Inactivo";
    const normalized = String(value).trim().toLowerCase();
    if (normalized === "true" || normalized === "activo") return "Activo";
    if (normalized === "false" || normalized === "inactivo") return "Inactivo";
  }

  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (value === "true") return "Sí";
  if (value === "false") return "No";

  if (field === "rol" || field === "usuarioRol") return rolLabel(String(value));

  if (typeof value === "number") return String(value);

  if (looksLikeDate(field, value)) {
    return formatColombiaDate(value);
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return "—";
    return value.map((item) => formatFieldValue(field, item)).join(", ");
  }

  if (typeof value === "object") {
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  }

  return String(value);
}
