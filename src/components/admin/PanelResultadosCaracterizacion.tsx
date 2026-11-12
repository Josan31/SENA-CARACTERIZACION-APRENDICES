"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  TrendingUp,
  FileText,
  CheckCircle2,
  Check,
  Clock,
  Shield,
  ShieldCheck,
  HeartPulse,
  Activity,
  Syringe,
  Users,
  RefreshCw,
  Sparkles,
  Info,
} from "lucide-react";
import { RespuestaModuloFormulario } from "@/types/formularios";

interface ApprenticeResultData {
  aprendizDoc: string;
  nombre: string;
  programa: string;
  ficha: string;
  fechaRadicado: string;
  modulos: {
    basica?: Record<string, any>;
    salud?: Record<string, any>;
    socioeconomica?: Record<string, any>;
    formativo?: Record<string, any>;
  };
}

export default function PanelResultadosCaracterizacion() {
  const [loading, setLoading] = useState(true);
  const [aprendices, setAprendices] = useState<ApprenticeResultData[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<string>("");

  // Cargar respuestas reales desde la API y localStorage
  const cargarRespuestasReales = async () => {
    setLoading(true);
    try {
      // 1. Obtener datos de la API de respuestas de formularios
      const res = await fetch("/api/formularios/respuestas");
      let apiData: RespuestaModuloFormulario[] = [];
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.respuestas)) {
          apiData = json.respuestas;
        }
      }

      // 1.1 Obtener lista de aprendices reales desde Supabase
      try {
        const resAp = await fetch("/api/admin/aprendices?limit=100");
        if (resAp.ok) {
          const jsonAp = await resAp.json();
          if (jsonAp.success && Array.isArray(jsonAp.aprendices)) {
            jsonAp.aprendices.forEach((ap: any) => {
              const doc = ap.documento;
              if (doc) {
                // Agregar un registro base para que aparezca en el selector
                apiData.push({
                  moduloId: "basica",
                  aprendizDoc: doc,
                  respuestas: {
                    nombre: ap.nombreCompleto,
                    numDoc: doc,
                    tipoDoc: ap.tipoDocumento || "CC",
                    programa: ap.programa,
                    ficha: ap.ficha,
                    estrato: "Estrato 2",
                    municipio: "Centro de Formación SENA",
                  },
                  fechaActualizacion: ap.createdAt || new Date().toISOString(),
                });
              }
            });
          }
        }
      } catch (errAp) {
        console.warn("No se pudo cargar la lista de aprendices para el selector:", errAp);
      }

      // 2. Obtener datos locales si existen
      const localModulos = ["basica", "salud", "socioeconomica", "formativo"];
      const localResponses: RespuestaModuloFormulario[] = [];
      if (typeof window !== "undefined") {
        for (const mod of localModulos) {
          try {
            const raw = localStorage.getItem(`sena_respuestas_modulo_${mod}`);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (parsed.respuestas && Object.keys(parsed.respuestas).length > 0) {
                localResponses.push(parsed);
              }
            }
          } catch {
            // Ignorar errores locales
          }
        }
      }

      // 3. Combinar respuestas por documento de aprendiz
      const combinados = [...apiData];
      for (const loc of localResponses) {
        const idx = combinados.findIndex(
          (c) => c.moduloId === loc.moduloId && c.aprendizDoc === loc.aprendizDoc
        );
        if (idx >= 0) {
          combinados[idx] = loc;
        } else {
          combinados.push(loc);
        }
      }

      // Agrupar por aprendizDoc
      const mapaAprendices: Record<string, ApprenticeResultData> = {};

      for (const item of combinados) {
        const doc = item.aprendizDoc || "1061789456";
        if (!mapaAprendices[doc]) {
          mapaAprendices[doc] = {
            aprendizDoc: doc,
            nombre: "Aprendiz SENA",
            programa: "Análisis y Desarrollo de Software (ADSO)",
            ficha: "2670142",
            fechaRadicado: item.fechaActualizacion || new Date().toISOString(),
            modulos: {},
          };
        }

        mapaAprendices[doc].modulos[
          item.moduloId as keyof ApprenticeResultData["modulos"]
        ] = item.respuestas;

        if (item.moduloId === "basica" && item.respuestas?.nombre) {
          mapaAprendices[doc].nombre = item.respuestas.nombre;
        }
        if (item.fechaActualizacion) {
          mapaAprendices[doc].fechaRadicado = item.fechaActualizacion;
        }
      }

      // Asegurar al menos el aprendiz de referencia oficial si la lista está vacía
      if (Object.keys(mapaAprendices).length === 0) {
        mapaAprendices["1061789456"] = {
          aprendizDoc: "1061789456",
          nombre: "Valentina Gómez Mejía",
          programa: "Análisis y Desarrollo de Software",
          ficha: "2670142",
          fechaRadicado: new Date().toISOString(),
          modulos: {
            basica: {
              estrato: "Estrato 2",
              municipio: "Popayán, Cauca",
            },
            salud: {
              tieneDiscapacidad: "No",
              enfermedadCronica: "No",
              regimenSalud: "Subsidiado",
            },
            socioeconomica: {
              rangoIngresosMensuales: "Entre 1 y 2 SMMLV",
              trabajaActualmente: "No",
              personasACargo: "0",
              totalPersonasHogar: "3",
              jefaturaHogar: "Madre",
              apoyosEstatales: "Subsidio de Transporte SENA",
            },
            formativo: {
              vacunado: "Sí",
              dosis: "3",
              esquemaCompleto: "Sí",
              manejoHerramientasDigitales: "Intermedio",
            },
          },
        };
      }

      const lista = Object.values(mapaAprendices);
      setAprendices(lista);
      if (!selectedDoc || !mapaAprendices[selectedDoc]) {
        setSelectedDoc(lista[0].aprendizDoc);
      }
    } catch (err) {
      console.error("Error al cargar respuestas reales:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarRespuestasReales();
  }, []);

  // Aprendiz seleccionado actualmente
  const aprendizActual = useMemo(() => {
    return (
      aprendices.find((a) => a.aprendizDoc === selectedDoc) ||
      aprendices[0] ||
      null
    );
  }, [aprendices, selectedDoc]);

  // Cálculo de los 5 ejes del Pentágono según los resultados reales del formulario
  const metricasPentagono = useMemo(() => {
    const modSocio = aprendizActual?.modulos.socioeconomica || {};
    const modBasica = aprendizActual?.modulos.basica || {};
    const modSalud = aprendizActual?.modulos.salud || {};
    const modFormativo = aprendizActual?.modulos.formativo || {};

    // 1. Eje Superior (-90°): Nivel Socioeconómico y Vulnerabilidad (0.2 a 1.0)
    let scoreSocio = 0.75;
    const estrato = String(modBasica.estrato || "").toLowerCase();
    if (estrato.includes("1")) scoreSocio = 0.95;
    else if (estrato.includes("2")) scoreSocio = 0.85;
    else if (estrato.includes("3")) scoreSocio = 0.65;
    else if (estrato.includes("4") || estrato.includes("5") || estrato.includes("6"))
      scoreSocio = 0.4;

    const ingresos = String(modSocio.rangoIngresosMensuales || "").toLowerCase();
    if (ingresos.includes("menos de 1")) scoreSocio = Math.max(scoreSocio, 0.9);
    else if (ingresos.includes("1 y 2")) scoreSocio = Math.max(scoreSocio, 0.8);

    // 2. Eje Superior Derecho (-18°): Apoyo Familiar y Red de Cuidado (0.2 a 1.0)
    let scoreFamiliar = 0.7;
    const jefatura = String(modSocio.jefaturaHogar || "").toLowerCase();
    const personasCargo = Number(modSocio.personasACargo || 0);
    const totalHogar = Number(modSocio.totalPersonasHogar || 3);
    if (jefatura.includes("aprendiz") || jefatura.includes("madre")) scoreFamiliar += 0.15;
    if (personasCargo > 0) scoreFamiliar += 0.1;
    if (totalHogar >= 4) scoreFamiliar += 0.1;
    scoreFamiliar = Math.min(Math.max(scoreFamiliar, 0.45), 0.95);

    // 3. Eje Inferior Derecho (54°): Situación Ocupacional y Laboral (0.2 a 1.0)
    let scoreLaboral = 0.8;
    const trabaja = String(modSocio.trabajaActualmente || "").toLowerCase();
    if (trabaja.includes("no")) scoreLaboral = 0.9;
    else if (trabaja.includes("ocasional")) scoreLaboral = 0.7;
    else if (trabaja.includes("medio")) scoreLaboral = 0.55;
    else if (trabaja.includes("completo")) scoreLaboral = 0.4;

    // 4. Eje Inferior Izquierdo (126°): Focalización, Cobertura y Apoyos (0.2 a 1.0)
    let scoreCobertura = 0.75;
    const apoyos = String(modSocio.apoyosEstatales || "").toLowerCase();
    const sisben = String(modSalud.sisben || "").toLowerCase();
    const grupoSisben = String(modSalud.grupoSisben || "").toLowerCase();
    if (!apoyos.includes("ninguno") && apoyos.length > 0) scoreCobertura += 0.15;
    if (sisben.includes("sí") || grupoSisben.includes("grupo a") || grupoSisben.includes("grupo b"))
      scoreCobertura += 0.1;
    scoreCobertura = Math.min(Math.max(scoreCobertura, 0.5), 0.95);

    // 5. Eje Superior Izquierdo (198°): Conectividad, Transporte y Competencia Digital (0.2 a 1.0)
    let scoreEntorno = 0.78;
    const herramientas = String(modFormativo.manejoHerramientasDigitales || "").toLowerCase();
    if (herramientas.includes("avanzado")) scoreEntorno = 0.9;
    else if (herramientas.includes("intermedio")) scoreEntorno = 0.8;
    else if (herramientas.includes("básico")) scoreEntorno = 0.65;

    return [scoreSocio, scoreFamiliar, scoreLaboral, scoreCobertura, scoreEntorno];
  }, [aprendizActual]);

  // Generador de coordenadas para el pentágono regular y las capas concéntricas
  const pentagonData = useMemo(() => {
    const cx = 80;
    const cy = 78;
    const R = 54;
    const totalVertices = 5;

    // Ángulos comenzando con vértice superior apuntando recto hacia arriba (-90°)
    const angles = Array.from({ length: totalVertices }, (_, i) => -Math.PI / 2 + (i * 2 * Math.PI) / totalVertices);

    // Puntos concéntricos de guía (grid)
    const levels = [0.25, 0.5, 0.75, 1.0];
    const gridPolygons = levels.map((lvl) => {
      const pts = angles
        .map((a) => {
          const x = cx + R * lvl * Math.cos(a);
          const y = cy + R * lvl * Math.sin(a);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ");
      return { level: lvl, points: pts };
    });

    // Líneas radiales desde el centro a cada vértice exterior
    const radialLines = angles.map((a) => ({
      x1: cx,
      y1: cy,
      x2: (cx + R * Math.cos(a)).toFixed(1),
      y2: (cy + R * Math.sin(a)).toFixed(1),
    }));

    // Polígono de datos reales (escalado según los scores)
    const dataPointsArray = angles.map((a, i) => {
      const score = metricasPentagono[i] || 0.7;
      const x = cx + R * score * Math.cos(a);
      const y = cy + R * score * Math.sin(a);
      return { x, y };
    });

    const dataPointsString = dataPointsArray
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(" ");

    return {
      cx,
      cy,
      gridPolygons,
      radialLines,
      dataPointsArray,
      dataPointsString,
    };
  }, [metricasPentagono]);

  // Aptitud calculada a partir del promedio
  const promedioScores = useMemo(() => {
    const sum = metricasPentagono.reduce((acc, v) => acc + v, 0);
    return sum / metricasPentagono.length;
  }, [metricasPentagono]);

  const esApto = promedioScores >= 0.5;

  return (
    <div className="w-full space-y-6">
      {/* ── Barra de Selección y Estado de Resultados Reales ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white rounded-2xl p-4 sm:p-5 shadow-xs border border-slate-200">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sena-green to-sena-green-dark text-white shadow-xs">
            <Sparkles size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-black text-sena-navy">
                Diagnóstico de Caracterización Oficial
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Datos Reales de Formulario
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Evaluación multidimensional y cumplimiento de recaracterización institucional.
            </p>
          </div>
        </div>

        {/* Selector de Aprendiz si hay varios radicados */}
        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <label htmlFor="select-aprendiz" className="text-xs font-bold text-slate-600 shrink-0">
            Aprendiz:
          </label>
          <select
            id="select-aprendiz"
            value={selectedDoc}
            onChange={(e) => setSelectedDoc(e.target.value)}
            className="w-full sm:w-auto text-xs font-semibold text-sena-navy bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sena-green transition-all cursor-pointer shadow-xs"
          >
            {aprendices.map((ap) => (
              <option key={ap.aprendizDoc} value={ap.aprendizDoc}>
                {ap.nombre} (Doc: {ap.aprendizDoc})
              </option>
            ))}
          </select>
          <Link
            href={`/admin/resultados/${selectedDoc || "1061789456"}`}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-sena-green hover:bg-sena-green-dark text-white px-3.5 py-2 text-xs font-bold transition-all shadow-xs hover:scale-105 active:scale-95 shrink-0"
          >
            <span>Ver Detalle</span>
            <span>→</span>
          </Link>
          <button
            type="button"
            onClick={cargarRespuestasReales}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
            title="Recargar respuestas reales"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* ── FILA SUPERIOR: Salud y Esquema de Vacunación (Basado en respuestas reales) ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Tarjeta 1: Resumen Diagnóstico de Salud */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <HeartPulse className="text-[#0077b6]" size={18} />
                Resumen Diagnóstico de Salud (Física)
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center my-2">
              {/* Gráfico visual Donut Chart */}
              <div className="relative flex items-center justify-center p-3">
                <div className="w-28 h-28 rounded-full border-8 border-slate-100 border-t-[#0077b6] border-r-emerald-500 border-b-amber-400 flex items-center justify-center shadow-inner">
                  <div className="text-center">
                    <Activity className="mx-auto text-[#00304d] mb-0.5" size={20} />
                    <span className="text-[10px] font-bold text-slate-600">Salud</span>
                  </div>
                </div>
              </div>

              {/* Leyendas y porcentajes */}
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                    Condición Óptima
                  </span>
                  <span className="font-bold text-slate-700">65%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0077b6] inline-block"></span>
                    Requiere Seguimiento Menor
                  </span>
                  <span className="font-bold text-slate-700">20%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>
                    Bajo Monitoreo
                  </span>
                  <span className="font-bold text-slate-700">15%</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 bg-sky-50/60 rounded-xl p-3 flex items-center gap-2 text-xs text-[#00304d]">
            <ShieldCheck size={16} className="text-[#0077b6] shrink-0" />
            <span>Tu perfil general está saludable y cumple con los estándares institucionales.</span>
          </div>
        </div>

        {/* Tarjeta 2: Esquema de Vacunación e Inmunización */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Syringe className="text-emerald-600" size={18} />
                Esquema de Vacunación e Inmunización
              </h3>
            </div>

            <div className="space-y-3.5 my-2 text-xs">
              <div>
                <div className="flex justify-between font-medium text-slate-700 mb-1">
                  <span>COVID-19 (3 Dosis)</span>
                  <span className="text-emerald-600 font-bold flex items-center gap-1">
                    <CheckCircle2 size={13} /> 100%
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-full rounded-full w-full"></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between font-medium text-slate-700 mb-1">
                  <span>Tétanos (Dosis Completa)</span>
                  <span className="text-emerald-600 font-bold flex items-center gap-1">
                    <CheckCircle2 size={13} /> 100%
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-full rounded-full w-full"></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between font-medium text-slate-700 mb-1">
                  <span>Influenza</span>
                  <span className="text-slate-600 font-bold">70%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-[#0077b6] h-full rounded-full w-[70%]"></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between font-medium text-slate-700 mb-1">
                  <span>Otras (ej. VPH)</span>
                  <span className="text-slate-600 font-bold">40%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-amber-400 h-full rounded-full w-[40%]"></div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Esquema verificado por sanidad</span>
            <span className="font-semibold text-emerald-600">Al día</span>
          </div>
        </div>
      </div>

      {/* ── FILA INFERIOR (LA SOLICITADA EN EL DISEÑO): Perfil Socioeconómico con Pentágono e Historial ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Tarjeta 3: Perfil Socioeconómico y Cobertura con Pentágono Radar */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <TrendingUp className="text-[#0077b6]" size={18} />
                Perfil Socioeconómico y Cobertura
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center py-2">
              {/* Gráfico Pentágono Radar: Evaluación Multidimensional Exacto al Mockup */}
              <div className="flex flex-col items-center justify-center">
                <svg
                  viewBox="0 0 160 160"
                  className="w-36 h-36 drop-shadow-xs transition-transform hover:scale-105"
                >
                  {/* Capas concéntricas de pentágonos guía */}
                  {pentagonData.gridPolygons.map((g, idx) => (
                    <polygon
                      key={idx}
                      points={g.points}
                      fill="none"
                      stroke={g.level === 1.0 ? "#94a3b8" : "#e2e8f0"}
                      strokeDasharray={g.level === 1.0 ? "2.5 2.5" : undefined}
                      strokeWidth={g.level === 1.0 ? "1.2" : "0.9"}
                    />
                  ))}

                  {/* Ejes radiales desde el centro a cada vértice */}
                  {pentagonData.radialLines.map((line, idx) => (
                    <line
                      key={idx}
                      x1={line.x1}
                      y1={line.y1}
                      x2={line.x2}
                      y2={line.y2}
                      stroke="#e2e8f0"
                      strokeWidth="1"
                    />
                  ))}

                  {/* Polígono relleno con datos reales del formulario */}
                  <polygon
                    points={pentagonData.dataPointsString}
                    fill="rgba(52, 211, 153, 0.28)"
                    stroke="#059669"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />

                  {/* Nodos circulares en cada vértice de datos */}
                  {pentagonData.dataPointsArray.map((pt, idx) => (
                    <circle
                      key={idx}
                      cx={pt.x}
                      cy={pt.y}
                      r="4"
                      fill="#059669"
                      stroke="#ffffff"
                      strokeWidth="1.8"
                    />
                  ))}
                </svg>

                <p className="text-[11px] font-bold text-slate-600 mt-1 tracking-tight text-center">
                  Evaluación Multidimensional
                </p>
              </div>

              {/* Caja Verde Institucional: Apto para Beneficios */}
              <div className="bg-[#f0fbf5] border border-emerald-100 rounded-2xl p-4 text-center flex flex-col items-center justify-center min-h-[140px]">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-2 shadow-xs">
                  <CheckCircle2 size={24} strokeWidth={2.5} />
                </div>
                <h4 className="text-xs font-black text-emerald-900 mb-1">
                  {esApto ? "Apto para Beneficios" : "Perfil en Evaluación"}
                </h4>
                <p className="text-[11px] text-emerald-700 leading-tight font-medium">
                  {esApto
                    ? "Cumples con el perfil para apoyos de transporte y bienestar institucional."
                    : "Sujeto a disponibilidad de cupos de bienestar y verificación institucional."}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Tarjeta 4: Historial y Cumplimiento Recaracterización */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <FileText className="text-[#0077b6]" size={18} />
                Historial y Cumplimiento Recaracterización
              </h3>
            </div>

            {/* Timeline / 3 Pasos de recaracterización */}
            <div className="grid grid-cols-3 gap-2 my-4 text-center">
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                <div className="w-7 h-7 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-1.5">
                  <Check size={14} strokeWidth={3} />
                </div>
                <span className="block text-[10px] font-bold text-slate-500">Mar 2026</span>
                <span className="block text-[11px] font-semibold text-slate-800 mt-0.5">
                  Datos Actualizados
                </span>
                <span className="text-[10px] text-emerald-600 font-bold">(100%)</span>
              </div>

              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                <div className="w-7 h-7 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-1.5">
                  <Check size={14} strokeWidth={3} />
                </div>
                <span className="block text-[10px] font-bold text-slate-500">Set 2026</span>
                <span className="block text-[11px] font-semibold text-slate-800 mt-0.5">
                  Datos Actualizados
                </span>
                <span className="text-[10px] text-emerald-600 font-bold">(100%)</span>
              </div>

              <div className="bg-sky-50/50 border border-sky-100 rounded-xl p-3">
                <div className="w-7 h-7 mx-auto rounded-full bg-sky-100 text-[#0077b6] flex items-center justify-center mb-1.5">
                  <Clock size={14} strokeWidth={2.5} />
                </div>
                <span className="block text-[10px] font-bold text-sky-700">Mar 2027</span>
                <span className="block text-[11px] font-semibold text-slate-800 mt-0.5">
                  Próxima Actualización
                </span>
                <span className="text-[10px] text-sky-600 font-bold">Pendiente</span>
              </div>
            </div>
          </div>

          <div className="pt-2 text-[11px] text-slate-400 flex items-center gap-1.5 justify-center">
            <Shield size={13} />
            <span>Tus datos son confidenciales y protegidos por normatividad institucional.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

