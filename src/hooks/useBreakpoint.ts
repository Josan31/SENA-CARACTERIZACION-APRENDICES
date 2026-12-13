"use client";

import { useMediaQuery } from "./useMediaQuery";

/**
 * Breakpoints alineados con Tailwind CSS v4 (mobile-first).
 */
export const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
} as const;

export type BreakpointKey = "base" | keyof typeof BREAKPOINTS;

/**
 * Devuelve `true` cuando el viewport es menor a `md` (< 768px).
 */
export function useIsMobile(): boolean {
  return !useMediaQuery(`(min-width: ${BREAKPOINTS.md}px)`, true);
}

/**
 * Devuelve `true` cuando el viewport es menor a `lg` (< 1024px),
 * umbral donde el Sidebar fijo pasa a modo Drawer móvil.
 */
export function useIsTabletOrBelow(): boolean {
  return !useMediaQuery(`(min-width: ${BREAKPOINTS.lg}px)`, true);
}

/**
 * Devuelve el breakpoint activo actual siguiendo la escala de Tailwind CSS.
 */
export function useBreakpoint(): BreakpointKey {
  const is2xl = useMediaQuery(`(min-width: ${BREAKPOINTS["2xl"]}px)`);
  const isXl = useMediaQuery(`(min-width: ${BREAKPOINTS.xl}px)`);
  const isLg = useMediaQuery(`(min-width: ${BREAKPOINTS.lg}px)`);
  const isMd = useMediaQuery(`(min-width: ${BREAKPOINTS.md}px)`);
  const isSm = useMediaQuery(`(min-width: ${BREAKPOINTS.sm}px)`);

  if (is2xl) return "2xl";
  if (isXl) return "xl";
  if (isLg) return "lg";
  if (isMd) return "md";
  if (isSm) return "sm";
  return "base";
}
