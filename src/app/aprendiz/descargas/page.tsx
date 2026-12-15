"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  BarChart3,
  Sparkles,
  ClipboardCheck,
  FileUser,
  CheckCircle2,
  AlertCircle,
  FileDown,
  Copy,
  Check,
} from "lucide-react";
import { descargarReportePDF } from "@/lib/descargarReportePDF";
import { getRespuestasModulo } from "@/lib/formulariosStore";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { obtenerMiCaracterizacion, type CaracterizacionDetalle } from "@/lib/caracterizacion";
import GraficosVectorialesAccesibles from "@/components/reportes/GraficosVectorialesAccesibles";
import GraficosIndividualesPreguntas from "@/components/reportes/GraficosIndividualesPreguntas";

type ReportType = "ejecutivo" | "graficos" | "svg";

export default function DescargarResultadosPage() {
  const user = useCurrentUser();
  const [reportType, setReportType] = useState<ReportType>("ejecutivo");
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [caracterizacion, setCaracterizacion] = useState<CaracterizacionDetalle | null>(null);

  const [sections, setSections] = useState({
    basica: true,
    salud: true,
    sexual: true,
    socioeconomica: true,
    vacunacion: true,
    formacion: true,
    datosPersonales: true,
  });

  const toggleSection = (section: keyof typeof sections) => {
    setSections((previous) => ({
      ...previous,
      [section]: !previous[section],
    }));
  };

  useEffect(() => {
    let activo = true;
    obtenerMiCaracterizacion()
      .then((res) => { if (activo) setCaracterizacion(res.caracterizacion); })
      .catch(() => { if (activo) setCaracterizacion(null); });
    return () => { activo = false; };
  }, []);

  const respBasica = getRespuestasModulo("basica");
  const respSalud = getRespuestasModulo("salud");
  const respSocio = getRespuestasModulo("socioeconomica");
  const respFormativo = getRespuestasModulo("formativo");

  const datosAprendiz = {
    nombre: respBasica?.nombre || caracterizacion?.aprendiz?.nombreCompleto || user?.nombre || "",
    documento: respBasica?.numDoc || caracterizacion?.aprendiz?.numeroDocumento || user?.numeroDocumento || "",
    tipoDoc: respBasica?.tipoDoc?.split(" - ")[0] || caracterizacion?.aprendiz?.tipoDocumento?.valor?.split(" - ")[0] || user?.tipoDocumento || "",
    programa: user?.programa || "",
    ficha: user?.ficha || "",
    centro: user?.centro || "",
    radicado: caracterizacion?.radicado || "",
    fechaRadicado: caracterizacion?.fecha
      ? new Date(caracterizacion.fecha).toLocaleDateString("es-CO", { year: "numeric", month: "long", day: "numeric" })
      : "",
  };

  // Descargar PDF con react-pdf en cliente
  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const res = await descargarReportePDF({
        opcion: reportType,
        datosAprendiz,
        secciones: sections,
        respuestas: {
          basica: respBasica,
          salud: respSalud,
          socioeconomica: respSocio,
          formativo: respFormativo,
        },
      });

      if (res.success) {
        setSuccessMessage(`Documento descargado con éxito: ${res.filename}`);
        setTimeout(() => setSuccessMessage(null), 5000);
      } else {
        setErrorMessage(res.error || "No se pudo generar el reporte.");
      }
    } catch (err: any) {
      setErrorMessage(err?.message || "Error al procesar el reporte.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Descargar texto plano estructurado (.txt) para reporte ejecutivo
  const handleDescargarTxt = () => {
    const SIN_DATOS = "No registrado";
    const valor = (v: unknown) => {
      const s = v === undefined || v === null ? "" : String(v).trim();
      return s || SIN_DATOS;
    };
    const documentoTipo = [datosAprendiz.tipoDoc, datosAprendiz.documento].filter(Boolean).join(" ") || SIN_DATOS;
    const contenido = `=====================================================
SERVICIO NACIONAL DE APRENDIZAJE - SENA
REPORTE EJECUTIVO DE CARACTERIZACIÓN (SOLO TEXTO)
Fecha: ${valor(datosAprendiz.fechaRadicado)}
Radicado: ${datosAprendiz.radicado?.trim() || "Pendiente de radicado"}
=====================================================

1. IDENTIFICACIÓN DEL APRENDIZ
-----------------------------------------------------
Nombre Completo: ${valor(datosAprendiz.nombre)}
Tipo y Número de Documento: ${documentoTipo}
Ficha de Caracterización: ${valor(datosAprendiz.ficha)}
Programa Académico: ${valor(datosAprendiz.programa)}
Centro de Formación: ${valor(datosAprendiz.centro)}

2. RESUMEN EN SALUD Y CONDICIÓN FÍSICA
-----------------------------------------------------
• Régimen de Afiliación: ${valor(respSalud?.regimenSalud)}
• EPS: ${valor(respSalud?.eps)}
• Clasificación Sisbén IV: ${valor(respSalud?.grupoSisben)}
• Discapacidad: ${valor(respSalud?.tieneDiscapacidad)}
• Enfermedad crónica: ${valor(respSalud?.enfermedadCronica)}
• Medicamentos: ${valor(respSalud?.tomaMedicamentos)}

3. RESUMEN DE CONDICIÓN SOCIOECONÓMICA Y HOGAR
-----------------------------------------------------
• Estrato Residencial: ${valor(respBasica?.estrato)}
• Jefatura del Hogar: ${valor(respSocio?.jefaturaHogar)}
• Rango de Ingresos: ${valor(respSocio?.rangoIngresosMensuales)}
• Ocupación Actual: ${valor(respSocio?.trabajaActualmente)}
• Beneficios Institucionales: ${valor(respSocio?.apoyosEstatales)}

4. DICTAMEN EJECUTIVO Y RECOMENDACIONES DE BIENESTAR
-----------------------------------------------------
${SIN_DATOS}

=====================================================
Reporte generado conforme a la normatividad de Habeas Data (Ley 1581 de 2012).
`;

    const blob = new Blob([contenido], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const fechaHoy = new Date().toISOString().split("T")[0];
    const docLimpio = (datosAprendiz.documento || "").replace(/[^a-zA-Z0-9]/g, "");
    link.download = `reporte_ejecutivo_${docLimpio || "sin-documento"}_${fechaHoy}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const copiarTextoResumen = () => {
    const SIN_DATOS = "No registrado";
    const valor = (v: unknown) => {
      const s = v === undefined || v === null ? "" : String(v).trim();
      return s || SIN_DATOS;
    };
    const resumen = `REPORTE EJECUTIVO SENA - ${valor(datosAprendiz.nombre)} (${valor(datosAprendiz.documento)})
Ficha: ${valor(datosAprendiz.ficha)} - ${valor(datosAprendiz.programa)}
• Salud: EPS ${valor(respSalud?.eps)} (${valor(respSalud?.regimenSalud)})
• Socioeconómico: Estrato ${valor(respBasica?.estrato)}, Jefatura ${valor(respSocio?.jefaturaHogar)}, Ingresos ${valor(respSocio?.rangoIngresosMensuales)}.
• Radicado: ${datosAprendiz.radicado?.trim() || "Pendiente de radicado"}`;

    navigator.clipboard.writeText(resumen);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  const reportOptions = [
    {
      id: "ejecutivo" as const,
      title: "Reporte Ejecutivo",
      description: "Solo texto, con un resumen claro y estructurado de los resultados.",
      icon: FileText,
      badge: "Recomendado",
    },
    {
      id: "graficos" as const,
      title: "Gráficos Individuales",
      description: "Un gráfico por cada pregunta de selección múltiple (barras y tortas).",
      icon: BarChart3,
      badge: "Desagregado",
    },
    {
      id: "svg" as const,
      title: "Gráficos Vectoriales (SVG)",
      description: "Versión simplificada accesible para personas que no leen estadísticas.",
      icon: Sparkles,
      badge: "Lectura fácil",
    },
  ];

  return (
    <main className="min-h-full w-full bg-[#f1f9fc] px-4 py-6 text-[#173b63] sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-[1500px]">

        {/* ── ENCABEZADO DE PÁGINA ── */}
        <header className="mb-7 flex items-start gap-4">
          <button
            type="button"
            aria-label="Volver"
            onClick={() => window.history.back()}
            className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#168c91] shadow-md transition hover:bg-[#e8f8f5] cursor-pointer"
          >
            <ChevronLeft size={25} />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#173b63] sm:text-3xl flex items-center gap-3">
              <span>Descargar Reporte SENA y Gráficos</span>
              <Image
                src="/sena-logo-reporte.png"
                alt="Logotipo SENA"
                width={34}
                height={34}
                className="inline-block object-contain"
              />
            </h1>
            <p className="mt-1 text-sm text-[#6285a5]">
              Selecciona el tipo de reporte y los datos que deseas exportar. Se generará un documento oficial con el análisis de tu caracterización.
            </p>
          </div>

          <div className="hidden shrink-0 items-center gap-3 sm:flex">
            <Image
              src="/sena-logo-reporte.png"
              alt="Logotipo SENA"
              width={48}
              height={48}
              className="object-contain"
            />
            <div className="text-right">
              <p className="text-xl font-black leading-none text-[#08713e]">SENA</p>
              <p className="mt-1 text-[10px] leading-tight text-[#27634c]">
                Tecnología<br />e innovación<br />para un mejor país
              </p>
              <div className="ml-auto mt-2 h-1 w-12 bg-[#08713e]" />
            </div>
          </div>
        </header>

        {/* ── CONTENEDOR GENERAL ── */}
        <div className="rounded-2xl border border-[#dceef5] bg-white/80 p-4 shadow-[0_5px_20px_rgba(44,115,150,0.08)] sm:p-6 lg:p-7 space-y-6">

          {/* ════════════════════════════════════════════════════════════════
              PASO 1: SELECCIONAR TIPO DE REPORTE (Exigencia exacta de Tarea 3)
          ════════════════════════════════════════════════════════════════ */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-[#174879] flex items-center gap-2">
                <Image
                  src="/sena-logo-reporte.png"
                  alt="Logotipo SENA"
                  width={20}
                  height={20}
                  className="object-contain"
                />
                <span>Paso 1: Seleccionar Tipo de Reporte SENA</span>
              </h2>
              <span className="text-xs text-slate-500 font-medium">
                3 formatos disponibles
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
              {reportOptions.map((option) => {
                const Icon = option.icon;
                const selected = reportType === option.id;

                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setReportType(option.id)}
                    className={`relative flex min-h-[170px] flex-col items-center justify-center rounded-xl border p-5 text-center transition-all cursor-pointer ${
                      selected
                        ? "border-[#45b99b] bg-[#e6f8f1] shadow-[0_4px_14px_rgba(33,160,125,0.14)] scale-[1.01]"
                        : "border-[#dceef5] bg-white hover:border-[#79cdb7] hover:bg-[#f8fdfb]"
                    }`}
                  >
                    {/* Badge de estado en esquina superior */}
                    <span className="absolute right-3 top-3 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {option.badge}
                    </span>

                    {/* Radio indicator */}
                    <span
                      className={`absolute left-4 top-4 flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                        selected ? "border-[#15996d]" : "border-[#b9d1d9]"
                      }`}
                    >
                      {selected && (
                        <span className="h-2.5 w-2.5 rounded-full bg-[#15996d]" />
                      )}
                    </span>

                    <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-xl bg-[#e5f8f2] text-[#159b83]">
                      <Icon size={38} strokeWidth={1.8} />
                    </div>

                    <h3 className="text-sm font-bold text-[#174879]">
                      {option.title}
                    </h3>

                    <p className="mt-1 max-w-[280px] text-xs leading-relaxed text-[#66849d]">
                      {option.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* ════════════════════════════════════════════════════════════════
              VISTAS SEGÚN EL TIPO DE REPORTE SELECCIONADO
          ════════════════════════════════════════════════════════════════ */}

          {/* CASO 1: REPORTE EJECUTIVO (Solo texto con resumen claro) */}
          {reportType === "ejecutivo" && (
            <div className="space-y-6 animate-fade-in">
              {/* Tarjeta de Resumen Ejecutivo en Pantalla */}
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-5 shadow-xs">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-emerald-100 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                      <FileText size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-sena-navy">
                        Resumen Ejecutivo de Resultados (Solo Texto)
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Síntesis directa y concisa sin necesidad de interpretación gráfica.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={copiarTextoResumen}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                      title="Copiar resumen al portapapeles"
                    >
                      {copiado ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                      <span>{copiado ? "Copiado" : "Copiar"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDescargarTxt}
                      className="px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 text-[11px] font-bold text-emerald-800 flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                      title="Descargar archivo en texto (.txt)"
                    >
                      <FileDown size={13} className="text-emerald-700" />
                      <span>Descargar .TXT</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3 text-xs text-slate-700 leading-relaxed font-sans">
                  <div className="bg-white/80 p-3.5 rounded-xl border border-emerald-100/70">
                    <strong className="text-sena-navy block mb-1">1. Salud y Seguridad Social:</strong>
                    EPS: <strong>{respSalud?.eps || "No registrado"}</strong>; régimen: {respSalud?.regimenSalud || "No registrado"}; clasificación: {respSalud?.grupoSisben || "No registrado"}; discapacidad: {respSalud?.tieneDiscapacidad || "No registrado"}; enfermedad crónica: {respSalud?.enfermedadCronica || "No registrado"}.
                  </div>

                  <div className="bg-white/80 p-3.5 rounded-xl border border-emerald-100/70">
                    <strong className="text-sena-navy block mb-1">2. Condición Socioeconómica y Vulnerabilidad:</strong>
                    Estrato: <strong>{respBasica?.estrato || "No registrado"}</strong>; jefatura del hogar: {respSocio?.jefaturaHogar || "No registrado"}; ingresos: {respSocio?.rangoIngresosMensuales || "No registrado"}; ocupación: {respSocio?.trabajaActualmente || "No registrado"}.
                  </div>

                  <div className="bg-white/80 p-3.5 rounded-xl border border-emerald-100/70">
                    <strong className="text-sena-navy block mb-1">3. Dictamen y Beneficios de Bienestar al Aprendiz:</strong>
                    Apoyos registrados: {respSocio?.apoyosEstatales || "No registrado"}.
                  </div>
                </div>
              </div>

              {/* PASO 2: Selección de contenido */}
              <section className="rounded-xl border border-[#dceef5] bg-white p-5 shadow-[0_3px_12px_rgba(44,115,150,0.06)]">
                <h2 className="mb-4 text-base font-bold text-[#174879]">
                  Paso 2: Seleccionar Contenido del Reporte Ejecutivo
                </h2>

                <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-10">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#e5f8f2] text-[#159b83]">
                    <ClipboardCheck size={50} strokeWidth={1.5} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
                    {[
                      { key: "basica", label: "Información Básica y Residencia" },
                      { key: "salud", label: "Salud Física y Seguridad Social" },
                      { key: "sexual", label: "Salud Sexual y Reproductiva" },
                      { key: "socioeconomica", label: "Situación Socioeconómica y Hogar" },
                      { key: "vacunacion", label: "Esquema de Vacunación e Inmunización" },
                      { key: "formacion", label: "Perfil Formativo y Trayectoria" },
                    ].map((item) => (
                      <label
                        key={item.key}
                        className="flex cursor-pointer items-center gap-2.5 text-xs text-[#416b8c] select-none"
                      >
                        <input
                          type="checkbox"
                          checked={sections[item.key as keyof typeof sections]}
                          onChange={() =>
                            toggleSection(item.key as keyof typeof sections)
                          }
                          className="sr-only"
                        />
                        <CheckCircle2
                          size={18}
                          className={
                            sections[item.key as keyof typeof sections]
                              ? "fill-[#08734f] text-white"
                              : "text-gray-300"
                          }
                        />
                        <span>{item.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </section>

              {/* PASO 3: Opciones adicionales */}
              <section className="rounded-xl border border-[#dceef5] bg-white p-5 shadow-[0_3px_12px_rgba(44,115,150,0.06)]">
                <h2 className="mb-4 text-base font-bold text-[#174879]">
                  Paso 3: Opciones Adicionales
                </h2>

                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#e5f8f2] text-[#159b83]">
                    <FileUser size={28} strokeWidth={1.5} />
                  </div>

                  <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#416b8c] select-none">
                    <input
                      type="checkbox"
                      checked={sections.datosPersonales}
                      onChange={() => toggleSection("datosPersonales")}
                      className="sr-only"
                    />
                    <CheckCircle2
                      size={18}
                      className={
                        sections.datosPersonales
                          ? "fill-[#08734f] text-white"
                          : "text-gray-300"
                      }
                    />
                    <span>Incluir datos personales en el encabezado del reporte (Nombre, Documento, Ficha)</span>
                  </label>
                </div>
              </section>
            </div>
          )}

          {/* CASO 2: GRÁFICOS INDIVIDUALES (Barras y tortas por pregunta) */}
          {reportType === "graficos" && (
            <div className="space-y-6 animate-fade-in">
              <GraficosIndividualesPreguntas />
            </div>
          )}

          {/* CASO 3: GRÁFICOS VECTORIALES ACCESIBLES (SVG con patrones y alto contraste) */}
          {reportType === "svg" && (
            <div className="space-y-6 animate-fade-in">
              <GraficosVectorialesAccesibles />
            </div>
          )}

          {/* ════════════════════════════════════════════════════════════════
              BOTÓN PRINCIPAL DE GENERACIÓN Y DESCARGA
          ════════════════════════════════════════════════════════════════ */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isGenerating}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#087966] to-[#2eaa91] px-5 py-4 text-sm font-bold text-white shadow-md transition hover:brightness-105 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Image
                src="/sena-logo-reporte.png"
                alt="Logotipo SENA"
                width={22}
                height={22}
                className="object-contain brightness-0 invert"
              />
              <Download
                size={22}
                strokeWidth={2.5}
                className={isGenerating ? "animate-bounce" : ""}
              />
              <span>
                {isGenerating
                  ? "GENERANDO Y COMPILANDO REPORTE SENA..."
                  : reportType === "ejecutivo"
                  ? "GENERAR Y DESCARGAR REPORTE EJECUTIVO SENA (PDF)"
                  : reportType === "graficos"
                  ? "COMPILAR Y DESCARGAR REPORTE CON GRÁFICOS INDIVIDUALES SENA (PDF)"
                  : "EXPORTAR REPORTE VECTORIAL SENA (PDF)"}
              </span>
              <ChevronRight size={19} />
            </button>

            {/* MENSAJES DE ESTADO */}
            {errorMessage && (
              <div className="mt-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold text-center flex items-center justify-center gap-2">
                <AlertCircle size={16} />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="mt-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold text-center flex items-center justify-center gap-2">
                <CheckCircle2 size={16} />
                <span>{successMessage}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
