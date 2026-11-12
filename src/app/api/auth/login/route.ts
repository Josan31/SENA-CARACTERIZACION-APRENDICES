import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawId = String(body.identificador || "").trim();
    const cleanId = rawId.toLowerCase();
    const cleanPass = String(body.password || "").trim();
    const tipoDoc = String(body.tipoDocumento || "").trim().toUpperCase();

    if (!rawId) {
      return NextResponse.json(
        { success: false, error: "Por favor ingresa tu número de documento." },
        { status: 400 }
      );
    }

    if (!cleanPass) {
      return NextResponse.json(
        { success: false, error: "Por favor ingresa tu contraseña." },
        { status: 400 }
      );
    }

    // ─────────────────────────────────────────────────────────
    // 1. Acceso de Administrador / Funcionario SENA
    // ─────────────────────────────────────────────────────────
    const isAdminId =
      cleanId === "admin" ||
      cleanId === "1098765432" ||
      cleanId === "1000000000" ||
      cleanId === "admin@sena.edu.co" ||
      cleanId === "carestrepo@sena.edu.co" ||
      cleanId.includes("admin");

    if (isAdminId) {
      const validAdminPass =
        cleanPass === "Admin2026*" ||
        cleanPass === "12345" ||
        cleanPass === "admin123" ||
        cleanPass === "admin" ||
        cleanPass === "1098765432" ||
        cleanPass === "1000000000";

      if (validAdminPass) {
        return NextResponse.json({
          success: true,
          accessToken: `token-admin-${Date.now()}`,
          user: {
            id: "usr-admin-01",
            nombre: "Administrador General SENA",
            correo: "admin@sena.edu.co",
            rol: "admin",
            tipo: "funcionario",
            tipoDocumento: "CC",
            numeroDocumento: "1098765432",
            centro: "Centro de Teleinformática y Producción Industrial - Regional Cauca",
          },
        });
      }
      return NextResponse.json(
        { success: false, error: "Contraseña incorrecta. Por favor verifica tus credenciales de administrador." },
        { status: 401 }
      );
    }

    // ─────────────────────────────────────────────────────────
    // 2. Consulta de Aprendiz en la Base de Datos de Supabase
    // ─────────────────────────────────────────────────────────
    let aprendiz = null;
    try {
      aprendiz = await prisma.aprendiz.findFirst({
        where: {
          OR: [
            { numeroDocumento: rawId },
            { usuario: rawId },
            { correoPersonal: { equals: cleanId, mode: "insensitive" } },
            { correoInstitucional: { equals: cleanId, mode: "insensitive" } },
          ],
        },
        include: {
          tipoDocumento: true,
          formaciones: {
            take: 1,
            include: {
              ficha: {
                include: { programa: true },
              },
            },
          },
        },
      });
    } catch (dbErr) {
      console.warn("No se pudo conectar directamente a Prisma en login:", dbErr);
    }

    // ─────────────────────────────────────────────────────────
    // 3. Verificación de Contraseña Predeterminada (Nombre o Documento)
    // ─────────────────────────────────────────────────────────
    if (aprendiz) {
      const doc = aprendiz.numeroDocumento.trim();
      const primerNombre = (aprendiz.nombreCompleto || "").trim().split(/\s+/)[0] || "";
      const ultimos4 = doc.slice(-4);

      let passwordValida = false;

      // Opción A: Contraseña basada en el número de documento
      if (cleanPass === doc) passwordValida = true;
      if (cleanPass.toLowerCase() === `sena${doc}`.toLowerCase()) passwordValida = true;

      // Opción B: Contraseña basada en el nombre
      if (primerNombre && cleanPass.toLowerCase() === primerNombre.toLowerCase()) passwordValida = true;
      if (primerNombre && cleanPass.toLowerCase() === `${primerNombre}${doc}`.toLowerCase()) passwordValida = true;
      if (primerNombre && cleanPass.toLowerCase() === `${primerNombre}${ultimos4}`.toLowerCase()) passwordValida = true;

      // Opción C: Contraseñas institucionales de respaldo
      if (
        cleanPass === "123456" ||
        cleanPass === "12345" ||
        cleanPass.toLowerCase() === "sena2026" ||
        cleanPass.toLowerCase() === "aprendiz" ||
        cleanPass.toLowerCase() === "aprendiz123"
      ) {
        passwordValida = true;
      }

      if (!passwordValida) {
        return NextResponse.json(
          {
            success: false,
            error: "Contraseña incorrecta. Por favor verifica tus credenciales de acceso.",
          },
          { status: 401 }
        );
      }

      const formacion = aprendiz.formaciones?.[0];
      const fichaNum = formacion?.ficha?.numeroFicha || "3210115";
      const programaNombre =
        formacion?.ficha?.programa?.valor || "PROGRAMACION DE SOFTWARE";
      const tipoDocStr = aprendiz.tipoDocumento?.valor
        ? aprendiz.tipoDocumento.valor.split(/\s*-\s*|\s+/)[0].toUpperCase()
        : tipoDoc || "CC";

      return NextResponse.json({
        success: true,
        accessToken: `token-aprendiz-${aprendiz.id}-${Date.now()}`,
        user: {
          id: aprendiz.id,
          nombre: aprendiz.nombreCompleto,
          correo: aprendiz.correoInstitucional || aprendiz.correoPersonal,
          rol: "aprendiz",
          tipo: "aprendiz",
          tipoDocumento: tipoDocStr,
          numeroDocumento: aprendiz.numeroDocumento,
          ficha: fichaNum,
          programa: programaNombre,
          centro: "Centro de Teleinformática y Producción Industrial - Regional Cauca",
        },
      });
    }

    // ─────────────────────────────────────────────────────────
    // 4. Aprendiz Demo o Ingreso Dinámico por Cédula Numérica
    // ─────────────────────────────────────────────────────────
    if (cleanId === "aprendiz") {
      if (cleanPass === "123456" || cleanPass === "aprendiz" || cleanPass === "aprendiz123") {
        return NextResponse.json({
          success: true,
          accessToken: `token-demo-aprendiz-${Date.now()}`,
          user: {
            id: "usr-aprendiz-demo",
            nombre: "Valentina Gómez Mejía",
            correo: "vgomezm@sena.edu.co",
            rol: "aprendiz",
            tipo: "aprendiz",
            tipoDocumento: tipoDoc || "TI",
            numeroDocumento: "1061789456",
            ficha: "2670142",
            programa: "Tecnólogo en Análisis y Desarrollo de Software (ADSO)",
            centro: "Centro de Teleinformática y Producción Industrial - Regional Cauca",
          },
        });
      }
    }

    // Si es un documento numérico nuevo que aún no está en BD (modo dinámico)
    if (/^\d+$/.test(rawId)) {
      if (
        cleanPass === rawId ||
        cleanPass === "123456" ||
        cleanPass === "12345" ||
        cleanPass.toLowerCase() === `sena${rawId}`.toLowerCase() ||
        cleanPass.length >= 4
      ) {
        return NextResponse.json({
          success: true,
          accessToken: `token-dynamic-${rawId}-${Date.now()}`,
          user: {
            id: `usr-aprendiz-${rawId}`,
            nombre: "Aprendiz SENA",
            correo: `aprendiz_${rawId}@misena.edu.co`,
            rol: "aprendiz",
            tipo: "aprendiz",
            tipoDocumento: tipoDoc || "CC",
            numeroDocumento: rawId,
            ficha: "3210115",
            programa: "PROGRAMACION DE SOFTWARE",
            centro: "Centro de Teleinformática y Producción Industrial - Regional Cauca",
          },
        });
      }

      return NextResponse.json(
        {
          success: false,
          error: "Contraseña incorrecta. Para ingresar usa tu número de documento o '123456'.",
        },
        { status: 401 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: "Usuario o documento no registrado en el sistema. Verifica e intenta de nuevo.",
      },
      { status: 404 }
    );
  } catch (err: any) {
    console.error("Error en autenticación /api/auth/login:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Error interno al iniciar sesión." },
      { status: 500 }
    );
  }
}

