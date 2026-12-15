import React from "react";
import { cn } from "@/lib/utils";

interface ResponsiveTableProps extends React.HTMLAttributes<HTMLDivElement> {
  minTableWidthClass?: string;
  mobileHint?: string;
}

/**
 * Envoltorio seguro para tablas en pantallas pequeñas:
 * evita el desbordamiento horizontal de la página habilitando scroll interno fluido.
 */
export function ResponsiveTable({
  children,
  className,
  minTableWidthClass,
  mobileHint,
  ...props
}: ResponsiveTableProps) {
  return (
    <div className={cn("w-full min-w-0", className)} {...props}>
      {mobileHint && (
        <p className="mb-2 text-[11px] font-medium text-slate-500 sm:hidden">
          {mobileHint}
        </p>
      )}
      <div className="w-full overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className={cn("w-full", minTableWidthClass)}>{children}</div>
      </div>
    </div>
  );
}
