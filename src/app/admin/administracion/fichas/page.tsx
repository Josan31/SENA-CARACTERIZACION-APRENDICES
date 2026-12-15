"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { BackButton } from "@/components/admin/BackButton";
import { apiClient } from "@/lib/api-client";
import {
  activarFicha,
  createFicha,
  desactivarFicha,
  listFichas,
  updateFicha,
  type Ficha,
  type FichaFormData,
} from "@/lib/fichas";

interface CatalogoItem {
  id: string;
  valor: string;
  activo: boolean;
}

type Toast = { type: "success" | "error"; message: string } | null;

const EMPTY_FORM: FichaFormData = {
  numeroFicha: "",
  programaId: "",
  jornadaId: "",
  modalidadId: "",
  nivelFormacionId: "",
  instructorResponsable: "",
};

export default function FichasAdminPage() {
  const [fichas, setFichas] = useState<Ficha[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [activoFilter, setActivoFilter] = useState<"todas" | "true" | "false">("todas");
  const [toast, setToast] = useState<Toast>(null);

  const [form, setForm] = useState<FichaFormData>(EMPTY_FORM);
  const [editing, setEditing] = useState<Ficha | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [programas, setProgramas] = useState<CatalogoItem[]>([]);
  const [jornadas, setJornadas] = useState<CatalogoItem[]>([]);
  const [modalidades, setModalidades] = useState<CatalogoItem[]>([]);
  const [niveles, setNiveles] = useState<CatalogoItem[]>([]);

  function showToast(type: "success" | "error", message: string) {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  }

  const cargarCatalogos = useCallback(async () => {
    try {
      const [p, j, m, n] = await Promise.all([
        apiClient.get<CatalogoItem[]>("/catalogos/programa"),
        apiClient.get<CatalogoItem[]>("/catalogos/jornada"),
        apiClient.get<CatalogoItem[]>("/catalogos/modalidad"),
        apiClient.get<CatalogoItem[]>("/catalogos/nivel_formacion"),
      ]);
      setProgramas(p ?? []);
      setJornadas(j ?? []);
      setModalidades(m ?? []);
      setNiveles(n ?? []);
    } catch {
      // sin catálogos no se puede crear; se muestra error al guardar
    }
  }, []);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await listFichas({ page, limit: 10, search, activo: activoFilter });
      setFichas(data.fichas ?? []);
      setPagination(data.pagination ?? { total: 0, page, limit: 10, totalPages: 1 });
    } catch {
      setFichas([]);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [page, search, activoFilter]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    cargarCatalogos();
  }, [cargarCatalogos]);

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditing(null);
    setFormError(null);
  }

  function handleEdit(ficha: Ficha) {
    setEditing(ficha);
    setFormError(null);
    setForm({
      numeroFicha: ficha.numeroFicha,
      programaId: ficha.programaId,
      jornadaId: ficha.jornadaId,
      modalidadId: ficha.modalidadId,
      nivelFormacionId: ficha.nivelFormacionId,
      instructorResponsable: ficha.instructorResponsable ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function validar(): string | null {
    const numero = form.numeroFicha.trim();
    if (!numero) return "El código de ficha es obligatorio.";
    if (!/^\d+$/.test(numero)) return "El código de ficha debe ser numérico.";
    if (numero.length > 20) return "El código de ficha no puede superar 20 dígitos.";
    if (!form.programaId) return "El programa es obligatorio.";
    if (!form.jornadaId) return "La jornada es obligatoria.";
    if (!form.modalidadId) return "La modalidad es obligatoria.";
    if (!form.nivelFormacionId) return "El nivel de formación es obligatorio.";
    if (form.instructorResponsable.trim().length > 150) return "El instructor responsable no puede superar 150 caracteres.";
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const error = validar();
    if (error) {
      setFormError(error);
      return;
    }
    try {
      setSubmitting(true);
      setFormError(null);
      const payload: FichaFormData = {
        numeroFicha: form.numeroFicha.trim(),
        programaId: form.programaId,
        jornadaId: form.jornadaId,
        modalidadId: form.modalidadId,
        nivelFormacionId: form.nivelFormacionId,
        instructorResponsable: form.instructorResponsable.trim(),
      };
      if (editing) {
        await updateFicha(editing.id, payload);
        showToast("success", `Ficha ${payload.numeroFicha} actualizada correctamente.`);
      } else {
        await createFicha(payload);
        showToast("success", `Ficha ${payload.numeroFicha} creada correctamente.`);
      }
      resetForm();
      await cargar();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "No se pudo guardar la ficha.";
      setFormError(msg);
      showToast("error", msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDesactivar(ficha: Ficha) {
    try {
      await desactivarFicha(ficha.id);
      showToast("success", `Ficha ${ficha.numeroFicha} desactivada.`);
      await cargar();
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "No se pudo desactivar la ficha.");
    }
  }

  async function handleActivar(ficha: Ficha) {
    try {
      await activarFicha(ficha.id);
      showToast("success", `Ficha ${ficha.numeroFicha} activada.`);
      await cargar();
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "No se pudo activar la ficha.");
    }
  }

  const totalPages = useMemo(() => Math.max(1, pagination.totalPages || 1), [pagination.totalPages]);

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-8 max-w-7xl mx-auto w-full">
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 flex items-center gap-3 rounded-2xl px-5 py-3.5 shadow-2xl text-sm font-semibold text-white ${toast.type === "success" ? "bg-sena-green" : "bg-red-500"}`}
        >
          {toast.message}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <BackButton href="/admin/administracion" label="Volver a Administración" />
          <div>
            <h1 className="text-2xl font-black text-sena-navy tracking-tight flex items-center gap-2">
              <BookOpen size={22} className="text-sena-green" />
              Fichas
            </h1>
            <p className="mt-0.5 text-sm font-medium text-gray-500">
              Crea, edita y desactiva fichas de formación. No se eliminan.
            </p>
          </div>
        </div>
        <Link
          href="/admin/aprendices"
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50 transition-all"
        >
          Carga de aprendices
        </Link>
      </div>

      {/* Formulario crear / editar */}
      <form onSubmit={handleSubmit} className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-sena-navy flex items-center gap-2">
            {editing ? <Pencil size={16} /> : <Plus size={16} />}
            {editing ? `Editar ficha ${editing.numeroFicha}` : "Crear nueva ficha"}
          </h2>
          {editing && (
            <button type="button" onClick={resetForm} className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-gray-400 hover:text-red-500" aria-label="Cancelar edición">
              <X size={14} />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-sena-navy uppercase tracking-wide">Código de ficha *</span>
            <input
              type="text"
              inputMode="numeric"
              value={form.numeroFicha}
              onChange={(e) => setForm((f) => ({ ...f, numeroFicha: e.target.value }))}
              placeholder="Ej. 2807893"
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none focus:border-sena-green focus:ring-2 focus:ring-sena-green/20"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-sena-navy uppercase tracking-wide">Programa *</span>
            <select
              value={form.programaId}
              onChange={(e) => setForm((f) => ({ ...f, programaId: e.target.value }))}
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none focus:border-sena-green"
            >
              <option value="">Selecciona un programa</option>
              {programas.map((p) => <option key={p.id} value={p.id}>{p.valor}</option>)}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-sena-navy uppercase tracking-wide">Jornada *</span>
            <select
              value={form.jornadaId}
              onChange={(e) => setForm((f) => ({ ...f, jornadaId: e.target.value }))}
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none focus:border-sena-green"
            >
              <option value="">Selecciona una jornada</option>
              {jornadas.map((j) => <option key={j.id} value={j.id}>{j.valor}</option>)}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-sena-navy uppercase tracking-wide">Modalidad *</span>
            <select
              value={form.modalidadId}
              onChange={(e) => setForm((f) => ({ ...f, modalidadId: e.target.value }))}
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none focus:border-sena-green"
            >
              <option value="">Selecciona una modalidad</option>
              {modalidades.map((m) => <option key={m.id} value={m.id}>{m.valor}</option>)}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-sena-navy uppercase tracking-wide">Nivel de formación *</span>
            <select
              value={form.nivelFormacionId}
              onChange={(e) => setForm((f) => ({ ...f, nivelFormacionId: e.target.value }))}
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none focus:border-sena-green"
            >
              <option value="">Selecciona un nivel</option>
              {niveles.map((n) => <option key={n.id} value={n.id}>{n.valor}</option>)}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-sena-navy uppercase tracking-wide">Instructor responsable</span>
            <input
              type="text"
              value={form.instructorResponsable}
              onChange={(e) => setForm((f) => ({ ...f, instructorResponsable: e.target.value }))}
              maxLength={150}
              placeholder="Opcional"
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none focus:border-sena-green focus:ring-2 focus:ring-sena-green/20"
            />
          </label>
        </div>

        {formError && <p className="text-sm font-semibold text-red-600">{formError}</p>}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sena-green to-sena-green-dark px-5 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
            {submitting ? "Guardando..." : editing ? "Guardar cambios" : "Crear ficha"}
          </button>
          {editing && (
            <button type="button" onClick={resetForm} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-50">
              Cancelar
            </button>
          )}
        </div>
      </form>

      {/* Lista */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="flex items-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-sm focus-within:border-sena-green flex-1">
            <Search size={16} className="shrink-0 text-gray-400" />
            <input
              type="search"
              placeholder="Buscar por código, programa o instructor..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { setPage(1); setSearch(query); } }}
              className="flex-1 bg-transparent text-sm font-medium outline-none"
              aria-label="Buscar ficha"
            />
            <button type="button" onClick={() => { setPage(1); setSearch(query); }} className="text-xs font-bold text-sena-green">Buscar</button>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={activoFilter}
              onChange={(e) => { setPage(1); setActivoFilter(e.target.value as "todas" | "true" | "false"); }}
              className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none"
              aria-label="Filtrar por estado"
            >
              <option value="todas">Todas</option>
              <option value="true">Activas</option>
              <option value="false">Desactivadas</option>
            </select>
            <button type="button" onClick={cargar} disabled={loading} className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs font-bold text-gray-600 hover:bg-gray-50">
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm border border-gray-100 min-w-0">
          {loading ? (
            <div className="flex items-center justify-center gap-3 p-12 text-sm font-semibold text-gray-500">
              <Loader2 size={20} className="animate-spin text-sena-green" /> Cargando fichas...
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 p-12 text-center">
              <p className="text-sm font-semibold text-red-600">No se pudo cargar. Reintentar</p>
              <button type="button" onClick={cargar} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50">Reintentar</button>
            </div>
          ) : fichas.length === 0 ? (
            <div className="p-12 text-center text-sm font-semibold text-gray-400">No hay fichas con esos criterios.</div>
          ) : (
            <table className="w-full min-w-[700px] text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Programa</th>
                  <th className="px-4 py-3">Jornada</th>
                  <th className="px-4 py-3">Modalidad</th>
                  <th className="px-4 py-3">Nivel</th>
                  <th className="px-4 py-3">Instructor</th>
                  <th className="px-4 py-3">Aprendices</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {fichas.map((f) => (
                  <tr key={f.id} className="border-b border-gray-50 hover:bg-gray-50/60">
                    <td className="px-4 py-3 font-bold text-sena-navy">{f.numeroFicha}</td>
                    <td className="px-4 py-3">{f.programa ?? "Sin datos"}</td>
                    <td className="px-4 py-3">{f.jornada ?? "Sin datos"}</td>
                    <td className="px-4 py-3">{f.modalidad ?? "Sin datos"}</td>
                    <td className="px-4 py-3">{f.nivelFormacion ?? "Sin datos"}</td>
                    <td className="px-4 py-3">{f.instructorResponsable ?? "Sin datos"}</td>
                    <td className="px-4 py-3">{f.totalAprendices}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${f.activo ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-amber-50 text-amber-700 border border-amber-200"}`}>
                        {f.activo ? "Activa" : "Desactivada"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => handleEdit(f)} title="Editar ficha" className="rounded-lg bg-gray-100 px-2.5 py-1.5 text-xs font-bold text-gray-700 hover:bg-sena-green hover:text-white transition-colors">
                          <Pencil size={12} />
                        </button>
                        {f.activo ? (
                          <button type="button" onClick={() => handleDesactivar(f)} title="Desactivar ficha" className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-700 border border-amber-200 hover:bg-amber-500 hover:text-white transition-colors">
                            <Power size={12} />
                          </button>
                        ) : (
                          <button type="button" onClick={() => handleActivar(f)} title="Activar ficha" className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 border border-emerald-200 hover:bg-emerald-600 hover:text-white transition-colors">
                            <Power size={12} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Paginación */}
        {!loading && !error && fichas.length > 0 && (
          <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
            <span>Total: {pagination.total}</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-lg border border-gray-200 px-2.5 py-1.5 disabled:opacity-40 hover:bg-gray-50">
                <ChevronLeft size={14} />
              </button>
              <span>Página {page} de {totalPages}</span>
              <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-gray-200 px-2.5 py-1.5 disabled:opacity-40 hover:bg-gray-50">
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
