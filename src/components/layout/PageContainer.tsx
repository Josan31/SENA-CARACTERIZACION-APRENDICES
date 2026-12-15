import React from "react";
import { cn } from "@/lib/utils";

type MaxWidthVariant = "4xl" | "5xl" | "6xl" | "7xl" | "full";

const MAX_WIDTH_CLASSES: Record<MaxWidthVariant, string> = {
  "4xl": "max-w-4xl",
  "5xl": "max-w-5xl",
  "6xl": "max-w-6xl",
  "7xl": "max-w-7xl",
  full: "max-w-full",
};

interface PageContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  maxWidth?: MaxWidthVariant;
  padded?: boolean;
}

/**
 * Contenedor estándar responsive para pantallas.
 * Aplica padding adaptativo (móvil -> tablet -> escritorio), ancho máximo y prevención de desbordamiento (`min-w-0`).
 */
export function PageContainer({
  children,
  className,
  maxWidth = "7xl",
  padded = true,
  ...props
}: PageContainerProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full min-w-0",
        MAX_WIDTH_CLASSES[maxWidth],
        padded && "px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
