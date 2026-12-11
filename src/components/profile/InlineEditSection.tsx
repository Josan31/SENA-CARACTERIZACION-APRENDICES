"use client";

import React, { useEffect, useState } from "react";

/**
 * Sección de perfil con edición EN EL MISMO LUGAR.
 * - campos precargados
 * - "Guardar cambios" + "Cancelar"
 * - "Guardando..." + confirmación breve y desaparecible "Cambios guardados"
 * - errores de validación junto al campo
 * - se actualiza sin recargar la página
 */
export type ProfileField = {
  name: string;
  label: string;
  value: string;
  type?: "text" | "email" | "tel" | "date" | "select";
  placeholder?: string;
  maxLength?: number;
  /** true => no se puede editar (documento, rol, correo de inicio de sesión...) */
  readOnly?: boolean;
  /** Nota para campos de solo lectura */
  nota?: string;
  /** Texto a mostrar cuando el valor interno es un id */
  displayValue?: string;
  /** Opciones para campos de tipo "select" */
  options?: { value: string; label: string; regionalId?: string }[];
  /** Nombre de otro campo del formulario del que depende este desplegable */
  dependsOn?: string;
};

/** Mensaje para campos que ESTE usuario no puede cambiar. */
export const NOTA_SOLO_LECTURA = "Este dato solo lo puede cambiar un administrador";

const TELEFONO_REGEX = /^\+?[\d\s().-]{7,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CONFIRMACION_MS = 4000;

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
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensajeError, setMensajeError] = useState("");
  const [confirmacion, setConfirmacion] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});

  const editables = fields.filter((f) => !f.readOnly);

  useEffect(() => {
    if (!confirmacion) return;
    const t = setTimeout(() => setConfirmacion(false), CONFIRMACION_MS);
    return () => clearTimeout(t);
  }, [confirmacion]);

  function abrir() {
    const init: Record<string, string> = {};
    for (const f of fields) init[f.name] = f.value === "No registrado" ? "" : (f.value ?? "");
    setForm(init);
    setErrores({});
    setMensajeError("");
    setConfirmacion(false);
    setEditando(true);
  }

  function cancelar() {
    setEditando(false);
    setErrores({});
    setMensajeError("");
  }

  function actualizarCampo(nombre: string, valor: string) {
    setForm((s) => {
      const siguiente = { ...s, [nombre]: valor };
      if (nombre === "regionalId") siguiente.centroId = "";
      return siguiente;
    });
  }

  function validarCampos(): Record<string, string> {
    const nuevosErrores: Record<string, string> = {};
    for (const f of editables) {
      const valor = (form[f.name] ?? "").trim();
      const esTelefono = f.type === "tel" || f.name.toLowerCase().includes("telefono");
      if (f.name === "nombre" && valor.length < 2) {
        nuevosErrores[f.name] = "Escribe tu nombre completo.";
      } else if (esTelefono && valor !== "" && !TELEFONO_REGEX.test(valor)) {
        nuevosErrores[f.name] =
          "El teléfono no tiene un formato válido. Usa solo números, espacios y los signos + ( ) - .";
      } else if (f.type === "email" && valor !== "" && !EMAIL_REGEX.test(valor)) {
        nuevosErrores[f.name] = "El correo electrónico no tiene un formato válido.";
      } else if (f.type === "date" && valor !== "" && isNaN(new Date(valor).getTime())) {
        nuevosErrores[f.name] = "La fecha no tiene un formato válido.";
      } else if (f.name === "numeroDocumento" && valor === "") {
        nuevosErrores[f.name] = "El número de documento es obligatorio.";
      }
    }
    return nuevosErrores;
  }

  /** Intenta ubicar a qué campo pertenece un mensaje de error del servidor. */
  function inferirCampo(mensaje: string): string | null {
    const m = mensaje.toLowerCase();
    const nombresCampos = editables.map((f) => f.name);
    for (const n of nombresCampos) {
      if (m.includes(n.toLowerCase())) return n;
    }
    const pistas: Array<[RegExp, string]> = [
      [/tipo de documento|tipo_documento|tipoDocumento/i, "tipoDocumento"],
      [/n[úu]mero de documento|documento repetido|documento ya|documento.*registrad|numero_documento|numeroDocumento/i, "numeroDocumento"],
      [/fecha de nacimiento|fechaNacimiento/i, "fechaNacimiento"],
      [/tel[ée]fono/i, nombresCampos.find((n) => n.toLowerCase().includes("telefono")) ?? "telefono"],
      [/nombre/i, "nombre"],
      [/regional/i, "regional"],
      [/centro/i, "centro"],
      [/correo/i, "correo"],
    ];
    for (const [patron, campo] of pistas) {
      if (patron.test(mensaje) && nombresCampos.includes(campo)) return campo;
      if (patron.test(mensaje)) return null;
    }
    return null;
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setMensajeError("");
    setConfirmacion(false);

    const erroresCliente = validarCampos();
    if (Object.keys(erroresCliente).length > 0) {
      setErrores(erroresCliente);
      return;
    }

    setErrores({});
    setGuardando(true);
    try {
      if (onSave) await onSave(form);
      setConfirmacion(true);
      setEditando(false);
    } catch (err) {
      const msg =
        err instanceof Error && err.message && !/prisma|supabase|sql|uuid|token|endpoint|api|node_modules/i.test(err.message)
          ? err.message
          : "No se pudieron guardar los cambios. Revisa los datos e inténtalo de nuevo.";
      // Mensajes con varios errores: repartirlos junto a cada campo si se puede.
      const partes = msg.split(/(?<=\.)\s+/).map((p) => p.trim()).filter(Boolean);
      const porCampo: Record<string, string> = {};
      for (const parte of partes.length > 1 ? partes : [msg]) {
        const campoParte = inferirCampo(parte);
        if (campoParte && editables.some((f) => f.name === campoParte)) {
          porCampo[campoParte] = parte;
        }
      }

      if (Object.keys(porCampo).length > 0) {
        setErrores(porCampo);
      } else {
        const campo = inferirCampo(msg);
        if (campo && editables.some((f) => f.name === campo)) {
          setErrores({ [campo]: msg });
        } else {
          setMensajeError(msg);
        }
      }
      setEditando(true);
    } finally {
      setGuardando(false);
    }
  }

  const claseInput = (nombre: string) =>
    `mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none focus:border-[#087d4b] ${
      errores[nombre] ? "border-red-400 bg-red-50/50" : "border-slate-200"
    }`;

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
          editando ? null : (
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

      {/* Confirmación breve y desaparecible */}
      {confirmacion && (
        <div
          role="status"
          className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2"
        >
          <p className="text-sm font-semibold text-emerald-700">Cambios guardados</p>
          <button
            type="button"
            onClick={() => setConfirmacion(false)}
            aria-label="Cerrar confirmación"
            className="rounded-full px-2 py-0.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
          >
            ×
          </button>
        </div>
      )}

      {!editando && (
        <div className="divide-y divide-[#edf5f3]">
          {fields.map((f, i) => (
            <div key={f.name + i} className="py-2.5">
              <div className="grid min-w-0 grid-cols-1 gap-1 sm:grid-cols-[minmax(115px,0.85fr)_minmax(0,1.4fr)] sm:gap-4">
                <span className="text-xs font-medium text-slate-500 sm:text-sm">{f.label}</span>
                <span className="break-words text-sm font-semibold text-[#21465b]">{f.displayValue || f.value || "No registrado"}</span>
              </div>
              {f.readOnly && f.nota && (
                <p className="mt-1 text-[11px] text-slate-400">{f.nota}</p>
              )}
            </div>
          ))}
          {children}
        </div>
      )}

      {editando && (
        <form onSubmit={guardar} className="space-y-3" noValidate>
          {editables.length === 0 && (
            <p className="text-xs text-slate-500">No hay campos editables en esta sección.</p>
          )}
          {editables.map((f) => (
            <div key={f.name}>
              <label className="block text-xs font-bold text-slate-600">{f.label}</label>
              {f.type === "select" ? (
                <select
                  value={form[f.name] ?? ""}
                  onChange={(e) => actualizarCampo(f.name, e.target.value)}
                  className={claseInput(f.name)}
                  aria-invalid={!!errores[f.name]}
                >
                  <option value="">{f.placeholder ?? "Selecciona una opción"}</option>
                  {((f.options ?? []).filter((op) =>
                    !f.dependsOn ||
                    Boolean(form[f.dependsOn]) && op.regionalId === form[f.dependsOn]
                  )).map((op) => (
                    <option key={op.value} value={op.value}>
                      {op.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={f.type ?? "text"}
                  value={form[f.name] ?? ""}
                  maxLength={f.maxLength ?? 200}
                  placeholder={f.placeholder ?? ""}
                  onChange={(e) => actualizarCampo(f.name, e.target.value)}
                  className={claseInput(f.name)}
                  aria-invalid={!!errores[f.name]}
                />
              )}
              {errores[f.name] && (
                <p className="mt-1 text-xs font-semibold text-red-600" role="alert">
                  {errores[f.name]}
                </p>
              )}
            </div>
          ))}

          {/* Campos de solo lectura visibles también en edición */}
          {fields.filter((f) => f.readOnly).map((f, i) => (
            <div key={f.name + i} className="rounded-xl bg-slate-50 px-3 py-2">
              <span className="block text-xs font-bold text-slate-500">{f.label}</span>
              <span className="text-sm font-semibold text-slate-600">{f.displayValue || f.value || "No registrado"}</span>
              {f.nota && <p className="mt-0.5 text-[11px] text-slate-400">{f.nota}</p>}
            </div>
          ))}

          {mensajeError && (
            <p className="text-sm font-semibold text-red-600" role="alert">
              {mensajeError}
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

      {!editando && mensajeError && (
        <p className="mt-2 text-sm font-semibold text-red-600" role="alert">
          {mensajeError}
        </p>
      )}
    </section>
  );
}
