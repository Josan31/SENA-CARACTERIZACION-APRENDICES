"use client";

import React, { useState } from "react";

/**
 * Sección de perfil con edición EN EL MISMO LUGAR.
 * - campos precargados
 * - "Guardar cambios" + "Cancelar"
 * - "Guardando..." + mensaje de éxito/error en lenguaje claro
 * - se actualiza sin recargar la página
 */
export type ProfileField = {
  name: string;
  label: string;
  value: string;
  type?: "text" | "email" | "tel" | "date";
  placeholder?: string;
  maxLength?: number;
  /** true => no se puede editar (documento, rol, correo de inicio de sesión...) */
  readOnly?: boolean;
  /** Nota para campos de solo lectura */
  nota?: string;
};

const NOTA_SOLO_LECTURA = "Para cambiarlo, contacta al administrador.";

export function InlineEditSection({
  title,
  icon,
  fields,
  editable = true,
  onSave,
  /** Botón extra cuando no hay funcionalidad aún */
  proximamente = false,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  fields: ProfileField[];
  editable?: boolean;
  onSave?: (values: Record<string, string>) => Promise<void>;
  proximamente?: boolean;
  children?: React.ReactNode;
}) {
  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});

  function abrir() {
    const init: Record<string, string> = {};
    for (const f of fields) init[f.name] = f.value === "No registrado" ? "" : (f.value ?? "");
    setForm(init);
    setMensaje(null);
    setEditando(true);
  }

  function cancelar() {
    setEditando(false);
    setMensaje(null);
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setMensaje(null);
    setGuardando(true);
    try {
      if (onSave) await onSave(form);
      setMensaje({ tipo: "ok", texto: "Cambios guardados correctamente." });
      setEditando(false);
    } catch (err) {
      const msg =
        err instanceof Error && err.message && !/prisma|supabase|sql|uuid|token|endpoint|api|node_modules/i.test(err.message)
          ? err.message
          : "No se pudieron guardar los cambios. Revisa los datos e inténtalo de nuevo.";
      setMensaje({ tipo: "error", texto: msg });
    } finally {
      setGuardando(false);
    }
  }

  const editables = fields.filter((f) => !f.readOnly);

  return (
    <section className="rounded-2xl border border-[#e0f1ee] bg-white p-5 shadow-xs">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#087d4b] text-white">
            {icon}
          </span>
          <h2 className="text-sm font-extrabold text-[#174d4b] sm:text-base">{title}</h2>
        </div>

        {editable && !proximamente ? (
          editando ? (
            <span className="text-[11px] font-bold text-slate-400">Editando…</span>
          ) : (
            <button
              type="button"
              onClick={abrir}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#b8ead4] bg-white px-3 py-1.5 text-xs font-bold text-[#087d4b] hover:bg-emerald-50 transition-all"
            >
              Editar
            </button>
          )
        ) : (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-400 cursor-not-allowed"
          >
            Próximamente
          </button>
        )}
      </div>

      {!editando && (
        <div className="divide-y divide-[#edf5f3]">
          {fields.map((f, i) => (
            <div key={f.name + i} className="py-2.5">
              <div className="grid min-w-0 grid-cols-1 gap-1 sm:grid-cols-[minmax(115px,0.85fr)_minmax(0,1.4fr)] sm:gap-4">
                <span className="text-xs font-medium text-slate-500 sm:text-sm">{f.label}</span>
                <span className="break-words text-sm font-semibold text-[#21465b]">{f.value || "No registrado"}</span>
              </div>
              {f.readOnly && f.nota && (
                <p className="mt-1 text-[11px] text-slate-400">{f.nota || NOTA_SOLO_LECTURA}</p>
              )}
            </div>
          ))}
          {children}
        </div>
      )}

      {editando && (
        <form onSubmit={guardar} className="space-y-3">
          {editables.length === 0 && (
            <p className="text-xs text-slate-500">No hay campos editables en esta sección.</p>
          )}
          {editables.map((f) => (
            <div key={f.name}>
              <label className="block text-xs font-bold text-slate-600">{f.label}</label>
              <input
                type={f.type ?? "text"}
                value={form[f.name] ?? ""}
                maxLength={f.maxLength ?? 200}
                placeholder={f.placeholder ?? ""}
                onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#087d4b]"
              />
            </div>
          ))}

          {/* Campos de solo lectura visibles también en edición */}
          {fields.filter((f) => f.readOnly).map((f, i) => (
            <div key={f.name + i} className="rounded-xl bg-slate-50 px-3 py-2">
              <span className="block text-xs font-bold text-slate-500">{f.label}</span>
              <span className="text-sm font-semibold text-slate-600">{f.value || "No registrado"}</span>
              <p className="mt-0.5 text-[11px] text-slate-400">{f.nota || NOTA_SOLO_LECTURA}</p>
            </div>
          ))}

          {mensaje && (
            <p className={`text-sm font-semibold ${mensaje.tipo === "ok" ? "text-emerald-700" : "text-red-600"}`}>
              {mensaje.texto}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={guardando}
              className="rounded-xl bg-[#087d4b] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              {guardando ? "Guardando..." : "Guardar cambios"}
            </button>
            <button
              type="button"
              onClick={cancelar}
              disabled={guardando}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 disabled:opacity-50"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {!editando && mensaje && (
        <p className={`mt-2 text-sm font-semibold ${mensaje.tipo === "ok" ? "text-emerald-700" : "text-red-600"}`}>
          {mensaje.texto}
        </p>
      )}
    </section>
  );
}
