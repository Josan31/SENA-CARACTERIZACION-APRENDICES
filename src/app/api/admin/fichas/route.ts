import { NextResponse } from "next/server";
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

