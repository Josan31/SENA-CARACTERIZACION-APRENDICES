"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Download, BarChart2, PieChart, CheckCircle2, FileImage } from "lucide-react";

export interface PreguntaGraficoItem {
  id: string;
  pregunta: string;
  categoria: string;
  totalRespuestas: number;
  tipo: "barras" | "donut";
  opciones: {
    label: string;
    conteo: number;
    porcentaje: number;
    color: string;
  }[];
}

export const PREGUNTAS_GRAFICOS_DEFECTO: PreguntaGraficoItem[] = [
  {
    id: "regimen-salud",
    categoria: "Salud y Seguridad Social",
    pregunta: "¿A qué régimen de seguridad social en salud perteneces actualmente?",
    totalRespuestas: 148,
    tipo: "donut",
    opciones: [
      { label: "Régimen Contributivo (Cotizante / Beneficiario)", conteo: 98, porcentaje: 66, color: "#008f4c" },
      { label: "Régimen Subsidiado (Sisbén)", conteo: 42, porcentaje: 28, color: "#00304d" },
      { label: "Régimen Especial (Fuerzas Militares / Magisterio)", conteo: 5, porcentaje: 4, color: "#159b83" },
      { label: "Sin Afiliación / En trámite", conteo: 3, porcentaje: 2, color: "#e11d48" },
    ],
  },
  {
    id: "estrato-vivienda",
    categoria: "Situación Socioeconómica",
    pregunta: "¿Cuál es el estrato socioeconómico de la vivienda donde habitas?",
    totalRespuestas: 148,
    tipo: "barras",
    opciones: [
      { label: "Estrato 1 (Bajo - Bajo)", conteo: 56, porcentaje: 38, color: "#008f4c" },
      { label: "Estrato 2 (Bajo)", conteo: 53, porcentaje: 36, color: "#159b83" },
      { label: "Estrato 3 (Medio - Bajo)", conteo: 33, porcentaje: 22, color: "#00304d" },
      { label: "Estrato 4 o superior", conteo: 6, porcentaje: 4, color: "#f59e0b" },
    ],
  },
  {
    id: "esquema-covid",
    categoria: "Inmunización y Bioseguridad",
    pregunta: "¿Cuenta con el esquema de vacunación contra COVID-19?",
    totalRespuestas: 148,
    tipo: "donut",
    opciones: [
      { label: "Esquema Completo (3 o más dosis)", conteo: 135, porcentaje: 91, color: "#008f4c" },
      { label: "Esquema Incompleto (1 o 2 dosis)", conteo: 11, porcentaje: 8, color: "#f59e0b" },
      { label: "Sin Vacunación", conteo: 2, porcentaje: 1, color: "#e11d48" },
    ],
  },
  {
    id: "situacion-laboral",
    categoria: "Perfil Ocupacional",
    pregunta: "¿Cuál es su situación laboral y de ocupación durante la formación?",
    totalRespuestas: 148,
    tipo: "barras",
    opciones: [
      { label: "Dedicación Exclusiva a Formación SENA", conteo: 118, porcentaje: 80, color: "#008f4c" },
      { label: "Trabajo Ocasional / Informal", conteo: 21, porcentaje: 14, color: "#159b83" },
      { label: "Trabajo Formal (Contrato laboral)", conteo: 9, porcentaje: 6, color: "#00304d" },
    ],
  },
  {
    id: "tenencia-vivienda",
    categoria: "Situación Socioeconómica",
    pregunta: "¿Cuál es el tipo de tenencia de la vivienda familiar?",
    totalRespuestas: 148,
    tipo: "donut",
    opciones: [
      { label: "Arrendada / En alquiler", conteo: 74, porcentaje: 50, color: "#00304d" },
      { label: "Propia (Pagada o en amortización)", conteo: 47, porcentaje: 32, color: "#008f4c" },
      { label: "Familiar / Prestada sin costo", conteo: 27, porcentaje: 18, color: "#159b83" },
    ],
  },
  {
    id: "nivel-educativo-previo",
    categoria: "Trayectoria Formativa",
    pregunta: "¿Cuál fue el último nivel educativo aprobado antes de ingresar al SENA?",
    totalRespuestas: 148,
    tipo: "barras",
    opciones: [
      { label: "Bachiller Académico / Técnico", conteo: 96, porcentaje: 65, color: "#008f4c" },
      { label: "Técnico Laboral SENA previo", conteo: 31, porcentaje: 21, color: "#159b83" },
      { label: "Universitario / Educación Superior incompleta", conteo: 21, porcentaje: 14, color: "#00304d" },
    ],
  },
];

export default function GraficosIndividualesPreguntas({
  preguntas = PREGUNTAS_GRAFICOS_DEFECTO,
}: {
  preguntas?: PreguntaGraficoItem[];
}) {
  const [descargandoId, setDescargandoId] = useState<string | null>(null);

  // Descargar gráfico como SVG Blob
  const descargarSvgIndividual = (item: PreguntaGraficoItem) => {
    const svgElem = document.getElementById(`chart-pregunta-${item.id}`);
    if (!svgElem) return;

    const xml = new XMLSerializer().serializeToString(svgElem);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `grafico_pregunta_${item.id}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Descargar gráfico como imagen PNG
  const descargarPngIndividual = (item: PreguntaGraficoItem) => {
    setDescargandoId(item.id);
    const svgElem = document.getElementById(`chart-pregunta-${item.id}`);
    if (!svgElem) {
      setDescargandoId(null);
      return;
    }

    const xml = new XMLSerializer().serializeToString(svgElem);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new window.Image();

    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1000;
      canvas.height = 560;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pngUrl = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = pngUrl;
        a.download = `grafico_pregunta_${item.id}.png`;
        a.click();
      }
      URL.revokeObjectURL(url);
      setDescargandoId(null);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      setDescargandoId(null);
    };

    img.src = url;
  };

  return (
    <div className="space-y-6">
      {/* ── Encabezado de la Sección de Gráficos Individuales ── */}
      <div className="rounded-2xl border border-teal-200/80 bg-gradient-to-r from-teal-50 via-sky-50 to-emerald-50 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#008f4c] text-white flex items-center justify-center shrink-0">
            <PieChart size={22} />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[#00304d]">
              Gráficos Individuales por Pregunta de Selección Múltiple
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Visualización estadística desagregada de cada ítem del formulario con porcentajes, conteo de respuestas y exportación individual.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Image
            src="/sena-logo-reporte.png"
            alt="SENA"
            width={34}
            height={34}
            className="object-contain"
          />
          <div className="text-xs font-bold text-[#008f4c] bg-white/90 border border-emerald-200 px-3 py-1.5 rounded-xl shadow-xs">
            {preguntas.length} Preguntas Analizadas
          </div>
        </div>
      </div>

      {/* ── Parrilla de Gráficos por Pregunta ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {preguntas.map((item, index) => {
          return (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                {/* Categoría y Número de Pregunta */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-100">
                    {item.categoria}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    Pregunta #{index + 1} • {item.totalRespuestas} respuestas
                  </span>
                </div>

                {/* Título de la Pregunta */}
                <h4 className="text-xs sm:text-sm font-bold text-[#00304d] leading-snug mb-4">
                  {item.pregunta}
                </h4>

                {/* Render de Gráfico SVG Vectorial Inline */}
                <div className="w-full bg-slate-50/70 border border-slate-100 rounded-xl p-3 flex items-center justify-center min-h-[220px]">
                  {item.tipo === "donut" ? (
                    <svg
                      id={`chart-pregunta-${item.id}`}
                      viewBox="0 0 400 240"
                      className="w-full h-auto max-h-[210px]"
                      role="img"
                      aria-labelledby={`title-${item.id}`}
                    >
                      <title id={`title-${item.id}`}>{item.pregunta}</title>
                      {/* Fondo limpio */}
                      <rect width="400" height="240" fill="#ffffff" rx="8" />

                      {/* Donut central con arcos SVG simplificados */}
                      <g transform="translate(100, 120)">
                        <circle cx="0" cy="0" r="65" fill="#f1f5f9" />
                        
                        {/* Segmento 1 */}
                        <circle
                          cx="0"
                          cy="0"
                          r="50"
                          fill="none"
                          stroke={item.opciones[0]?.color || "#008f4c"}
                          strokeWidth="28"
                          strokeDasharray={`${(item.opciones[0]?.porcentaje || 0) * 3.14} 314`}
                          transform="rotate(-90)"
                        />
                        {/* Segmento 2 */}
                        {item.opciones[1] && (
                          <circle
                            cx="0"
                            cy="0"
                            r="50"
                            fill="none"
                            stroke={item.opciones[1].color}
                            strokeWidth="28"
                            strokeDasharray={`${item.opciones[1].porcentaje * 3.14} 314`}
                            strokeDashoffset={`-${(item.opciones[0]?.porcentaje || 0) * 3.14}`}
                            transform="rotate(-90)"
                          />
                        )}
                        {/* Centro blanco */}
                        <circle cx="0" cy="0" r="36" fill="#ffffff" />
                        <text
                          x="0"
                          y="2"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill="#00304d"
                          fontSize="16"
                          fontWeight="bold"
                        >
                          {item.opciones[0]?.porcentaje}%
                        </text>
                        <text
                          x="0"
                          y="18"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill="#64748b"
                          fontSize="8"
                        >
                          Mayoría
                        </text>
                      </g>

                      {/* Leyendas a la derecha con porcentaje y conteo */}
                      <g transform="translate(195, 30)">
                        {item.opciones.map((opt, oIdx) => {
                          const yPos = oIdx * 45;
                          return (
                            <g key={oIdx} transform={`translate(0, ${yPos})`}>
                              <rect width="10" height="10" rx="3" fill={opt.color} />
                              <text x="16" y="9" fill="#00304d" fontSize="9" fontWeight="bold">
                                {opt.porcentaje}% ({opt.conteo})
                              </text>
                              <text x="16" y="22" fill="#64748b" fontSize="7.5">
                                {opt.label.length > 32 ? opt.label.slice(0, 30) + "..." : opt.label}
                              </text>
                            </g>
                          );
                        })}
                      </g>
                    </svg>
                  ) : (
                    <svg
                      id={`chart-pregunta-${item.id}`}
                      viewBox="0 0 400 240"
                      className="w-full h-auto max-h-[210px]"
                      role="img"
                      aria-labelledby={`title-${item.id}`}
                    >
                      <title id={`title-${item.id}`}>{item.pregunta}</title>
                      <rect width="400" height="240" fill="#ffffff" rx="8" />

                      {/* Barras Horizontales con conteo y porcentaje */}
                      <g transform="translate(15, 25)">
                        {item.opciones.map((opt, oIdx) => {
                          const yPos = oIdx * 50;
                          const barWidth = Math.max(12, Math.round((opt.porcentaje / 100) * 230));

                          return (
                            <g key={oIdx} transform={`translate(0, ${yPos})`}>
                              {/* Texto de la etiqueta */}
                              <text x="0" y="10" fill="#00304d" fontSize="8.5" fontWeight="bold">
                                {opt.label.length > 40 ? opt.label.slice(0, 38) + "..." : opt.label}
                              </text>
                              
                              {/* Barra de fondo */}
                              <rect x="0" y="16" width="300" height="12" rx="6" fill="#f1f5f9" />
                              
                              {/* Barra de progreso con color */}
                              <rect x="0" y="16" width={barWidth} height="12" rx="6" fill={opt.color} />
                              
                              {/* Valor numérico y porcentaje */}
                              <text
                                x="310"
                                y="26"
                                fill="#00304d"
                                fontSize="9"
                                fontWeight="bold"
                              >
                                {opt.porcentaje}% ({opt.conteo})
                              </text>
                            </g>
                          );
                        })}
                      </g>
                    </svg>
                  )}
                </div>

                {/* Desglose en tabla simple de fácil lectura */}
                <div className="mt-3 space-y-1.5">
                  {item.opciones.map((opt, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-[11px] py-1 border-b border-slate-50 last:border-0"
                    >
                      <div className="flex items-center gap-2 text-slate-700 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: opt.color }}
                        />
                        <span className="truncate">{opt.label}</span>
                      </div>
                      <div className="flex items-center gap-2 font-bold shrink-0 ml-2">
                        <span className="text-slate-500 font-medium">({opt.conteo} resp.)</span>
                        <span className="text-[#008f4c]">{opt.porcentaje}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Botones de Descarga del Gráfico Individual */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[10px] text-slate-400 font-medium">Exportar este gráfico:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => descargarSvgIndividual(item)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Descargar archivo vectorial .SVG"
                  >
                    <Download size={12} className="text-slate-500" />
                    <span>SVG</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => descargarPngIndividual(item)}
                    disabled={descargandoId === item.id}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    title="Descargar imagen en alta resolución .PNG"
                  >
                    <FileImage size={12} className="text-emerald-700" />
                    <span>PNG</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

