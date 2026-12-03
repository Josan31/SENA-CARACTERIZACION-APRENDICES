"use client";

import React from "react";
import Image from "next/image";
import { Download, Eye, Sparkles, CheckCircle2, ShieldCheck, Accessibility } from "lucide-react";

export interface AccessibleSvgChartData {
  id: string;
  titulo: string;
  subtitulo: string;
  fraseExplicativa: string;
  tipo: "donut" | "barras";
  porcentajePrincipal: number;
  etiquetaPrincipal: string;
  datos: {
    etiqueta: string;
    valor: number;
    porcentaje: number;
    color: string;
    patternId: string;
  }[];
}

export const GRAFICOS_ACCESIBLES_EJEMPLO: AccessibleSvgChartData[] = [
  {
    id: "salud-regimen",
    titulo: "Régimen de Afiliación en Salud",
    subtitulo: "Distribución de aprendices por tipo de seguridad social en salud",
    fraseExplicativa: "El 68 % de los aprendices cuenta con afiliación al Régimen Contributivo.",
    tipo: "donut",
    porcentajePrincipal: 68,
    etiquetaPrincipal: "Contributivo",
    datos: [
      { etiqueta: "Régimen Contributivo", valor: 68, porcentaje: 68, color: "#0072B2", patternId: "stripes-blue" },
      { etiqueta: "Régimen Subsidiado", valor: 28, porcentaje: 28, color: "#D55E00", patternId: "dots-orange" },
      { etiqueta: "Sin Afiliación / Trámite", valor: 4, porcentaje: 4, color: "#009E73", patternId: "cross-green" },
    ],
  },
  {
    id: "socio-estrato",
    titulo: "Estrato Socioeconómico de la Vivienda",
    subtitulo: "Nivel de estratificación residencial del núcleo familiar",
    fraseExplicativa: "El 74 % de los aprendices reside en viviendas de estratos 1 y 2.",
    tipo: "barras",
    porcentajePrincipal: 74,
    etiquetaPrincipal: "Estrato 1 y 2",
    datos: [
      { etiqueta: "Estrato 1 (Bajo - Bajo)", valor: 38, porcentaje: 38, color: "#D55E00", patternId: "dots-orange" },
      { etiqueta: "Estrato 2 (Bajo)", valor: 36, porcentaje: 36, color: "#0072B2", patternId: "stripes-blue" },
      { etiqueta: "Estrato 3 (Medio - Bajo)", valor: 22, porcentaje: 22, color: "#009E73", patternId: "cross-green" },
      { etiqueta: "Estrato 4 o superior", valor: 4, porcentaje: 4, color: "#CC79A7", patternId: "lines-purple" },
    ],
  },
  {
    id: "salud-vacunacion",
    titulo: "Esquema de Vacunación e Inmunización",
    subtitulo: "Cumplimiento del esquema biológico institucional",
    fraseExplicativa: "El 92 % de los aprendices tiene su esquema de vacunación completo.",
    tipo: "donut",
    porcentajePrincipal: 92,
    etiquetaPrincipal: "Completo",
    datos: [
      { etiqueta: "Esquema Completo (3+ dosis)", valor: 92, porcentaje: 92, color: "#009E73", patternId: "cross-green" },
      { etiqueta: "Esquema En Curso / Incompleto", valor: 8, porcentaje: 8, color: "#D55E00", patternId: "dots-orange" },
    ],
  },
  {
    id: "ocupacional-trabajo",
    titulo: "Situación Laboral y Ocupacional",
    subtitulo: "Dedicación del aprendiz durante su proceso formativo",
    fraseExplicativa: "El 81 % se dedica exclusivamente a su proceso de aprendizaje en el SENA.",
    tipo: "barras",
    porcentajePrincipal: 81,
    etiquetaPrincipal: "Solo Formación",
    datos: [
      { etiqueta: "Exclusivo Formación SENA", valor: 81, porcentaje: 81, color: "#0072B2", patternId: "stripes-blue" },
      { etiqueta: "Trabajo Ocasional / Informal", valor: 14, porcentaje: 14, color: "#E69F00", patternId: "dots-orange" },
      { etiqueta: "Trabajo Formal / Contrato", valor: 5, porcentaje: 5, color: "#CC79A7", patternId: "lines-purple" },
    ],
  },
];

export default function GraficosVectorialesAccesibles({
  graficos = GRAFICOS_ACCESIBLES_EJEMPLO,
}: {
  graficos?: AccessibleSvgChartData[];
}) {
  // Descargar gráfico como archivo SVG (Blob nativo)
  const descargarComoSvg = (chart: AccessibleSvgChartData) => {
    const svgElement = document.getElementById(`svg-chart-${chart.id}`);
    if (!svgElement) return;

    const svgXml = new XMLSerializer().serializeToString(svgElement);
    const blob = new Blob([svgXml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `grafico_vectorial_${chart.id}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Descargar gráfico como imagen PNG
  const descargarComoPng = (chart: AccessibleSvgChartData) => {
    const svgElement = document.getElementById(`svg-chart-${chart.id}`);
    if (!svgElement) return;

    const svgXml = new XMLSerializer().serializeToString(svgElement);
    const blob = new Blob([svgXml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new window.Image();

    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1000;
      canvas.height = 540;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pngUrl = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = pngUrl;
        a.download = `grafico_${chart.id}.png`;
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div className="space-y-6">
      {/* ── Banner de Accesibilidad Cognitiva y Visual ── */}
      <div className="rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 border border-emerald-200/80 p-4 sm:p-5 flex items-start justify-between gap-3.5 shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="h-10 w-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Accessibility size={22} />
          </div>
          <div className="space-y-1 text-xs text-slate-700">
            <h3 className="font-extrabold text-sena-navy text-sm flex items-center gap-2">
              <span>Gráficos Vectoriales Accesibles y de Lectura Fácil</span>
              <span className="text-[10px] font-black uppercase text-emerald-800 bg-emerald-200/60 px-2 py-0.5 rounded-md">
                Aptos para daltonismo
              </span>
            </h3>
            <p className="leading-relaxed">
              Diseñados con la paleta de alto contraste <strong>Okabe-Ito</strong>, patrones geométricos de relleno (<code className="bg-white/80 px-1 py-0.5 rounded text-[11px]">&lt;pattern&gt;</code>), porcentajes directos y frases simples en lenguaje claro para personas que no comprenden tablas estadísticas convencionales.
            </p>
          </div>
        </div>
        <Image
          src="/sena-logo-reporte.png"
          alt="Logotipo SENA"
          width={38}
          height={38}
          className="object-contain shrink-0 hidden sm:block"
        />
      </div>

      {/* ── Galería de Gráficos SVG ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {graficos.map((chart) => (
          <article
            key={chart.id}
            className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow"
          >
            <div>
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h4 className="text-sm font-extrabold text-sena-navy leading-tight">
                    {chart.titulo}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">{chart.subtitulo}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 shrink-0">
                  <CheckCircle2 size={12} className="text-emerald-600" />
                  SVG Accesible
                </span>
              </div>

              {/* Contenedor del SVG inline responsivo */}
              <div className="my-3 bg-[#fafcfb] rounded-xl border border-slate-100 p-2 overflow-hidden flex items-center justify-center">
                <svg
                  id={`svg-chart-${chart.id}`}
                  viewBox="0 0 500 270"
                  className="w-full h-auto max-h-64"
                  role="img"
                  aria-labelledby={`title-${chart.id} desc-${chart.id}`}
                >
                  <title id={`title-${chart.id}`}>{chart.titulo}</title>
                  <desc id={`desc-${chart.id}`}>{chart.fraseExplicativa}</desc>

                  {/* Definición de patrones para daltonismo */}
                  <defs>
                    <pattern id="stripes-blue" width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
                      <rect width="8" height="8" fill="#0072B2" />
                      <line x1="0" y1="0" x2="0" y2="8" stroke="#ffffff" strokeWidth="2.5" />
                    </pattern>
                    <pattern id="dots-orange" width="10" height="10" patternUnits="userSpaceOnUse">
                      <rect width="10" height="10" fill="#D55E00" />
                      <circle cx="5" cy="5" r="2.5" fill="#ffffff" />
                    </pattern>
                    <pattern id="cross-green" width="10" height="10" patternUnits="userSpaceOnUse">
                      <rect width="10" height="10" fill="#009E73" />
                      <path d="M 0 5 L 10 5 M 5 0 L 5 10" stroke="#ffffff" strokeWidth="2" />
                    </pattern>
                    <pattern id="lines-purple" width="8" height="8" patternTransform="rotate(-45)" patternUnits="userSpaceOnUse">
                      <rect width="8" height="8" fill="#CC79A7" />
                      <line x1="0" y1="0" x2="0" y2="8" stroke="#ffffff" strokeWidth="2" />
                    </pattern>
                  </defs>

                  {/* Fondo blanco institucional */}
                  <rect x="0" y="0" width="500" height="270" fill="#ffffff" rx="12" />

                  {/* RENDERIZADO TIPO DONUT */}
                  {chart.tipo === "donut" && (
                    <g transform="translate(140, 120)">
                      {/* Círculo base gris */}
                      <circle cx="0" cy="0" r="75" fill="none" stroke="#e2e8f0" strokeWidth="26" />
                      {/* Arco principal destacado */}
                      <circle
                        cx="0"
                        cy="0"
                        r="75"
                        fill="none"
                        stroke={`url(#${chart.datos[0].patternId})`}
                        strokeWidth="26"
                        strokeDasharray={`${(chart.porcentajePrincipal / 100) * 471} 471`}
                        strokeLinecap="round"
                        transform="rotate(-90)"
                      />
                      {/* Porcentaje gigante legible en el centro */}
                      <text x="0" y="8" textAnchor="middle" fontSize="36" fontWeight="900" fill="#00304d" fontFamily="system-ui, sans-serif">
                        {chart.porcentajePrincipal}%
                      </text>
                      <text x="0" y="28" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569" fontFamily="system-ui, sans-serif">
                        {chart.etiquetaPrincipal}
                      </text>

                      {/* Leyendas directas a la derecha */}
                      <g transform="translate(130, -50)">
                        {chart.datos.map((d, idx) => (
                          <g key={idx} transform={`translate(0, ${idx * 40})`}>
                            <rect x="0" y="0" width="18" height="18" rx="4" fill={`url(#${d.patternId})`} stroke="#cbd5e1" strokeWidth="1" />
                            <text x="26" y="14" fontSize="13" fontWeight="800" fill="#00304d" fontFamily="system-ui, sans-serif">
                              {d.porcentaje} %
                            </text>
                            <text x="75" y="14" fontSize="11" fontWeight="500" fill="#475569" fontFamily="system-ui, sans-serif">
                              {d.etiqueta}
                            </text>
                          </g>
                        ))}
                      </g>
                    </g>
                  )}

                  {/* RENDERIZADO TIPO BARRAS HORIZONTALES */}
                  {chart.tipo === "barras" && (
                    <g transform="translate(30, 30)">
                      {chart.datos.map((d, idx) => {
                        const y = idx * 46;
                        const barWidth = Math.max(15, (d.porcentaje / 100) * 280);
                        return (
                          <g key={idx} transform={`translate(0, ${y})`}>
                            {/* Etiqueta directa */}
                            <text x="0" y="12" fontSize="11" fontWeight="700" fill="#1e293b" fontFamily="system-ui, sans-serif">
                              {d.etiqueta}
                            </text>
                            {/* Barra de fondo */}
                            <rect x="0" y="18" width="350" height="16" rx="6" fill="#f1f5f9" />
                            {/* Barra con patrón accesible */}
                            <rect
                              x="0"
                              y="18"
                              width={barWidth}
                              height="16"
                              rx="6"
                              fill={`url(#${d.patternId})`}
                              stroke="#cbd5e1"
                              strokeWidth="0.5"
                            />
                            {/* Porcentaje junto a la barra */}
                            <text
                              x={barWidth + 10}
                              y="31"
                              fontSize="12"
                              fontWeight="900"
                              fill="#00304d"
                              fontFamily="system-ui, sans-serif"
                            >
                              {d.porcentaje} %
                            </text>
                          </g>
                        );
                      })}
                    </g>
                  )}

                  {/* Frase simple explicativa al pie del SVG */}
                  <g transform="translate(250, 245)">
                    <rect x="-240" y="-16" width="480" height="28" rx="8" fill="#f0faf7" stroke="#bce8d7" strokeWidth="1" />
                    <text x="0" y="3" textAnchor="middle" fontSize="11" fontWeight="800" fill="#00583a" fontFamily="system-ui, sans-serif">
                      💡 {chart.fraseExplicativa}
                    </text>
                  </g>
                </svg>
              </div>

              {/* Frase accesible en texto plano para lectores de pantalla */}
              <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl p-3 text-xs text-emerald-900 font-semibold flex items-center gap-2">
                <span className="text-sm">📌</span>
                <span>{chart.fraseExplicativa}</span>
              </div>
            </div>

            {/* Botones de Descarga del gráfico */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => descargarComoSvg(chart)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors cursor-pointer"
                title="Descargar archivo vectorial en formato .SVG"
              >
                <Download size={13} />
                <span>Descargar .SVG</span>
              </button>

              <button
                type="button"
                onClick={() => descargarComoPng(chart)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sena-green hover:bg-sena-green-dark text-white font-bold transition-all shadow-xs cursor-pointer"
                title="Descargar imagen de alta resolución en formato .PNG"
              >
                <Download size={13} />
                <span>Descargar .PNG</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

