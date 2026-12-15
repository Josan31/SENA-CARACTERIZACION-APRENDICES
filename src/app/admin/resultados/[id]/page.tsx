"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Users,
  Download,
  X,
  HeartPulse,
  Activity,
  Shield,
  ShieldCheck,
  Clock,
  Sparkles,
  Phone,
  Mail,
  IdCard,
  User,
  RefreshCw,
  AlertCircle,
  FileArchive,
  FileImage,
  Eye,
  Building2,
  MapPin,
  Briefcase,
  GraduationCap,
  Calendar,
} from "lucide-react";
import { descargarReportePDF } from "@/lib/descargarReportePDF";
import { getUser } from "@/lib/auth";
import { safeErrorMessage } from "@/lib/error-messages";

interface AprendizDetalle {
  id: string;
  nombreCompleto: string;
  tipoDocumento: string;
  tipoDocumentoCompleto: string;
  numeroDocumento: string;
  correo: string;
  telefono: string;
  tipoSangre: string;
  edad: number;
  sexo: string;
  estadoCivil: string;
  ficha: string;
  programa: string;
  jornada: string;
  modalidad: string;
  nivelFormacion: string;
  radicado: string;
  estadoCaracterizacion: string;
  modulos: {
    salud: {
      afiliadoSalud: string;
      eps: string;
      regimenSalud: string;
      sisben: string;
      grupoSisben: string;
      discapacidad: string;
      tipoDiscapacidad: string;
      enfermedadCronica: string;
      medicamentoPermanente: string;
      alergias: string;
      trastornoMental: string;
      tipoSangre: string;
    };
    socioeconomica: {
      estrato: string;
      ciudad: string;
      direccion: string;
      zona: string;
      tenenciaVivienda: string;
      medioTransporte: string;
      rangoIngresos: string;
      sustentoPrincipal: string;
      personasACargo: number;
      totalPersonasHogar: number;
      trabajaActualmente: string;
      apoyoEstado: string;
      aptitudBeneficios: string;
    };
    sexual?: {
      enGestacion: string;
      enLactancia: string;
      numHijos: number;
      metodoAnticonceptivo: string;
    };
    vacunacion?: {
      esquemaCompleto: string;
      covidVacuna: string;
      covidDosis: number;
      hepatitisB: string;
      tetanos: string;
    };
  };
}

export default function DetalleResultadosAprendizPage() {
  const params = useParams();
  const router = useRouter();
  const apprenticeId = params?.id as string | undefined;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aprendiz, setAprendiz] = useState<AprendizDetalle | null>(null);

  // Estados de modales de solo lectura
  const [modalSaludOpen, setModalSaludOpen] = useState(false);
  const [modalSocioOpen, setModalSocioOpen] = useState(false);

  // Estados para la sección de Reportes
  const [documentType, setDocumentType] = useState<"pdf" | "zip" | "svg">("pdf");
  const [sections, setSections] = useState({
    salud: true,
    socioeconomica: true,
    formativo: true,
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [downloadMsg, setDownloadMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!apprenticeId) {
      setError("No se especificó un aprendiz.");
      setLoading(false);
      return;
    }

    async function fetchAprendiz() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/admin/aprendices/${apprenticeId}`);
        const data = await res.json();
        if (data.success && data.aprendiz) {
          setAprendiz(data.aprendiz);
        } else {
          setError("No fue posible encontrar al aprendiz.");
        }
      } catch (err: unknown) {
        setError(safeErrorMessage(err, "No se pudo cargar la información."));
      } finally {
        setLoading(false);
      }
    }

    fetchAprendiz();
  }, [apprenticeId]);

  // Manejador de descarga de reporte
  const handleGenerarDescarga = async () => {
    if (!aprendiz) return;
    setIsGenerating(true);
    setDownloadMsg(null);

    try {
      if (documentType === "pdf") {
        const res = await descargarReportePDF({
          opcion: "pdf",
          datosAprendiz: {
            nombre: aprendiz.nombreCompleto,
            documento: aprendiz.numeroDocumento,
            tipoDoc: aprendiz.tipoDocumento,
            programa: aprendiz.programa,
            ficha: aprendiz.ficha,
            centro: getUser()?.centro || "",
            radicado: aprendiz.radicado,
            fechaRadicado: new Date().toLocaleDateString("es-CO", {
              year: "numeric",
              month: "long",
              day: "numeric",
            }),
          },
          secciones: {
            basica: true,
            salud: sections.salud,
            sexual: sections.salud,
            socioeconomica: sections.socioeconomica,
            vacunacion: sections.formativo,
            formacion: sections.formativo,
            datosPersonales: true,
          },
          respuestas: {
            basica: {
              estrato: aprendiz.modulos.socioeconomica.estrato,
              municipio: aprendiz.modulos.socioeconomica.ciudad,
              direccion: aprendiz.modulos.socioeconomica.direccion,
            },
            salud: {
              regimenSalud: aprendiz.modulos.salud.regimenSalud,
              eps: aprendiz.modulos.salud.eps,
              tieneDiscapacidad: aprendiz.modulos.salud.discapacidad,
              medicamentoPermanente: aprendiz.modulos.salud.medicamentoPermanente,
            },
            socioeconomica: {
              rangoIngresosMensuales: aprendiz.modulos.socioeconomica.rangoIngresos,
              personasACargo: String(aprendiz.modulos.socioeconomica.personasACargo),
              totalPersonasHogar: String(aprendiz.modulos.socioeconomica.totalPersonasHogar),
              trabajaActualmente: aprendiz.modulos.socioeconomica.trabajaActualmente,
              sustentoPrincipal: aprendiz.modulos.socioeconomica.sustentoPrincipal,
            },
            formativo: {
              vacunado: aprendiz.modulos.vacunacion?.esquemaCompleto ?? "No registrado",
              dosis: aprendiz.modulos.vacunacion?.covidDosis != null
                ? String(aprendiz.modulos.vacunacion.covidDosis)
                : "No registrado",
              esquemaCompleto: aprendiz.modulos.vacunacion?.esquemaCompleto ?? "No registrado",
              manejoHerramientasDigitales: "No registrado",
            },
          },
        });

        if (res.success) {
          setDownloadMsg({
            type: "success",
            text: `Reporte generado y descargado exitosamente: ${res.filename}`,
          });
        } else {
          setDownloadMsg({
            type: "error",
            text: "No se pudo crear el reporte.",
          });
        }
      } else {
        // Formatos SVG o ZIP
        setDownloadMsg({
          type: "success",
          text: `Generando paquete en formato ${documentType.toUpperCase()} para el aprendiz ${aprendiz.nombreCompleto}...`,
        });
      }
    } catch (err: unknown) {
      setDownloadMsg({
        type: "error",
        text: safeErrorMessage(err, "No se pudo procesar el reporte."),
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // ── ESTADO: CARGANDO ──
  if (loading) {
    return (
      <div className="flex-1 min-h-[600px] flex flex-col items-center justify-center p-8 bg-[#f0faf7]">
        <div className="relative flex h-14 w-14 items-center justify-center mb-4">
          <div className="absolute h-full w-full animate-ping rounded-full bg-sena-green/20" />
          <div className="h-10 w-10 animate-spin rounded-full border-3 border-sena-green border-t-transparent" />
        </div>
        <p className="text-sm font-bold text-sena-navy">
          Cargando detalles de resultados del aprendiz...
        </p>
        <p className="text-xs text-slate-400 mt-1">
          Actualizando registros
        </p>
      </div>
    );
  }

  // ── ESTADO: ERROR O NO ENCONTRADO ──
  if (error || !aprendiz) {
    return (
      <div className="flex-1 p-8 bg-[#f0faf7] flex flex-col items-center justify-center min-h-[500px]">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 text-center shadow-sm border border-slate-200/80">
          <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={28} />
          </div>
          <h2 className="text-lg font-black text-sena-navy mb-1">
            No se pudo cargar el aprendiz
          </h2>
          <p className="text-xs text-slate-500 mb-6">
            {error || "El registro solicitado no existe."}
          </p>
          <button
            onClick={() => router.push("/admin/resultados")}
            className="inline-flex items-center gap-2 rounded-full bg-sena-green hover:bg-sena-green-dark text-white px-6 py-2.5 text-xs font-bold transition-all shadow-md"
          >
            <ArrowLeft size={16} />
            <span>Volver a Resultados</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-[#edf5f7] p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full font-primary">
      {/* ── Botón de Retorno y Título Superior ── */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.push("/admin/resultados")}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-sena-navy bg-white px-4 py-2 rounded-full shadow-xs border border-slate-200/80 transition-all hover:scale-105 active:scale-95 cursor-pointer"
        >
          <ArrowLeft size={15} strokeWidth={2.5} />
          <span>Volver a Resultados</span>
        </button>

        <div className="flex items-center gap-3">
          <Image
            src="/sena-logo-reporte.png"
            alt="Logotipo SENA"
            width={32}
            height={32}
            className="object-contain"
          />
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-100/70 border border-emerald-200/70 px-3 py-1 rounded-full">
            <ShieldCheck size={14} className="text-sena-green" />
            <span>Ficha {aprendiz.ficha} • Radicado: {aprendiz.radicado}</span>
          </span>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          TARJETA 1: DATOS GENERALES DEL APRENDIZ (IDÉNTICO A LA IMAGEN)
      ══════════════════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm border border-[#d2ebe4]">
        <div className="flex flex-col lg:flex-row items-center lg:items-start justify-between gap-6">
          {/* Avatar femenino o masculino con círculo verde suave */}
          <div className="flex items-start gap-5 flex-1 min-w-0">
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#dcf4ec] border-2 border-[#b9e6d7] text-[#159b83] shadow-xs">
              <svg
                className="w-14 h-14 text-[#00785a]"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z" />
              </svg>
            </div>

            {/* Datos en columnas */}
            <div className="flex-1 min-w-0 space-y-3">
              <h2 className="text-xl sm:text-2xl font-black text-sena-navy tracking-tight truncate">
                {aprendiz.nombreCompleto}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-y-2 gap-x-6 text-xs text-slate-600">
                {/* Columna 1 */}
                <div className="space-y-1.5">
                  <p className="flex items-center gap-2">
                    <IdCard size={15} className="text-[#159b83] shrink-0" />
                    <span>
                      <strong className="text-slate-700">Tipo de documento:</strong>{" "}
                      {aprendiz.tipoDocumentoCompleto}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <User size={15} className="text-[#159b83] shrink-0" />
                    <span>
                      <strong className="text-slate-700">N° de documento:</strong>{" "}
                      <span className="font-mono font-bold text-sena-navy">
                        {aprendiz.numeroDocumento}
                      </span>
                    </span>
                  </p>
                </div>

                {/* Columna 2 */}
                <div className="space-y-1.5">
                  <p className="flex items-center gap-2 truncate">
                    <Mail size={15} className="text-[#159b83] shrink-0" />
                    <span className="truncate">
                      <strong className="text-slate-700">Correo electrónico:</strong>{" "}
                      {aprendiz.correo}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone size={15} className="text-[#159b83] shrink-0" />
                    <span>
                      <strong className="text-slate-700">Teléfono:</strong>{" "}
                      {aprendiz.telefono}
                    </span>
                  </p>
                </div>

                {/* Columna 3 */}
                <div className="space-y-1.5">
                  <p className="flex items-center gap-2">
                    <Activity size={15} className="text-[#159b83] shrink-0" />
                    <span>
                      <strong className="text-slate-700">Tipo de sangre:</strong>{" "}
                      <span className="font-bold text-sena-navy">{aprendiz.tipoSangre}</span>
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Calendar size={15} className="text-[#159b83] shrink-0" />
                    <span>
                      <strong className="text-slate-700">Edad:</strong>{" "}
                      {aprendiz.edad} años
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Ilustración derecha: Laptop con check y libros (Vector nativo institucional) */}
          <div className="hidden lg:flex shrink-0 items-center justify-center p-2 relative w-48 h-28">
            <svg
              className="w-full h-full text-[#159b83] drop-shadow-sm"
              viewBox="0 0 160 100"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Hojas decorativas */}
              <path
                d="M18 42C12 28 24 16 34 20C34 32 26 40 18 42Z"
                fill="#2eaa91"
                opacity="0.8"
              />
              <path
                d="M14 62C6 52 14 38 24 42C24 54 20 62 14 62Z"
                fill="#008f4c"
                opacity="0.9"
              />
              {/* Laptop abierta */}
              <rect x="40" y="24" width="76" height="48" rx="4" fill="#00304d" />
              <rect x="44" y="28" width="68" height="40" rx="2" fill="#e8f8f3" />
              {/* Pantalla con check verde */}
              <circle cx="78" cy="46" r="10" fill="#008f4c" />
              <path
                d="M74 46L77 49L83 43"
                stroke="white"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Base de laptop */}
              <path
                d="M30 72H126L122 76H34L30 72Z"
                fill="#708090"
              />
              {/* Birrete académico sobre la pantalla */}
              <polygon points="112,18 132,10 152,18 132,26" fill="#00304d" />
              <path d="M122 22V32C122 36 142 36 142 32V22" fill="#004d73" />
              <path d="M112 18V28" stroke="#f2b705" strokeWidth="1.5" />
              <circle cx="112" cy="29" r="2" fill="#f2b705" />
              {/* Libros apilados */}
              <rect x="122" y="58" width="30" height="6" rx="2" fill="#008f4c" />
              <rect x="120" y="66" width="34" height="6" rx="2" fill="#2eaa91" />
              <rect x="118" y="74" width="38" height="6" rx="2" fill="#00304d" />
            </svg>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════════
          FILA INTERMEDIA: 2 TARJETAS DE FORMULARIOS DILIGENCIADOS (SOLO LECTURA)
      ══════════════════════════════════════════════════════════════════════ */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Tarjeta Izquierda: Formulario de Salud y Estado Físico */}
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-[#d2ebe4] flex items-center justify-between gap-4 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-[#e6f8f2] text-[#159b83] flex items-center justify-center shrink-0 border border-[#bce8d7]">
              <FileText size={24} strokeWidth={2.2} />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-sena-navy leading-tight">
                Formulario de Salud y Estado Físico
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Consulta y administra tu formulario de salud y condición física.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setModalSaludOpen(true)}
            className="shrink-0 rounded-full bg-[#158066] hover:bg-[#0f6651] text-white px-4 py-2 text-xs font-bold transition-all shadow-sm hover:scale-105 active:scale-95 flex items-center gap-1 cursor-pointer"
          >
            <span>Ver Detalle</span>
            <span>→</span>
          </button>
        </div>

        {/* Tarjeta Derecha: Formulario de Condición Socioeconómica */}
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-[#d2ebe4] flex items-center justify-between gap-4 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-[#e6f8f2] text-[#159b83] flex items-center justify-center shrink-0 border border-[#bce8d7]">
              <Users size={24} strokeWidth={2.2} />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-sena-navy leading-tight">
                Formulario de Condición Socioeconómica
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Revisa y actualiza la información de tu condición socioeconómica.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setModalSocioOpen(true)}
            className="shrink-0 rounded-full bg-[#158066] hover:bg-[#0f6651] text-white px-4 py-2 text-xs font-bold transition-all shadow-sm hover:scale-105 active:scale-95 flex items-center gap-1 cursor-pointer"
          >
            <span>Ver Detalle</span>
            <span>→</span>
          </button>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════════
          SECCIÓN INFERIOR: RESULTADOS Y DESCARGA (IDÉNTICO A LA IMAGEN)
      ══════════════════════════════════════════════════════════════════════ */}
      <section className="rounded-2xl bg-white p-6 shadow-sm border border-[#d2ebe4] space-y-6">
        {/* Cabecera Resultados */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#e6f8f2] text-[#159b83] flex items-center justify-center shrink-0">
              <Activity size={22} strokeWidth={2.2} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-sena-navy flex items-center gap-2">
                <span>Resultados y Reportes SENA</span>
                <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/70 border border-emerald-200 px-2 py-0.5 rounded-full">
                  Oficial
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                Selecciona el tipo de documento o contenido que deseas consultar.
              </p>
            </div>
          </div>
          <Image
            src="/sena-logo-reporte.png"
            alt="Logotipo SENA"
            width={34}
            height={34}
            className="object-contain"
          />
        </div>

        {/* 3 Tarjetas de Opción de Documento */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Opción 1: Reporte Ejecutivo PDF */}
          <button
            type="button"
            onClick={() => setDocumentType("pdf")}
            className={`relative flex items-center gap-4 p-4 rounded-xl border text-left transition-all cursor-pointer ${
              documentType === "pdf"
                ? "border-[#45b99b] bg-[#e8f8f2] shadow-sm"
                : "border-[#d8ede7] bg-white hover:border-[#86d4bf]"
            }`}
          >
            <div className="h-12 w-12 rounded-xl bg-white border border-[#bce8d7] text-[#008f4c] flex flex-col items-center justify-center font-black text-xs shrink-0 shadow-xs">
              <FileText size={20} />
              <span className="text-[9px] font-extrabold text-[#008f4c]">PDF</span>
            </div>
            <div className="flex-1 min-w-0 pr-6">
              <h4 className="text-xs font-bold text-sena-navy leading-tight flex items-center gap-1.5">
                <span>Reporte Ejecutivo SENA (PDF)</span>
              </h4>
              <p className="text-[11px] text-slate-500 leading-tight mt-1">
                Resumen completo con gráficos y análisis de tu rendimiento.
              </p>
            </div>
            {/* Radio indicator */}
            <span
              className={`absolute right-3.5 top-3.5 flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                documentType === "pdf" ? "border-sena-green" : "border-slate-300"
              }`}
            >
              {documentType === "pdf" && (
                <span className="h-2 w-2 rounded-full bg-sena-green" />
              )}
            </span>
          </button>

          {/* Opción 2: Gráficos Individuales (ZIP de PNG) */}
          <button
            type="button"
            onClick={() => setDocumentType("zip")}
            className={`relative flex items-center gap-4 p-4 rounded-xl border text-left transition-all cursor-pointer ${
              documentType === "zip"
                ? "border-[#45b99b] bg-[#e8f8f2] shadow-sm"
                : "border-[#d8ede7] bg-white hover:border-[#86d4bf]"
            }`}
          >
            <div className="h-12 w-12 rounded-xl bg-white border border-[#bce8d7] text-[#159b83] flex flex-col items-center justify-center font-black text-xs shrink-0 shadow-xs">
              <FileArchive size={20} />
              <span className="text-[9px] font-extrabold text-[#159b83]">ZIP</span>
            </div>
            <div className="flex-1 min-w-0 pr-6">
              <h4 className="text-xs font-bold text-sena-navy leading-tight">
                Reporte con Gráficos Individuales SENA (ZIP/PDF)
              </h4>
              <p className="text-[11px] text-slate-500 leading-tight mt-1">
                Todas las gráficas en alta resolución.
              </p>
            </div>
            <span
              className={`absolute right-3.5 top-3.5 flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                documentType === "zip" ? "border-sena-green" : "border-slate-300"
              }`}
            >
              {documentType === "zip" && (
                <span className="h-2 w-2 rounded-full bg-sena-green" />
              )}
            </span>
          </button>

          {/* Opción 3: Gráficos Vectoriales (SVG) */}
          <button
            type="button"
            onClick={() => setDocumentType("svg")}
            className={`relative flex items-center gap-4 p-4 rounded-xl border text-left transition-all cursor-pointer ${
              documentType === "svg"
                ? "border-[#45b99b] bg-[#e8f8f2] shadow-sm"
                : "border-[#d8ede7] bg-white hover:border-[#86d4bf]"
            }`}
          >
            <div className="h-12 w-12 rounded-xl bg-white border border-[#bce8d7] text-[#159b83] flex flex-col items-center justify-center font-black text-xs shrink-0 shadow-xs">
              <FileImage size={20} />
              <span className="text-[9px] font-extrabold text-[#159b83]">SVG</span>
            </div>
            <div className="flex-1 min-w-0 pr-6">
              <h4 className="text-xs font-bold text-sena-navy leading-tight">
                Reporte Vectorial SENA (SVG)
              </h4>
              <p className="text-[11px] text-slate-500 leading-tight mt-1">
                Editables, para impresión o diseño.
              </p>
            </div>
            <span
              className={`absolute right-3.5 top-3.5 flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                documentType === "svg" ? "border-sena-green" : "border-slate-300"
              }`}
            >
              {documentType === "svg" && (
                <span className="h-2 w-2 rounded-full bg-sena-green" />
              )}
            </span>
          </button>
        </div>

        {/* Paso 2: Seleccionar Contenido del Reporte */}
        <div className="bg-[#f7fcfa] border border-[#d2ebe4] rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-[#008f4c]" />
            <h4 className="text-xs sm:text-sm font-bold text-sena-navy">
              Paso 2: Seleccionar Contenido del Reporte
            </h4>
          </div>

          <div className="space-y-2 pl-6">
            <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={sections.salud}
                onChange={(e) =>
                  setSections({ ...sections, salud: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 accent-[#008f4c] cursor-pointer"
              />
              <span className="font-medium">Salud y Condición Física</span>
            </label>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={sections.socioeconomica}
                onChange={(e) =>
                  setSections({ ...sections, socioeconomica: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 accent-[#008f4c] cursor-pointer"
              />
              <span className="font-medium">Situación Socioeconómica</span>
            </label>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={sections.formativo}
                onChange={(e) =>
                  setSections({ ...sections, formativo: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 accent-[#008f4c] cursor-pointer"
              />
              <span className="font-medium">Perfil Formativo y Vacunación</span>
            </label>
          </div>
        </div>

        {/* Mensaje de estado */}
        {downloadMsg && (
          <div
            className={`p-3 rounded-xl text-xs font-semibold text-center ${
              downloadMsg.type === "success"
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-red-50 text-red-800 border border-red-200"
            }`}
          >
            {downloadMsg.text}
          </div>
        )}

        {/* Botón Verde Ancho: Generar y Descargar Reporte */}
        <button
          type="button"
          onClick={handleGenerarDescarga}
          disabled={isGenerating}
          className="w-full py-3.5 px-6 rounded-xl font-bold text-sm text-white bg-[#158066] hover:bg-[#0f6651] shadow-md hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Image
            src="/sena-logo-reporte.png"
            alt="Logotipo SENA"
            width={18}
            height={18}
            className="brightness-0 invert object-contain"
          />
          <Download size={18} className={isGenerating ? "animate-bounce" : ""} />
          <span>
            {isGenerating
              ? "Generando y Compilando Reporte SENA..."
              : "Generar y Descargar Reporte SENA"}
          </span>
        </button>
      </section>

      {/* ══════════════════════════════════════════════════════════════════════
          MODAL 1: FORMULARIO DE SALUD Y ESTADO FÍSICO (MODO SOLO LECTURA)
      ══════════════════════════════════════════════════════════════════════ */}
      {modalSaludOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6">
            {/* Header del modal */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-[#e6f8f2] text-[#159b83] flex items-center justify-center">
                  <HeartPulse size={22} />
                </div>
                <div>
                  <h3 className="text-base font-black text-sena-navy">
                    Formulario de Salud y Estado Físico
                  </h3>
                  <p className="text-xs text-slate-500">
                    Respuestas registradas por {aprendiz.nombreCompleto} (Solo Lectura)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalSaludOpen(false)}
                className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Contenido en solo lectura */}
            <div className="space-y-4 text-xs">
              <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4">
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block mb-1">
                  Afiliación y Seguridad Social
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-slate-700">
                  <div>
                    <span className="text-slate-400 block">Afiliado a Salud:</span>
                    <strong className="text-sena-navy">{aprendiz.modulos.salud.afiliadoSalud}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">EPS Asignada:</span>
                    <strong className="text-sena-navy">{aprendiz.modulos.salud.eps}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Régimen:</span>
                    <strong className="text-sena-navy">{aprendiz.modulos.salud.regimenSalud}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Tiene Sisbén:</span>
                    <strong className="text-sena-navy">{aprendiz.modulos.salud.sisben}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Grupo Sisbén:</span>
                    <strong className="text-sena-navy">{aprendiz.modulos.salud.grupoSisben}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Tipo de Sangre / RH:</span>
                    <strong className="text-sena-navy">{aprendiz.modulos.salud.tipoSangre}</strong>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Condiciones Médicas y Discapacidad
                </span>
                <div className="grid grid-cols-2 gap-3 text-slate-700">
                  <div>
                    <span className="text-slate-400 block">Presenta Discapacidad:</span>
                    <strong>{aprendiz.modulos.salud.discapacidad}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Tipo de Discapacidad:</span>
                    <strong>{aprendiz.modulos.salud.tipoDiscapacidad}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Enfermedad Crónica:</span>
                    <strong>{aprendiz.modulos.salud.enfermedadCronica}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Medicamento Permanente:</span>
                    <strong>{aprendiz.modulos.salud.medicamentoPermanente}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Alergias Conocidas:</span>
                    <strong>{aprendiz.modulos.salud.alergias}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Seguimiento Salud Mental:</span>
                    <strong>{aprendiz.modulos.salud.trastornoMental}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer modal */}
            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setModalSaludOpen(false)}
                className="rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-5 py-2 text-xs transition-colors"
              >
                Cerrar Vista
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          MODAL 2: FORMULARIO DE CONDICIÓN SOCIOECONÓMICA (MODO SOLO LECTURA)
      ══════════════════════════════════════════════════════════════════════ */}
      {modalSocioOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-[#e6f8f2] text-[#159b83] flex items-center justify-center">
                  <Users size={22} />
                </div>
                <div>
                  <h3 className="text-base font-black text-sena-navy">
                    Formulario de Condición Socioeconómica
                  </h3>
                  <p className="text-xs text-slate-500">
                    Respuestas del hogar y entorno de {aprendiz.nombreCompleto} (Solo Lectura)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalSocioOpen(false)}
                className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4">
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block mb-1">
                  Vivienda y Localización
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-slate-700">
                  <div>
                    <span className="text-slate-400 block">Estrato Socioeconómico:</span>
                    <strong className="text-sena-navy">{aprendiz.modulos.socioeconomica.estrato}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Ciudad / Municipio:</span>
                    <strong className="text-sena-navy">{aprendiz.modulos.socioeconomica.ciudad}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Zona de Residencia:</span>
                    <strong className="text-sena-navy">{aprendiz.modulos.socioeconomica.zona}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Tenencia de Vivienda:</span>
                    <strong className="text-sena-navy">{aprendiz.modulos.socioeconomica.tenenciaVivienda}</strong>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-400 block">Medio de Transporte:</span>
                    <strong className="text-sena-navy">{aprendiz.modulos.socioeconomica.medioTransporte}</strong>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Ingresos, Empleo y Beneficios
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-slate-700">
                  <div>
                    <span className="text-slate-400 block">Rango de Ingresos:</span>
                    <strong>{aprendiz.modulos.socioeconomica.rangoIngresos}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Trabaja Actualmente:</span>
                    <strong>{aprendiz.modulos.socioeconomica.trabajaActualmente}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Sustento Principal:</span>
                    <strong>{aprendiz.modulos.socioeconomica.sustentoPrincipal}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Personas a Cargo:</span>
                    <strong>{aprendiz.modulos.socioeconomica.personasACargo}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Total Personas Hogar:</span>
                    <strong>{aprendiz.modulos.socioeconomica.totalPersonasHogar}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Aptitud Bienestar:</span>
                    <strong className="text-emerald-700">
                      {aprendiz.modulos.socioeconomica.aptitudBeneficios}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setModalSocioOpen(false)}
                className="rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-5 py-2 text-xs transition-colors"
              >
                Cerrar Vista
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

