import React from "react";
import { cn } from "@/lib/utils";

type GridVariant = "metrics" | "cards" | "two-col" | "split";

const GRID_VARIANT_CLASSES: Record<GridVariant, string> = {
  metrics: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-6",
  cards: "grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6",
  "two-col": "grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6",
  split: "grid-cols-1 lg:grid-cols-12 gap-6",
};

interface ResponsiveGridProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: GridVariant;
}

/**
 * Grilla responsive con presets institucionales para métricas, tarjetas,
 * secciones de 2 columnas y layouts divididos (12 columnas en escritorio).
 */
export function ResponsiveGrid({
  children,
  className,
  variant = "cards",
  ...props
}: ResponsiveGridProps) {
  return (
    <div
      className={cn("grid w-full min-w-0", GRID_VARIANT_CLASSES[variant], className)}
      {...props}
    >
      {children}
    </div>
  );
}
