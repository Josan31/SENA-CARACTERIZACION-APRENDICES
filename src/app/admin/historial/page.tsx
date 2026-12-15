"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  Filter,
  History,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  User,
  X,
} from "lucide-react";
import * as XLSX from "xlsx";
import { apiClient, downloadFile } from "@/lib/api-client";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { rolLabel } from "@/lib/roles";
import {
  canAccessHistorial,
  canExportHistorial,
  canRestoreHistorial,
  canSeeHistorialTecnicos,
} from "@/lib/historialPermisos";
import { safeErrorMessage } from "@/lib/error-messages";
import {
  formatColombiaDateTime,
  formatFieldLabel,
  formatFieldValue,
  isInternalField,
  isPasswordField,
} from "@/lib/historialEtiquetas";

type Accion = "CREAR" | "ACTUALIZAR" | "ELIMINAR" | "RESTAURAR" | "EXPORTAR";
type RangoFecha = "todos" | "hoy" | "7" | "30" | "personalizado";

interface HistorialRegistro {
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

interface HistorialItem {
  id: string;
  createdAt: string;
  entidad: string;
  entidadId: string;
  accion: Accion;
  camposModificados: string[];
  usuarioId: string | null;
  usuarioRol: string | null;
  usuarioNombre?: string | null;
  nombreRegistro?: string | null;
  restauradoDeId: string | null;
  motivo: string | null;
  requestId?: string | null;
  resumen?: string;
  entidadPrincipal?: string;
  registros?: HistorialRegistro[];
  restauracion?: {
    deshacer: string[];
    registros: number;
    requiereConfirmacion: boolean;
  };
}

interface HistorialDetalle extends HistorialItem {
  registros: HistorialRegistro[];
}

interface Paginacion {
  page: number;
  limit: number;
  total: number;
  totalPaginas: number;
}

interface ListaHistorialResponse {
  datos: HistorialItem[];
  paginacion: Paginacion;
}

interface RestaurarResponse {
  success: boolean;
  historialId: string;
  entidad: string;
  entidadId: string;
}

interface Filtros {
  entidad: string;
  accion: string;
  q: string;
  desde: string;
  hasta: string;
}

interface CambioDetalle {
  campo: string;
  antes: unknown;
  despues: unknown;
}

const FILTROS_INICIALES: Filtros = {
  entidad: "",
  accion: "",
  q: "",
  desde: "",
  hasta: "",
};

const ACCIONES: Accion[] = [
  "CREAR",
  "ACTUALIZAR",
  "ELIMINAR",
  "RESTAURAR",
  "EXPORTAR",
];

const ACCION_LABELS: Record<Accion, string> = {
  CREAR: "Creado",
  ACTUALIZAR: "Modificado",
  ELIMINAR: "Eliminado",
  RESTAURAR: "Restaurado",
  EXPORTAR: "Exportado",
};

const ACCION_ESTILOS: Record<Accion, string> = {
  CREAR: "border-emerald-200 bg-emerald-50 text-emerald-700",
  ACTUALIZAR: "border-blue-200 bg-blue-50 text-blue-700",
  ELIMINAR: "border-red-200 bg-red-50 text-red-700",
  RESTAURAR: "border-violet-200 bg-violet-50 text-violet-700",
  EXPORTAR: "border-slate-200 bg-slate-50 text-slate-700",
};

const ENTIDADES = [
  "Usuario",
  "RolPermiso",
  "Aprendiz",
  "Caracterizacion",
  "Ficha",
  "Catalogo",
  "Localizacion",
  "ServicioPublico",
  "Formacion",
  "Salud",
  "SaludSexualReproductiva",
  "ParentescoHogar",
  "Covid19",
  "SituacionEconomica",
  "PoblacionReconocida",
  "ApoyoEstado",
  "SituacionHogar",
  "ProblematicaSector",
  "PerfilOcupacional",
  "AceptacionPolitica",
  "Formulario",
  "PreguntaFormulario",
  "Exportacion",
];

const ENTIDAD_LABELS: Record<string, string> = {
  Usuario: "Usuario",
  RolPermiso: "Permiso de rol",
  Aprendiz: "Aprendiz",
  Caracterizacion: "Caracterización",
  Ficha: "Ficha",
  Catalogo: "Catálogo",
  Localizacion: "Localización",
  ServicioPublico: "Servicio público",
  Formacion: "Formación",
  Salud: "Salud",
  SaludSexualReproductiva: "Salud sexual y reproductiva",
  ParentescoHogar: "Parentesco del hogar",
  Covid19: "Salud COVID-19",
  SituacionEconomica: "Situación económica",
  PoblacionReconocida: "Población reconocida",
  ApoyoEstado: "Apoyo del estado",
  SituacionHogar: "Situación del hogar",
  ProblematicaSector: "Problemática del sector",
  PerfilOcupacional: "Perfil ocupacional",
  AceptacionPolitica: "Aceptación de política",
  Formulario: "Formulario",
  PreguntaFormulario: "Pregunta de formulario",
  Exportacion: "Exportación",
};

const ACCIONES_RESTAURABLES = new Set<Accion>([
  "CREAR",
  "ACTUALIZAR",
  "ELIMINAR",
  "RESTAURAR",
]);

const COLOMBIA_TIMEZONE = "America/Bogota";
const COLOMBIA_OFFSET = "-05:00";

function mensajeError(error: unknown): string {
  return safeErrorMessage(error);
}

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function accionLabel(accion: string): string {
  return ACCION_LABELS[accion as Accion] ?? formatFieldLabel(accion);
}

function entidadLabel(entidad: string): string {
  return ENTIDAD_LABELS[entidad] ?? formatFieldLabel(entidad);
}

function articuloEntidad(entidad: string): string {
  const label = entidadLabel(entidad);
  if (entidad === "Usuario") return "un usuario";
  if (entidad === "Aprendiz") return "un aprendiz";
  if (entidad === "Ficha") return "una ficha";
  if (entidad === "Caracterizacion") return "una caracterización";
  if (entidad === "RolPermiso") return "un permiso de rol";
  if (entidad === "Catalogo") return "un catálogo";
  return `un registro de ${label.toLowerCase()}`;
}

function esUuid(valor: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    valor,
  );
}

function nombreRegistro(registro?: Record<string, unknown> | null): string | null {
  if (!registro) return null;
  const candidatos = [
    registro.nombre,
    registro.nombreCompleto,
    registro.nombreUsuario,
    registro.usuario,
    registro.aprendiz,
    registro.correo,
    registro.correoPersonal,
    registro.correoInstitucional,
    registro.numeroFicha,
    registro.ficha,
    registro.numeroDocumento,
    registro.radicado,
    registro.valor,
    registro.categoria,
  ];

  for (const candidato of candidatos) {
    if (typeof candidato !== "string" && typeof candidato !== "number") continue;
    const texto = String(candidato).trim();
    if (texto === "" || esUuid(texto)) continue;
    if (texto.startsWith("[REDACTADO]") || texto.startsWith("[ENMASCARADO]")) continue;
    return texto;
  }

  return null;
}

function nombreActor(item: HistorialItem): string {
  const directo = item.usuarioNombre?.trim();
  if (directo && !esUuid(directo)) return directo;
  if (item.usuarioRol) return rolLabel(item.usuarioRol);
  return "Sistema";
}

function eventPhrase(
  item: HistorialItem,
  registro?: Record<string, unknown> | null,
): string {
  if (item.resumen) return item.resumen;
  const actor = nombreActor(item);
  const entidad = entidadLabel(item.entidad);
  const articulo = articuloEntidad(item.entidad);
  const nombre =
    item.nombreRegistro?.trim() ||
    nombreRegistro(registro);

  if (item.accion === "CREAR") {
    return `${actor} creó ${articulo}${nombre ? ` ${nombre}` : ""}`;
  }

  if (item.accion === "ELIMINAR") {
    return `${actor} eliminó ${articulo}${nombre ? ` ${nombre}` : ""}`;
  }

  if (item.accion === "RESTAURAR") {
    return `${actor} restauró ${articulo}${nombre ? ` ${nombre}` : ""}`;
  }

  if (item.accion === "EXPORTAR") {
    return `${actor} exportó información de ${entidad.toLowerCase()}`;
  }

  const campos = (item.camposModificados ?? [])
    .filter((campo) => !isInternalField(campo))
    .map((campo) => formatFieldLabel(campo));

  if (campos.length === 1) {
    return `${actor} cambió ${campos[0].toLowerCase()} de ${articulo}`;
  }

  if (campos.length > 1) {
    return `${actor} modificó ${articulo}`;
  }

  return `${actor} modificó ${articulo}`;
}

function obtenerCambios(
  anteriores: unknown,
  nuevos: unknown,
): CambioDetalle[] {
  const antes = esRegistro(anteriores) ? anteriores : {};
  const despues = esRegistro(nuevos) ? nuevos : {};
  const campos = Array.from(new Set([...Object.keys(antes), ...Object.keys(despues)]))
    .filter((campo) => !isInternalField(campo))
    .sort((a, b) => a.localeCompare(b, "es"));

  return campos
    .map((campo) => ({
      campo,
      antes: antes[campo],
      despues: despues[campo],
    }))
    .filter((cambio) => JSON.stringify(cambio.antes) !== JSON.stringify(cambio.despues));
}

function registroVisible(registro: unknown): [string, string][] {
  if (!esRegistro(registro)) return [];
  return Object.entries(registro)
    .filter(([campo]) => !isInternalField(campo))
    .sort(([a], [b]) => a.localeCompare(b, "es"))
    .map(([campo, valor]) => [formatFieldLabel(campo), formatFieldValue(campo, valor)]);
}

function jsonAmigable(valor: unknown): unknown {
  if (valor === null || valor === undefined) return "—";
  if (typeof valor === "boolean") return valor ? "Sí" : "No";
  if (typeof valor === "number" || typeof valor === "string") return valor;
  if (Array.isArray(valor)) return valor.map((item) => jsonAmigable(item));
  if (esRegistro(valor)) {
    return Object.fromEntries(
      Object.entries(valor).map(([campo, contenido]) => [
        formatFieldLabel(campo),
        isPasswordField(campo) ? "Protegida" : jsonAmigable(contenido),
      ]),
    );
  }
  return String(valor);
}

function parseMaybeJson(valor: unknown): unknown {
  if (typeof valor !== "string") return valor;
  const texto = valor.trim();
  if (texto === "") return "";
  if (texto.startsWith("{") || texto.startsWith("[")) {
    try {
      return JSON.parse(texto);
    } catch {
      return valor;
    }
  }
  return valor;
}

function textoJsonAmigable(valor: unknown): string {
  const parsed = parseMaybeJson(valor);
  if (parsed === null || parsed === undefined || parsed === "") return "—";
  try {
    return JSON.stringify(jsonAmigable(parsed), null, 2);
  } catch {
    return String(parsed);
  }
}

function aIso(valor: string): string | null {
  if (!valor) return null;
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return null;
  return fecha.toISOString();
}

function ymdColombia(fecha = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: COLOMBIA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(fecha);
}

function addDays(ymd: string, days: number): string {
  const [year, month, day] = ymd.split("-").map(Number);
  const date = new Date(year, month - 1, day + days);
  return ymdColombia(date);
}

function startOfColombiaDay(ymd: string): string {
  return `${ymd}T00:00:00.000${COLOMBIA_OFFSET}`;
}

function endOfColombiaDay(ymd: string): string {
  return `${ymd}T23:59:59.999${COLOMBIA_OFFSET}`;
}

function rangoFechas(
  rango: RangoFecha,
  filtros: Filtros,
): { desde?: string; hasta?: string } {
  if (rango === "todos") return {};

  if (rango === "personalizado") {
    const desde = aIso(filtros.desde);
    const hasta = aIso(filtros.hasta);
    return { ...(desde ? { desde } : {}), ...(hasta ? { hasta } : {}) };
  }

  const hoy = ymdColombia();
  const dias = rango === "hoy" ? 0 : rango === "7" ? 6 : 29;
  const inicio = addDays(hoy, -dias);
  return {
    desde: startOfColombiaDay(inicio),
    hasta: endOfColombiaDay(hoy),
  };
}

function construirParams(
  filtros: Filtros,
  rango: RangoFecha,
  page?: number,
  limit?: number,
): URLSearchParams {
  const params = new URLSearchParams();
  if (page !== undefined) params.set("page", String(page));
  if (limit !== undefined) params.set("limit", String(limit));
  if (filtros.entidad) params.set("entidad", filtros.entidad);
  if (filtros.accion) params.set("accion", filtros.accion);
  if (filtros.q.trim()) params.set("q", filtros.q.trim());

  const { desde, hasta } = rangoFechas(rango, filtros);
  if (desde) params.set("desde", desde);
  if (hasta) params.set("hasta", hasta);

  return params;
}

function contarFiltrosActivos(filtros: Filtros, rango: RangoFecha): number {
  const base = [filtros.entidad, filtros.accion, filtros.q].filter(
    (valor) => valor.trim() !== "",
  ).length;
  const fecha =
    rango !== "todos" &&
    (rango !== "personalizado" || filtros.desde.trim() !== "" || filtros.hasta.trim() !== "")
      ? 1
      : 0;
  return base + fecha;
}

function AccionIcon({ accion, className = "h-3.5 w-3.5" }: { accion: Accion; className?: string }) {
  if (accion === "CREAR") return <Plus className={className} />;
  if (accion === "ACTUALIZAR") return <Pencil className={className} />;
  if (accion === "ELIMINAR") return <Trash2 className={className} />;
  if (accion === "RESTAURAR") return <RotateCcw className={className} />;
  return <Download className={className} />;
}

function registroParaEvento(item: HistorialDetalle): Record<string, unknown> | null {
  const registros = item.registros ?? [];
  if (registros.length === 0) return null;
  const preferido = item.accion === "ELIMINAR"
    ? registros.find((registro) => esRegistro(registro.datosAnteriores))
    : registros.find((registro) => esRegistro(registro.datosNuevos));
  const datos = preferido?.accion === "ELIMINAR" || item.accion === "ELIMINAR"
    ? preferido?.datosAnteriores
    : preferido?.datosNuevos;
  return esRegistro(datos) ? datos : null;
}

export default function HistorialPage() {
  const router = useRouter();
  const user = useCurrentUser();
  const [filtros, setFiltros] = useState<Filtros>({ ...FILTROS_INICIALES });
  const [consulta, setConsulta] = useState<Filtros>({ ...FILTROS_INICIALES });
  const [rangoFecha, setRangoFecha] = useState<RangoFecha>("todos");
  const [rangoConsulta, setRangoConsulta] = useState<RangoFecha>("todos");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<HistorialItem[]>([]);
  const [paginacion, setPaginacion] = useState<Paginacion | null>(null);
  const [cargando, setCargando] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [recarga, setRecarga] = useState(0);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [detalle, setDetalle] = useState<HistorialDetalle | null>(null);
  const [detalleId, setDetalleId] = useState<string | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [restaurando, setRestaurando] = useState(false);

  const puedeAcceder = !!user && canAccessHistorial(user.rol);
  const puedeExportar = !!user && canExportHistorial(user.rol);
  const puedeRestaurar = !!user && canRestoreHistorial(user.rol);
  const puedeVerTecnicos = !!user && canSeeHistorialTecnicos(user.rol);

  const filtrosActivos = useMemo(
    () => contarFiltrosActivos(consulta, rangoConsulta),
    [consulta, rangoConsulta],
  );

  const cambiosDetalle = useMemo(
    () => (detalle
      ? (detalle.registros ?? []).flatMap((registro) => obtenerCambios(registro.datosAnteriores, registro.datosNuevos))
      : []),
    [detalle],
  );

  const rangoInicio = paginacion && paginacion.total > 0 ? (page - 1) * paginacion.limit + 1 : 0;
  const rangoFin = paginacion ? Math.min(page * paginacion.limit, paginacion.total) : 0;

  useEffect(() => {
    if (user && !puedeAcceder) {
      router.replace("/admin");
    }
  }, [user, puedeAcceder, router]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 6000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (!puedeAcceder) return;

    let activo = true;
    const controller = new AbortController();

    async function cargar() {
      setCargando(true);
      setError("");

      try {
        const params = construirParams(consulta, rangoConsulta, page, 20);
        const data = await apiClient.get<ListaHistorialResponse>(
          `/historial?${params.toString()}`,
          { signal: controller.signal },
        );

        if (!activo) return;
        setItems(data.datos ?? []);
        setPaginacion(data.paginacion ?? null);
      } catch (err) {
        if (!activo || controller.signal.aborted) return;
        setError(mensajeError(err));
      } finally {
        if (activo) setCargando(false);
      }
    }

    cargar();

    return () => {
      activo = false;
      controller.abort();
    };
  }, [consulta, rangoConsulta, page, puedeAcceder, recarga]);

  function actualizarFiltro<K extends keyof Filtros>(campo: K, valor: Filtros[K]) {
    setFiltros((actual) => ({ ...actual, [campo]: valor }));
  }

  function seleccionarRango(rango: RangoFecha) {
    setRangoFecha(rango);
    if (rango === "personalizado") return;
    setPage(1);
    setConsulta({ ...filtros });
    setRangoConsulta(rango);
  }

  function aplicarFiltros(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setConsulta({ ...filtros });
    setRangoConsulta(rangoFecha);
  }

  function limpiarFiltros() {
    setFiltros({ ...FILTROS_INICIALES });
    setPage(1);
    setConsulta({ ...FILTROS_INICIALES });
    setRangoFecha("todos");
    setRangoConsulta("todos");
  }

  async function abrirDetalle(id: string) {
    setDetalleId(id);
    setDetalle(null);
    setMotivo("");
    setCargandoDetalle(true);
    setError("");

    try {
      const data = await apiClient.get<HistorialDetalle>(`/historial/${id}`);
      setDetalle(data);
    } catch (err) {
      setError(mensajeError(err));
      setDetalleId(null);
    } finally {
      setCargandoDetalle(false);
    }
  }

  function cerrarDetalle() {
    setDetalleId(null);
    setDetalle(null);
    setMotivo("");
  }

  async function exportar() {
    if (!puedeExportar) return;
    setExportando(true);
    setError("");

    try {
      const params = construirParams(consulta, rangoConsulta);
      const query = params.toString();
      const { blob } = await downloadFile(`/historial/exportar${query ? `?${query}` : ""}`);

      const entrada = await blob.arrayBuffer();
      const workbook = XLSX.read(entrada, { type: "array" });
      const sheetName = workbook.SheetNames[0];
      const source = sheetName ? workbook.Sheets[sheetName] : undefined;
      const filas = source
        ? XLSX.utils.sheet_to_json<Record<string, unknown>>(source, { defval: "" })
        : [];

      const salida = filas.map((fila) => {
        const accion = String(fila["Acción"] ?? fila["accion"] ?? "").trim();
        const entidad = String(fila["Entidad"] ?? fila["entidad"] ?? "").trim();
        const camposRaw = String(fila["Campos modificados"] ?? fila["campos"] ?? "");
        const campos = camposRaw
          .split(",")
          .map((campo) => campo.trim())
          .filter((campo) => campo !== "" && !isInternalField(campo))
          .map((campo) => formatFieldLabel(campo));
        const rol = String(fila["Rol usuario"] ?? fila["usuarioRol"] ?? "").trim();
        const actor = String(fila["Usuario"] ?? fila["usuarioNombre"] ?? "").trim() || (rol ? rolLabel(rol) : "Sistema");
        const fecha = fila["Fecha"] ?? fila["fecha"] ?? "";

        return {
          Fecha: fecha ? formatColombiaDateTime(fecha) : "—",
          Evento: `${actor} ${accionLabel(accion).toLowerCase()} ${articuloEntidad(entidad)}`.trim(),
          Entidad: entidadLabel(entidad),
          Acción: accionLabel(accion),
          "Campos modificados": campos.length > 0 ? campos.join(", ") : "Registro nuevo",
          Usuario: actor,
          Rol: rol ? rolLabel(rol) : "Sistema",
          Motivo: fila["Motivo"] ?? fila["motivo"] ?? "—",
          "Datos anteriores": textoJsonAmigable(fila["Datos anteriores"] ?? fila["anteriores"] ?? ""),
          "Datos nuevos": textoJsonAmigable(fila["Datos nuevos"] ?? fila["nuevos"] ?? ""),
        };
      });

      const out = XLSX.utils.book_new();
      const sheet = XLSX.utils.json_to_sheet(salida);
      XLSX.utils.book_append_sheet(out, sheet, "Historial de cambios");
      const buffer = XLSX.write(out, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
      const url = URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = "historial_cambios.xlsx";
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      URL.revokeObjectURL(url);

      setFeedback({ type: "success", message: "La exportación se generó." });
      setRecarga((valor) => valor + 1);
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setExportando(false);
    }
  }

  async function restaurar() {
    if (!detalle || !puedeRestaurar) return;

    if (motivo.trim().length < 10) {
      setError("El motivo de la restauración debe tener al menos 10 caracteres.");
      return;
    }

    setRestaurando(true);
    setError("");

    try {
      await apiClient.post<RestaurarResponse>(
        `/historial/${detalle.id}/restaurar`,
        { motivo: motivo.trim() },
      );

      setFeedback({ type: "success", message: "Restauración aplicada." });
      cerrarDetalle();
      setRecarga((valor) => valor + 1);
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setRestaurando(false);
    }
  }

  if (!user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-sena-green" />
      </div>
    );
  }

  if (!puedeAcceder) return null;

  const registroEvento = detalle ? registroParaEvento(detalle) : null;
  const registrosGuardados = detalle?.registros ?? [];
  const mostrarCambios =
    !!detalle &&
    (detalle.accion === "ACTUALIZAR" || detalle.accion === "RESTAURAR") &&
    cambiosDetalle.length > 0;
  const jsonTecnico = detalle
    ? registrosGuardados.map((registro) => ({
        registro: registro.nombreCotidiano,
        anteriores: registro.datosAnteriores,
        nuevos: registro.datosNuevos,
      }))
    : null;

  return (
    <div className="flex-1 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <header className="relative overflow-hidden rounded-3xl border border-white/60 bg-gradient-to-br from-white via-[#f7fcfa] to-[#e8f8f0] p-5 shadow-sm sm:p-6">
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sena-green/10 text-sena-green">
                <History className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-sena-navy sm:text-2xl">
                  Historial de cambios
                </h1>
                <p className="mt-1 max-w-2xl text-sm text-slate-500">
                  Consulta lo que pasó, cuándo pasó y quién lo hizo.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRecarga((valor) => valor + 1)}
                disabled={cargando}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-sena-green/40 hover:text-sena-green disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${cargando ? "animate-spin" : ""}`} />
                Actualizar
              </button>
              {puedeExportar && (
                <button
                  type="button"
                  onClick={exportar}
                  disabled={exportando}
                  className="inline-flex items-center gap-2 rounded-xl bg-sena-navy px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-sena-navy/90 disabled:opacity-50"
                >
                  {exportando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                  Exportar Excel
                </button>
              )}
            </div>
          </div>
        </header>

        {feedback && (
          <div
            className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            )}
            <p className="flex-1">{feedback.message}</p>
            <button type="button" onClick={() => setFeedback(null)} className="rounded-lg p-1 hover:bg-black/5" aria-label="Cerrar mensaje">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="flex-1">{error}</p>
            <button type="button" onClick={() => setError("")} className="rounded-lg p-1 hover:bg-black/5" aria-label="Cerrar mensaje">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <form onSubmit={aplicarFiltros} className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
          <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sena-green/10 text-sena-green">
                <SlidersHorizontal className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-sena-navy">Filtros de búsqueda</h2>
                <p className="text-[11px] text-slate-500">
                  {filtrosActivos > 0 ? `${filtrosActivos} filtro aplicado` : "Sin filtros aplicados"}
                </p>
              </div>
            </div>
            <button type="button" onClick={limpiarFiltros} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50">
              <X className="h-3.5 w-3.5" />
              Limpiar
            </button>
          </div>

          <div className="grid gap-3 p-5 md:grid-cols-2 xl:grid-cols-4">
            <label className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">Entidad</span>
              <select
                value={filtros.entidad}
                onChange={(event) => actualizarFiltro("entidad", event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-sena-green focus:bg-white"
              >
                <option value="">Todas</option>
                {ENTIDADES.map((entidad) => (
                  <option key={entidad} value={entidad}>{entidadLabel(entidad)}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">Acción</span>
              <select
                value={filtros.accion}
                onChange={(event) => actualizarFiltro("accion", event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-sena-green focus:bg-white"
              >
                <option value="">Todas</option>
                {ACCIONES.map((accion) => (
                  <option key={accion} value={accion}>{accionLabel(accion)}</option>
                ))}
              </select>
            </label>

            <label className="block xl:col-span-2">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Buscar por nombre, documento o correo
              </span>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 transition focus-within:border-sena-green focus-within:bg-white">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  value={filtros.q}
                  onChange={(event) => actualizarFiltro("q", event.target.value)}
                  placeholder="Nombre, documento o correo"
                  className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
                />
              </div>
            </label>

            <div className="md:col-span-2 xl:col-span-4 space-y-3">
              <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-500">Fechas</span>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "hoy", label: "Hoy" },
                  { id: "7", label: "Últimos 7 días" },
                  { id: "30", label: "Últimos 30 días" },
                  { id: "personalizado", label: "Personalizado" },
                ].map((opcion) => (
                  <button
                    key={opcion.id}
                    type="button"
                    onClick={() => seleccionarRango(opcion.id as RangoFecha)}
                    className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                      rangoFecha === opcion.id
                        ? "bg-sena-navy text-white"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {opcion.label}
                  </button>
                ))}
              </div>

              {rangoFecha === "personalizado" && (
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">Desde</span>
                    <input
                      type="datetime-local"
                      value={filtros.desde}
                      onChange={(event) => actualizarFiltro("desde", event.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-sena-green focus:bg-white"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">Hasta</span>
                    <input
                      type="datetime-local"
                      value={filtros.hasta}
                      onChange={(event) => actualizarFiltro("hasta", event.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-sena-green focus:bg-white"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-4">
            <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
              <Filter className="h-3.5 w-3.5" />
              Los filtros se aplican al listado y a la exportación.
            </p>
            <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-sena-navy px-4 py-2.5 text-xs font-bold text-white transition hover:bg-sena-navy/90">
              <Search className="h-4 w-4" />
              Aplicar filtros
            </button>
          </div>
        </form>

        <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-sena-navy">Eventos</h2>
              <p className="text-xs text-slate-500">
                {paginacion ? (paginacion.total === 1 ? "1 evento encontrado" : `${paginacion.total} eventos encontrados`) : "Consultando eventos..."}
              </p>
            </div>
            {cargando && (
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Cargando
              </span>
            )}
          </div>

          <div className="hidden md:block">
            <div className="max-h-[640px] overflow-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="sticky top-0 z-10 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-extrabold">Fecha</th>
                    <th className="px-5 py-3 font-extrabold">Evento</th>
                    <th className="px-5 py-3 font-extrabold">Acción</th>
                    <th className="px-5 py-3 text-right font-extrabold">Detalle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cargando && items.length === 0 &&
                    Array.from({ length: 5 }).map((_, indice) => (
                      <tr key={`cargando-${indice}`} className="animate-pulse">
                        <td className="px-5 py-4"><div className="h-3 w-28 rounded bg-slate-100" /></td>
                        <td className="px-5 py-4"><div className="h-3 w-64 rounded bg-slate-100" /></td>
                        <td className="px-5 py-4"><div className="h-6 w-24 rounded-full bg-slate-100" /></td>
                        <td className="px-5 py-4 text-right"><div className="ml-auto h-8 w-16 rounded-xl bg-slate-100" /></td>
                      </tr>
                    ))}

                  {!cargando && items.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-16">
                        <div className="flex flex-col items-center justify-center text-center">
                          <p className="text-sm font-bold text-slate-600">No hay eventos para los filtros seleccionados.</p>
                          <button type="button" onClick={limpiarFiltros} className="mt-4 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50">
                            Limpiar filtros
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}

                  {items.map((item) => (
                    <tr key={item.id} className="transition hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs font-bold text-slate-700">
                        {formatColombiaDateTime(item.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-sm font-semibold text-sena-navy">{eventPhrase(item)}</p>
                        {item.accion === "CREAR" && (
                          <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">Registro nuevo</p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-extrabold ${ACCION_ESTILOS[item.accion]}`}>
                          <AccionIcon accion={item.accion} />
                          {accionLabel(item.accion)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => abrirDetalle(item.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600 transition hover:border-sena-green/40 hover:text-sena-green"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Ver
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="md:hidden">
            {!cargando && items.length === 0 && (
              <div className="px-6 py-14 text-center">
                <p className="text-sm font-bold text-slate-600">No hay eventos para los filtros seleccionados.</p>
                <button type="button" onClick={limpiarFiltros} className="mt-4 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">
                  Limpiar filtros
                </button>
              </div>
            )}

            <div className="space-y-3 p-4">
              {items.map((item) => (
                <article key={item.id} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-sena-navy">{eventPhrase(item)}</p>
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-400">
                        <Clock className="h-3 w-3" />
                        {formatColombiaDateTime(item.createdAt)}
                      </p>
                      {item.accion === "CREAR" && (
                        <p className="mt-1 text-[11px] font-semibold text-emerald-700">Registro nuevo</p>
                      )}
                    </div>
                    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-extrabold ${ACCION_ESTILOS[item.accion]}`}>
                      <AccionIcon accion={item.accion} />
                      {accionLabel(item.accion)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => abrirDetalle(item.id)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Ver detalle
                  </button>
                </article>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              {paginacion ? `Mostrando ${rangoInicio}–${rangoFin} de ${paginacion.total}` : "Sin eventos"}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((valor) => Math.max(1, valor - 1))}
                disabled={page <= 1 || cargando}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Anterior
              </button>
              <span className="rounded-xl bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600">
                {paginacion?.page ?? page} / {paginacion?.totalPaginas ?? 1}
              </span>
              <button
                type="button"
                onClick={() => setPage((valor) => Math.min(paginacion?.totalPaginas ?? valor, valor + 1))}
                disabled={cargando || !paginacion || page >= paginacion.totalPaginas}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
              >
                Siguiente
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {detalleId && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Detalle del evento">
          <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
            <div className="sticky top-0 z-20 border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:px-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-extrabold text-sena-navy">Detalle del evento</h2>
                    {detalle && (
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-extrabold ${ACCION_ESTILOS[detalle.accion]}`}>
                        <AccionIcon accion={detalle.accion} />
                        {accionLabel(detalle.accion)}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {detalle ? `${entidadLabel(detalle.entidad)} · ${formatColombiaDateTime(detalle.createdAt)}` : "Cargando información del evento..."}
                  </p>
                </div>
                <button type="button" onClick={cerrarDetalle} className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100" aria-label="Cerrar detalle">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              {cargandoDetalle && (
                <div className="flex items-center justify-center gap-2 py-12 text-sm font-semibold text-slate-500">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Cargando detalle...
                </div>
              )}

              {!cargandoDetalle && detalle && (
                <>
                  <section className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                    <p className="text-sm font-semibold text-sena-navy">{eventPhrase(detalle, registroEvento)}</p>
                    <p className="mt-2 inline-flex items-center gap-2 text-xs text-slate-500">
                      <User className="h-3.5 w-3.5" />
                      {nombreActor(detalle)} · {formatColombiaDateTime(detalle.createdAt)}
                    </p>
                  </section>

                  {registrosGuardados.length > 0 && (
                    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                      <h3 className="text-sm font-extrabold text-sena-navy">Qué se guardó</h3>
                      {registrosGuardados.map((registro) => {
                        const datos = registroVisible(
                          registro.datosNuevos ?? registro.datosAnteriores,
                        );
                        return (
                          <details key={registro.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                            <summary className="cursor-pointer text-sm font-bold text-sena-navy">
                              {registro.nombreCotidiano}
                            </summary>
                            {datos.length === 0 ? (
                              <p className="mt-2 text-sm text-slate-500">Registro nuevo</p>
                            ) : (
                              <dl className="mt-3 divide-y divide-slate-100">
                                {datos.map(([label, value]) => (
                                  <div key={label} className="grid gap-1 py-2 text-sm sm:grid-cols-[minmax(140px,0.8fr)_minmax(0,1.2fr)] sm:gap-4">
                                    <dt className="font-semibold text-slate-500">{label}</dt>
                                    <dd className="min-w-0 break-words text-sena-navy">{value}</dd>
                                  </div>
                                ))}
                              </dl>
                            )}
                          </details>
                        );
                      })}
                    </section>
                  )}

                  {mostrarCambios && (
                    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                      <div className="border-b border-slate-100 p-4">
                        <h3 className="text-sm font-extrabold text-sena-navy">Qué cambió</h3>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[620px] text-left text-xs">
                          <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
                            <tr>
                              <th className="px-4 py-3 font-extrabold">Campo</th>
                              <th className="px-4 py-3 font-extrabold">Antes</th>
                              <th className="px-4 py-3 font-extrabold">Después</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {cambiosDetalle.map((cambio) => (
                              <tr key={cambio.campo}>
                                <td className="px-4 py-3 align-top font-semibold text-slate-600">{formatFieldLabel(cambio.campo)}</td>
                                <td className="px-4 py-3 align-top break-all text-red-700">{formatFieldValue(cambio.campo, cambio.antes)}</td>
                                <td className="px-4 py-3 align-top break-all text-emerald-700">{formatFieldValue(cambio.campo, cambio.despues)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}

                  {detalle.motivo && (
                    <section className="rounded-2xl border border-slate-100 p-4">
                      <h3 className="text-sm font-extrabold text-sena-navy">Motivo</h3>
                      <p className="mt-1 text-sm text-slate-700">{detalle.motivo}</p>
                    </section>
                  )}

                  {puedeRestaurar && ACCIONES_RESTAURABLES.has(detalle.accion) && (
                    <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-start gap-3">
                        <RotateCcw className="mt-0.5 h-5 w-5 shrink-0 text-sena-navy" />
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-extrabold text-sena-navy">Restaurar</h3>
                          <p className="mt-1 text-xs text-slate-600">
                            {detalle.restauracion?.deshacer.length
                              ? `Se deshará todo este evento: ${detalle.restauracion.deshacer.join(", ")}.`
                              : "Se deshará todo lo guardado en este evento."}
                          </p>
                          <p className="mt-1 text-xs text-slate-600">Deja un motivo claro. La restauración genera un solo evento.</p>
                          <textarea
                            value={motivo}
                            onChange={(event) => setMotivo(event.target.value)}
                            rows={3}
                            maxLength={500}
                            placeholder="Escribe el motivo de la restauración"
                            className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-sena-navy"
                          />
                          <div className="mt-3 flex items-center justify-between gap-3">
                            <span className="text-[11px] font-semibold text-slate-500">{motivo.trim().length}/500</span>
                            <button
                              type="button"
                              onClick={restaurar}
                              disabled={restaurando}
                              className="inline-flex items-center gap-2 rounded-xl bg-sena-navy px-4 py-2.5 text-xs font-bold text-white transition hover:bg-sena-navy/90 disabled:opacity-50"
                            >
                              {restaurando ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
                              Restaurar
                            </button>
                          </div>
                        </div>
                      </div>
                    </section>
                  )}

                  {puedeVerTecnicos && (
                    <details className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <summary className="cursor-pointer text-sm font-extrabold text-sena-navy">
                        Detalles técnicos (solo administradores)
                      </summary>
                      <div className="mt-4 space-y-3">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl border border-slate-100 bg-white p-3">
                            <p className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">ID del registro</p>
                            <p className="mt-1 break-all text-xs text-sena-navy">{detalle.entidadId}</p>
                          </div>
                          <div className="rounded-xl border border-slate-100 bg-white p-3">
                            <p className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">ID de petición</p>
                            <p className="mt-1 break-all text-xs text-sena-navy">{detalle.requestId ?? "No registrado"}</p>
                          </div>
                          <div className="rounded-xl border border-slate-100 bg-white p-3">
                            <p className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">IP</p>
                            <p className="mt-1 break-all text-xs text-sena-navy">{detalle.registros[0]?.ip ?? "No registrado"}</p>
                          </div>
                          <div className="rounded-xl border border-slate-100 bg-white p-3">
                            <p className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">Navegador</p>
                            <p className="mt-1 break-all text-xs text-sena-navy">{detalle.registros[0]?.userAgent ?? "No registrado"}</p>
                          </div>
                        </div>
                        <div className="rounded-xl border border-slate-100 bg-white p-3">
                          <p className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">Datos completos</p>
                          <pre className="mt-2 max-h-80 overflow-auto rounded-lg bg-slate-950 p-3 text-[11px] leading-relaxed text-emerald-100">
                            {jsonTecnico ? textoJsonAmigable(jsonTecnico) : "—"}
                          </pre>
                        </div>
                      </div>
                    </details>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
