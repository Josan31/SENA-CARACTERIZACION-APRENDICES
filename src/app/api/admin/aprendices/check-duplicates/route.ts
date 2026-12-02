import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const documents: string[] = Array.isArray(body.documents)
      ? body.documents.map((d: any) => String(d).trim()).filter(Boolean)
      : [];
    const emails: string[] = Array.isArray(body.emails)
      ? body.emails.map((e: any) => String(e).trim().toLowerCase()).filter(Boolean)
      : [];

    const [existingAprendicesDocs, existingAprendicesEmails] = await Promise.all([
      documents.length > 0
        ? prisma.aprendiz.findMany({
            where: { deletedAt: null, numeroDocumento: { in: documents } },
            select: { numeroDocumento: true, nombreCompleto: true },
          })
        : [],
      emails.length > 0
        ? prisma.aprendiz.findMany({
            where: {
              deletedAt: null,
              OR: [
                { correoPersonal: { in: emails, mode: "insensitive" } },
                { correoInstitucional: { in: emails, mode: "insensitive" } },
              ],
            },
            select: { correoPersonal: true, correoInstitucional: true, numeroDocumento: true },
          })
        : [],
    ]);

    const foundDocs = existingAprendicesDocs.map((a) => a.numeroDocumento);
    const foundEmails = new Set<string>();
    existingAprendicesEmails.forEach((a) => {
      if (a.correoPersonal) foundEmails.add(a.correoPersonal.toLowerCase());
      if (a.correoInstitucional) foundEmails.add(a.correoInstitucional.toLowerCase());
    });

    return NextResponse.json({
      success: true,
      existingDocuments: foundDocs,
      existingEmails: Array.from(foundEmails),
    });
  } catch (error: any) {
    console.error("Error al comprobar duplicados:", error);
    return NextResponse.json(
      {
        success: false,
        error: "No se pudo verificar la información, intenta de nuevo.",
      },
      { status: 500 }
    );
  }
}

