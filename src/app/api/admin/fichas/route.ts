import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const fichas = await prisma.ficha.findMany({
      include: {
        programa: true,
        jornada: true,
        modalidad: true,
        nivelFormacion: true,
        _count: {
          select: { formaciones: true },
        },
      },
      orderBy: {
        numeroFicha: "asc",
      },
    });

    const formatted = fichas.map((f) => ({
      id: f.id,
      numeroFicha: f.numeroFicha,
      programa: f.programa?.valor || "Programa no especificado",
      jornada: f.jornada?.valor || "Diurna",
      modalidad: f.modalidad?.valor || "Presencial",
      nivelFormacion: f.nivelFormacion?.valor || "Tecnólogo",
      instructorResponsable: f.instructorResponsable || "Por asignar",
      totalAprendices: f._count?.formaciones || 0,
    }));

    return NextResponse.json({
      success: true,
      fichas: formatted,
    });
  } catch (error: any) {
    console.error("Error al obtener fichas:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Error al conectar con la base de datos",
      },
      { status: 500 }
    );
  }
}

// ── DELETE: Eliminar una ficha completa y sus aprendices asociados ──
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const numeroFicha = searchParams.get("numeroFicha")?.trim();
    const isPreview = searchParams.get("preview") === "true";

    if (!numeroFicha) {
      return NextResponse.json(
        { success: false, error: "El número de ficha es requerido" },
        { status: 400 }
      );
    }

    // ── Caso especial: Eliminar TODAS las fichas y aprendices ──
    if (numeroFicha.toLowerCase() === "all" || numeroFicha.toLowerCase() === "todas") {
      const totalFichas = await prisma.ficha.count();
      const totalAprendices = await prisma.aprendiz.count();

      if (isPreview) {
        return NextResponse.json({
          success: true,
          preview: true,
          numeroFicha: "TODAS",
          programa: "Todas las fichas y aprendices del sistema",
          totalAprendices,
          totalFichas,
        });
      }

      await prisma.aprendiz.deleteMany({});
      await prisma.formacion.deleteMany({});
      await prisma.ficha.deleteMany({});

      return NextResponse.json({
        success: true,
        message: `Se eliminaron exitosamente todas las fichas (${totalFichas}) y todos los aprendices (${totalAprendices}) de la base de datos.`,
        eliminados: totalAprendices,
        fichasEliminadas: totalFichas,
        numeroFicha: "TODAS",
      });
    }

    // Buscar ficha individual
    const ficha = await prisma.ficha.findUnique({
      where: { numeroFicha },
      include: {
        programa: true,
        formaciones: {
          select: { aprendizId: true },
        },
      },
    });

    if (!ficha) {
      return NextResponse.json(
        { success: false, error: `La ficha '${numeroFicha}' no existe en la base de datos.` },
        { status: 404 }
      );
    }

    const totalAprendices = ficha.formaciones.length;

    // Si solo es previsualización para el modal de confirmación
    if (isPreview) {
      return NextResponse.json({
        success: true,
        preview: true,
        numeroFicha: ficha.numeroFicha,
        programa: ficha.programa?.valor || "Programa de formación",
        totalAprendices,
      });
    }

    // Eliminación real en cascada
    const aprendizIds = ficha.formaciones.map((f) => f.aprendizId);

    if (aprendizIds.length > 0) {
      // Eliminar aprendices asociados (sus registros satélites se eliminan en cascada)
      await prisma.aprendiz.deleteMany({
        where: { id: { in: aprendizIds } },
      });
    }

    // Eliminar relaciones de formación restantes si existiesen
    await prisma.formacion.deleteMany({
      where: { fichaId: ficha.id },
    });

    // Eliminar la ficha
    await prisma.ficha.delete({
      where: { id: ficha.id },
    });

    return NextResponse.json({
      success: true,
      message: `La ficha ${numeroFicha} y ${totalAprendices} aprendices asociados fueron eliminados correctamente de Supabase.`,
      eliminados: totalAprendices,
      numeroFicha,
    });
  } catch (error: any) {
    console.error("Error al eliminar ficha:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Error al eliminar la ficha en Supabase",
      },
      { status: 500 }
    );
  }
}
