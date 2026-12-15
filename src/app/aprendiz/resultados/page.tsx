"use client";

import React from "react";
import { BarChart3, ChevronLeft } from "lucide-react";
import { useCurrentUser } from "@/hooks/useCurrentUser";

const SIN_DATOS = "Sin datos";

export default function AprendizResultadosPage() {
  const user = useCurrentUser();
  const nombre = user?.nombre?.trim() || SIN_DATOS;

  return (
    <main className="min-h-full w-full bg-[#f1f9fc] px-4 py-6 text-[#173b63] sm:px-6 lg:px-10 font-primary">
      <div className="mx-auto w-full max-w-[1500px] space-y-6">
        <header className="mb-7 flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <button
              type="button"
              aria-label="Volver"
              onClick={() => window.history.back()}
              className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#168c91] shadow-md transition hover:bg-[#e8f8f5] cursor-pointer"
            >
              <ChevronLeft size={25} />
            </button>

            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#00304d] tracking-tight">
                Bienvenido(a), {nombre}
              </h1>
              <p className="mt-1 text-sm text-[#6285a5]">{SIN_DATOS}</p>
            </div>
          </div>

          <div className="hidden shrink-0 text-right sm:block">
            <p className="text-xl font-black leading-none text-[#08713e]">SENA</p>
          </div>
        </header>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <BarChart3 className="text-[#00785a]" size={18} />
            <h2 className="text-2xl font-extrabold tracking-tight text-[#173b63] sm:text-3xl">
              Mis Resultados de Bienestar Y Salud
            </h2>
          </div>
          <p className="text-sm font-bold text-slate-600">{SIN_DATOS}</p>
          <p className="mt-1 text-xs text-slate-500">No hay resultados reales disponibles.</p>
        </section>
      </div>
    </main>
  );
}
