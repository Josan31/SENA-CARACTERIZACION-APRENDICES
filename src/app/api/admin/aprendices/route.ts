import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

type AprendizWhereInput = NonNullable<
  Parameters<typeof prisma.aprendiz.findMany>[0]
>["where"];

type StatsRow = {
  total: number;
  total_completas: number;
  total_en_curso: number;
  total_fichas: number;
};

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() || "";
    const fichaNumero = searchParams.get("ficha")?.trim() || "";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "15", 10));
    const skip = (page - 1) * limit;

    const whereCondition: AprendizWhereInput = { deletedAt: null };

    if (search) {
      whereCondition.OR = [
        { numeroDocumento: { contains: search, mode: "insensitive" } },
        { nombreCompleto: { contains: search, mode: "insensitive" } },
        { correoPersonal: { contains: search, mode: "insensitive" } },
      ];
    }

    if (fichaNumero && fichaNumero !== "todas") {
      whereCondition.formaciones = {
        some: {
          ficha: {
            numeroFicha: fichaNumero,
          },
        },
      };
    }

    // Dos consultas secuenciales dentro de una transacción: una para la página
    // y otra para todos los totales. Así se reutiliza una sola conexión y no se
    // compite por el pool cuando connection_limit es bajo.
    const [aprendices, statsRows] = await prisma.$transaction([
      prisma.aprendiz.findMany({
        where: whereCondition,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          tipoDocumento: true,
          sexo: true,
          formaciones: {
            include: {
              ficha: {
                include: {
                  programa: true,
                  jornada: true,
                },
              },
            },
          },
          caracterizaciones: {
            orderBy: { version: "desc" },
            take: 1,
          },
        },
      }),
      prisma.$queryRaw<StatsRow[]>`
        SELECT
          (
            SELECT COUNT(*)::int
            FROM "aprendices" a
            WHERE a."deleted_at" IS NULL
              AND (
                ${search} = ''
                OR a."numero_documento" ILIKE '%' || ${search} || '%'
                OR a."nombre_completo" ILIKE '%' || ${search} || '%'
                OR a."correo_personal" ILIKE '%' || ${search} || '%'
              )
              AND (
                ${fichaNumero} = ''
                OR ${fichaNumero} = 'todas'
                OR EXISTS (
                  SELECT 1
                  FROM "formacion" f
                  INNER JOIN "fichas" fi ON fi."id" = f."ficha_id"
                  WHERE f."aprendiz_id" = a."id"
                    AND fi."numero_ficha" = ${fichaNumero}
                )
              )
          ) AS total,
          (
            SELECT COUNT(*)::int
            FROM "caracterizaciones" c
            INNER JOIN "aprendices" a ON a."id" = c."aprendiz_id"
            WHERE c."estado" = 'completa' AND a."deleted_at" IS NULL
          ) AS total_completas,
          (
            SELECT COUNT(*)::int
            FROM "caracterizaciones" c
            INNER JOIN "aprendices" a ON a."id" = c."aprendiz_id"
            WHERE c."estado" = 'en_curso' AND a."deleted_at" IS NULL
          ) AS total_en_curso,
          (
            SELECT COUNT(*)::int
            FROM "fichas"
          ) AS total_fichas
      `,
    ]);

    const stats = statsRows[0] ?? {
      total: 0,
      total_completas: 0,
      total_en_curso: 0,
      total_fichas: 0,
    };
    const total = stats.total;

    const formatted = aprendices.map((ap) => {
      const formacion = ap.formaciones[0];
      const ficha = formacion?.ficha;
      const ultimaCaract = ap.caracterizaciones[0];

      return {
        id: ap.id,
        documento: ap.numeroDocumento,
        tipoDocumento: ap.tipoDocumento?.valor?.split(" - ")[0] || "CC",
        tipoDocumentoCompleto:
          ap.tipoDocumento?.valor || "Cédula de Ciudadanía",
        nombreCompleto: ap.nombreCompleto,
        correo: ap.correoPersonal,
        correoInstitucional: ap.correoInstitucional,
        telefono: ap.telefono || "No registrado",
        sexo: ap.sexo?.valor || "No especificado",
        ficha: ficha?.numeroFicha || "Sin Ficha",
        programa: ficha?.programa?.valor || "Sin Programa",
        jornada: ficha?.jornada?.valor || "Diurna",
        instructor: ficha?.instructorResponsable || "No asignado",
        estadoCaracterizacion: ultimaCaract?.estado || "pendiente",
        radicado: ultimaCaract?.radicado || null,
        fechaCreacion: ap.createdAt.toISOString(),
      };
    });

    return NextResponse.json({
      success: true,
      aprendices: formatted,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        totalAprendices: total,
        totalCompletas: stats.total_completas,
        totalEnCurso: stats.total_en_curso,
        totalFichas: stats.total_fichas,
      },
    });
  } catch (error) {
    console.error("Error al obtener aprendices:", error);
    return NextResponse.json(
      {
        success: false,
        error: "No se pudo cargar la información, intenta de nuevo.",
      },
      { status: 500 }
    );
  }
}
