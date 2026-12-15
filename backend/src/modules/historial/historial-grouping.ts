import type { HistorialCambio } from '@prisma/client';
import { ACCIONES_AUDITORIA, ENTIDADES_AUDITORIA } from '../auditoria/auditoria.constants.js';
import { enmascararHistorial } from '../auditoria/auditoria.utils.js';

export interface HistorialRegistroAgrupado {
  id: string;
  createdAt: string;
  entidad: string;
  entidadId: string;
  accion: string;
  datosAnteriores: unknown;
  datosNuevos: unknown;
  camposModificados: string[];
  usuarioId: string | null;
  usuarioRol: string | null;
  ip: string | null;
  userAgent: string | null;
  requestId: string | null;
  restauradoDeId: string | null;
  motivo: string | null;
  nombreCotidiano: string;
}

export interface HistorialEventoAgrupado {
  id: string;
  createdAt: string;
  entidad: string;
  entidadId: string;
  accion: string;
  camposModificados: string[];
  usuarioId: string | null;
  usuarioRol: string | null;
  usuarioNombre: string | null;
  restauradoDeId: string | null;
  motivo: string | null;
  requestId: string | null;
  nombreRegistro: string | null;
  resumen: string;
  entidadPrincipal: string;
  registros: HistorialRegistroAgrupado[];
  restauracion: {
    deshacer: string[];
    registros: number;
    requiereConfirmacion: boolean;
  };
}

const ENTIDADES_PRINCIPALES = [
  ENTIDADES_AUDITORIA.USUARIO,
  ENTIDADES_AUDITORIA.APRENDIZ,
  ENTIDADES_AUDITORIA.FICHA,
  ENTIDADES_AUDITORIA.ROL_PERMISO,
  ENTIDADES_AUDITORIA.CARACTERIZACION,
  ENTIDADES_AUDITORIA.FORMACION,
  ENTIDADES_AUDITORIA.LOCALIZACION,
  ENTIDADES_AUDITORIA.CATALOGO,
  ENTIDADES_AUDITORIA.ACEPTACION_POLITICA,
  ENTIDADES_AUDITORIA.FORMULARIO,
  ENTIDADES_AUDITORIA.PREGUNTA_FORMULARIO,
];

const NOMBRES_COTIDIANOS: Record<string, string> = {
  [ENTIDADES_AUDITORIA.USUARIO]: 'Datos del usuario',
  [ENTIDADES_AUDITORIA.APRENDIZ]: 'Datos del aprendiz',
  [ENTIDADES_AUDITORIA.FICHA]: 'Datos de la ficha',
  [ENTIDADES_AUDITORIA.ROL_PERMISO]: 'Permisos del rol',
  [ENTIDADES_AUDITORIA.CARACTERIZACION]: 'Formulario de caracterización',
  [ENTIDADES_AUDITORIA.FORMACION]: 'Información de formación',
  [ENTIDADES_AUDITORIA.LOCALIZACION]: 'Ubicación',
  [ENTIDADES_AUDITORIA.SERVICIO_PUBLICO]: 'Servicios públicos',
  [ENTIDADES_AUDITORIA.SALUD]: 'Información de salud',
  [ENTIDADES_AUDITORIA.SALUD_SEXUAL_REPRODUCTIVA]: 'Salud sexual y reproductiva',
  [ENTIDADES_AUDITORIA.PARENTESCO_HOGAR]: 'Parentesco del hogar',
  [ENTIDADES_AUDITORIA.COVID19]: 'Información de vacunación',
  [ENTIDADES_AUDITORIA.SITUACION_ECONOMICA]: 'Situación económica',
  [ENTIDADES_AUDITORIA.POBLACION_RECONOCIDA]: 'Población reconocida',
  [ENTIDADES_AUDITORIA.APOYO_ESTADO]: 'Apoyo del estado',
  [ENTIDADES_AUDITORIA.SITUACION_HOGAR]: 'Situación del hogar',
  [ENTIDADES_AUDITORIA.PROBLEMATICA_SECTOR]: 'Problemática del sector',
  [ENTIDADES_AUDITORIA.PERFIL_OCUPACIONAL]: 'Perfil ocupacional',
  [ENTIDADES_AUDITORIA.ACEPTACION_POLITICA]: 'Aceptación de la política de datos',
  [ENTIDADES_AUDITORIA.FORMULARIO]: 'Datos del formulario',
  [ENTIDADES_AUDITORIA.PREGUNTA_FORMULARIO]: 'Pregunta del formulario',
  [ENTIDADES_AUDITORIA.CATALOGO]: 'Catálogo',
  [ENTIDADES_AUDITORIA.EXPORTACION]: 'Exportación',
};

const ENTIDAD_LABELS: Record<string, string> = {
  [ENTIDADES_AUDITORIA.USUARIO]: 'usuario',
  [ENTIDADES_AUDITORIA.APRENDIZ]: 'aprendiz',
  [ENTIDADES_AUDITORIA.FICHA]: 'ficha',
  [ENTIDADES_AUDITORIA.ROL_PERMISO]: 'permiso de rol',
  [ENTIDADES_AUDITORIA.CARACTERIZACION]: 'caracterización',
  [ENTIDADES_AUDITORIA.FORMACION]: 'información de formación',
  [ENTIDADES_AUDITORIA.LOCALIZACION]: 'ubicación',
  [ENTIDADES_AUDITORIA.CATALOGO]: 'catálogo',
  [ENTIDADES_AUDITORIA.ACEPTACION_POLITICA]: 'aceptación de política',
  [ENTIDADES_AUDITORIA.FORMULARIO]: 'formulario',
  [ENTIDADES_AUDITORIA.PREGUNTA_FORMULARIO]: 'pregunta de formulario',
};

const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrador',
  coordinacion: 'Coordinación',
  direccion_regional: 'Dirección Regional',
  calidad: 'Calidad',
  aprendiz: 'Aprendiz',
  lider_bienestar: 'Líder de Bienestar',
};

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function texto(valor: unknown): string | null {
  if (typeof valor !== 'string' && typeof valor !== 'number') return null;
  const resultado = String(valor).trim();
  return resultado === '' ? null : resultado;
}

function esUuid(valor: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(valor);
}

function nombreRegistro(datos: unknown): string | null {
  if (!esRegistro(datos)) return null;
  const candidatos = [
    datos.nombre,
    datos.nombreCompleto,
    datos.nombreUsuario,
    datos.usuario,
    datos.numeroFicha,
    datos.ficha,
    datos.radicado,
    datos.valor,
    datos.categoria,
  ];

  for (const candidato of candidatos) {
    const valor = texto(candidato);
    if (!valor || esUuid(valor)) continue;
    if (valor.startsWith('[REDACTADO]') || valor.startsWith('[ENMASCARADO]')) continue;
    return valor;
  }

  return null;
}

function documentoRegistro(datos: unknown, rol?: string | null): string | null {
  if (!esRegistro(datos)) return null;
  const numero = texto(datos.numeroDocumento ?? datos.numDoc ?? datos.documento);
  const tipo = texto(datos.tipoDocumento ?? datos.tipoDoc) ?? 'CC';
  if (!numero) return null;
  if (rol !== 'admin') {
    const enmascarado = enmascararHistorial('Aprendiz', { numeroDocumento: numero }, rol);
    const numeroMascarado = esRegistro(enmascarado) ? texto(enmascarado.numeroDocumento) : null;
    return `${tipo} ${numeroMascarado ?? '[ENMASCARADO]'}`;
  }
  return `${tipo} ${numero}`;
}

function numeroFicha(grupo: HistorialCambio[]): string | null {
  for (const registro of grupo) {
    const datos = registro.datosNuevos;
    if (esRegistro(datos)) {
      const ficha = texto(datos.numeroFicha ?? datos.ficha ?? datos.numeroFichaFormacion);
      if (ficha) return ficha;
    }
    const anteriores = registro.datosAnteriores;
    if (esRegistro(anteriores)) {
      const ficha = texto(anteriores.numeroFicha ?? anteriores.ficha);
      if (ficha) return ficha;
    }
  }
  return null;
}

function nombreActor(registro: HistorialCambio, usuarioNombre?: string | null): string {
  const directo = texto(usuarioNombre);
  if (directo && !esUuid(directo)) return directo;
  if (registro.usuarioRol) return ROLE_LABELS[registro.usuarioRol] ?? registro.usuarioRol;
  return 'Sistema';
}

function verboAccion(accion: string): string {
  if (accion === ACCIONES_AUDITORIA.CREAR) return 'registró';
  if (accion === ACCIONES_AUDITORIA.ACTUALIZAR) return 'modificó';
  if (accion === ACCIONES_AUDITORIA.ELIMINAR) return 'eliminó';
  if (accion === ACCIONES_AUDITORIA.RESTAURAR) return 'restauró';
  if (accion === ACCIONES_AUDITORIA.EXPORTAR) return 'exportó';
  return 'registró';
}

const CAMPOS_ACTUALIZACION_LABELS: Record<string, string> = {
  nombre: 'su nombre',
  nombreCompleto: 'su nombre',
  telefono: 'su teléfono',
  correo: 'su correo',
  correoPersonal: 'su correo de contacto',
  correoInstitucional: 'su correo institucional',
  contactoEmergenciaNombre: 'su contacto de emergencia',
  contactoEmergenciaTelefono: 'el teléfono de su contacto de emergencia',
  contactoEmergenciaParentescoId: 'el parentesco de su contacto de emergencia',
  fechaNacimiento: 'su fecha de nacimiento',
  direccion: 'su dirección',
  ciudadId: 'su ciudad',
  barrioId: 'su barrio',
  estratoId: 'su estrato',
  zonaId: 'su zona',
  tenenciaViviendaId: 'la tenencia de su vivienda',
  medioTransporteId: 'su medio de transporte',
  fecha: 'la fecha',
  numPersonasHogar: 'su hogar',
  numHijos: 'sus hijos',
};

function fraseCamposActualizados(campos: string[]): string {
  const etiquetas = [...new Set(campos)]
    .filter((c) => !['updatedAt', 'id', 'createdAt'].includes(c))
    .map((c) => CAMPOS_ACTUALIZACION_LABELS[c] ?? 'su información');
  if (etiquetas.length === 0) return 'su información';
  const unicas = [...new Set(etiquetas)];
  if (unicas.length === 1) return unicas[0];
  return `${unicas.slice(0, -1).join(', ')} y ${unicas[unicas.length - 1]}`;
}

function construirResumen(
  registroPrincipal: HistorialCambio,
  grupo: HistorialCambio[],
  usuarioNombre?: string | null,
  rol?: string | null,
): string {
  const actor = nombreActor(registroPrincipal, usuarioNombre);
  const entidad = ENTIDAD_LABELS[registroPrincipal.entidad] ?? registroPrincipal.entidad.toLowerCase();
  const verbo = verboAccion(registroPrincipal.accion);
  const datos = registroPrincipal.datosNuevos ?? registroPrincipal.datosAnteriores;
  const nombre = nombreRegistro(datos);
  const documento = documentoRegistro(datos, rol);
  const ficha = numeroFicha(grupo);

  if (registroPrincipal.accion === ACCIONES_AUDITORIA.CREAR) {
    const aprendices = grupo.filter((registro) => registro.entidad === ENTIDADES_AUDITORIA.APRENDIZ).length;
    if (registroPrincipal.entidad === ENTIDADES_AUDITORIA.APRENDIZ && aprendices > 1) {
      return `${actor} importó ${aprendices} aprendices en una sola operación`;
    }

    if (registroPrincipal.entidad === ENTIDADES_AUDITORIA.APRENDIZ) {
      const partes = [
        nombre ? `registró al aprendiz ${nombre}` : 'registró un aprendiz',
        documento ? `(${documento})` : null,
        ficha ? `en la ficha ${ficha}` : null,
      ].filter(Boolean).join(' ');
      return `${actor} ${partes}`;
    }
  }

  if (registroPrincipal.entidad === ENTIDADES_AUDITORIA.FICHA) {
    const numero = esRegistro(datos) ? texto(datos.numeroFicha) ?? '' : '';
    const programa = esRegistro(datos) ? texto(datos.programa) ?? texto(datos.programaNombre) : null;
    const base = `la ficha ${numero}${programa ? ` de ${programa}` : ''}`.trim();
    if (registroPrincipal.accion === ACCIONES_AUDITORIA.CREAR) return `${actor} creó ${base}`;
    if (registroPrincipal.accion === ACCIONES_AUDITORIA.ACTUALIZAR) return `${actor} actualizó ${base}`;
    if (registroPrincipal.accion === ACCIONES_AUDITORIA.ELIMINAR) return `${actor} desactivó ${base}`;
    if (registroPrincipal.accion === ACCIONES_AUDITORIA.RESTAURAR) return `${actor} activó ${base}`;
  }

  if (registroPrincipal.accion === ACCIONES_AUDITORIA.ACTUALIZAR) {
    const campos = [...new Set(grupo.flatMap((r) => r.camposModificados ?? []))];
    return `${actor} actualizó ${fraseCamposActualizados(campos)}`;
  }

  const articulo =
    registroPrincipal.entidad === ENTIDADES_AUDITORIA.APRENDIZ ? 'al ' : 'un ';
  return `${actor} ${verbo} ${articulo}${entidad}${nombre ? ` ${nombre}` : ''}`;
}

function elegirPrincipal(grupo: HistorialCambio[]): HistorialCambio {
  const ordenados = [...grupo].sort((a, b) => {
    const pa = (ENTIDADES_PRINCIPALES as readonly string[]).indexOf(a.entidad);
    const pb = (ENTIDADES_PRINCIPALES as readonly string[]).indexOf(b.entidad);
    return (pa === -1 ? 999 : pa) - (pb === -1 ? 999 : pb);
  });

  return ordenados[0] ?? grupo[0];
}

function accionPrincipal(grupo: HistorialCambio[]): string {
  const principal = elegirPrincipal(grupo);
  return principal.accion;
}

function claveGrupo(registro: HistorialCambio): string {
  return registro.requestId?.trim() || registro.id;
}

function presentarRegistro(
  registro: HistorialCambio,
  rol?: string | null,
): HistorialRegistroAgrupado {
  return {
    id: registro.id,
    createdAt: registro.createdAt.toISOString(),
    entidad: registro.entidad,
    entidadId: registro.entidadId,
    accion: registro.accion,
    datosAnteriores: enmascararHistorial(registro.entidad, registro.datosAnteriores, rol),
    datosNuevos: enmascararHistorial(registro.entidad, registro.datosNuevos, rol),
    camposModificados: registro.camposModificados ?? [],
    usuarioId: registro.usuarioId,
    usuarioRol: registro.usuarioRol,
    ip: registro.ip,
    userAgent: registro.userAgent,
    requestId: registro.requestId,
    restauradoDeId: registro.restauradoDeId,
    motivo: registro.motivo,
    nombreCotidiano: NOMBRES_COTIDIANOS[registro.entidad] ?? 'Información adicional',
  };
}

export function nombreCotidianoEntidad(entidad: string): string {
  return NOMBRES_COTIDIANOS[entidad] ?? 'Información adicional';
}

export function agruparHistorial(
  registros: HistorialCambio[],
  rol?: string | null,
  usuarioNombrePorId: Map<string, string> = new Map(),
): HistorialEventoAgrupado[] {
  const grupos = new Map<string, HistorialCambio[]>();

  for (const registro of registros) {
    const key = claveGrupo(registro);
    const lista = grupos.get(key) ?? [];
    lista.push(registro);
    grupos.set(key, lista);
  }

  return [...grupos.entries()].map(([key, grupo]) => {
    const ordenados = [...grupo].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    const principal = elegirPrincipal(ordenados);
    const campos = [...new Set(ordenados.flatMap((registro) => registro.camposModificados ?? []))].sort();
    const createdAt = ordenados.reduce((min, registro) => {
      return registro.createdAt.getTime() < min.getTime() ? registro.createdAt : min;
    }, ordenados[0].createdAt);
    const usuarioNombre = principal.usuarioId ? usuarioNombrePorId.get(principal.usuarioId) ?? null : null;
    const nombre = nombreRegistro(principal.datosNuevos ?? principal.datosAnteriores);
    const accion = accionPrincipal(ordenados);
    const deshacer = ordenados
      .filter((registro) => registro.entidad !== ENTIDADES_AUDITORIA.EXPORTACION)
      .map((registro) => nombreCotidianoEntidad(registro.entidad));
    const restauracion = {
      deshacer: [...new Set(deshacer)],
      registros: ordenados.length,
      requiereConfirmacion: true,
    };

    return {
      id: principal.id,
      createdAt: createdAt.toISOString(),
      entidad: principal.entidad,
      entidadId: principal.entidadId,
      accion,
      camposModificados: campos,
      usuarioId: principal.usuarioId,
      usuarioRol: principal.usuarioRol,
      usuarioNombre,
      restauradoDeId: principal.restauradoDeId,
      motivo: principal.motivo,
      requestId: key,
      nombreRegistro: nombre,
      resumen: construirResumen(principal, ordenados, usuarioNombre, rol),
      entidadPrincipal: principal.entidad,
      registros: ordenados.map((registro) => presentarRegistro(registro, rol)),
      restauracion,
    };
  }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function filtrarEventosAgrupados(
  eventos: HistorialEventoAgrupado[],
  dto: {
    entidad?: string;
    accion?: string;
    usuarioId?: string;
    desde?: string;
    hasta?: string;
    q?: string;
  },
): HistorialEventoAgrupado[] {
  return eventos.filter((evento) => {
    if (dto.entidad && evento.entidad !== dto.entidad) return false;
    if (dto.accion && evento.accion !== dto.accion) return false;
    if (dto.usuarioId && evento.usuarioId !== dto.usuarioId) return false;

    const createdAt = new Date(evento.createdAt).getTime();
    if (dto.desde && createdAt < new Date(dto.desde).getTime()) return false;
    if (dto.hasta && createdAt > new Date(dto.hasta).getTime()) return false;

    const q = dto.q?.trim().toLowerCase();
    if (q) {
      const campos = evento.registros.flatMap((registro) => {
        const nuevos = esRegistro(registro.datosNuevos) ? Object.values(registro.datosNuevos) : [];
        const anteriores = esRegistro(registro.datosAnteriores) ? Object.values(registro.datosAnteriores) : [];
        return [
          registro.entidad,
          registro.nombreCotidiano,
          registro.motivo,
          ...nuevos,
          ...anteriores,
        ];
      });
      const base = [
        evento.resumen,
        evento.nombreRegistro,
        evento.usuarioNombre,
        evento.usuarioRol,
        evento.motivo,
        evento.entidad,
        ...campos,
      ].filter((valor): valor is string => typeof valor === 'string');
      return base.some((valor) => valor.toLowerCase().includes(q));
    }

    return true;
  });
}
