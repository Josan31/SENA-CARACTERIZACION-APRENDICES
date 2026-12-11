export const ACCIONES_AUDITORIA = {
  CREAR: 'CREAR',
  ACTUALIZAR: 'ACTUALIZAR',
  ELIMINAR: 'ELIMINAR',
  RESTAURAR: 'RESTAURAR',
  EXPORTAR: 'EXPORTAR',
} as const;

export type AccionAuditoria =
  (typeof ACCIONES_AUDITORIA)[keyof typeof ACCIONES_AUDITORIA];

export const ENTIDADES_AUDITORIA = {
  USUARIO: 'Usuario',
  ROL_PERMISO: 'RolPermiso',
  APRENDIZ: 'Aprendiz',
  CARACTERIZACION: 'Caracterizacion',
  FICHA: 'Ficha',
  CATALOGO: 'Catalogo',
  LOCALIZACION: 'Localizacion',
  SERVICIO_PUBLICO: 'ServicioPublico',
  FORMACION: 'Formacion',
  SALUD: 'Salud',
  SALUD_SEXUAL_REPRODUCTIVA: 'SaludSexualReproductiva',
  PARENTESCO_HOGAR: 'ParentescoHogar',
  COVID19: 'Covid19',
  SITUACION_ECONOMICA: 'SituacionEconomica',
  POBLACION_RECONOCIDA: 'PoblacionReconocida',
  APOYO_ESTADO: 'ApoyoEstado',
  SITUACION_HOGAR: 'SituacionHogar',
  PROBLEMATICA_SECTOR: 'ProblematicaSector',
  PERFIL_OCUPACIONAL: 'PerfilOcupacional',
  ACEPTACION_POLITICA: 'AceptacionPolitica',
  FORMULARIO: 'Formulario',
  PREGUNTA_FORMULARIO: 'PreguntaFormulario',
  EXPORTACION: 'Exportacion',
  REGIONAL_CENTRO: 'RegionalCentro',
} as const;

/**
 * Modelos auditados por defecto (los seis iniciales + satélites de caracterización).
 * El resto se podrá habilitar por configuración cuando exista su flujo de escritura.
 */
export const MODELOS_AUDITADOS_POR_DEFECTO = [
  ENTIDADES_AUDITORIA.USUARIO,
  ENTIDADES_AUDITORIA.ROL_PERMISO,
  ENTIDADES_AUDITORIA.APRENDIZ,
  ENTIDADES_AUDITORIA.CARACTERIZACION,
  ENTIDADES_AUDITORIA.FICHA,
  ENTIDADES_AUDITORIA.CATALOGO,
  ENTIDADES_AUDITORIA.LOCALIZACION,
  ENTIDADES_AUDITORIA.SERVICIO_PUBLICO,
  ENTIDADES_AUDITORIA.FORMACION,
  ENTIDADES_AUDITORIA.SALUD,
  ENTIDADES_AUDITORIA.SALUD_SEXUAL_REPRODUCTIVA,
  ENTIDADES_AUDITORIA.PARENTESCO_HOGAR,
  ENTIDADES_AUDITORIA.COVID19,
  ENTIDADES_AUDITORIA.SITUACION_ECONOMICA,
  ENTIDADES_AUDITORIA.POBLACION_RECONOCIDA,
  ENTIDADES_AUDITORIA.APOYO_ESTADO,
  ENTIDADES_AUDITORIA.SITUACION_HOGAR,
  ENTIDADES_AUDITORIA.PROBLEMATICA_SECTOR,
  ENTIDADES_AUDITORIA.PERFIL_OCUPACIONAL,
  ENTIDADES_AUDITORIA.ACEPTACION_POLITICA,
] as const;

export const NIVELES_CAMPO = {
  SECRETO: 'SECRETO',
  SENSIBLE: 'SENSIBLE',
  PERSONAL: 'PERSONAL',
  PUBLICO: 'PUBLICO',
} as const;

export type NivelCampo =
  (typeof NIVELES_CAMPO)[keyof typeof NIVELES_CAMPO];

/**
 * Un campo que no exista en la matriz se trata como SENSIBLE, incluso si el
 * modelo es nuevo. Esto evita filtraciones por columnas agregadas después.
 */
export const NIVEL_CAMPO_POR_DEFECTO: NivelCampo = NIVELES_CAMPO.SENSIBLE;

const PUBLICO = NIVELES_CAMPO.PUBLICO;
const SENSIBLE = NIVELES_CAMPO.SENSIBLE;
const PERSONAL = NIVELES_CAMPO.PERSONAL;
const SECRETO = NIVELES_CAMPO.SECRETO;

const ID = { id: PUBLICO } as const;
const TIMESTAMPS = { createdAt: PUBLICO, updatedAt: PUBLICO } as const;
const SOFT_DELETE = { deletedAt: PUBLICO, deletedBy: PUBLICO } as const;
const SATELITE = {
  id: PUBLICO,
  aprendizId: PUBLICO,
  caracterizacionId: PUBLICO,
} as const;

/**
 * Matriz final aprobada: modelo -> campo -> nivel.
 *
 * SECRETO: nunca se persiste el valor real; se reemplaza por [REDACTADO].
 * SENSIBLE: se guarda completo, se enmascara al leer/exportar para no-admin.
 * PERSONAL: se guarda completo, se enmascara parcialmente para no-admin.
 * PUBLICO: visible para roles autorizados.
 *
 * Los IDs técnicos son públicos porque no contienen el dato sensible y son
 * necesarios para trazabilidad y restauración.
 */
export const MATRIZ_CAMPOS: Record<
  string,
  Record<string, NivelCampo>
> = {
  [ENTIDADES_AUDITORIA.USUARIO]: {
    ...ID,
    ...TIMESTAMPS,
    ...SOFT_DELETE,
    nombre: PUBLICO,
    correo: PERSONAL,
    password: SECRETO,
    rol: PUBLICO,
    activo: PUBLICO,
    debeRestablecerPassword: PUBLICO,
    tipoDocumento: PUBLICO,
    numeroDocumento: PERSONAL,
    fechaNacimiento: PERSONAL,
    regional: PUBLICO,
    centro: PUBLICO,
  },
  [ENTIDADES_AUDITORIA.ROL_PERMISO]: {
    ...ID,
    rol: PUBLICO,
    modulo: PUBLICO,
    nivelAcceso: PUBLICO,
  },
  [ENTIDADES_AUDITORIA.APRENDIZ]: {
    ...ID,
    ...TIMESTAMPS,
    ...SOFT_DELETE,
    usuario: PERSONAL,
    nombreCompleto: PUBLICO,
    tipoDocumentoId: PUBLICO,
    numeroDocumento: PERSONAL,
    fechaNacimiento: PERSONAL,
    sexoId: SENSIBLE,
    seReconoceLgbtiq: SENSIBLE,
    orientacionSexualId: SENSIBLE,
    estadoCivilId: PUBLICO,
    correoPersonal: PERSONAL,
    correoInstitucional: PERSONAL,
    telefono: PERSONAL,
    contactoEmergenciaNombre: PERSONAL,
    contactoEmergenciaTelefono: PERSONAL,
    contactoEmergenciaParentescoId: PUBLICO,
    regional: PUBLICO,
    centro: PUBLICO,
  },
  [ENTIDADES_AUDITORIA.CARACTERIZACION]: {
    ...ID,
    ...TIMESTAMPS,
    aprendizId: PUBLICO,
    radicado: PUBLICO,
    fecha: PUBLICO,
    version: PUBLICO,
    estado: PUBLICO,
  },
  [ENTIDADES_AUDITORIA.FICHA]: {
    ...ID,
    ...TIMESTAMPS,
    numeroFicha: PUBLICO,
    programaId: PUBLICO,
    jornadaId: PUBLICO,
    modalidadId: PUBLICO,
    nivelFormacionId: PUBLICO,
    instructorResponsable: PUBLICO,
    activo: PUBLICO,
    programa: PUBLICO,
    programaNombre: PUBLICO,
  },
  [ENTIDADES_AUDITORIA.CATALOGO]: {
    ...ID,
    categoria: PUBLICO,
    valor: PUBLICO,
    orden: PUBLICO,
    activo: PUBLICO,
  },
  [ENTIDADES_AUDITORIA.LOCALIZACION]: {
    ...SATELITE,
    direccion: PERSONAL,
    ciudadId: PUBLICO,
    barrioId: PERSONAL,
    estratoId: SENSIBLE,
    zonaId: PUBLICO,
    tenenciaViviendaId: SENSIBLE,
    medioTransporteId: PUBLICO,
  },
  [ENTIDADES_AUDITORIA.SERVICIO_PUBLICO]: {
    ...SATELITE,
    servicioId: PUBLICO,
    tieneServicio: PUBLICO,
  },
  [ENTIDADES_AUDITORIA.FORMACION]: {
    ...SATELITE,
    fichaId: PUBLICO,
  },
  [ENTIDADES_AUDITORIA.SALUD]: {
    ...SATELITE,
    afiliadoSalud: SENSIBLE,
    epsId: SENSIBLE,
    regimenSaludId: SENSIBLE,
    sisbenEstadoId: SENSIBLE,
    grupoSisbenId: SENSIBLE,
    enfermedadId: SENSIBLE,
    enfermedadOtra: SENSIBLE,
    trastornoMental: SENSIBLE,
    trastornoDetalle: SENSIBLE,
    psicoterapia: SENSIBLE,
    requiereMedicamento: SENSIBLE,
    medicamentoDetalle: SENSIBLE,
    discapacidadCertificada: SENSIBLE,
    presentaDiscapacidad: SENSIBLE,
    tipoDiscapacidadId: SENSIBLE,
    discapacidadDetalle: SENSIBLE,
    alergia: SENSIBLE,
    alergiaDetalle: SENSIBLE,
    consumeSustancias: SENSIBLE,
    medicamentoPermanente: SENSIBLE,
    medicamentoPermanenteNombre: SENSIBLE,
  },
  [ENTIDADES_AUDITORIA.SALUD_SEXUAL_REPRODUCTIVA]: {
    ...SATELITE,
    enGestacion: SENSIBLE,
    semanaGestacion: SENSIBLE,
    enLactancia: SENSIBLE,
    cabezaFamilia: SENSIBLE,
    numHijos: SENSIBLE,
    numPersonasHogar: SENSIBLE,
    metodoAnticonceptivoId: SENSIBLE,
    anticonceptivoDetalle: SENSIBLE,
    deseaAsesoria: SENSIBLE,
  },
  [ENTIDADES_AUDITORIA.PARENTESCO_HOGAR]: {
    ...SATELITE,
    parentescoId: SENSIBLE,
  },
  [ENTIDADES_AUDITORIA.COVID19]: {
    ...SATELITE,
    vacunado: SENSIBLE,
    vacunaId: SENSIBLE,
    dosis: SENSIBLE,
    esquemaCompleto: SENSIBLE,
  },
  [ENTIDADES_AUDITORIA.SITUACION_ECONOMICA]: {
    ...SATELITE,
    jefeHogar: SENSIBLE,
    sostieneHogar: SENSIBLE,
    sustentoPrincipalId: SENSIBLE,
    personasACargo: SENSIBLE,
    rangoIngresosId: SENSIBLE,
    fuenteIngresosId: SENSIBLE,
    grupoEtnicoId: SENSIBLE,
  },
  [ENTIDADES_AUDITORIA.POBLACION_RECONOCIDA]: {
    ...SATELITE,
    poblacionId: SENSIBLE,
  },
  [ENTIDADES_AUDITORIA.APOYO_ESTADO]: {
    ...SATELITE,
    tipoApoyoId: SENSIBLE,
    detalleOtra: SENSIBLE,
  },
  [ENTIDADES_AUDITORIA.SITUACION_HOGAR]: {
    ...SATELITE,
    situacionId: SENSIBLE,
  },
  [ENTIDADES_AUDITORIA.PROBLEMATICA_SECTOR]: {
    ...SATELITE,
    problematicaId: SENSIBLE,
  },
  [ENTIDADES_AUDITORIA.PERFIL_OCUPACIONAL]: {
    ...SATELITE,
    nivelFormacionPrevioId: PUBLICO,
    formacionPreviaSena: PUBLICO,
    motivacionId: SENSIBLE,
    trabajaActualmente: SENSIBLE,
    lugarHorarioTrabajo: SENSIBLE,
  },
  [ENTIDADES_AUDITORIA.ACEPTACION_POLITICA]: {
    ...SATELITE,
    aceptado: PUBLICO,
    fechaAceptacion: PUBLICO,
    textoVersion: PUBLICO,
  },
  [ENTIDADES_AUDITORIA.EXPORTACION]: {
    formato: PUBLICO,
    archivo: PUBLICO,
    filas: PUBLICO,
    limite: PUBLICO,
    filtros: PUBLICO,
  },
  [ENTIDADES_AUDITORIA.REGIONAL_CENTRO]: {
    totalLineas: PUBLICO,
    regionalesCreadas: PUBLICO,
    regionalesExistentes: PUBLICO,
    centrosCreados: PUBLICO,
    centrosExistentes: PUBLICO,
    errores: PUBLICO,
    origen: PUBLICO,
  },
};

export function obtenerNivelCampo(
  entidad: string,
  campo: string,
): NivelCampo {
  return MATRIZ_CAMPOS[entidad]?.[campo] ?? NIVEL_CAMPO_POR_DEFECTO;
}
