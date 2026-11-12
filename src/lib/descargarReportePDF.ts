"use client";

import React from "react";
import ReporteDocumentoPDF, { ReporteDocumentoProps } from "@/components/reportes/ReporteDocumentoPDF";

export interface DescargarReporteParams {
  opcion: "pdf" | "zip" | "svg" | "ejecutivo" | "graficos";
  datosAprendiz: ReporteDocumentoProps["datosAprendiz"];
  secciones: ReporteDocumentoProps["secciones"];
  respuestas: ReporteDocumentoProps["respuestas"];
  elementoGraficoRef?: HTMLElement | null;
}

/**
 * Genera y descarga el PDF en el cliente usando pdf().toBlob() de @react-pdf/renderer.
 * Cumple con la nomenclatura: reporte_[opcion]_[documento]_[AAAA-MM-DD].pdf
 */
export async function descargarReportePDF({
  opcion,
  datosAprendiz,
  secciones,
  respuestas,
  elementoGraficoRef,
}: DescargarReporteParams): Promise<{ success: boolean; filename?: string; error?: string }> {
  try {
    // 1. Cargar dinámicamente @react-pdf/renderer solo en cliente para evitar fallos de SSR
    const { pdf } = await import("@react-pdf/renderer");

    // 2. Si la opción es de imágenes ("zip") y hay un elemento HTML para capturar, usar html-to-image
    let graficoCapturadoUrl: string | null = null;
    if (opcion === "zip" && elementoGraficoRef) {
      try {
        const { toPng } = await import("html-to-image");
        graficoCapturadoUrl = await toPng(elementoGraficoRef, {
          quality: 0.95,
          pixelRatio: 2,
        });
      } catch (imgErr) {
        console.warn("No se pudo capturar el gráfico HTML, continuando con gráfico vectorial:", imgErr);
      }
    }

    // 3. Crear el documento react-pdf
    const docElement = React.createElement(ReporteDocumentoPDF, {
      opcion,
      datosAprendiz,
      secciones,
      respuestas,
      graficoCapturadoUrl,
    });

    // 4. Renderizar a Blob en memoria del navegador
    const blob = await pdf(docElement as any).toBlob();

    // 5. Construir el nombre de archivo exacto: reporte_[opcion]_[documento]_[AAAA-MM-DD].pdf
    const fechaHoy = new Date().toISOString().split("T")[0];
    const docLimpio = (datosAprendiz.documento || "anonimo").replace(/[^a-zA-Z0-9]/g, "");
    const nombreArchivo = `reporte_${opcion}_${docLimpio}_${fechaHoy}.pdf`;

    // 6. Descargar el archivo mediante un enlace temporal en el DOM
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = nombreArchivo;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Liberar memoria
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1500);

    return { success: true, filename: nombreArchivo };
  } catch (error: any) {
    console.error("Error al generar el PDF del reporte:", error);
    return {
      success: false,
      error: error?.message || "Ocurrió un error inesperado al procesar el documento PDF.",
    };
  }
}
