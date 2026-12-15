"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

interface ResponsiveSidebarShellProps {
  /** Contenido interno del sidebar; recibe callback para cerrar el drawer al navegar en móvil. */
  renderContent: (onNavigate?: () => void) => React.ReactNode;
  /** Etiqueta accesible para el botón del menú móvil. */
  menuLabel?: string;
}

/**
 * Envoltorio responsive para las barras laterales institucionales:
 * - En escritorio (`lg+`): muestra el `<aside>` fijo de 240px (`w-60`).
 * - En móvil/tablet (`< lg`): muestra una barra superior compacta con botón hamburguesa y un Drawer lateral (`Sheet`).
 */
export function ResponsiveSidebarShell({
  renderContent,
  menuLabel = "Abrir menú de navegación",
}: ResponsiveSidebarShellProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Barra superior móvil/tablet (< lg) */}
      <div
        className="flex lg:hidden h-14 w-full shrink-0 items-center justify-between gap-3 px-4 text-white shadow-md select-none"
        style={{ backgroundColor: "#095f35" }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={menuLabel}
            aria-expanded={open}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20 active:bg-white/25 cursor-pointer"
          >
            <Menu size={20} strokeWidth={2.2} />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <Image
              src="/sena-logo-blanco.png"
              alt="Logotipo SENA"
              width={28}
              height={28}
              className="object-contain shrink-0"
              priority
            />
            <span className="text-xs font-extrabold tracking-wide uppercase truncate">
              Caracteriza SENA
            </span>
          </div>
        </div>
      </div>

      {/* Drawer lateral móvil/tablet */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-72 max-w-[85vw] p-0 border-r-0 text-white shadow-2xl"
          style={{ backgroundColor: "#095f35" }}
        >
          <SheetTitle className="sr-only">Menú de navegación</SheetTitle>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Cerrar menú"
            className="absolute top-4 right-3 z-20 flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white/90 hover:bg-white/20 cursor-pointer"
          >
            <X size={18} />
          </button>
          <div className="flex h-full flex-col justify-between overflow-y-auto font-primary select-none">
            {renderContent(() => setOpen(false))}
          </div>
        </SheetContent>
      </Sheet>

      {/* Barra lateral fija en escritorio (lg+) */}
      <aside
        className="relative hidden lg:flex h-full w-60 shrink-0 flex-col justify-between overflow-hidden text-white font-primary shadow-2xl select-none"
        style={{ backgroundColor: "#095f35" }}
      >
        {renderContent()}
      </aside>
    </>
  );
}
