"use client";

import { useEffect, useState } from "react";

/**
 * Evalúa una media query CSS de forma segura para SSR en Next.js.
 * Devuelve `defaultValue` en el servidor y sincroniza con `window.matchMedia` en el cliente.
 */
export function useMediaQuery(query: string, defaultValue = false): boolean {
  const [matches, setMatches] = useState(defaultValue);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const media = window.matchMedia(query);
    setMatches(media.matches);

    const listener = (event: MediaQueryListEvent) => {
      setMatches(event.matches);
    };

    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [query]);

  return matches;
}
