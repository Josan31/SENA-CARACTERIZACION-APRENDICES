"use client";

import React from "react";
import {
  UserRound,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  FileText,
  Pencil,
  ContactRound,
  ShieldCheck,
  CircleUserRound,
} from "lucide-react";
import { useCurrentUser, getInitials } from "@/hooks/useCurrentUser";
import { BackButton } from "@/components/admin/BackButton";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { InlineEditSection } from "@/components/profile/InlineEditSection";
import { apiClient } from "@/lib/api-client";
import { saveSession, getToken } from "@/lib/auth";
import { rolLabel } from "@/lib/roles";
import type { UserAccount } from "@/lib/users";

const NO_REGISTRADO = "No registrado";
const NOTA_ADMIN = "Para cambiarlo, contacta al administrador.";

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="grid grid-cols-[32px_minmax(0,1fr)] items-start gap-3 border-b border-[#edf5f3] py-3 last:border-b-0 sm:grid-cols-[36px_minmax(0,1fr)] sm:gap-4">
      <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-xl bg-[#e8f6ef] text-[#087d4b]">
        {icon}
      </span>
      <div className="grid min-w-0 grid-cols-1 gap-1 sm:grid-cols-[minmax(120px,0.8fr)_minmax(0,1.2fr)] sm:gap-4">
        <span className="text-xs font-medium text-slate-500 sm:text-sm">{label}</span>
        <span className="break-words text-sm font-semibold text-[#21465b]">{value || NO_REGISTRADO}</span>
      </div>
    </div>
  );
}

function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#087d4b] text-white">
        {icon}
      </span>
      <h2 className="text-sm font-extrabold text-[#174d4b] sm:text-base">{title}</h2>
    </div>
  );
}

function InitialsAvatar({ initials, large = false }: { initials: string; large?: boolean }) {
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-sena-green to-emerald-600 shadow-sm ${
        large ? "h-24 w-24 sm:h-28 sm:w-28" : "h-16 w-16"
      }`}
      aria-label="Avatar del administrador"
    >
      <span className={`font-black text-white select-none ${large ? "text-3xl sm:text-4xl" : "text-xl"}`}>
        {initials}
      </span>
    </div>
  );
}

export default function PerfilAdministradorPage() {
  const userSession = useCurrentUser();
  const [user, setUser] = React.useState<UserAccount | null>(null);
  const [cargando, setCargando] = React.useState(true);
  const [error, setError] = React.useState("");
  const [tab, setTab] = React.useState<"personal" | "contacto">("personal");

  const cargar = React.useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const perfil = await apiClient.get<UserAccount>("/auth/perfil");
      setUser((prev) => ({ ...(prev ?? {}), ...(perfil ?? {}) } as UserAccount));
      const token = getToken();
      if (token) {
        const actual = userSession ?? ({} as UserAccount);
        saveSession(token, { ...actual, ...perfil });
      }
    } catch {
      // fallback a la sesión local; no mostrar errores técnicos
      setError("");
      if (userSession) setUser(userSession);
    } finally {
      setCargando(false);
    }
  }, [userSession]);

  React.useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (!user && userSession) setUser(userSession);
  }, [userSession, user]);

  const actual = user ?? userSession;

  const nombre = actual?.nombre?.trim() || NO_REGISTRADO;
  const correo = actual?.correo || NO_REGISTRADO;
  const rol = rolLabel(actual?.rol);
  const tipoDocumento = actual?.tipoDocumento || NO_REGISTRADO;
  const numeroDocumento = actual?.numeroDocumento || NO_REGISTRADO;
  const centro = [actual?.regional, actual?.centro].filter(Boolean).join(" · ") || NO_REGISTRADO;
  const telefono = actual?.telefono || "";
  const initials = getInitials(nombre === NO_REGISTRADO ? "A" : nombre);

  async function actualizarSession(parcial: Partial<UserAccount>) {
    setUser((prev) => ({ ...(prev ?? ({} as UserAccount)), ...parcial }));
    const token = getToken();
    if (token) {
      const cur = actual ?? ({} as UserAccount);
      saveSession(token, { ...cur, ...parcial });
    }
  }

  async function guardarPersonal(values: Record<string, string>) {
    const res = await apiClient.patch<UserAccount>("/auth/perfil", { nombre: values.nombre.trim() });
    await actualizarSession({ nombre: res.nombre ?? values.nombre.trim() });
  }

  async function guardarContacto(values: Record<string, string>) {
    const res = await apiClient.patch<UserAccount>("/auth/perfil", { telefono: values.telefono.trim() });
    await actualizarSession({ telefono: res.telefono ?? (values.telefono.trim() || undefined) });
  }

  return (
    <main className="min-h-screen p-3 text-slate-700 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1440px] overflow-hidden rounded-2xl border border-white/80 bg-white/75 shadow-[0_12px_45px_rgba(20,100,100,0.08)]">
        <div className="p-4 sm:p-7 lg:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <BackButton href="/admin" label="Volver al panel principal" />
            <LogoutButton className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-50" />
          </div>

          <section className="grid gap-5 border-b border-[#e4f1ef] pb-6 md:grid-cols-[minmax(0,1fr)_300px] md:items-center">
            <div className="flex min-w-0 items-center gap-4 sm:gap-6">
              <InitialsAvatar initials={initials} large />
              <div className="min-w-0">
                <p className="mb-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#169565] sm:text-xs">
                  Mi cuenta
                </p>
                <h1 className="text-xl font-black tracking-tight text-[#174d4b] sm:text-2xl lg:text-3xl">{nombre}</h1>
                <p className="mt-1 text-sm font-medium text-slate-500">{correo}</p>
                <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#d8f4e7] px-3 py-1.5 text-xs font-bold text-[#087d4b]">
                  <ShieldCheck size={15} />
                  {rol}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-[#d8f1e9] bg-gradient-to-r from-[#e8f8f3] to-[#f1fbf8] p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#087d4b] shadow-sm">
                <CircleUserRound size={24} />
              </span>
              <div>
                <p className="text-sm font-bold leading-snug text-[#367d70]">Administra y mantén actualizados tus datos personales.</p>
                <p className="mt-1 text-xs font-semibold text-[#5d9c8c]">Información de tu cuenta</p>
              </div>
            </div>
          </section>

          {cargando ? (
            <p className="pt-6 text-sm text-slate-500">Cargando datos del perfil...</p>
          ) : (
            <>
              <nav aria-label="Secciones del perfil administrativo" className="flex gap-1 overflow-x-auto border-b border-[#e4f1ef] py-2">
                {([
                  { id: "personal", title: "Información personal", icon: <UserRound size={16} /> },
                  { id: "contacto", title: "Información de contacto", icon: <Mail size={16} /> },
                ] as const).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-xs font-bold sm:px-4 sm:text-sm ${
                      tab === t.id ? "border-[#087d4b] text-[#087d4b]" : "border-transparent text-slate-500"
                    }`}
                  >
                    {t.icon}
                    {t.title}
                  </button>
                ))}
              </nav>

              <div className="grid gap-4 pt-5 lg:grid-cols-2 lg:gap-5">
                <div className="space-y-4">
                  {/* Avatar */}
                  <section className="rounded-2xl border border-[#e0f1ee] bg-white/90 p-4 shadow-[0_3px_12px_rgba(30,110,100,0.04)] sm:p-5">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <SectionHeader icon={<UserRound size={16} />} title="Avatar de perfil" />
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-400 cursor-not-allowed"
                      >
                        <Pencil size={12} />
                        Próximamente
                      </button>
                    </div>
                    <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
                      <InitialsAvatar initials={initials} large />
                      <div className="w-full flex-1">
                        <div className="rounded-xl bg-[#eaf8f4] px-4 py-3 text-xs leading-relaxed text-[#52877c]">
                          <span className="mb-1 flex items-center gap-2 font-bold text-[#087d4b]">
                            <ShieldCheck size={14} />
                            Identificación visual
                          </span>
                          Tus iniciales se generan automáticamente a partir de tu nombre registrado. La subida de foto aún no está disponible.
                        </div>
                      </div>
                    </div>
                  </section>

                  {tab === "personal" && (
                    <InlineEditSection
                      title="Información personal"
                      icon={<UserRound size={16} />}
                      onSave={guardarPersonal}
                      fields={[
                        { name: "nombre", label: "Nombre completo", value: actual?.nombre || "", maxLength: 150 },
                        { name: "tipoDocumento", label: "Tipo de documento", value: tipoDocumento, readOnly: true, nota: NOTA_ADMIN },
                        { name: "numeroDocumento", label: "Número de documento", value: numeroDocumento, readOnly: true, nota: NOTA_ADMIN },
                        { name: "fechaNacimiento", label: "Fecha de nacimiento", value: NO_REGISTRADO, readOnly: true, nota: NOTA_ADMIN },
                        { name: "rol", label: "Rol", value: rol, readOnly: true, nota: NOTA_ADMIN },
                      ]}
                    />
                  )}
                </div>

                <div className="space-y-4">
                  {tab === "contacto" && (
                    <InlineEditSection
                      title="Información de contacto"
                      icon={<ContactRound size={16} />}
                      onSave={guardarContacto}
                      fields={[
                        { name: "correo", label: "Correo electrónico", value: correo === NO_REGISTRADO ? "" : correo, readOnly: true, nota: NOTA_ADMIN, type: "email" },
                        { name: "telefono", label: "Teléfono", value: telefono, type: "tel", maxLength: 30 },
                        { name: "centro", label: "Centro de formación", value: centro, readOnly: true, nota: NOTA_ADMIN },
                      ]}
                    />
                  )}

                  {tab === "personal" && (
                    <section className="rounded-2xl border border-[#e0f1ee] bg-white/90 p-4 shadow-[0_3px_12px_rgba(30,110,100,0.04)] sm:p-5">
                      <SectionHeader icon={<ContactRound size={16} />} title="Datos de solo lectura" />
                      <InfoRow icon={<Mail size={16} />} label="Correo electrónico" value={correo} />
                      <InfoRow icon={<MapPin size={16} />} label="Centro de formación" value={centro} />
                      <InfoRow icon={<CalendarDays size={16} />} label="Fecha de nacimiento" value={NO_REGISTRADO} />
                      <InfoRow icon={<FileText size={16} />} label="Número de documento" value={numeroDocumento} />
                      <p className="mt-3 text-[11px] text-slate-400">{NOTA_ADMIN}</p>
                    </section>
                  )}
                </div>
              </div>
            </>
          )}

          {error && <p className="pt-4 text-sm font-semibold text-red-600">{error}</p>}
        </div>
      </div>
    </main>
  );
}
