"use client";

import { LogOut } from "lucide-react";
import { clearSession } from "@/lib/auth";

interface LogoutButtonProps {
  className?: string;
  label?: string;
}

export function LogoutButton({
  className,
  label = "Cerrar sesión",
}: LogoutButtonProps) {
  function cerrarSesion() {
    if (typeof window === "undefined") return;
    const confirmado = window.confirm("¿Cerrar sesión?");
    if (!confirmado) return;
    clearSession();
    window.location.replace("/login");
  }

  return (
    <button
      type="button"
      onClick={cerrarSesion}
      className={
        className ??
        "flex w-full items-center justify-center gap-2.5 rounded-2xl border border-white/20 bg-white/5 px-3.5 py-2.5 text-xs font-bold text-white/80 transition-all hover:border-red-300/50 hover:bg-red-500/15 hover:text-red-100"
      }
      aria-label={label}
    >
      <LogOut size={16} className="shrink-0" />
      <span className="tracking-wide">{label}</span>
    </button>
  );
}

export default LogoutButton;
