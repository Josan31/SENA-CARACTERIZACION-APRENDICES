export interface HistorialPermisos {
  ver: boolean;
  exportar: boolean;
  restaurar: boolean;
  detallesTecnicos: boolean;
  mascararSensibles: boolean;
}

export const HISTORIAL_PERMISSIONS = {
  admin: {
    ver: true,
    exportar: true,
    restaurar: true,
    detallesTecnicos: true,
    mascararSensibles: false,
  },
  coordinacion: {
    ver: true,
    exportar: false,
    restaurar: false,
    detallesTecnicos: false,
    mascararSensibles: true,
  },
  direccion_regional: {
    ver: true,
    exportar: false,
    restaurar: false,
    detallesTecnicos: false,
    mascararSensibles: true,
  },
  calidad: {
    ver: true,
    exportar: false,
    restaurar: false,
    detallesTecnicos: false,
    mascararSensibles: true,
  },
  aprendiz: {
    ver: false,
    exportar: false,
    restaurar: false,
    detallesTecnicos: false,
    mascararSensibles: true,
  },
} as const satisfies Record<string, HistorialPermisos>;

export type HistorialRol = keyof typeof HISTORIAL_PERMISSIONS;

export const HISTORIAL_ROLES = Object.keys(HISTORIAL_PERMISSIONS).filter(
  (rol) => HISTORIAL_PERMISSIONS[rol as HistorialRol].ver,
);

export function historialPermisos(rol?: string | null): HistorialPermisos {
  if (!rol) return HISTORIAL_PERMISSIONS.aprendiz;
  const key = rol.trim().toLowerCase();
  return (
    (HISTORIAL_PERMISSIONS as Record<string, HistorialPermisos>)[key] ??
    HISTORIAL_PERMISSIONS.aprendiz
  );
}

export function canAccessHistorial(rol?: string | null): boolean {
  return historialPermisos(rol).ver;
}

export function canExportHistorial(rol?: string | null): boolean {
  return historialPermisos(rol).exportar;
}

export function canRestoreHistorial(rol?: string | null): boolean {
  return historialPermisos(rol).restaurar;
}

export function canSeeHistorialTecnicos(rol?: string | null): boolean {
  return historialPermisos(rol).detallesTecnicos;
}
