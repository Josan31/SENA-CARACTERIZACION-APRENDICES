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
import { ProfileEditor } from "@/components/auth/ProfileEditor";
import { rolLabel } from "@/lib/roles";

/* ─────────────────────────────────────────────────────────
   Types
───────────────────────────────────────────────────────── */
type InfoRowProps = {
  icon: React.ReactNode;
  label: string;
  value: string;
};

/* ─────────────────────────────────────────────────────────
   Info row
───────────────────────────────────────────────────────── */
function InfoRow({ icon, label, value }: InfoRowProps) {
  return (
    <div className="grid grid-cols-[32px_minmax(0,1fr)] items-start gap-3 border-b border-[#edf5f3] py-3 last:border-b-0 sm:grid-cols-[36px_minmax(0,1fr)] sm:gap-4">
      <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-xl bg-[#e8f6ef] text-[#087d4b]">
        {icon}
      </span>
      <div className="grid min-w-0 grid-cols-1 gap-1 sm:grid-cols-[minmax(120px,0.8fr)_minmax(0,1.2fr)] sm:gap-4">
        <span className="text-xs font-medium text-slate-500 sm:text-sm">
          {label}
        </span>
        <span className="break-words text-sm font-semibold text-[#21465b]">
          {value}
        </span>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   Section header
───────────────────────────────────────────────────────── */
function SectionHeader({
  icon,
  title,
}: {
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#087d4b] text-white">
        {icon}
      </span>
      <h2 className="text-sm font-extrabold text-[#174d4b] sm:text-base">
        {title}
      </h2>
    </div>
  );
}

function DecorativeEdit({ onClick }: { onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#b8ead4] bg-white px-3 py-1.5 text-xs font-bold text-[#087d4b]"
    >
      <Pencil size={12} />
      Editar
    </button>
  );
}

/* ─────────────────────────────────────────────────────────
   Initials avatar — mirrors the sidebar gradient exactly
   (bg-gradient-to-br from-sena-green to-emerald-600)
───────────────────────────────────────────────────────── */
function InitialsAvatar({
  initials,
  large = false,
}: {
  initials: string;
  large?: boolean;
}) {
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-sena-green to-emerald-600 shadow-sm ${
        large ? "h-24 w-24 sm:h-28 sm:w-28" : "h-16 w-16"
      }`}
      aria-label="Avatar del administrador"
    >
      <span
        className={`font-black text-white select-none ${
          large ? "text-3xl sm:text-4xl" : "text-xl"
        }`}
      >
        {initials}
      </span>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   Page
───────────────────────────────────────────────────────── */
export default function PerfilAdministradorPage() {
  const user = useCurrentUser();

  const [editando, setEditando] = React.useState(false);

  const nombre = user?.nombre?.trim() || "No registrado";
  const correo = user?.correo || "No registrado";
  const rol = rolLabel(user?.rol);
  const tipoDocumento = user?.tipoDocumento || "No registrado";
  const centro = [user?.regional, user?.centro].filter(Boolean).join(" · ") || "No registrado";
  const initials = getInitials(nombre);

  return (
    <main className="min-h-screen p-3 text-slate-700 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1440px] overflow-hidden rounded-2xl border border-white/80 bg-white/75 shadow-[0_12px_45px_rgba(20,100,100,0.08)]">
        <div className="p-4 sm:p-7 lg:p-8">
          {/* ── Back button ── */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <BackButton href="/admin" label="Volver al panel principal" />
            <LogoutButton className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-50" />
          </div>
          {/* ── Hero row ── */}
          <section className="grid gap-5 border-b border-[#e4f1ef] pb-6 md:grid-cols-[minmax(0,1fr)_300px] md:items-center">
            <div className="flex min-w-0 items-center gap-4 sm:gap-6">
              <InitialsAvatar initials={initials} large />
              <div className="min-w-0">
                <p className="mb-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#169565] sm:text-xs">
                  Mi cuenta
                </p>
                <h1 className="text-xl font-black tracking-tight text-[#174d4b] sm:text-2xl lg:text-3xl">
                  {nombre}
                </h1>
                <p className="mt-1 text-sm font-medium text-slate-500">
                  {correo}
                </p>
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
                <p className="text-sm font-bold leading-snug text-[#367d70]">
                  Administra y mantén actualizados tus datos personales.
                </p>
                <p className="mt-1 text-xs font-semibold text-[#5d9c8c]">
                  Información de tu cuenta
                </p>
              </div>
            </div>
          </section>

          {editando && (
            <div className="pt-5">
              <ProfileEditor
                tipo="funcionario"
                nombreInicial={user?.nombre ?? ""}
                telefonoInicial={user?.telefono ?? ""}
                onSaved={() => {
                  setEditando(false);
                  window.location.reload();
                }}
              />
            </div>
          )}

          {/* ── Tabs ── */}
          <nav
            aria-label="Secciones del perfil administrativo"
            className="flex gap-1 overflow-x-auto border-b border-[#e4f1ef] py-2"
          >
            {[
              {
                title: "Información personal",
                icon: <UserRound size={16} />,
                active: true,
              },
              {
                title: "Información de contacto",
                icon: <Mail size={16} />,
                active: false,
              },
            ].map((tab) => (
              <div
                key={tab.title}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-xs font-bold sm:px-4 sm:text-sm ${
                  tab.active
                    ? "border-[#087d4b] text-[#087d4b]"
                    : "border-transparent text-slate-500"
                }`}
              >
                {tab.icon}
                {tab.title}
              </div>
            ))}
          </nav>

          {/* ── Content grid ── */}
          <div className="grid gap-4 pt-5 lg:grid-cols-2 lg:gap-5">
            {/* Left column */}
            <div className="space-y-4">
              {/* Initials / avatar section */}
              <section className="rounded-2xl border border-[#e0f1ee] bg-white/90 p-4 shadow-[0_3px_12px_rgba(30,110,100,0.04)] sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <SectionHeader
                    icon={<UserRound size={16} />}
                    title="Avatar de perfil"
                  />
                  <DecorativeEdit onClick={() => setEditando(true)} />
                </div>

                <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
                  <InitialsAvatar initials={initials} large />
                  <div className="w-full flex-1">
                    <div className="rounded-xl bg-[#eaf8f4] px-4 py-3 text-xs leading-relaxed text-[#52877c]">
                      <span className="mb-1 flex items-center gap-2 font-bold text-[#087d4b]">
                        <ShieldCheck size={14} />
                        Identificación visual
                      </span>
                      Tus iniciales se generan automáticamente a partir de tu
                      nombre registrado y se usan para identificar tu perfil
                      dentro de la plataforma.
                    </div>
                  </div>
                </div>
              </section>

              {/* Personal info section */}
              <section className="rounded-2xl border border-[#e0f1ee] bg-white/90 p-4 shadow-[0_3px_12px_rgba(30,110,100,0.04)] sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <SectionHeader
                    icon={<UserRound size={16} />}
                    title="Información personal"
                  />
                  <DecorativeEdit onClick={() => setEditando(true)} />
                </div>

                <InfoRow
                  icon={<UserRound size={16} />}
                  label="Nombre completo"
                  value={nombre}
                />
                <InfoRow
                  icon={<FileText size={16} />}
                  label="Tipo de documento"
                  value={tipoDocumento}
                />
                <InfoRow
                  icon={<FileText size={16} />}
                  label="Número de documento"
                  value="••••••••••"
                />
                <InfoRow
                  icon={<CalendarDays size={16} />}
                  label="Fecha de nacimiento"
                  value="No registrado"
                />
              </section>
            </div>

            {/* Right column */}
            <div className="space-y-4">
              <section className="rounded-2xl border border-[#e0f1ee] bg-white/90 p-4 shadow-[0_3px_12px_rgba(30,110,100,0.04)] sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <SectionHeader
                    icon={<ContactRound size={16} />}
                    title="Información de contacto"
                  />
                  <DecorativeEdit onClick={() => setEditando(true)} />
                </div>

                <InfoRow
                  icon={<Mail size={16} />}
                  label="Correo electrónico"
                  value={correo}
                />
                <InfoRow
                  icon={<Phone size={16} />}
                  label="Teléfono"
                  value={user?.telefono || "No registrado"}
                />
                <InfoRow
                  icon={<MapPin size={16} />}
                  label="Centro de formación"
                  value={centro}
                />
              </section>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
