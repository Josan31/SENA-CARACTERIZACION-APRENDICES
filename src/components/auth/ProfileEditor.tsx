"use client";

import { useState } from "react";
import { getToken, getUser, saveSession } from "@/lib/auth";
import { apiClient } from "@/lib/api-client";
import { safeErrorMessage } from "@/lib/error-messages";
import type { UserAccount } from "@/lib/users";

interface ProfileEditorProps {
  tipo: "funcionario" | "aprendiz";
  nombreInicial: string;
  telefonoInicial?: string | null;
  contactoNombreInicial?: string | null;
  contactoTelefonoInicial?: string | null;
  onSaved: () => void;
}

export function ProfileEditor({
  tipo,
  nombreInicial,
  telefonoInicial,
  contactoNombreInicial,
  contactoTelefonoInicial,
  onSaved,
}: ProfileEditorProps) {
  const [nombre, setNombre] = useState(nombreInicial);
  const [telefono, setTelefono] = useState(telefonoInicial ?? "");
  const [contactoNombre, setContactoNombre] = useState(contactoNombreInicial ?? "");
  const [contactoTelefono, setContactoTelefono] = useState(contactoTelefonoInicial ?? "");
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  async function guardar(evento: React.FormEvent) {
    evento.preventDefault();
    setMensaje("");
    setError("");

    const nombreLimpio = nombre.trim();
    if (nombreLimpio.length < 2) {
      setError("El nombre debe tener al menos 2 caracteres.");
      return;
    }
    if (telefono.trim().length > 30) {
      setError("El teléfono no puede superar 30 caracteres.");
      return;
    }
    if (contactoTelefono.trim().length > 30) {
      setError("El teléfono de contacto no puede superar 30 caracteres.");
      return;
    }

    setEnviando(true);
    try {
      const actualizado = await apiClient.patch<Partial<UserAccount>>("/auth/perfil", {
        nombre: nombreLimpio,
        telefono: telefono.trim(),
        ...(tipo === "aprendiz"
          ? {
              contactoNombre: contactoNombre.trim(),
              contactoTelefono: contactoTelefono.trim(),
            }
          : {}),
      });

      const token = getToken();
      const actual = getUser();
      if (token && actual) {
        saveSession(token, {
          ...actual,
          ...actualizado,
          nombre: actualizado.nombre ?? nombreLimpio,
        });
      }

      setMensaje("Perfil actualizado correctamente.");
      onSaved();
    } catch (err) {
      setError(safeErrorMessage(err, "No se pudo actualizar el perfil."));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={guardar} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <div>
        <label className="block text-xs font-bold text-slate-600">Nombre</label>
        <input
          value={nombre}
          onChange={(evento) => setNombre(evento.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sena-green"
          maxLength={150}
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-600">Teléfono</label>
        <input
          value={telefono}
          onChange={(evento) => setTelefono(evento.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sena-green"
          maxLength={30}
        />
      </div>

      {tipo === "aprendiz" && (
        <>
          <div>
            <label className="block text-xs font-bold text-slate-600">Nombre de contacto</label>
            <input
              value={contactoNombre}
              onChange={(evento) => setContactoNombre(evento.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sena-green"
              maxLength={150}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600">Teléfono de contacto</label>
            <input
              value={contactoTelefono}
              onChange={(evento) => setContactoTelefono(evento.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sena-green"
              maxLength={30}
            />
          </div>
        </>
      )}

      <p className="text-xs text-slate-500">El correo y el documento solo los cambia un administrador.</p>
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      {mensaje && <p className="text-sm font-semibold text-emerald-700">{mensaje}</p>}

      <button type="submit" disabled={enviando} className="w-full sm:w-auto rounded-xl bg-sena-navy px-4 py-2.5 sm:py-2 text-xs font-bold text-white disabled:opacity-50">
        {enviando ? "Guardando..." : "Guardar cambios"}
      </button>
    </form>
  );
}
