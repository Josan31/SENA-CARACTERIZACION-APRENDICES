"use client";

import { useCallback, useEffect, useState } from "react";
import { MetricCard } from "@/components/admin/MetricCard";
import { QuickActionCard } from "@/components/admin/QuickActionCard";
import { AdminBanner } from "@/components/admin/AdminBanner";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { rolLabel } from "@/lib/roles";
import { apiClient } from "@/lib/api-client";
import { BarChart2, Loader2, RefreshCw, Zap } from "lucide-react";

interface EstadisticasPanel {
  aprendicesActivos: number;
  fichasActivas: number;
  usuariosActivos: number;
  caracterizacionesCompletas: number;
  caracterizacionesEnCurso: number;
  caracterizacionesPendienteActualizar: number;
  aprendicesSinIniciar: number;
  aprendicesConCaracterizacionCompleta: number;
  aprendicesConCaracterizacionEnCurso: number;
  aprendicesConCaracterizacionPendienteActualizar: number;
  generadoEn: string;
  cacheTtlSegundos: number;
}

const QUICK_ACTIONS = [
  {
    id: "forms",
    href: "/admin/formularios",
    title: "Ir a Formularios",
    description:
      "Accede y completa tus caracterizaciones de salud, socioeconómica, y perfil formativo.",
    buttonLabel: "Ir a Formularios",
    icon: "lucide:clipboard-edit",
  },
  {
    id: "results",
    href: "/admin/resultados",
    title: "Ver Resultados",
    description:
      "Consulta tu historial de datos y el estado de tus caracterizaciones completadas.",
    buttonLabel: "Ver Resultados",
    icon: "lucide:file-search",
  },
  {
    id: "aprendices",
    href: "/admin/aprendices",
    title: "Cargar Aprendices",
    description:
      "Carga masiva por CSV, generador por fichas y matrícula en el sistema.",
    buttonLabel: "Cargar Aprendices",
    icon: "lucide:users",
  },
  {
    id: "profile",
    href: "/admin/perfil",
    title: "Gestionar Perfil",
    description:
      "Actualiza tu información básica, localización y datos de contacto.",
    buttonLabel: "Gestionar Perfil",
    icon: "lucide:user-cog",
  },
] as const;

export default function AdminHomePage() {
  const user = useCurrentUser();
  const [stats, setStats] = useState<EstadisticasPanel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const cargarEstadisticas = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await apiClient.get<EstadisticasPanel>("/admin/estadisticas");
      setStats(data ?? null);
    } catch {
      setStats(null);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarEstadisticas();
  }, [cargarEstadisticas]);

  const nombre = user?.nombre?.trim() || "—";
  const rol = rolLabel(user?.rol);
  const regionalCentro =
    [user?.regional, user?.centro]
      .filter((valor): valor is string => !!valor && valor.trim() !== "")
      .join(" · ") || "No registrado";

  return (
    <div className="flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        {/* Nombre, rol y regional */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-xl font-black text-sena-navy tracking-tight sm:text-2xl md:text-3xl">
              Bienvenido(a), {nombre}
            </h1>
            {/* Cerrar sesión — solo en móvil, aquí junto al título */}
            <div className="shrink-0 sm:hidden">
              <LogoutButton className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-50" />
            </div>
          </div>
          <div className="mt-2 space-y-1 text-sm font-medium text-gray-500">
            <p className="flex items-center gap-2">
              <span className="font-semibold text-sena-green">Rol:</span>
              <span className="truncate">{rol}</span>
            </p>
            <p className="flex items-center gap-2">
              <span className="shrink-0 font-semibold text-sena-green">Regional / Centro:</span>
              <span className="truncate">{regionalCentro}</span>
            </p>
          </div>
        </div>

        {/* Bloque derecho: SENA + cerrar sesión — solo desktop */}
        <div className="hidden sm:flex shrink-0 flex-col items-end gap-3">
          <div className="flex items-center gap-2 select-none">
            <div className="text-right leading-none">
              <p className="text-xl font-black text-sena-green tracking-tight">SENA</p>
              <p className="text-[10px] font-semibold text-gray-500 leading-tight max-w-[110px] text-right">
                Tecnología e innovación para un mejor país
              </p>
            </div>
          </div>
          <LogoutButton className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-50" />
        </div>
      </div>

      <AdminBanner />

      <section aria-labelledby="metrics-heading">
        <h2 id="metrics-heading" className="mb-4 flex items-center gap-2 text-lg font-bold text-sena-navy">
          <BarChart2 size={20} className="text-sena-green" strokeWidth={2.5} />
          Información básica
        </h2>
        {loading ? (
          <div className="flex items-center justify-center gap-3 rounded-2xl border border-gray-100 bg-white p-8 text-sm font-semibold text-gray-500">
            <Loader2 size={20} className="animate-spin text-sena-green" />
            Cargando información...
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-red-100 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-red-600">No se pudo cargar. Reintentar</p>
            <button
              type="button"
              onClick={cargarEstadisticas}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <RefreshCw size={14} />
              Reintentar
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              { id: "aprendices", label: "Aprendices activos", value: stats?.aprendicesActivos ?? "Sin datos", icon: "lucide:users" },
              { id: "fichas", label: "Fichas activas", value: stats?.fichasActivas ?? "Sin datos", icon: "lucide:book-open" },
              { id: "completas", label: "Caracterizaciones completas", value: stats?.caracterizacionesCompletas ?? "Sin datos", icon: "lucide:clipboard-check" },
              { id: "encurso", label: "Caracterizaciones en curso", value: stats?.caracterizacionesEnCurso ?? "Sin datos", icon: "lucide:clipboard-list" },
              { id: "sininiciar", label: "Aprendices sin iniciar", value: stats?.aprendicesSinIniciar ?? "Sin datos", icon: "lucide:clipboard-x" },
            ].map((m) => (
              <MetricCard key={m.id} {...m} />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="actions-heading">
        <h2 id="actions-heading" className="mb-4 flex items-center gap-2 text-lg font-bold text-sena-navy">
          <Zap size={20} className="text-sena-green" strokeWidth={2.5} />
          Accesos rápidos
        </h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {QUICK_ACTIONS.map((action) => (
            <QuickActionCard key={action.id} {...action} />
          ))}
        </div>
      </section>
    </div>
  );
}
