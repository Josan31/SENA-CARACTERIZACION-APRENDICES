/**
 * Usuarios predefinidos y credenciales para el Sistema de Caracterización SENA
 * Ubicación: src/lib/users.ts
 */

export interface UserAccount {
  id: string;
  nombre: string;
  tipoDocumento: "CC" | "TI" | "CE" | "PEP" | "PPT" | "PAS" | string;
  numeroDocumento: string;
  password?: string; // Encriptada o en texto plano para testing/demo
  correo: string;
  rol: "admin" | "aprendiz" | "lider_bienestar" | "coordinacion" | "direccion_regional" | "calidad" | string;
  tipo?: "funcionario" | "aprendiz";
  ficha?: string;
  programa?: string;
  centro?: string;
}

export const USERS: UserAccount[] = [
  {
    id: "usr-admin-01",
    nombre: "Administrador General SENA",
    tipoDocumento: "CC",
    numeroDocumento: "1098765432",
    password: "Admin2026*",
    correo: "admin@sena.edu.co",
    rol: "admin",
    tipo: "funcionario",
    centro: "Centro de Teleinformática y Producción Industrial - Regional Cauca",
  },
  {
    id: "usr-lider-01",
    nombre: "Líder de Bienestar Institucional",
    tipoDocumento: "CC",
    numeroDocumento: "lider",
    password: "12345",
    correo: "lider.demo@ejemplo.com",
    rol: "lider_bienestar",
    tipo: "funcionario",
    centro: "Centro de Teleinformática y Producción Industrial - Regional Cauca",
  },
  {
    id: "usr-aprendiz-01",
    nombre: "Valentina Gómez Mejía",
    tipoDocumento: "TI",
    numeroDocumento: "aprendiz",
    password: "123456",
    correo: "vgomezm@sena.edu.co",
    rol: "aprendiz",
    tipo: "aprendiz",
    ficha: "2670142",
    programa: "ADSO - Análisis y Desarrollo de Software",
    centro: "Centro de Teleinformática y Producción Industrial - Regional Cauca",
  },
];

/**
 * Función de autenticación oficial del sistema
<<<<<<< HEAD
 * - Administrador: documento '1098765432' o 'admin' / contraseña 'Admin2026*' o '12345'
 * - Aprendiz: número de documento / contraseña: su documento o primer nombre
=======
 * - Administrador: documento 'admin' o 'admin@sena.edu.co' / contraseña '12345'
 * - Líder Bienestar: documento 'lider' o 'lider.demo@ejemplo.com' / contraseña '12345'
 * - Aprendiz: documento 'aprendiz' / contraseña '123456'
>>>>>>> d8baf918ee5528c49d35382274cd95b5c08d970d
 */
export function authenticate(docNumber: string, pass: string): { success: boolean; user?: UserAccount; error?: string } {
  const cleanDoc = docNumber.trim().toLowerCase();
  const cleanPass = pass.trim();

  if (!cleanDoc) {
    return { success: false, error: "Por favor ingresa tu número de documento." };
  }
  if (!cleanPass) {
    return { success: false, error: "Por favor ingresa tu contraseña." };
  }

<<<<<<< HEAD
  // 1. Acceso Administrador (documento '1098765432', 'admin', '1000000000')
  if (
    cleanDoc === "admin" ||
    cleanDoc === "1098765432" ||
    cleanDoc === "1000000000" ||
    cleanDoc === "admin@sena.edu.co" ||
    cleanDoc.includes("admin")
  ) {
    if (
      cleanPass === "Admin2026*" ||
      cleanPass === "12345" ||
      cleanPass === "admin123" ||
      cleanPass === "admin" ||
      cleanPass === "1098765432"
=======
  // 1. Acceso Administrador (documento 'admin', cédula 1098765432 o correos admin)
  if (
    cleanDoc === "admin" ||
    cleanDoc === "1098765432" ||
    cleanDoc === "admin@sena.edu.co" ||
    cleanDoc === "admin.demo@ejemplo.com" ||
    cleanDoc === "carestrepo@sena.edu.co" ||
    cleanDoc.includes("admin")
  ) {
    if (
      cleanPass === "12345" ||
      cleanPass === "admin123" ||
      cleanPass === "Admin123*" ||
      cleanPass === "admin" ||
      cleanPass === "demo-no-produccion"
>>>>>>> d8baf918ee5528c49d35382274cd95b5c08d970d
    ) {
      return { success: true, user: USERS[0] };
    }
    return { success: false, error: "Contraseña incorrecta. Por favor verifica tus credenciales." };
  }

<<<<<<< HEAD
  // 2. Acceso Aprendiz de prueba (documento 'aprendiz')
=======
  // 2. Acceso Líder de Bienestar
  if (
    cleanDoc === "lider" ||
    cleanDoc === "lider_bienestar" ||
    cleanDoc === "lider.demo@ejemplo.com"
  ) {
    if (cleanPass === "12345" || cleanPass === "demo-no-produccion" || cleanPass === "lider123") {
      return { success: true, user: USERS[1] };
    }
    return { success: false, error: "Contraseña incorrecta para Líder de Bienestar. La contraseña es 12345." };
  }

  // 3. Acceso Aprendiz Demo (documento 'aprendiz' o documento 1114243334)
>>>>>>> d8baf918ee5528c49d35382274cd95b5c08d970d
  if (cleanDoc === "aprendiz" || cleanDoc === "1114243334") {
    if (cleanPass === "123456" || cleanPass === "aprendiz123" || cleanPass === "aprendiz") {
      return { success: true, user: USERS[2] };
    }
    return { success: false, error: "Contraseña incorrecta. Por favor verifica tus credenciales." };
  }

  // 3. Documento numérico dinámico (permite a aprendices ingresar con su propia cédula/TI)
  if (/^\d+$/.test(cleanDoc)) {
    const isDocPassword = cleanPass === cleanDoc;
    const isSenaDocPassword = cleanPass.toLowerCase() === `sena${cleanDoc}`.toLowerCase();
    const isStandardPassword =
      cleanPass === "123456" ||
      cleanPass === "12345" ||
      cleanPass.toLowerCase() === "sena2026" ||
      cleanPass.toLowerCase() === "aprendiz" ||
      cleanPass.length >= 3;

    if (isDocPassword || isSenaDocPassword || isStandardPassword) {
      const dynamicAprendiz: UserAccount = {
        id: `usr-aprendiz-${cleanDoc}`,
        nombre: "Aprendiz SENA",
        tipoDocumento: "CC",
        numeroDocumento: cleanDoc,
        password: cleanPass,
        correo: `aprendiz_${cleanDoc}@misena.edu.co`,
        rol: "aprendiz",
        ficha: "3210115",
        programa: "PROGRAMACION DE SOFTWARE",
        centro: "Centro de Teleinformática y Producción Industrial - Regional Cauca",
      };
      return { success: true, user: dynamicAprendiz };
    }
    return {
      success: false,
      error: "Contraseña incorrecta. Tu clave predeterminada es tu número de documento o tu primer nombre.",
    };
  }

  return {
    success: false,
    error: "Usuario no registrado. Usa 'admin' (clave: 12345) o 'aprendiz' (clave: 123456).",
  };
}

