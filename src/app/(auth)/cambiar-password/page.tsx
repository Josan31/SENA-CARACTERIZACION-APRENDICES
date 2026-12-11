"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  User,
} from "lucide-react";
import {
  getDefaultRouteForUser,
  getToken,
  getUser,
  saveSession,
} from "@/lib/auth";
import { apiClient } from "@/lib/api-client";
import { safeErrorMessage } from "@/lib/error-messages";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { Footer } from "@/components/Footer";

function mensajeError(error: unknown): string {
  return safeErrorMessage(error, "No se pudo actualizar la contraseña.");
}

export default function CambiarPasswordPage() {
  const router = useRouter();
  const user = useCurrentUser();
  const [passwordActual, setPasswordActual] = useState("");
  const [passwordNueva, setPasswordNueva] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const token = getToken();
    const stored = getUser();

    if (!token || !stored) {
      router.replace("/login");
    }
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!passwordActual.trim()) {
      setError("Ingresa tu contraseña actual.");
      return;
    }

    if (passwordNueva.length < 8) {
      setError("La nueva contraseña debe tener al menos 8 caracteres.");
      return;
    }

    if (passwordNueva !== confirmar) {
      setError("La confirmación no coincide con la nueva contraseña.");
      return;
    }

    if (passwordActual === passwordNueva) {
      setError("La nueva contraseña debe ser diferente a la actual.");
      return;
    }

    setEnviando(true);

    try {
      await apiClient.post<{ success: boolean; message: string }>(
        "/auth/cambiar-password",
        {
          passwordActual,
          passwordNueva,
        },
      );

      const token = getToken();
      if (token && user) {
        saveSession(token, { ...user, debeRestablecerPassword: false });
      }

      setPasswordActual("");
      setPasswordNueva("");
      setConfirmar("");
      setSuccess(
        "Contraseña actualizada. Redirigiendo al panel principal...",
      );

      window.setTimeout(() => {
        router.replace(getDefaultRouteForUser(user));
      }, 1200);
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  }
  if (!user) {
    return (
      <main className="flex min-h-screen flex-col bg-[#edf4f7]">
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-sena-green" />
        </div>
        <Footer />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col bg-gradient-to-br from-[#e8f8f0] via-[#edf4f7] to-[#dceee6] p-4 font-primary">
      <div className="flex w-full flex-1 items-center justify-center">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-white/70 bg-white shadow-xl">
        <div className="bg-sena-green px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
              <KeyRound className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight">
                Cambiar contraseña
              </h1>
              <p className="text-xs text-white/75">
                Actualiza tu credencial de acceso institucional
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-5 p-6">
          {user.debeRestablecerPassword && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
              <p>
                Por seguridad, debes cambiar la contraseña antes de continuar.
                Esta marca se desactiva automáticamente al guardar una nueva
                clave.
              </p>
            </div>
          )}

          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-sena-green shadow-sm">
                <User className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-sena-navy">
                  {user.nombre}
                </p>
                <p className="truncate text-xs text-slate-500">{user.correo}</p>
              </div>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              <p>{success}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
                Contraseña actual
              </span>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 transition focus-within:border-sena-green focus-within:bg-white">
                <Lock className="h-4 w-4 text-slate-400" />
                <input
                  type={mostrarPassword ? "text" : "password"}
                  value={passwordActual}
                  onChange={(event) => setPasswordActual(event.target.value)}
                  autoComplete="current-password"
                  placeholder="Tu contraseña actual"
                  className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none"
                />
              </div>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
                Nueva contraseña
              </span>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 transition focus-within:border-sena-green focus-within:bg-white">
                <KeyRound className="h-4 w-4 text-slate-400" />
                <input
                  type={mostrarPassword ? "text" : "password"}
                  value={passwordNueva}
                  onChange={(event) => setPasswordNueva(event.target.value)}
                  autoComplete="new-password"
                  placeholder="Mínimo 8 caracteres"
                  className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => setMostrarPassword((valor) => !valor)}
                  className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                  aria-label={
                    mostrarPassword
                      ? "Ocultar contraseñas"
                      : "Mostrar contraseñas"
                  }
                >
                  {mostrarPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
                Confirmar nueva contraseña
              </span>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 transition focus-within:border-sena-green focus-within:bg-white">
                <ShieldCheck className="h-4 w-4 text-slate-400" />
                <input
                  type={mostrarPassword ? "text" : "password"}
                  value={confirmar}
                  onChange={(event) => setConfirmar(event.target.value)}
                  autoComplete="new-password"
                  placeholder="Repite la nueva contraseña"
                  className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none"
                />
              </div>
            </label>

            <button
              type="submit"
              disabled={enviando}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sena-green px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-sena-green-dark disabled:opacity-50"
            >
              {enviando ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              Guardar nueva contraseña
            </button>
          </form>

          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-[11px] text-slate-400">
              La contraseña debe tener entre 8 y 72 caracteres.
            </p>
            <LogoutButton className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-700" />
          </div>
        </div>
      </div>
      </div>
      <Footer />
    </main>
  );
}
