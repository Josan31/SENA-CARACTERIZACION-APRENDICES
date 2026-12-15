import React from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
}

/**
 * Cabecera estándar responsive para pantallas:
 * apila título y acciones en móvil y los alinea horizontalmente desde `sm`.
 */
export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  className,
  ...props
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
      {...props}
    >
      <div className="min-w-0 flex-1 space-y-1">
        {eyebrow && (
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-sena-green">
            {eyebrow}
          </p>
        )}
        <h1 className="text-xl font-extrabold tracking-tight text-sena-navy sm:text-2xl break-words">
          {title}
        </h1>
        {description && (
          <p className="text-xs font-medium text-slate-600 sm:text-sm leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0 sm:justify-end">
          {actions}
        </div>
      )}
    </header>
  );
}
