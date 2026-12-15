export const GENERIC_ERROR_MESSAGE =
  'No se pudo guardar la información. Intenta de nuevo y, si el problema continúa, contacta al administrador.';

export function safeErrorMessage(
  error: unknown,
  fallback = GENERIC_ERROR_MESSAGE,
): string {
  if (error instanceof Error) {
    const message = error.message.trim();
    if (message && !isTechnicalMessage(message)) return message;
  }
  return fallback;
}

export function isTechnicalMessage(message: string): boolean {
  return /prisma|supabase|postgres|postgresql|sql|database|base de datos|transaction|transacci[oó]n|db\.|historialcambio|uuid|\bid\b|identificador t[eé]cnico|token|endpoint|\bapi\b|ruta|archivo|\.ts\b|\.js\b|node_modules|connection_limit|pool_timeout|ECONN|EPIPE|fetch failed|network|Cannot GET|Cannot POST|Cannot PUT|Cannot PATCH|Cannot DELETE/i.test(
    message,
  );
}
