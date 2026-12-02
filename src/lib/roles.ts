export const ROLE_LABELS = {
  admin: "Administrador",
  coordinacion: "Coordinación",
  direccion_regional: "Dirección Regional",
  calidad: "Calidad",
  aprendiz: "Aprendiz",
  lider_bienestar: "Líder de Bienestar",
} as const;

export type KnownRole = keyof typeof ROLE_LABELS;

export const ADMIN_ROLE_VALUES = [
  "admin",
  "lider_bienestar",
  "coordinacion",
  "direccion_regional",
  "calidad",
] as const;

export function rolLabel(rol?: string | null): string {
  if (!rol || rol.trim() === "") return "—";
  const key = rol.trim().toLowerCase();
  const labels = ROLE_LABELS as Record<string, string>;
  if (labels[key]) return labels[key];
  return key
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letra) => letra.toUpperCase());
}

export function formatRol(rol?: string | null): string {
  return rolLabel(rol);
}
