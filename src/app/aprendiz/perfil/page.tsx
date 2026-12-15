"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  Clock3,
  FileText,
  GraduationCap,
  Heart,
  Mail,
  Pencil,
  Phone,
  ShieldCheck,
  Sprout,
  Star,
  UserRound,
  UsersRound,
  Loader2,
  Activity,
  Award,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { MiCaracterizacionResponse } from "@/lib/caracterizacion";
import { getCaracterizacionCachedSync, fetchCaracterizacionSWR, invalidarCacheCaracterizacion } from "@/lib/cacheCaracterizacion";
import { getToken, getUser, saveSession } from "@/lib/auth";
import type { UserAccount } from "@/lib/users";
import { apiClient } from "@/lib/api-client";
import { listarCentros, listarRegionales, type CentroOpcion, type RegionalOpcion } from "@/lib/regional-centro";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { InlineEditSection } from "@/components/profile/InlineEditSection";

const NO_REGISTRADO = "No registrado";
/** Mensaje para campos que ESTE usuario no puede cambiar. */
const NOTA_ADMINISTRADOR = "Este dato solo lo puede cambiar un administrador";

function fechaDia(valor?: string | null): string {
  if (!valor) return "";
  const s = String(valor);
  const m = s.match(/^\d{4}-\d{2}-\d{2}/);
  if (m) return m[0];
  const d = new Date(s);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="grid grid-cols-[22px_minmax(0,1fr)] items-start gap-3 py-2.5 sm:grid-cols-[24px_minmax(0,1fr)] sm:gap-4 border-b border-[#edf5f3] last:border-b-0">
      <span className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-lg bg-[#e8f6ef] text-[#087d4b]">{icon}</span>
      <div className="grid min-w-0 grid-cols-1 gap-1 sm:grid-cols-[minmax(115px,0.85fr)_minmax(0,1.4fr)] sm:gap-4">
        <span className="text-xs font-medium text-slate-500 sm:text-sm">{label}</span>
        <span className="break-words text-sm font-semibold text-[#21465b]">{value || NO_REGISTRADO}</span>
      </div>
    </div>
  );
}

function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#087d4b] text-white">{icon}</span>
      <h2 className="text-sm font-extrabold text-[#174d4b] sm:text-base">{title}</h2>
    </div>
  );
}

function ProfileAvatar({ nombre = "A", large = false }: { nombre?: string; large?: boolean }) {
  const initial = nombre ? nombre.charAt(0).toUpperCase() : "A";
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-gradient-to-br from-[#a8e8c9] via-[#6dd4a7] to-[#149c6b] shadow-sm text-white font-extrabold ${
        large ? "h-24 w-24 sm:h-28 sm:w-28 text-3xl" : "h-16 w-16 text-xl"
      }`}
    >
      <span>{initial}</span>
    </div>
  );
}

function siNo(v: boolean | undefined | null, vacio: string = NO_REGISTRADO): string {
  if (v === undefined || v === null) return vacio;
  return v ? "Sí" : "No";
}

export default function PerfilAprendizPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("personal");
  const [data, setData] = useState<MiCaracterizacionResponse | null>(() => getCaracterizacionCachedSync());
  const [loading, setLoading] = useState(() => !getCaracterizacionCachedSync());
  const [error, setError] = useState<string | null>(null);
  const [regionales, setRegionales] = useState<RegionalOpcion[]>([]);
  const [centros, setCentros] = useState<CentroOpcion[]>([]);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchCaracterizacionSWR((fresh) => setData(fresh));
      if (res) setData(res);
    } catch {
      // mensaje claro, sin errores técnicos
      setError("No pudimos cargar tus datos del perfil. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let activo = true;
    (async () => {
      try {
        await cargar();
      } catch {
        if (activo) setError("No pudimos cargar tus datos del perfil. Inténtalo de nuevo.");
      }
    })();
    listarRegionales().then((r) => { if (activo) setRegionales(r); }).catch(() => { if (activo) setRegionales([]); });
    listarCentros().then((c) => { if (activo) setCentros(c); }).catch(() => { if (activo) setCentros([]); });
    return () => {
      activo = false;
    };
  }, [cargar]);

  const recargar = useCallback(async () => {
    invalidarCacheCaracterizacion();
    try {
      const res = await fetchCaracterizacionSWR();
      if (res) setData(res);
    } catch {
      /* mantener datos actuales */
    }
  }, []);

  const user = getUser();
  const aprendiz = data?.caracterizacion?.aprendiz || data?.aprendiz;
  const caracterizacion = data?.caracterizacion;
  const localizacion = caracterizacion?.localizaciones?.[0];
  const salud = caracterizacion?.saludes?.[0];
  const covid = caracterizacion?.covids19?.[0];
  const socio = caracterizacion?.situaciones?.[0];
  const perfil = caracterizacion?.perfiles?.[0];
  const telefonoAprendiz = aprendiz?.telefono || user?.telefono || "";
  const contactoNombre = aprendiz?.contactoEmergenciaNombre || user?.contactoEmergenciaNombre || "";
  const contactoTelefono = aprendiz?.contactoEmergenciaTelefono || user?.contactoEmergenciaTelefono || "";

  const nombreMostrado = aprendiz?.nombreCompleto || user?.nombre || NO_REGISTRADO;
  const docTipo = aprendiz?.tipoDocumento?.valor || user?.tipoDocumento || NO_REGISTRADO;
  const docNum = aprendiz?.numeroDocumento || user?.numeroDocumento || NO_REGISTRADO;
  let edadTexto = NO_REGISTRADO;
  if (aprendiz?.fechaNacimiento) {
    const diff = Date.now() - new Date(aprendiz.fechaNacimiento).getTime();
    edadTexto = `${Math.abs(new Date(diff).getUTCFullYear() - 1970)} años`;
  }

  const correoPersonal = aprendiz?.correoPersonal || user?.correo || "";
  const correoInstitucional = aprendiz?.correoInstitucional || "";

  // Guardar cambios por NestJS y refrescar sin recargar la página
  async function patchPerfil(payload: Record<string, unknown>) {
    const res = await apiClient.patch<UserAccount>("/auth/perfil", payload);
    const token = getToken();
    if (token) {
      const actualSesion = (getUser() ?? {}) as UserAccount;
      saveSession(token, { ...actualSesion, ...(res ?? {}) });
    }
    await recargar();
  }

  function irAFormulario() {
    router.push("/aprendiz/formularios");
  }

  const tabs = [
    { id: "personal", title: "Información personal", icon: <UserRound size={16} /> },
    { id: "contacto", title: "Contacto y residencia", icon: <Mail size={16} /> },
    { id: "formacion", title: "Formación académica", icon: <GraduationCap size={17} /> },
    { id: "salud", title: "Salud y bienestar", icon: <Activity size={16} /> },
  ];

  return (
    <main className="min-h-full bg-[#f3faf7] px-4 py-6 sm:px-6 lg:px-8 font-primary">
      <div className="mx-auto max-w-6xl">
        <div className="mb-5 flex items-center justify-between gap-3">
          <Link href="/aprendiz" className="inline-flex items-center gap-2 rounded-full border border-[#dcefe7] bg-white px-4 py-2 text-xs font-bold text-[#174d4b] shadow-sm hover:bg-slate-50 transition-all cursor-pointer">
            <ArrowLeft size={15} />
            Volver al inicio
          </Link>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <span className="inline-flex items-center rounded-full border border-[#dcefe7] bg-[#edf9f3] px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#087d4b]">Perfil del aprendiz</span>
            <LogoutButton className="inline-flex items-center gap-2 rounded-full border border-[#dcefe7] bg-white px-3.5 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-50" />
          </div>
        </div>

        <div className="overflow-hidden rounded-[28px] border border-[#dcefe7] bg-white shadow-[0_12px_30px_rgba(12,73,59,0.08)]">
          <header className="border-b border-[#edf4f1] bg-gradient-to-r from-[#e8f8f3] to-white px-4 py-6 sm:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-5">
                <ProfileAvatar nombre={nombreMostrado === NO_REGISTRADO ? "A" : nombreMostrado} large />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#5a9a85]">Aprendiz Matriculado</span>
                    {caracterizacion?.radicado && (
                      <span className="rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 px-2.5 py-0.5 text-[10px] font-black">{caracterizacion.radicado}</span>
                    )}
                  </div>
                  <h1 className="mt-1 text-xl font-black text-[#174d4b] sm:text-2xl">{nombreMostrado}</h1>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#4a7f6d]">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dcefe7] bg-white px-3 py-1 shadow-xs"><GraduationCap size={13} />{user?.programa || NO_REGISTRADO}</span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dcefe7] bg-white px-3 py-1 shadow-xs"><BookOpen size={13} />Ficha {user?.ficha || NO_REGISTRADO}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={irAFormulario}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#087d4b] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#066d42] shrink-0"
              >
                <Pencil size={14} />
                Actualizar Caracterización
              </button>
            </div>
          </header>

          <div className="px-4 py-6 sm:px-8">
            <div className="mb-5">
              <div className="flex items-center gap-3 rounded-2xl border border-[#d8f1e9] bg-gradient-to-r from-[#e8f8f3] to-[#f1fbf8] p-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#087d4b] shadow-sm"><Sprout size={24} /></span>
                <div>
                  <p className="text-sm font-bold leading-snug text-[#367d70]">“El conocimiento es la llave para un mejor futuro”</p>
                  <p className="mt-0.5 text-xs font-semibold text-[#5d9c8c]">SENA — Regional y Centro de Formación</p>
                </div>
              </div>
            </div>

            <nav aria-label="Secciones del perfil" className="flex gap-2 overflow-x-auto border-b border-[#e4f1ef] py-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  type="button"
                  className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-xs font-bold sm:text-sm transition-all cursor-pointer ${activeTab === tab.id ? "border-[#087d4b] text-[#087d4b]" : "border-transparent text-slate-400 hover:text-slate-600"}`}
                >
                  {tab.icon}
                  {tab.title}
                </button>
              ))}
            </nav>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 space-y-3">
                <Loader2 className="animate-spin text-[#087d4b]" size={32} />
                <p className="text-xs font-bold text-slate-500">Cargando datos del perfil...</p>
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center py-16 space-y-3 text-center">
                <AlertCircle className="text-amber-500" size={32} />
                <p className="text-sm font-bold text-slate-600">{error}</p>
                <button
                  type="button"
                  onClick={() => cargar()}
                  className="inline-flex items-center gap-2 rounded-full border border-[#b8ead4] bg-white px-4 py-2 text-xs font-bold text-[#087d4b] hover:bg-emerald-50 transition-all"
                >
                  <RefreshCw size={14} />
                  Reintentar
                </button>
              </div>
            ) : (
              <div className="grid gap-6 pt-6 lg:grid-cols-2">
                {/* Columna izquierda */}
                <div className="space-y-6">
                  {activeTab === "personal" && (
                    <InlineEditSection
                      title="Datos personales"
                      icon={<UserRound size={16} />}
                      onSave={async (v) => {
                        await patchPerfil({
                          nombre: (v.nombre ?? "").trim(),
                          fechaNacimiento: (v.fechaNacimiento ?? "").trim(),
                        });
                      }}
                      fields={[
                        { name: "nombre", label: "Nombre completo", value: nombreMostrado === NO_REGISTRADO ? "" : nombreMostrado, maxLength: 150 },
                        { name: "tipoDocumento", label: "Tipo de documento", value: docTipo === NO_REGISTRADO ? "" : docTipo, readOnly: true, nota: NOTA_ADMINISTRADOR },
                        { name: "numeroDocumento", label: "Número de documento", value: docNum === NO_REGISTRADO ? "" : docNum, readOnly: true, nota: NOTA_ADMINISTRADOR },
                        { name: "fechaNacimiento", label: "Fecha de nacimiento", value: aprendiz?.fechaNacimiento ? fechaDia(aprendiz.fechaNacimiento) : (user?.fechaNacimiento ? fechaDia(user.fechaNacimiento) : ""), type: "date" },
                        { name: "rol", label: "Rol", value: "Aprendiz", readOnly: true, nota: NOTA_ADMINISTRADOR },
                      ]}
                    />
                  )}

                  {activeTab === "personal" && (
                    <section className="rounded-2xl border border-[#e0f1ee] bg-white p-5 shadow-xs">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <SectionHeader icon={<UserRound size={16} />} title="Información de Identidad" />
                      </div>
                      <div className="divide-y divide-[#edf5f3]">
                        <InfoRow icon={<Clock3 size={15} />} label="Edad" value={edadTexto} />
                        <InfoRow icon={<UsersRound size={15} />} label="Sexo biológico" value={aprendiz?.sexo?.valor || NO_REGISTRADO} />
                        <InfoRow icon={<Heart size={15} />} label="Estado civil" value={aprendiz?.estadoCivil?.valor || NO_REGISTRADO} />
                        <InfoRow icon={<Star size={15} />} label="Comunidad LGBTIQ+" value={siNo(aprendiz?.seReconoceLgbtiq)} />
                      </div>
                    </section>
                  )}

                  {activeTab === "personal" && (
                    <InlineEditSection
                      title="Contacto de Emergencia"
                      icon={<UsersRound size={16} />}
                      onSave={async (v) => {
                        await patchPerfil({
                          contactoNombre: (v.contactoEmergenciaNombre ?? "").trim(),
                          contactoTelefono: (v.contactoEmergenciaTelefono ?? "").trim(),
                        });
                      }}
                      fields={[
                        { name: "contactoEmergenciaNombre", label: "Nombre de acudiente", value: contactoNombre, maxLength: 150 },
                        { name: "contactoEmergenciaTelefono", label: "Teléfono acudiente", value: contactoTelefono, type: "tel", maxLength: 30 },
                        { name: "parentesco", label: "Parentesco", value: aprendiz?.contactoEmergenciaParentesco?.valor || NO_REGISTRADO, readOnly: true, nota: NOTA_ADMINISTRADOR },
                      ]}
                    />
                  )}

                  {activeTab === "contacto" && (
                    <InlineEditSection
                      title="Información de Contacto"
                      icon={<Phone size={16} />}
                      onSave={async (v) => {
                        const payload: Record<string, unknown> = {};
                        if (v.telefono !== undefined) payload.telefono = v.telefono.trim();
                        if (v.correoPersonal !== undefined) payload.correoPersonal = v.correoPersonal.trim();
                        if (v.direccion !== undefined) payload.direccion = v.direccion.trim();
                        if (v.regionalId !== undefined) payload.regionalId = v.regionalId.trim();
                        if (v.centroId !== undefined) payload.centroId = v.centroId.trim();
                        await patchPerfil(payload);
                      }}
                      fields={[
                        { name: "correoPersonal", label: "Correo personal", value: correoPersonal, type: "email", maxLength: 100 },
                        { name: "correoInstitucional", label: "Correo institucional", value: correoInstitucional || NO_REGISTRADO, readOnly: true, nota: NOTA_ADMINISTRADOR },
                        { name: "telefono", label: "Teléfono de contacto", value: telefonoAprendiz, type: "tel", maxLength: 30 },
                        { name: "direccion", label: "Dirección de residencia", value: localizacion?.direccion || "", maxLength: 200 },
                        { name: "ciudad", label: "Ciudad / Municipio", value: localizacion?.ciudad?.valor || NO_REGISTRADO, readOnly: true, nota: NOTA_ADMINISTRADOR },
                        { name: "estrato", label: "Estrato socioeconómico", value: localizacion?.estrato?.valor || NO_REGISTRADO, readOnly: true, nota: NOTA_ADMINISTRADOR },
                        {
                          name: "regionalId",
                          label: "Regional",
                          value: user?.regionalId || "",
                          displayValue: (user?.regional as string) || NO_REGISTRADO,
                          type: "select",
                          placeholder: NO_REGISTRADO,
                          options: regionales.map((r) => ({ value: r.id, label: r.nombre })),
                        },
                        {
                          name: "centroId",
                          label: "Centro de formación",
                          value: user?.centroId || "",
                          displayValue: (user?.centro as string) || NO_REGISTRADO,
                          type: "select",
                          placeholder: NO_REGISTRADO,
                          dependsOn: "regionalId",
                          options: centros.map((c) => ({ value: c.id, label: c.nombre, regionalId: c.regionalId })),
                        },
                      ]}
                    />
                  )}

                  {activeTab === "contacto" && (
                    <section className="rounded-2xl border border-[#e0f1ee] bg-white p-5 shadow-xs">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <SectionHeader icon={<BriefcaseBusiness size={16} />} title="Contexto Socioeconómico" />
                        <button type="button" onClick={irAFormulario} className="inline-flex items-center gap-1.5 rounded-full border border-[#b8ead4] bg-white px-3 py-1.5 text-xs font-bold text-[#087d4b] hover:bg-emerald-50 transition-all"><Pencil size={12} />Editar</button>
                      </div>
                      <div className="divide-y divide-[#edf5f3]">
                        <InfoRow icon={<BriefcaseBusiness size={15} />} label="Sustento del hogar" value={socio?.sustentoPrincipal?.valor || NO_REGISTRADO} />
                        <InfoRow icon={<Star size={15} />} label="Jefe de hogar" value={siNo(socio?.jefeHogar)} />
                        <InfoRow icon={<FileText size={15} />} label="Rango de ingresos" value={socio?.rangoIngresos?.valor || NO_REGISTRADO} />
                        <InfoRow icon={<FileText size={15} />} label="Fuente de ingresos" value={socio?.fuenteIngresos?.valor || NO_REGISTRADO} />
                        <InfoRow icon={<UsersRound size={15} />} label="Grupo étnico" value={socio?.grupoEtnico?.valor || NO_REGISTRADO} />
                      </div>
                    </section>
                  )}

                  {activeTab === "formacion" && (
                    <section className="rounded-2xl border border-[#e0f1ee] bg-white p-5 shadow-xs">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <SectionHeader icon={<GraduationCap size={16} />} title="Matrícula y Trayectoria" />
                        <button type="button" onClick={irAFormulario} className="inline-flex items-center gap-1.5 rounded-full border border-[#b8ead4] bg-white px-3 py-1.5 text-xs font-bold text-[#087d4b] hover:bg-emerald-50 transition-all"><Pencil size={12} />Editar</button>
                      </div>
                      <div className="divide-y divide-[#edf5f3]">
                        <InfoRow icon={<BookOpen size={15} />} label="Programa SENA" value={user?.programa || NO_REGISTRADO} />
                        <InfoRow icon={<FileText size={15} />} label="Ficha de matrícula" value={user?.ficha || NO_REGISTRADO} />
                        <InfoRow icon={<Award size={15} />} label="Nivel formación previo" value={perfil?.nivelFormacionPrevio?.valor || NO_REGISTRADO} />
                        <InfoRow icon={<BriefcaseBusiness size={15} />} label="Formación previa SENA" value={siNo(perfil?.formacionPreviaSena)} />
                        <InfoRow icon={<Star size={15} />} label="Motivación de ingreso" value={perfil?.motivacion?.valor || NO_REGISTRADO} />
                      </div>
                      <p className="mt-3 text-[11px] text-slate-400">Programa y ficha: {NOTA_ADMINISTRADOR}</p>
                    </section>
                  )}

                  {activeTab === "salud" && (
                    <section className="rounded-2xl border border-[#e0f1ee] bg-white p-5 shadow-xs">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <SectionHeader icon={<Activity size={16} />} title="Afiliación y Sisbén" />
                        <button type="button" onClick={irAFormulario} className="inline-flex items-center gap-1.5 rounded-full border border-[#b8ead4] bg-white px-3 py-1.5 text-xs font-bold text-[#087d4b] hover:bg-emerald-50 transition-all"><Pencil size={12} />Editar</button>
                      </div>
                      <div className="divide-y divide-[#edf5f3]">
                        <InfoRow icon={<Activity size={15} />} label="EPS Afiliada" value={salud?.eps?.valor || NO_REGISTRADO} />
                        <InfoRow icon={<Activity size={15} />} label="Régimen de salud" value={salud?.regimenSalud?.valor || NO_REGISTRADO} />
                        <InfoRow icon={<FileText size={15} />} label="Estado Sisbén" value={salud?.sisbenEstado?.valor || NO_REGISTRADO} />
                        <InfoRow icon={<FileText size={15} />} label="Grupo Sisbén" value={salud?.grupoSisben?.valor || "No aplica"} />
                        <InfoRow icon={<Activity size={15} />} label="Discapacidad" value={salud ? (salud.presentaDiscapacidad ? (salud.tipoDiscapacidad?.valor || "Sí") : "No") : NO_REGISTRADO} />
                      </div>
                    </section>
                  )}
                </div>

                {/* Columna derecha */}
                <div className="space-y-6">
                  {activeTab === "formacion" && (
                    <section className="rounded-2xl border border-[#e0f1ee] bg-white p-5 shadow-xs">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <SectionHeader icon={<BriefcaseBusiness size={16} />} title="Perfil Laboral Actual" />
                        <button type="button" onClick={irAFormulario} className="inline-flex items-center gap-1.5 rounded-full border border-[#b8ead4] bg-white px-3 py-1.5 text-xs font-bold text-[#087d4b] hover:bg-emerald-50 transition-all"><Pencil size={12} />Editar</button>
                      </div>
                      <div className="divide-y divide-[#edf5f3]">
                        <InfoRow icon={<BriefcaseBusiness size={15} />} label="¿Trabaja actualmente?" value={siNo(perfil?.trabajaActualmente)} />
                        <InfoRow icon={<ShieldCheck size={15} />} label="Estado caracterización" value={caracterizacion?.estado === "completa" ? "Al día (Vigente)" : (caracterizacion ? "Pendiente" : NO_REGISTRADO)} />
                        <InfoRow icon={<FileText size={15} />} label="Versión de registro" value={caracterizacion ? `Versión ${caracterizacion.version}` : NO_REGISTRADO} />
                      </div>
                    </section>
                  )}

                  {activeTab === "salud" && (
                    <section className="rounded-2xl border border-[#e0f1ee] bg-white p-5 shadow-xs">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <SectionHeader icon={<ShieldCheck size={16} />} title="Vacunación COVID-19" />
                        <button type="button" onClick={irAFormulario} className="inline-flex items-center gap-1.5 rounded-full border border-[#b8ead4] bg-white px-3 py-1.5 text-xs font-bold text-[#087d4b] hover:bg-emerald-50 transition-all"><Pencil size={12} />Editar</button>
                      </div>
                      <div className="divide-y divide-[#edf5f3]">
                        <InfoRow icon={<ShieldCheck size={15} />} label="¿Vacunado?" value={covid ? siNo(covid.vacunado) : NO_REGISTRADO} />
                        <InfoRow icon={<Activity size={15} />} label="Biológico / Vacuna" value={covid?.vacuna?.valor || "No aplica"} />
                        <InfoRow icon={<FileText size={15} />} label="Número de dosis" value={covid?.dosis != null ? `${covid.dosis} dosis` : NO_REGISTRADO} />
                        <InfoRow icon={<ShieldCheck size={15} />} label="Esquema completo" value={covid ? siNo(covid.esquemaCompleto) : NO_REGISTRADO} />
                      </div>
                    </section>
                  )}

                  {activeTab === "personal" && !caracterizacion && (
                    <section className="rounded-2xl border border-[#e0f1ee] bg-white p-5 shadow-xs">
                      <SectionHeader icon={<CalendarDays size={16} />} title="Caracterización" />
                      <p className="mt-3 text-sm text-slate-500">Aún no tienes una caracterización registrada.</p>
                      <button type="button" onClick={irAFormulario} className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#087d4b] px-4 py-2 text-xs font-bold text-white hover:bg-[#066d42] transition-all"><Pencil size={14} />Actualizar Caracterización</button>
                    </section>
                  )}

                  {activeTab === "personal" && (
                    <section className="rounded-2xl border border-[#e0f1ee] bg-white p-5 shadow-xs">
                      <SectionHeader icon={<Clock3 size={16} />} title="Otros datos" />
                      <div className="divide-y divide-[#edf5f3]">
                        <InfoRow icon={<Heart size={15} />} label="Rol" value="Aprendiz" />
                      </div>
                    </section>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
