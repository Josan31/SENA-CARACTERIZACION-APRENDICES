
"use client";

import {
  AlignLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Info,
  Search,
  TrendingUp,
  XCircle,
  Users,
  GraduationCap,
  Sparkles,
  Filter,
  RefreshCw,
  FileText,
  Clock,
} from "lucide-react";
<<<<<<< HEAD
import Link from "next/link";
import Image from "next/image";
import { useState, useEffect, useMemo } from "react";
import PanelResultadosCaracterizacion from "@/components/admin/PanelResultadosCaracterizacion";

interface FichaOption {
  id: string;
  numeroFicha: string;
  programa: string;
  totalAprendices: number;
}

interface AprendizResultItem {
  id: string;
  documento: string;
  tipoDocumento: string;
  nombreCompleto: string;
  correo: string;
  telefono: string;
  ficha: string;
  programa: string;
  jornada: string;
  estadoCaracterizacion: string;
  radicado: string;
  createdAt: string;
}

=======

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BackButton } from "@/components/admin/BackButton";

/* ─────────────────────────────────────────────────────────
   Data
───────────────────────────────────────────────────────── */

const RESULTS = [
  { id: 472851, title: "Técnico en Desarrollo de Software",            icon: Code2      },
  { id: 951360, title: "Tecnólogo en Gestión Empresarial",             icon: Settings   },
  { id: 180394, title: "Técnico en Mantenimiento de Equipos Biomédicos",icon: Wrench    },
  { id: 647219, title: "Técnico en Análisis y Desarrollo de S.I.",     icon: TrendingUp },
  { id: 395617, title: "Técnico en Cocina Nacional e Internacional",   icon: ChefHat   },
  { id: 518032, title: "Tecnólogo en Producción Multimedia",           icon: Film       },
  { id: 837956, title: "Técnico en Contabilidad y Finanzas",           icon: DollarSign },
] as const;

const SUMMARY = {
  total:    7,
  approved: 6,
  ongoing:  1,
};

/* ─────────────────────────────────────────────────────────
   Sub-components
───────────────────────────────────────────────────────── */

function ResultRow({
  id,
  title,
  icon: Icon,
}: {
  id: number;
  title: string;
  icon: React.ElementType;
}) {

  // Inicializa el sistema de navegación de Next.js.
  const router = useRouter();

  return (
    <article className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm transition-shadow hover:shadow-md">

      {/* Icon badge */}
      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#e8f8f0] to-[#c8eedd]">
        <span
          className="absolute left-0 top-0 h-4 w-4 bg-gradient-to-br from-sena-green to-sena-green-dark"
          style={{ clipPath: "polygon(0 0, 100% 0, 0 100%)" }}
          aria-hidden="true"
        />

        <Icon
          size={20}
          className="relative text-sena-green-dark"
          strokeWidth={2}
        />
      </div>

      {/* Text */}
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-bold text-sena-navy truncate">
          {title}
        </h3>

        <p className="text-xs font-medium text-gray-400 mt-0.5">
          Identificación: {id}
        </p>
      </div>

      {/* Detail CTA */}
      <button
        type="button"
        onClick={() => router.push("/admin/resultados/resultados-0.1")}
        className="flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-sena-green to-sena-green-dark px-4 py-2 text-xs font-bold text-white shadow-sm transition-opacity hover:opacity-90"
      >
        <span>Ver Detalle</span>

        <ArrowRight
          size={13}
          strokeWidth={2.5}
          aria-hidden="true"
        />
      </button>

    </article>
  );
}


/* ─────────────────────────────────────────────────────────
   Page
───────────────────────────────────────────────────────── */
>>>>>>> d8baf918ee5528c49d35382274cd95b5c08d970d
export default function ResultadosPage() {
  const [query, setQuery] = useState("");
  const [selectedFicha, setSelectedFicha] = useState("todas");
  const [fichas, setFichas] = useState<FichaOption[]>([]);
  const [aprendices, setAprendices] = useState<AprendizResultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalAprendices: 0,
    totalCompletas: 0,
    totalEnCurso: 0,
    totalFichas: 0,
  });

  // Cargar aprendices y fichas desde Supabase
  const cargarDatos = async () => {
    setLoading(true);
    try {
      // 1. Obtener fichas
      const resFichas = await fetch("/api/admin/fichas");
      if (resFichas.ok) {
        const jsonFichas = await resFichas.json();
        if (jsonFichas.success && jsonFichas.fichas) {
          setFichas(jsonFichas.fichas);
        }
      }

      // 2. Obtener aprendices
      const fichaQuery = selectedFicha !== "todas" ? `&ficha=${encodeURIComponent(selectedFicha)}` : "";
      const searchQuery = query.trim() ? `&search=${encodeURIComponent(query.trim())}` : "";
      const resAp = await fetch(`/api/admin/aprendices?limit=100${fichaQuery}${searchQuery}`);
      if (resAp.ok) {
        const jsonAp = await resAp.json();
        if (jsonAp.success) {
          setAprendices(jsonAp.aprendices || []);
          if (jsonAp.stats) {
            setStats({
              totalAprendices: jsonAp.stats.totalAprendices || 0,
              totalCompletas: jsonAp.stats.totalCompletas || 0,
              totalEnCurso: jsonAp.stats.totalEnCurso || 0,
              totalFichas: jsonAp.stats.totalFichas || 0,
            });
          }
        }
      }
    } catch (err) {
      console.error("Error al cargar aprendices y resultados:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, [selectedFicha]);

  // Filtrado reactivo en memoria para búsqueda instantánea
  const filteredAprendices = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return aprendices;
    return aprendices.filter(
      (a) =>
        a.nombreCompleto.toLowerCase().includes(q) ||
        a.documento.includes(q) ||
        a.ficha.includes(q) ||
        a.programa.toLowerCase().includes(q)
    );
  }, [aprendices, query]);

  return (
    <>
      <div className="flex flex-1 gap-6 p-4 sm:p-6 lg:p-8 flex-col max-w-[1600px] mx-auto w-full">
        {/* ── Page Header con Icono Oficial SENA ── */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <Image
              src="/sena-logo-reporte.png"
              alt="Logo SENA"
              width={42}
              height={42}
              className="object-contain"
            />
            <div>
              <h1 className="text-2xl font-black text-sena-navy tracking-tight flex items-center gap-2">
                <span>Administración de Resultados</span>
                <span className="text-xs font-bold text-emerald-800 bg-emerald-100/70 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  SENA Oficial
                </span>
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm font-medium text-gray-500">
                Selecciona un aprendiz para consultar sus resultados, formularios diligenciados y generar reportes.
              </p>
            </div>
          </div>

<<<<<<< HEAD
          <button
            type="button"
            onClick={cargarDatos}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-xs transition-all cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            <span>Actualizar</span>
          </button>
=======
      <div className="flex flex-1 gap-6 p-8 flex-col">
        {/* ── Page Header ── */}
        <div className="flex items-center gap-4">
          <BackButton href="/admin" label="Volver al panel principal" />
          <div>
            <h1 className="text-2xl font-black text-sena-navy tracking-tight">
              Administración de Resultados
            </h1>
            <p className="mt-1 text-sm font-medium text-gray-500">
              Consulta y gestiona los resultados de tus programas y fichas de formación.
            </p>
          </div>
>>>>>>> d8baf918ee5528c49d35382274cd95b5c08d970d
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* ── Left: Filtros + Lista de Aprendices con Resultados ── */}
          <section aria-label="Lista de aprendices y resultados" className="flex flex-1 flex-col gap-4 min-w-0">
            {/* Barra de Filtros y Búsqueda */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-white p-3 rounded-2xl border border-gray-200 shadow-xs">
              {/* Search bar */}
              <div className="flex items-center gap-2 flex-1 px-3 py-1.5 rounded-xl border border-gray-200 bg-slate-50/70 focus-within:border-sena-green focus-within:bg-white focus-within:ring-2 focus-within:ring-sena-green/20 transition-all">
                <Search size={16} className="shrink-0 text-gray-400" />
                <input
                  type="search"
                  placeholder="Buscar por nombre, cédula o ficha..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="flex-1 bg-transparent text-xs sm:text-sm font-medium text-sena-black placeholder:text-gray-400 outline-none"
                  aria-label="Buscar aprendiz"
                />
              </div>

              {/* Selector de Ficha */}
              <div className="flex items-center gap-2 shrink-0">
                <Filter size={15} className="text-slate-400 hidden sm:block" />
                <select
                  value={selectedFicha}
                  onChange={(e) => setSelectedFicha(e.target.value)}
                  className="w-full sm:w-auto text-xs font-bold text-sena-navy bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sena-green cursor-pointer"
                >
                  <option value="todas">Todas las fichas ({fichas.length})</option>
                  {fichas.map((f) => (
                    <option key={f.id} value={f.numeroFicha}>
                      Ficha {f.numeroFicha} ({f.totalAprendices} aprendices)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Section label con conteo */}
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm sm:text-base font-bold text-sena-navy">
                <AlignLeft size={18} className="text-sena-green" strokeWidth={2.5} />
                <span>Aprendices Registrados ({filteredAprendices.length})</span>
              </h2>
              {selectedFicha !== "todas" && (
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
                  Filtrando por Ficha: {selectedFicha}
                </span>
              )}
            </div>

            {/* Listado de Aprendices */}
            <div className="flex flex-col gap-3">
              {loading ? (
                <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-slate-200/80">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-sena-green border-t-transparent mb-3" />
                  <p className="text-xs font-bold text-slate-600">Cargando aprendices de Supabase...</p>
                </div>
              ) : filteredAprendices.length > 0 ? (
                filteredAprendices.map((ap) => {
                  const isCompleta = ap.estadoCaracterizacion === "completa";
                  return (
                    <article
                      key={ap.id}
                      className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-xs border border-slate-200/90 transition-all hover:shadow-md hover:border-emerald-300 group"
                    >
                      {/* Avatar e Información Principal */}
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#e8f8f0] to-[#c8eedd] text-sena-green-dark">
                          <Users size={20} strokeWidth={2.2} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm font-bold text-sena-navy group-hover:text-sena-green-dark transition-colors truncate">
                              {ap.nombreCompleto}
                            </h3>
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                isCompleta
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-amber-50 text-amber-700 border border-amber-200"
                              }`}
                            >
                              {isCompleta ? <CheckCircle2 size={10} /> : <Clock size={10} />}
                              <span>{isCompleta ? "Completa" : "En curso"}</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mt-1 flex-wrap">
                            <span className="font-bold text-slate-700">
                              {ap.tipoDocumento} {ap.documento}
                            </span>
                            <span>•</span>
                            <span className="text-emerald-800 font-bold bg-emerald-50/80 px-2 py-0.5 rounded-md text-[11px]">
                              Ficha {ap.ficha}
                            </span>
                            <span>•</span>
                            <span className="truncate max-w-[220px] text-slate-600">
                              {ap.programa}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Botón Ver Detalle */}
                      <Link
                        href={`/admin/resultados/${ap.id}`}
                        className="w-full sm:w-auto flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-sena-green to-sena-green-dark px-4 py-2 text-xs font-bold text-white shadow-xs transition-all hover:scale-105 active:scale-95 cursor-pointer"
                      >
                        <span>Ver Detalle y Reportes</span>
                        <ArrowRight size={13} strokeWidth={2.5} aria-hidden="true" />
                      </Link>
                    </article>
                  );
                })
              ) : (
                <div className="text-center py-12 px-4 bg-white rounded-2xl border border-slate-200">
                  <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                    <Users size={24} />
                  </div>
                  <h3 className="text-sm font-bold text-slate-700">
                    {query ? `No se encontraron aprendices para "${query}"` : "No hay aprendices registrados todavía"}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    {query
                      ? "Intenta buscar con otro término, número de documento o cambia la ficha seleccionada."
                      : "Carga la ficha de formación con el archivo Excel en la sección 'Cargar Aprendices' para ver sus resultados aquí."}
                  </p>
                  {!query && (
                    <Link
                      href="/admin/aprendices"
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-sena-green hover:bg-sena-green-dark text-white px-4 py-2 text-xs font-bold shadow-xs transition-all"
                    >
                      <span>Ir a Cargar Aprendices en Excel</span>
                      <ArrowRight size={13} />
                    </Link>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* ── Right: Resumen y Estadísticas ── */}
          <aside className="w-full lg:w-80 shrink-0 flex flex-col gap-5">
            {/* Ilustración institucional */}
            <div className="relative h-44 w-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#e8f8f0] to-[#c8eedd] shadow-xs">
              <div
                className="absolute inset-0 pointer-events-none opacity-40 mix-blend-multiply z-0"
                aria-hidden="true"
              >
                <Image
                  src="/login-images/bg-noise-login.png"
                  alt=""
                  fill
                  className="object-cover"
                />
              </div>
              <Image
                src="/admin-images/administración-de-resultados.png"
                alt="Ilustración administración de resultados"
                fill
                className="relative z-10 object-contain object-center p-4 drop-shadow-md"
                sizes="320px"
              />
            </div>

            {/* Tarjeta de Resumen con Métricas Reales */}
            <div className="rounded-2xl bg-white p-5 shadow-xs border border-slate-200 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-sena-green to-sena-green-dark text-white text-base font-extrabold leading-none">
                  +
                </span>
                <h2 className="text-base font-extrabold text-sena-navy">
                  Métricas de Aprendices
                </h2>
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-sena-light p-3">
                <Info size={14} className="mt-0.5 shrink-0 text-sena-navy/60" strokeWidth={2} />
                <p className="text-xs font-medium text-sena-navy/70 leading-relaxed">
                  Sincronizado en tiempo real con Supabase PostgreSQL.
                </p>
              </div>

              {/* Stats */}
              <div className="flex flex-col gap-2">
                <SummaryRow
                  icon={<Users size={15} strokeWidth={2} />}
                  label="Total Aprendices"
                  value={stats.totalAprendices}
                  color="text-sena-navy"
                />
                <SummaryRow
                  icon={<GraduationCap size={15} strokeWidth={2} />}
                  label="Fichas de Formación"
                  value={stats.totalFichas || fichas.length}
                  color="text-emerald-700"
                />
                <SummaryRow
                  icon={<CheckCircle2 size={15} strokeWidth={2} />}
                  label="Caracterización Completa"
                  value={stats.totalCompletas}
                  color="text-sena-green"
                />
                <SummaryRow
                  icon={<Clock size={15} strokeWidth={2} />}
                  label="En Curso / Pendientes"
                  value={stats.totalEnCurso}
                  color="text-amber-600"
                />
              </div>

              {/* Enlace rápido a Cargar Aprendices */}
              <Link
                href="/admin/aprendices"
                className="flex items-center justify-between rounded-xl border border-gray-100 bg-sena-light px-4 py-3 transition-colors hover:border-sena-green/30 hover:bg-[#e8f8f0]"
              >
                <div className="flex items-start gap-2 text-left">
                  <FileText size={14} className="mt-0.5 text-sena-navy/60 shrink-0" strokeWidth={2} />
                  <div>
                    <p className="text-xs font-bold text-sena-navy">Cargar Aprendices</p>
                    <p className="text-[11px] font-medium text-gray-400 leading-snug mt-0.5">
                      Importa o actualiza fichas desde archivos Excel.
                    </p>
                  </div>
                </div>
                <ChevronRight size={14} className="shrink-0 text-gray-400" />
              </Link>
            </div>
          </aside>
        </div>

        {/* ── Sección Inferior: Panel de Diagnóstico Multidimensional Reutilizado ── */}
        <section className="mt-4 pt-6 border-t border-slate-200/80">
          <PanelResultadosCaracterizacion />
        </section>
      </div>
    </>
  );
}

function SummaryRow({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5">
      <div className={`flex items-center gap-2 ${color}`}>
        {icon}
        <span className="text-xs font-semibold text-slate-700">{label}</span>
      </div>
      <span className={`text-sm font-extrabold ${color}`}>{value}</span>
    </div>
  );
}
