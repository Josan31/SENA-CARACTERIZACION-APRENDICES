"use client";

import React from "react";

const SIN_DATOS = "Sin datos";

export default function PanelResultadosCaracterizacion() {
  return (
    <div className="w-full min-w-0 space-y-4 sm:space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <h2 className="text-base font-black text-sena-navy">Diagnóstico de Caracterización</h2>
        </div>
        <p className="mt-4 text-sm font-semibold text-slate-500">{SIN_DATOS}</p>
        <p className="mt-1 text-xs font-medium text-slate-400">
          No hay resultados reales agregados para mostrar.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800">Resumen Diagnóstico de Salud (Física)</h3>
          <p className="mt-4 text-xs font-semibold text-slate-500">{SIN_DATOS}</p>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800">Esquema de Vacunación e Inmunización</h3>
          <p className="mt-4 text-xs font-semibold text-slate-500">{SIN_DATOS}</p>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800">Perfil Socioeconómico y Cobertura</h3>
          <p className="mt-4 text-xs font-semibold text-slate-500">{SIN_DATOS}</p>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800">Historial y Cumplimiento Recaracterización</h3>
          <p className="mt-4 text-xs font-semibold text-slate-500">{SIN_DATOS}</p>
        </section>
      </div>
    </div>
  );
}
