/**
 * Contrato de usuario para la sesión del Sistema de Caracterización SENA.
 * Las credenciales y la autenticación viven exclusivamente en el backend NestJS.
 * Ubicación: src/lib/users.ts
 */

export interface UserAccount {
  id: string;
  nombre: string;
  tipoDocumento: "CC" | "TI" | "CE" | "PEP" | "PPT" | "PAS" | string;
  numeroDocumento?: string;
  correo: string;
  rol:
    | "admin"
    | "aprendiz"
    | "lider_bienestar"
    | "coordinacion"
    | "direccion_regional"
    | "calidad"
    | string;
  tipo?: "funcionario" | "aprendiz";
  ficha?: string;
  programa?: string;
  telefono?: string;
  contactoEmergenciaNombre?: string;
  contactoEmergenciaTelefono?: string;
  centro?: string | null;
  regional?: string | null;
  centroId?: string | null;
  regionalId?: string | null;
  fechaNacimiento?: string | null;
  debeRestablecerPassword?: boolean;
}
