"use client";

import { useState } from "react";
import Image from "next/image";
import type { ImageProps } from "next/image";

type ImagenSeguraProps = Omit<ImageProps, "src" | "alt" | "onError"> & {
  src: string;
  alt: string;
  /** Imagen alternativa si `src` no carga. Si tampoco carga, se esconde. */
  fallbackSrc?: string;
  /** Si no hay fallback válido, esconder el recuadro. Por defecto true. */
  hideOnError?: boolean;
};

/**
 * Imagen que nunca muestra texto alternativo roto:
 * 1. intenta `src`;
 * 2. si falla, intenta `fallbackSrc`;
 * 3. si también falla, esconde el recuadro (fallback discreto).
 */
export function ImagenSegura({
  src,
  alt,
  fallbackSrc,
  hideOnError = true,
  ...rest
}: ImagenSeguraProps) {
  const [currentSrc, setCurrentSrc] = useState(src);
  const [hidden, setHidden] = useState(false);

  if (hidden) return null;

  return (
    <Image
      src={currentSrc}
      alt={alt}
      {...rest}
      onError={() => {
        if (fallbackSrc && currentSrc !== fallbackSrc) {
          setCurrentSrc(fallbackSrc);
          return;
        }
        if (hideOnError) setHidden(true);
      }}
    />
  );
}
