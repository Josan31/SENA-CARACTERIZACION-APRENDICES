import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const fichas = await prisma.ficha.findMany({
      select: {
        id: true,
        numeroFicha: true,
        instructorResponsable: true,
        programa: { select: { valor: true } },
        jornada: { select: { valor: true } },
        modalidad: { select: { valor: true } },
        nivelFormacion: { select: { valor: true } },
        _count: {
          select: {
            formaciones: { where: { aprendiz: { deletedAt: null } } },
          },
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
  } catch (error) {
    console.error("Error al obtener fichas:", error);
    return NextResponse.json(
      {
        success: false,
        error: "No se pudo cargar la información, intenta de nuevo.",
      },
      { status: 500 }
    );
  }
}
