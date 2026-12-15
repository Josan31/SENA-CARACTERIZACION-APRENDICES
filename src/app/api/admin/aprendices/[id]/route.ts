import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

const SIN_DATOS = "Sin datos";

function valor(v: string | null | undefined): string {
  return v && v.trim() !== "" ? v : SIN_DATOS;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const cleanId = decodeURIComponent(id || "").trim();

    if (!cleanId) {
      return NextResponse.json(
        { success: false, error: "Identificador de aprendiz no proporcionado" },
        { status: 400 }
      );
    }

    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        cleanId
      );

    const whereClause = {
      deletedAt: null,
      ...(isUuid
        ? { OR: [{ id: cleanId }, { numeroDocumento: cleanId }] }
        : { OR: [{ numeroDocumento: cleanId }, { usuario: cleanId }] }),
    };

    const ap = await prisma.aprendiz.findFirst({
      where: whereClause,
      include: {
        tipoDocumento: true,
        sexo: true,
        estadoCivil: true,
        salud: {
          include: {
            eps: true,
            regimenSalud: true,
            sisbenEstado: true,
            grupoSisben: true,
            tipoDiscapacidad: true,
            enfermedad: true,
          },
        },
        situacionEconomica: {
          include: {
            rangoIngresos: true,
            sustentoPrincipal: true,
            fuenteIngresos: true,
          },
        },
        localizaciones: {
          include: {
            ciudad: true,
            estrato: true,
            zona: true,
            tenenciaVivienda: true,
            medioTransporte: true,
          },
        },
        saludSexualReproductiva: {
          include: {
            metodoAnticonceptivo: true,
          },
        },
        covid19: {
          include: {
            vacuna: true,
          },
        },
        perfilOcupacional: true,
        formaciones: {
          include: {
            ficha: {
              include: {
                programa: true,
                jornada: true,
                modalidad: true,
                nivelFormacion: true,
              },
            },
          },
        },
        caracterizaciones: {
          orderBy: { version: "desc" },
          take: 1,
        },
      },
    });

    if (!ap) {
      return NextResponse.json(
        { success: false, error: "Aprendiz no encontrado." },
        { status: 404 }
      );
    }

    const formacion = ap.formaciones[0];
    const ficha = formacion?.ficha;
    const salud = ap.salud[0];
    const socio = ap.situacionEconomica[0];
    const local = ap.localizaciones[0];
    const sexual = ap.saludSexualReproductiva[0];
    const covid = ap.covid19[0];
    const perfil = ap.perfilOcupacional[0];
    const caract = ap.caracterizaciones[0];

    const diffMs = Date.now() - new Date(ap.fechaNacimiento).getTime();
    const edadAnios = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 365.25));

    const siNo = (cond: boolean | null | undefined): string =>
      cond === true ? "Sí" : cond === false ? "No" : SIN_DATOS;

    return NextResponse.json({
      success: true,
      aprendiz: {
        id: ap.id,
        nombreCompleto: ap.nombreCompleto,
        tipoDocumento: ap.tipoDocumento?.valor?.split(" - ")[0] ?? null,
        tipoDocumentoCompleto: ap.tipoDocumento?.valor ?? null,
        numeroDocumento: ap.numeroDocumento,
        correo: ap.correoPersonal ?? null,
        correoInstitucional: ap.correoInstitucional ?? null,
        telefono: ap.telefono ?? null,
        tipoSangre: SIN_DATOS,
        edad: edadAnios > 0 ? edadAnios : null,
        sexo: ap.sexo?.valor ?? null,
        estadoCivil: ap.estadoCivil?.valor ?? null,
        ficha: ficha?.numeroFicha ?? null,
        programa: ficha?.programa?.valor ?? null,
        jornada: ficha?.jornada?.valor ?? null,
        modalidad: ficha?.modalidad?.valor ?? null,
        nivelFormacion: ficha?.nivelFormacion?.valor ?? null,
        radicado: caract?.radicado ?? null,
        estadoCaracterizacion: caract?.estado ?? null,
        modulos: {
          salud: {
            afiliadoSalud: siNo(salud?.afiliadoSalud),
            eps: valor(salud?.eps?.valor),
            regimenSalud: valor(salud?.regimenSalud?.valor),
            sisben: valor(salud?.sisbenEstado?.valor),
            grupoSisben: valor(salud?.grupoSisben?.valor),
            discapacidad: siNo(salud?.presentaDiscapacidad),
            tipoDiscapacidad: valor(salud?.tipoDiscapacidad?.valor),
            enfermedadCronica: valor(salud?.enfermedad?.nombre),
            medicamentoPermanente: siNo(salud?.medicamentoPermanente),
            alergias: siNo(salud?.alergia),
            trastornoMental: siNo(salud?.trastornoMental),
            tipoSangre: SIN_DATOS,
          },
          socioeconomica: {
            estrato: valor(local?.estrato?.valor),
            ciudad: valor(local?.ciudad?.valor),
            direccion: valor(local?.direccion),
            zona: valor(local?.zona?.valor),
            tenenciaVivienda: valor(local?.tenenciaVivienda?.valor),
            medioTransporte: valor(local?.medioTransporte?.valor),
            rangoIngresos: valor(socio?.rangoIngresos?.valor),
            sustentoPrincipal: valor(socio?.sustentoPrincipal?.valor),
            personasACargo: socio?.personasACargo ?? null,
            totalPersonasHogar: sexual?.numPersonasHogar ?? null,
            trabajaActualmente: siNo(perfil?.trabajaActualmente),
            apoyoEstado: SIN_DATOS,
            aptitudBeneficios: SIN_DATOS,
          },
          sexual: {
            enGestacion: siNo(sexual?.enGestacion),
            enLactancia: siNo(sexual?.enLactancia),
            numHijos: sexual?.numHijos ?? null,
            metodoAnticonceptivo: valor(sexual?.metodoAnticonceptivo?.valor),
          },
          vacunacion: {
            esquemaCompleto: covid
              ? siNo(covid.esquemaCompleto)
              : SIN_DATOS,
            covidVacuna: valor(covid?.vacuna?.valor),
            covidDosis: covid?.dosis ?? null,
            hepatitisB: SIN_DATOS,
            tetanos: SIN_DATOS,
          },
        },
      },
    });
  } catch (error) {
    console.error("Error al obtener detalle del aprendiz:", error);
    return NextResponse.json(
      {
        success: false,
        error: "No se pudo cargar la información, intenta de nuevo.",
      },
      { status: 500 }
    );
  }
}
