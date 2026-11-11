"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Users,
  Upload,
  UserPlus,
  Zap,
  Download,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileSpreadsheet,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Database,
  GraduationCap,
  Sparkles,
  ArrowUpDown,
  BookOpen,
} from "lucide-react";

interface FichaInfo {
  id: string;
  numeroFicha: string;
  programa: string;
  jornada: string;
  modalidad: string;
  nivelFormacion: string;
  instructorResponsable: string;
  totalAprendices: number;
}

interface AprendizItem {
  id: string;
  documento: string;
  tipoDocumento: string;
  tipoDocumentoCompleto: string;
  nombreCompleto: string;
  correo: string;
  correoInstitucional?: string;
  telefono: string;
  sexo: string;
  ficha: string;
  programa: string;
  jornada: string;
  instructor: string;
  estadoCaracterizacion: string;
  radicado: string | null;
  fechaCreacion: string;
}

interface StatsInfo {
  totalAprendices: number;
  totalCompletas: number;
  totalEnCurso: number;
  totalFichas: number;
}

export default function CargaAprendicesPage() {
  // Estado de navegación por pestañas de acción
  const [activeTab, setActiveTab] = useState<"masiva" | "generador" | "individual">("masiva");

  // Datos principales desde la base de datos
  const [fichas, setFichas] = useState<FichaInfo[]>([]);
  const [aprendices, setAprendices] = useState<AprendizItem[]>([]);
  const [stats, setStats] = useState<StatsInfo>({
    totalAprendices: 0,
    totalCompletas: 0,
    totalEnCurso: 0,
    totalFichas: 0,
  });

  // Filtros y paginación
  const [search, setSearch] = useState("");
  const [selectedFichaFilter, setSelectedFichaFilter] = useState("todas");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Mensaje de notificación
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  // ── ESTADOS PARA TAB 1: CARGA MASIVA CSV ──
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvPreview, setCsvPreview] = useState<any[]>([]);
  const [csvTargetFicha, setCsvTargetFicha] = useState<string>("");

  // ── ESTADOS PARA TAB 2: GENERADOR RÁPIDO ──
  const [genFicha, setGenFicha] = useState<string>("");
  const [genCount, setGenCount] = useState<number>(20);

  // ── ESTADOS PARA TAB 3: REGISTRO INDIVIDUAL ──
  const [singleForm, setSingleForm] = useState({
    documento: "",
    tipoDoc: "CC",
    nombre: "",
    correo: "",
    telefono: "",
    ficha: "",
    sexo: "Hombre",
    fechaNacimiento: "2004-01-01",
  });

  // Cargar fichas disponibles
  async function loadFichas() {
    try {
      const res = await fetch("/api/admin/fichas");
      const data = await res.json();
      if (data.success && data.fichas) {
        setFichas(data.fichas);
        if (data.fichas.length > 0) {
          if (!csvTargetFicha) setCsvTargetFicha(data.fichas[0].numeroFicha);
          if (!genFicha) setGenFicha(data.fichas[0].numeroFicha);
          if (!singleForm.ficha) {
            setSingleForm((prev) => ({ ...prev, ficha: data.fichas[0].numeroFicha }));
          }
        }
      }
    } catch (err) {
      console.error("Error al cargar fichas:", err);
    }
  }

  // Cargar aprendices desde Supabase
  async function loadAprendices(currentPage = page, searchVal = search, fichaVal = selectedFichaFilter) {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        limit: "12",
        search: searchVal,
        ficha: fichaVal,
      });
      const res = await fetch(`/api/admin/aprendices?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setAprendices(data.aprendices || []);
        if (data.pagination) {
          setTotalPages(data.pagination.totalPages || 1);
        }
        if (data.stats) {
          setStats(data.stats);
        }
      }
    } catch (err) {
      console.error("Error al consultar aprendices:", err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadFichas();
    loadAprendices(1, "", "todas");
  }, []);

  // Manejo de búsqueda con rebote
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      loadAprendices(1, search, selectedFichaFilter);
    }, 350);
    return () => clearTimeout(timer);
  }, [search, selectedFichaFilter]);

  // Cambiar página
  function handlePageChange(newPage: number) {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
      loadAprendices(newPage, search, selectedFichaFilter);
    }
  }

  // ─────────────────────────────────────────────────────────
  // Descargar plantilla CSV de ejemplo
  // ─────────────────────────────────────────────────────────
  function handleDownloadTemplate() {
    const defaultFicha = fichas[0]?.numeroFicha || "2807891";
    const header = "documento,tipo_documento,nombre_completo,correo,telefono,ficha,sexo,fecha_nacimiento\n";
    const rows = [
      `1001234001,CC,Carlos Alberto Restrepo Gomez,carlos.restrepo@misena.edu.co,3124567890,${defaultFicha},Hombre,2003-05-14`,
      `1001234002,TI,Mariana Andrea Perez Castro,mariana.perez@misena.edu.co,3159876543,${defaultFicha},Mujer,2005-09-22`,
      `1001234003,CC,Juan David Martinez Lopez,juan.martinez@misena.edu.co,3101112233,${defaultFicha},Hombre,2002-11-30`,
      `1001234004,CC,Valentina Sofia Rojas Ortiz,valentina.rojas@misena.edu.co,3183334455,${defaultFicha},Mujer,2004-03-08`,
    ].join("\n");

    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "plantilla_aprendices_sena.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // ─────────────────────────────────────────────────────────
  // Manejo de archivo CSV subido
  // ─────────────────────────────────────────────────────────
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) return;

      const lines = content.split(/\r?\n/).filter((line) => line.trim().length > 0);
      if (lines.length <= 1) {
        setFeedback({ type: "error", message: "El archivo CSV está vacío o solo contiene encabezados." });
        return;
      }

      const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
      const parsedRows: any[] = [];

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(",").map((v) => v.trim());
        if (values.length < 2) continue;

        const row: any = {};
        headers.forEach((h, idx) => {
          row[h] = values[idx] || "";
        });

        parsedRows.push({
          documento: row.documento || row.numero_documento || values[0],
          tipoDoc: row.tipo_documento || row.tipodoc || "CC",
          nombre: row.nombre_completo || row.nombre || values[2] || "Aprendiz",
          correo: row.correo || row.email || "",
          telefono: row.telefono || "",
          ficha: row.ficha || csvTargetFicha || fichas[0]?.numeroFicha || "",
          sexo: row.sexo || row.genero || "Hombre",
          fechaNacimiento: row.fecha_nacimiento || "2004-01-01",
        });
      }

      setCsvPreview(parsedRows);
      setFeedback({
        type: "info",
        message: `Se detectaron ${parsedRows.length} registros listos para subir a Supabase.`,
      });
    };
    reader.readAsText(file);
  }

  // Enviar archivo CSV masivo a Supabase
  async function handleBulkSubmit() {
    if (csvPreview.length === 0) {
      setFeedback({ type: "error", message: "Primero selecciona un archivo CSV con aprendices." });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/aprendices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "bulk",
          aprendices: csvPreview,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setFeedback({
          type: "success",
          message: data.message || `Se cargaron ${data.procesados} aprendices con éxito en Supabase.`,
        });
        setCsvFile(null);
        setCsvPreview([]);
        loadAprendices(1, search, selectedFichaFilter);
      } else {
        setFeedback({ type: "error", message: data.error || "Ocurrió un error al procesar el archivo." });
      }
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Error al conectar con el servidor." });
    } finally {
      setIsSubmitting(false);
    }
  }

  // ─────────────────────────────────────────────────────────
  // Generador Rápido por Ficha
  // ─────────────────────────────────────────────────────────
  async function handleGenerateSubmit() {
    if (!genFicha) {
      setFeedback({ type: "error", message: "Selecciona una ficha para generar aprendices." });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/aprendices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "generate",
          fichaNumero: genFicha,
          count: genCount,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setFeedback({
          type: "success",
          message: data.message || `Se crearon ${genCount} aprendices en Supabase exitosamente.`,
        });
        loadAprendices(1, search, selectedFichaFilter);
      } else {
        setFeedback({ type: "error", message: data.error || "Error al generar aprendices." });
      }
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Error de red al generar registros." });
    } finally {
      setIsSubmitting(false);
    }
  }

  // ─────────────────────────────────────────────────────────
  // Registro Individual
  // ─────────────────────────────────────────────────────────
  async function handleSingleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!singleForm.documento || !singleForm.nombre) {
      setFeedback({ type: "error", message: "El número de documento y el nombre son obligatorios." });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/aprendices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "single",
          aprendiz: singleForm,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setFeedback({
          type: "success",
          message: data.message || "Aprendiz registrado exitosamente en Supabase.",
        });
        // Reset form
        setSingleForm((prev) => ({
          ...prev,
          documento: "",
          nombre: "",
          correo: "",
          telefono: "",
        }));
        loadAprendices(1, search, selectedFichaFilter);
      } else {
        setFeedback({ type: "error", message: data.error || "Error al registrar el aprendiz." });
      }
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Error al conectar con la base de datos." });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex-1 bg-[#edf5f7] p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
      {/* ── Banner Superior Institucional ── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-sena-green via-[#007a3d] to-sena-green-dark p-6 sm:p-8 text-white shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-md">
              <Database className="h-3.5 w-3.5 text-sena-yellow" />
              <span>Base de Datos Oficial en Supabase</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Carga y Gestión Masiva de Aprendices
            </h1>
            <p className="text-sm sm:text-base text-white/90 max-w-2xl leading-relaxed">
              Carga y matricula decenas de aprendices a través de archivos CSV, crea registros manuales o genera lotes de prueba vinculados a fichas reales y programas del SENA.
            </p>
          </div>

          {/* Botones de acción rápida */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-2 rounded-2xl bg-white/10 hover:bg-white/20 px-4 py-2.5 text-sm font-bold text-white transition-all backdrop-blur-md border border-white/20 hover:scale-105 active:scale-95 shadow-sm"
            >
              <Download className="h-4 w-4 text-sena-yellow" />
              <span>Descargar Plantilla CSV</span>
            </button>
            <button
              onClick={() => loadAprendices(page, search, selectedFichaFilter)}
              className="inline-flex items-center gap-2 rounded-2xl bg-white text-sena-green-dark hover:bg-slate-50 px-4 py-2.5 text-sm font-bold transition-all shadow-md hover:scale-105 active:scale-95"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
              <span>Sincronizar</span>
            </button>
          </div>
        </div>

        {/* Patrón decorativo de fondo */}
        <div className="absolute -right-12 -bottom-12 w-64 h-64 rounded-full bg-white/5 pointer-events-none blur-2xl" />
      </div>

      {/* ── Métricas en Vivo de Supabase ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Aprendices</p>
            <h3 className="text-2xl font-black text-sena-navy mt-1">{stats.totalAprendices}</h3>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">En Supabase PostgreSQL</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-sena-green flex items-center justify-center shrink-0">
            <Users className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Fichas Activas</p>
            <h3 className="text-2xl font-black text-sena-navy mt-1">{fichas.length || stats.totalFichas}</h3>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">Programas matriculados</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <GraduationCap className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Formularios Completos</p>
            <h3 className="text-2xl font-black text-sena-navy mt-1">{stats.totalCompletas}</h3>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Con radicado asignado</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-sena-green flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">En Diligenciamiento</p>
            <h3 className="text-2xl font-black text-sena-navy mt-1">{stats.totalEnCurso}</h3>
            <p className="text-[11px] text-amber-600 font-semibold mt-0.5">En curso / borrador</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* ── Feedback Banner ── */}
      {feedback && (
        <div
          className={`rounded-2xl p-4 flex items-center gap-3 shadow-sm transition-all ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : feedback.type === "error"
              ? "bg-red-50 text-red-800 border border-red-200"
              : "bg-blue-50 text-blue-800 border border-blue-200"
          }`}
        >
          {feedback.type === "success" && <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />}
          {feedback.type === "error" && <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />}
          {feedback.type === "info" && <Sparkles className="h-5 w-5 text-blue-600 shrink-0" />}
          <p className="text-sm font-medium flex-1">{feedback.message}</p>
          <button
            onClick={() => setFeedback(null)}
            className="text-xs font-bold uppercase tracking-wider px-2 py-1 rounded-lg hover:bg-black/5"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* ── Panel de Métodos de Carga ── */}
      <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100">
        {/* Pestañas */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-4">
          <button
            onClick={() => setActiveTab("masiva")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
              activeTab === "masiva"
                ? "bg-sena-green text-white shadow-md shadow-sena-green/20"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Upload className="h-4 w-4" />
            <span>Carga Masiva (Archivo CSV)</span>
          </button>

          <button
            onClick={() => setActiveTab("generador")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
              activeTab === "generador"
                ? "bg-sena-green text-white shadow-md shadow-sena-green/20"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Zap className="h-4 w-4 text-sena-yellow" />
            <span>Generador Rápido por Ficha</span>
          </button>

          <button
            onClick={() => setActiveTab("individual")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
              activeTab === "individual"
                ? "bg-sena-green text-white shadow-md shadow-sena-green/20"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <UserPlus className="h-4 w-4" />
            <span>Registro Individual</span>
          </button>
        </div>

        {/* ── Contenido Pestaña 1: Carga Masiva CSV ── */}
        {activeTab === "masiva" && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
              {/* Dropzone CSV */}
              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Selecciona o arrastra el archivo CSV de aprendices
                </label>
                <div className="relative border-2 border-dashed border-slate-200 hover:border-sena-green rounded-2xl p-6 text-center bg-slate-50/50 hover:bg-emerald-50/30 transition-all flex flex-col items-center justify-center cursor-pointer">
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="h-14 w-14 rounded-full bg-emerald-100 text-sena-green flex items-center justify-center mb-3">
                    <FileSpreadsheet className="h-7 w-7" />
                  </div>
                  <h4 className="text-sm font-bold text-sena-navy">
                    {csvFile ? csvFile.name : "Haz clic para examinar o arrastra tu archivo CSV aquí"}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm">
                    {csvFile
                      ? `${(csvFile.size / 1024).toFixed(1)} KB - Listo para procesar`
                      : "Formato admitido: CSV delimitado por comas. Incluye documento, nombre, correo, ficha y teléfono."}
                  </p>
                </div>
              </div>

              {/* Parámetros de asignación */}
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 space-y-4">
                <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Ficha por Defecto
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Si alguna fila del archivo CSV no tiene la columna de ficha especificada, se asociará a esta:
                </p>
                <select
                  value={csvTargetFicha}
                  onChange={(e) => setCsvTargetFicha(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-sena-navy outline-none focus:border-sena-green focus:ring-2 focus:ring-sena-green/20"
                >
                  {fichas.map((f) => (
                    <option key={f.id} value={f.numeroFicha}>
                      Ficha {f.numeroFicha} — {f.programa}
                    </option>
                  ))}
                </select>

                <div className="pt-2">
                  <button
                    onClick={handleBulkSubmit}
                    disabled={isSubmitting || csvPreview.length === 0}
                    className={`w-full py-3 px-4 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all shadow-md ${
                      csvPreview.length > 0 && !isSubmitting
                        ? "bg-sena-green hover:bg-sena-green-dark hover:scale-[1.02] active:scale-[0.98]"
                        : "bg-slate-300 cursor-not-allowed"
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>Cargando en Supabase...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4" />
                        <span>Subir {csvPreview.length} Aprendices a Supabase</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Vista previa de los datos a cargar */}
            {csvPreview.length > 0 && (
              <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-sm">
                <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Vista previa de datos ({csvPreview.length} registros detectados)
                  </span>
                  <span className="text-xs font-semibold text-emerald-600">
                    Mostrando primeros 5 registros
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100/70 text-slate-600 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-4">Documento</th>
                        <th className="py-2.5 px-4">Nombre Completo</th>
                        <th className="py-2.5 px-4">Correo</th>
                        <th className="py-2.5 px-4">Ficha</th>
                        <th className="py-2.5 px-4">Teléfono</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {csvPreview.slice(0, 5).map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-mono font-medium">
                            <span className="text-slate-400 mr-1">{row.tipoDoc}</span>
                            {row.documento}
                          </td>
                          <td className="py-2.5 px-4 font-bold text-sena-navy">{row.nombre}</td>
                          <td className="py-2.5 px-4">{row.correo}</td>
                          <td className="py-2.5 px-4 font-semibold text-sena-green">{row.ficha}</td>
                          <td className="py-2.5 px-4">{row.telefono}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Contenido Pestaña 2: Generador Rápido por Ficha ── */}
        {activeTab === "generador" && (
          <div className="mt-6 max-w-3xl space-y-6">
            <div className="rounded-2xl bg-amber-50/60 border border-amber-200/80 p-4 flex items-start gap-3">
              <Zap className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 leading-relaxed">
                <p className="font-bold">Generación instantánea de decenas de aprendices de prueba</p>
                <p className="mt-0.5">
                  Esta herramienta genera automáticamente registros realistas de aprendices colombianos (con nombres completos, cédula/tarjeta, correos institucionales `@misena.edu.co` y teléfonos) y los matricula de inmediato en la ficha seleccionada en Supabase.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Seleccionar Ficha y Programa
                </label>
                <select
                  value={genFicha}
                  onChange={(e) => setGenFicha(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-sena-navy outline-none focus:border-sena-green focus:ring-2 focus:ring-sena-green/20"
                >
                  {fichas.map((f) => (
                    <option key={f.id} value={f.numeroFicha}>
                      {f.numeroFicha} — {f.programa} ({f.totalAprendices} actuales)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Cantidad de Aprendices a Generar
                </label>
                <div className="flex items-center gap-2">
                  {[10, 20, 30, 50].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setGenCount(num)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all border ${
                        genCount === num
                          ? "bg-sena-green text-white border-sena-green shadow-sm"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      +{num}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={handleGenerateSubmit}
              disabled={isSubmitting || !genFicha}
              className="py-3 px-6 rounded-xl font-bold text-sm text-white bg-sena-green hover:bg-sena-green-dark shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 disabled:bg-slate-300 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Generando {genCount} aprendices en Supabase...</span>
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4 text-sena-yellow" />
                  <span>Generar y Cargar {genCount} Aprendices en Supabase</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* ── Contenido Pestaña 3: Registro Individual ── */}
        {activeTab === "individual" && (
          <form onSubmit={handleSingleSubmit} className="mt-6 space-y-4 max-w-4xl">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Tipo de Documento
                </label>
                <select
                  value={singleForm.tipoDoc}
                  onChange={(e) => setSingleForm({ ...singleForm, tipoDoc: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-sena-green"
                >
                  <option value="CC">Cédula de Ciudadanía (CC)</option>
                  <option value="TI">Tarjeta de Identidad (TI)</option>
                  <option value="CE">Cédula de Extranjería (CE)</option>
                  <option value="PPT">Permiso Protección Temporal (PPT)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Número de Documento *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: 1098765432"
                  value={singleForm.documento}
                  onChange={(e) => setSingleForm({ ...singleForm, documento: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-sena-green"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Laura Sofía Gómez"
                  value={singleForm.nombre}
                  onChange={(e) => setSingleForm({ ...singleForm, nombre: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-sena-green"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Ficha de Formación
                </label>
                <select
                  value={singleForm.ficha}
                  onChange={(e) => setSingleForm({ ...singleForm, ficha: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-sena-green"
                >
                  {fichas.map((f) => (
                    <option key={f.id} value={f.numeroFicha}>
                      {f.numeroFicha} — {f.programa}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Correo Electrónico
                </label>
                <input
                  type="email"
                  placeholder="ejemplo@misena.edu.co"
                  value={singleForm.correo}
                  onChange={(e) => setSingleForm({ ...singleForm, correo: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-sena-green"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Teléfono / Celular
                </label>
                <input
                  type="tel"
                  placeholder="Ej: 3101234567"
                  value={singleForm.telefono}
                  onChange={(e) => setSingleForm({ ...singleForm, telefono: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-sena-green"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Género / Sexo
                </label>
                <select
                  value={singleForm.sexo}
                  onChange={(e) => setSingleForm({ ...singleForm, sexo: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-sena-green"
                >
                  <option value="Hombre">Hombre</option>
                  <option value="Mujer">Mujer</option>
                  <option value="Intersexual">Intersexual</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Fecha de Nacimiento
                </label>
                <input
                  type="date"
                  value={singleForm.fechaNacimiento}
                  onChange={(e) => setSingleForm({ ...singleForm, fechaNacimiento: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-sena-green"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="py-2.5 px-6 rounded-xl font-bold text-sm text-white bg-sena-green hover:bg-sena-green-dark shadow-md transition-all flex items-center gap-2 disabled:bg-slate-300"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    <span>Guardar Aprendiz en Supabase</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* ── Tabla de Aprendices en Supabase ── */}
      <div className="rounded-3xl bg-white shadow-sm border border-slate-100 overflow-hidden">
        {/* Barra de Filtros y Búsqueda */}
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="flex-1 relative">
            <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por documento, nombre o correo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm font-medium outline-none focus:border-sena-green focus:bg-white transition-all"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-50 rounded-2xl border border-slate-200 px-3 py-1.5">
              <Filter className="h-4 w-4 text-slate-400 shrink-0" />
              <select
                value={selectedFichaFilter}
                onChange={(e) => setSelectedFichaFilter(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-700 outline-none cursor-pointer"
              >
                <option value="todas">Todas las Fichas ({fichas.length})</option>
                {fichas.map((f) => (
                  <option key={f.id} value={f.numeroFicha}>
                    Ficha {f.numeroFicha} — {f.programa}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Tabla Responsive */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#f8fafc] text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-6">Aprendiz</th>
                <th className="py-3.5 px-6">Ficha y Programa</th>
                <th className="py-3.5 px-6">Contacto</th>
                <th className="py-3.5 px-6 text-center">Estado Caracterización</th>
                <th className="py-3.5 px-6 text-right">Radicado / Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto text-sena-green mb-2" />
                    <span className="text-sm font-semibold">Cargando registros desde Supabase...</span>
                  </td>
                </tr>
              ) : aprendices.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <Users className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                    <p className="text-sm font-semibold text-slate-600">No se encontraron aprendices con ese criterio.</p>
                    <p className="text-xs text-slate-400 mt-1">Usa el generador o la carga masiva para agregar nuevos registros.</p>
                  </td>
                </tr>
              ) : (
                aprendices.map((ap) => (
                  <tr key={ap.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Columna Aprendiz */}
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-sena-green/10 to-sena-green/20 text-sena-green font-black flex items-center justify-center shrink-0 text-sm">
                          {ap.nombreCompleto.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-sena-navy leading-tight">{ap.nombreCompleto}</p>
                          <p className="text-xs font-medium text-slate-400 font-mono mt-0.5">
                            <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded mr-1 font-sans text-[10px] font-bold">
                              {ap.tipoDocumento}
                            </span>
                            {ap.documento} • {ap.sexo}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Columna Ficha y Programa */}
                    <td className="py-3.5 px-6">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sena-green bg-emerald-50 px-2 py-0.5 rounded-md">
                        <BookOpen className="h-3 w-3" />
                        Ficha {ap.ficha}
                      </span>
                      <p className="text-xs font-medium text-slate-600 mt-1 truncate max-w-xs">{ap.programa}</p>
                    </td>

                    {/* Columna Contacto */}
                    <td className="py-3.5 px-6 text-xs">
                      <p className="font-medium text-slate-700 truncate max-w-xs">{ap.correo}</p>
                      <p className="text-slate-400 font-mono mt-0.5">{ap.telefono}</p>
                    </td>

                    {/* Columna Estado Caracterización */}
                    <td className="py-3.5 px-6 text-center">
                      {ap.estadoCaracterizacion === "completa" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-3 py-1 text-xs font-bold">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          Completa
                        </span>
                      ) : ap.estadoCaracterizacion === "en_curso" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-bold">
                          <Clock className="h-3.5 w-3.5 text-amber-600" />
                          En curso
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-600 px-3 py-1 text-xs font-bold">
                          Pendiente
                        </span>
                      )}
                    </td>

                    {/* Columna Radicado / Fecha */}
                    <td className="py-3.5 px-6 text-right text-xs">
                      {ap.radicado ? (
                        <span className="font-mono font-bold text-sena-navy block">{ap.radicado}</span>
                      ) : (
                        <span className="text-slate-400 italic block">Sin radicar</span>
                      )}
                      <span className="text-slate-400 text-[11px]">
                        {new Date(ap.fechaCreacion).toLocaleDateString("es-CO", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Página <strong className="text-sena-navy">{page}</strong> de{" "}
            <strong className="text-sena-navy">{totalPages}</strong> (Total: {stats.totalAprendices} aprendices)
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1 || isLoading}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-3 py-1 rounded-lg bg-slate-100 font-bold text-slate-700">
              {page}
            </span>
            <button
              onClick={() => handlePageChange(page + 1)}
              disabled={page >= totalPages || isLoading}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

