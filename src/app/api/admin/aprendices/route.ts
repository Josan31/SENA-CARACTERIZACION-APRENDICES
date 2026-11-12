import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// Listas para generador de aprendices realistas
const NOMBRES_MASC = [
  "Santiago", "Sebastián", "Mateo", "Nicolás", "Alejandro", "Samuel",
  "Diego Fernando", "Daniel Felipe", "Camilo Andrés", "Juan Pablo",
  "Carlos Mario", "David Esteban", "Julián David", "Brayan Alexis"
];
const NOMBRES_FEM = [
  "Valentina", "Mariana", "Camila", "Sofía", "Daniela", "Isabella",
  "Laura Marcela", "Paula Andrea", "Natalia", "Gabriela", "Juliana",
  "María José", "Sara Elizabeth", "Karen Dayana"
];
const APELLIDOS = [
  "Rodríguez", "Gómez", "González", "Martínez", "García", "López",
  "Hernández", "Sánchez", "Ramírez", "Pérez", "Díaz", "Muñoz",
  "Rojas", "Moreno", "Jiménez", "Torres", "Castro", "Vargas"
];

// Helper para resolver catálogos básicos
async function getCatalogoMaps() {
  const catalogos = await prisma.catalogo.findMany({
    where: {
      categoria: { in: ["tipo_documento", "sexo", "estado_civil"] },
      activo: true,
    },
  });

  const tipoDocs = catalogos.filter((c) => c.categoria === "tipo_documento");
  const sexos = catalogos.filter((c) => c.categoria === "sexo");
  const estadosCiviles = catalogos.filter((c) => c.categoria === "estado_civil");

  return {
    getTipoDocId: (code?: string) => {
      const clean = (code || "CC").trim().toUpperCase();
      const match = tipoDocs.find((t) => t.valor.toUpperCase().startsWith(clean));
      return match ? match.id : tipoDocs[0]?.id;
    },
    getSexoId: (gender?: string) => {
      const clean = (gender || "Hombre").trim().toLowerCase();
      const match = sexos.find((s) => s.valor.toLowerCase().startsWith(clean.slice(0, 3)));
      return match ? match.id : sexos[0]?.id;
    },
    getEstadoCivilId: () => {
      const match = estadosCiviles.find((e) => e.valor.toLowerCase().includes("soltero"));
      return match ? match.id : estadosCiviles[0]?.id;
    },
  };
}

/* ─────────────────────────────────────────────────────────
   GET: Listar aprendices desde Supabase con filtros y métricas
───────────────────────────────────────────────────────── */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() || "";
    const fichaNumero = searchParams.get("ficha")?.trim() || "";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "15", 10));
    const skip = (page - 1) * limit;

    // Condición WHERE dinámica
    const whereCondition: any = {};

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

    // Consulta en paralelo de registros y total
    const [aprendices, total, totalCompletas, totalEnCurso, totalFichas] = await Promise.all([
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
      prisma.aprendiz.count({ where: whereCondition }),
      prisma.caracterizacion.count({ where: { estado: "completa" } }),
      prisma.caracterizacion.count({ where: { estado: "en_curso" } }),
      prisma.ficha.count(),
    ]);

    const formatted = aprendices.map((ap) => {
      const formacion = ap.formaciones[0];
      const ficha = formacion?.ficha;
      const ultimaCaract = ap.caracterizaciones[0];

      return {
        id: ap.id,
        documento: ap.numeroDocumento,
        tipoDocumento: ap.tipoDocumento?.valor?.split(" - ")[0] || "CC",
        tipoDocumentoCompleto: ap.tipoDocumento?.valor || "Cédula de Ciudadanía",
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
        totalCompletas,
        totalEnCurso,
        totalFichas,
      },
    });
  } catch (error: any) {
    console.error("Error al obtener aprendices:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Error al consultar la base de datos" },
      { status: 500 }
    );
  }
}

// Helper para resolver o crear automáticamente una Ficha y sus catálogos
async function getOrCreateFicha(numeroFicha: string, programaNombre?: string) {
  const fNum = String(numeroFicha || "").trim();
  if (!fNum) return null;

  let ficha = await prisma.ficha.findUnique({
    where: { numeroFicha: fNum },
    include: { programa: true },
  });

  if (ficha) return ficha;

  // 1. Obtener o crear catálogo del programa
  const progNombreLimpio = String(programaNombre || "").trim() || "Análisis y Desarrollo de Software";
  let programaCat = await prisma.catalogo.findFirst({
    where: {
      categoria: "programa",
      valor: { contains: progNombreLimpio.slice(0, 8), mode: "insensitive" },
    },
  });

  if (!programaCat) {
    // Si no existe, creamos la entrada en el catálogo para conservar el nombre exacto de SofiaPlus
    try {
      programaCat = await prisma.catalogo.create({
        data: {
          categoria: "programa",
          valor: progNombreLimpio,
          activo: true,
        },
      });
    } catch {
      programaCat = await prisma.catalogo.findFirst({ where: { categoria: "programa" } });
    }
  }

  // 2. Obtener catálogos de jornada, modalidad y nivel
  let jornadaCat = await prisma.catalogo.findFirst({ where: { categoria: "jornada" } });
  let modalidadCat = await prisma.catalogo.findFirst({ where: { categoria: "modalidad" } });
  let nivelCat = await prisma.catalogo.findFirst({ where: { categoria: "nivel_formacion" } });

  if (!programaCat || !jornadaCat || !modalidadCat || !nivelCat) {
    console.error("Faltan catálogos base para crear ficha", { programaCat, jornadaCat, modalidadCat, nivelCat });
    return null;
  }

  // 3. Crear la nueva Ficha en Supabase
  ficha = await prisma.ficha.create({
    data: {
      numeroFicha: fNum,
      programaId: programaCat.id,
      jornadaId: jornadaCat.id,
      modalidadId: modalidadCat.id,
      nivelFormacionId: nivelCat.id,
      instructorResponsable: "Instructor Responsable Ficha",
    },
    include: { programa: true },
  });

  return ficha;
}

/* ─────────────────────────────────────────────────────────
   POST: Crear o cargar masivamente aprendices en Supabase
───────────────────────────────────────────────────────── */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { mode, aprendiz, aprendices, fichaNumero, count } = body;

    const maps = await getCatalogoMaps();
    const estadoCivilId = maps.getEstadoCivilId();

    // ── Modo 1: Generador masivo de prueba para una ficha ──
    if (mode === "generate") {
      const targetFichaNum = (fichaNumero || "").trim();
      const numToGen = Math.min(Math.max(1, Number(count) || 10), 100);

      // Buscar la ficha en Supabase
      const ficha = await prisma.ficha.findUnique({
        where: { numeroFicha: targetFichaNum },
        include: { programa: true },
      });

      if (!ficha) {
        return NextResponse.json(
          { success: false, error: `La ficha '${targetFichaNum}' no existe en la base de datos.` },
          { status: 400 }
        );
      }

      let insertados = 0;
      const timestamp = Date.now().toString().slice(-6);

      for (let i = 1; i <= numToGen; i++) {
        const isFem = Math.random() > 0.48;
        const nombreList = isFem ? NOMBRES_FEM : NOMBRES_MASC;
        const nombre = nombreList[Math.floor(Math.random() * nombreList.length)];
        const apellido1 = APELLIDOS[Math.floor(Math.random() * APELLIDOS.length)];
        const apellido2 = APELLIDOS[Math.floor(Math.random() * APELLIDOS.length)];
        const nombreCompleto = `${nombre} ${apellido1} ${apellido2}`;

        // Documento único basado en timestamp e índice
        const docRandom = `${1000 + Math.floor(Math.random() * 900)}${timestamp}${String(i).padStart(3, "0")}`;
        const tipoDocId = maps.getTipoDocId(Math.random() > 0.8 ? "TI" : "CC");
        const sexoId = maps.getSexoId(isFem ? "Mujer" : "Hombre");
        const correo = `${nombre.toLowerCase().replace(/\s+/g, "")}.${apellido1.toLowerCase()}${i}@misena.edu.co`;
        const telefono = `31${Math.floor(10000000 + Math.random() * 89999999)}`;

        // Año de nacimiento entre 18 y 24 años
        const anio = 2006 - Math.floor(Math.random() * 6);
        const mes = String(Math.floor(Math.random() * 12) + 1).padStart(2, "0");
        const dia = String(Math.floor(Math.random() * 28) + 1).padStart(2, "0");
        const fechaNacimiento = new Date(`${anio}-${mes}-${dia}T00:00:00.000Z`);

        // 1. Upsert Aprendiz
        const ap = await prisma.aprendiz.upsert({
          where: { numeroDocumento: docRandom },
          update: { nombreCompleto, correoPersonal: correo, telefono },
          create: {
            usuario: docRandom,
            nombreCompleto,
            tipoDocumentoId: tipoDocId,
            numeroDocumento: docRandom,
            fechaNacimiento,
            sexoId,
            estadoCivilId,
            correoPersonal: correo,
            correoInstitucional: correo,
            telefono,
          },
        });

        const isCompleta = Math.random() > 0.4;
        const radicado = isCompleta
          ? `RAD-SENA-2026-${String(Math.floor(100000 + Math.random() * 900000))}`
          : null;

        // 2. Crear Caracterización v1
        const caract = await prisma.caracterizacion.upsert({
          where: {
            aprendizId_version: {
              aprendizId: ap.id,
              version: 1,
            },
          },
          update: {},
          create: {
            aprendizId: ap.id,
            fecha: new Date(),
            version: 1,
            estado: isCompleta ? "completa" : "en_curso",
            radicado,
          },
        });

        // 3. Vincular a Formación con la Ficha
        const formExistente = await prisma.formacion.findFirst({
          where: { aprendizId: ap.id, caracterizacionId: caract.id },
        });

        if (!formExistente) {
          await prisma.formacion.create({
            data: {
              aprendizId: ap.id,
              caracterizacionId: caract.id,
              fichaId: ficha.id,
            },
          });
        }

        // 4. Habeas Data Aceptación
        await prisma.aceptacionPolitica.create({
          data: {
            aprendizId: ap.id,
            aceptado: true,
            textoVersion: "v2026-01",
          },
        }).catch(() => {});

        insertados++;
      }

      return NextResponse.json({
        success: true,
        message: `Se generaron y cargaron exitosamente ${insertados} aprendices en la ficha ${targetFichaNum} (${ficha.programa?.valor}).`,
        totalGenerados: insertados,
        ficha: targetFichaNum,
      });
    }

    // ── Modo 2: Carga masiva desde lista / archivo CSV o Excel ──
    if (mode === "bulk" && Array.isArray(aprendices)) {
      if (aprendices.length === 0) {
        return NextResponse.json(
          { success: false, error: "La lista de aprendices está vacía." },
          { status: 400 }
        );
      }

      let procesados = 0;
      let creados = 0;
      let actualizados = 0;
      const errores: string[] = [];

      // Si viene información de ficha específica para crear si no existe (ej. Ficha 3210115 TECAI)
      const targetFichaNumero = String(body.fichaNumero || aprendices[0]?.ficha || "").trim();
      const targetProgramaNombre = String(body.programaNombre || "").trim();

      // 1. Asegurar que la ficha principal exista (o crearla)
      if (targetFichaNumero) {
        await getOrCreateFicha(targetFichaNumero, targetProgramaNombre);
      }

      // Pre-cargar fichas existentes en un mapa
      const todasFichas = await prisma.ficha.findMany();
      const fichaMap = new Map<string, string>();
      todasFichas.forEach((f) => fichaMap.set(f.numeroFicha.trim(), f.id));

      for (const item of aprendices) {
        try {
          const doc = String(item.documento || item.numeroDocumento || "").trim();
          const nombre = String(item.nombre || item.nombreCompleto || "").trim();
          let fNum = String(item.ficha || item.numeroFicha || targetFichaNumero || "").trim();

          if (!doc || !nombre) {
            errores.push(`Fila omitida por datos incompletos: ${JSON.stringify(item)}`);
            continue;
          }

          // Resolver ID de la ficha (creando dinámicamente si no existe)
          let targetFichaId = fichaMap.get(fNum);
          if (!targetFichaId && fNum) {
            const nuevaFicha = await getOrCreateFicha(fNum, targetProgramaNombre);
            if (nuevaFicha) {
              targetFichaId = nuevaFicha.id;
              fichaMap.set(fNum, nuevaFicha.id);
            }
          }

          if (!targetFichaId && todasFichas.length > 0) {
            targetFichaId = todasFichas[0].id;
          }

          if (!targetFichaId) {
            errores.push(`No se pudo asociar una ficha válida para el aprendiz ${doc} - ${nombre}`);
            continue;
          }

          const tipoDocId = maps.getTipoDocId(item.tipoDoc || item.tipoDocumento);
          const sexoId = maps.getSexoId(item.sexo || item.genero);
          const correo = item.correo || `${doc}@misena.edu.co`;
          const telefono = item.telefono || "3000000000";
          const fechaNac = item.fechaNacimiento ? new Date(item.fechaNacimiento) : new Date("2003-01-01");

          const aprendizExistente = await prisma.aprendiz.findUnique({
            where: { numeroDocumento: doc },
          });

          const ap = await prisma.aprendiz.upsert({
            where: { numeroDocumento: doc },
            update: {
              nombreCompleto: nombre,
              correoPersonal: correo,
              telefono,
              tipoDocumentoId: tipoDocId,
              sexoId,
            },
            create: {
              usuario: doc,
              nombreCompleto: nombre,
              tipoDocumentoId: tipoDocId,
              numeroDocumento: doc,
              fechaNacimiento: fechaNac,
              sexoId,
              estadoCivilId,
              correoPersonal: correo,
              correoInstitucional: correo,
              telefono,
            },
          });

          if (aprendizExistente) {
            actualizados++;
          } else {
            creados++;
          }

          // Caracterización
          const caract = await prisma.caracterizacion.upsert({
            where: {
              aprendizId_version: {
                aprendizId: ap.id,
                version: 1,
              },
            },
            update: {},
            create: {
              aprendizId: ap.id,
              fecha: new Date(),
              version: 1,
              estado: "en_curso",
            },
          });

          // Formación
          const form = await prisma.formacion.findFirst({
            where: { aprendizId: ap.id, caracterizacionId: caract.id },
          });

          if (!form) {
            await prisma.formacion.create({
              data: {
                aprendizId: ap.id,
                caracterizacionId: caract.id,
                fichaId: targetFichaId,
              },
            });
          } else if (form.fichaId !== targetFichaId) {
            await prisma.formacion.update({
              where: { id: form.id },
              data: { fichaId: targetFichaId },
            });
          }

          // Habeas data
          await prisma.aceptacionPolitica.create({
            data: {
              aprendizId: ap.id,
              aceptado: true,
              textoVersion: "v2026-01",
            },
          }).catch(() => {});

          procesados++;
        } catch (itemErr: any) {
          errores.push(`Error en aprendiz ${item.documento}: ${itemErr.message}`);
        }
      }

      return NextResponse.json({
        success: true,
        message: `Se procesaron exitosamente ${procesados} registros en Supabase (${creados} nuevos, ${actualizados} actualizados).`,
        procesados,
        creados,
        actualizados,
        errores,
      });
    }

    // ── Modo 3: Creación individual ──
    if (mode === "single" || aprendiz) {
      const data = aprendiz || body;
      const doc = String(data.documento || data.numeroDocumento || "").trim();
      const nombre = String(data.nombre || data.nombreCompleto || "").trim();
      const fNum = String(data.ficha || data.numeroFicha || "").trim();

      if (!doc || !nombre) {
        return NextResponse.json(
          { success: false, error: "El número de documento y el nombre completo son obligatorios." },
          { status: 400 }
        );
      }

      // Buscar o crear ficha
      let ficha = null;
      if (fNum) {
        ficha = await getOrCreateFicha(fNum, data.programa);
      }
      if (!ficha) {
        ficha = await prisma.ficha.findFirst();
      }
      if (!ficha) {
        ficha = await getOrCreateFicha("3210115", "Programación de Software");
      }
      if (!ficha) {
        return NextResponse.json(
          { success: false, error: "No se pudo asociar o crear una ficha de formación válida." },
          { status: 400 }
        );
      }

      const tipoDocId = maps.getTipoDocId(data.tipoDoc || data.tipoDocumento);
      const sexoId = maps.getSexoId(data.sexo || data.genero);
      const correo = data.correo || `${doc}@misena.edu.co`;
      const telefono = data.telefono || "";
      const fechaNac = data.fechaNacimiento ? new Date(data.fechaNacimiento) : new Date("2004-01-01");

      const ap = await prisma.aprendiz.upsert({
        where: { numeroDocumento: doc },
        update: {
          nombreCompleto: nombre,
          tipoDocumentoId: tipoDocId,
          sexoId,
          correoPersonal: correo,
          telefono,
        },
        create: {
          usuario: doc,
          nombreCompleto: nombre,
          tipoDocumentoId: tipoDocId,
          numeroDocumento: doc,
          fechaNacimiento: fechaNac,
          sexoId,
          estadoCivilId,
          correoPersonal: correo,
          correoInstitucional: correo,
          telefono,
        },
      });

      // Caracterización
      const caract = await prisma.caracterizacion.upsert({
        where: {
          aprendizId_version: {
            aprendizId: ap.id,
            version: 1,
          },
        },
        update: {},
        create: {
          aprendizId: ap.id,
          fecha: new Date(),
          version: 1,
          estado: "en_curso",
        },
      });

      // Formación
      const form = await prisma.formacion.findFirst({
        where: { aprendizId: ap.id, caracterizacionId: caract.id },
      });

      if (!form) {
        await prisma.formacion.create({
          data: {
            aprendizId: ap.id,
            caracterizacionId: caract.id,
            fichaId: ficha.id,
          },
        });
      } else if (form.fichaId !== ficha.id) {
        await prisma.formacion.update({
          where: { id: form.id },
          data: { fichaId: ficha.id },
        });
      }

      // Habeas Data
      await prisma.aceptacionPolitica.create({
        data: {
          aprendizId: ap.id,
          aceptado: true,
          textoVersion: "v2026-01",
        },
      }).catch(() => {});

      return NextResponse.json({
        success: true,
        message: `Aprendiz ${nombre} (${doc}) registrado exitosamente en la ficha ${ficha.numeroFicha}.`,
        aprendiz: ap,
      });
    }

    return NextResponse.json(
      { success: false, error: "Modo de operación no válido ('generate', 'bulk', 'single')" },
      { status: 400 }
    );
  } catch (error: any) {
    console.error("Error al registrar aprendiz:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Error al procesar la solicitud en Supabase" },
      { status: 500 }
    );
  }
}

/* ─────────────────────────────────────────────────────────
   PUT: Editar datos de un aprendiz en Supabase
───────────────────────────────────────────────────────── */
export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, documento, tipoDoc, nombre, correo, telefono, ficha, sexo, fechaNacimiento } = body;

    const docClean = String(documento || "").trim();
    if (!docClean) {
      return NextResponse.json(
        { success: false, error: "El número de documento es obligatorio para actualizar." },
        { status: 400 }
      );
    }

    const aprendizExistente = await prisma.aprendiz.findFirst({
      where: id ? { id } : { numeroDocumento: docClean },
    });

    if (!aprendizExistente) {
      return NextResponse.json(
        { success: false, error: "Aprendiz no encontrado en la base de datos." },
        { status: 404 }
      );
    }

    const maps = await getCatalogoMaps();
    const tipoDocId = maps.getTipoDocId(tipoDoc);
    const sexoId = maps.getSexoId(sexo);

    // Actualizar datos del aprendiz
    const apActualizado = await prisma.aprendiz.update({
      where: { id: aprendizExistente.id },
      data: {
        nombreCompleto: nombre || aprendizExistente.nombreCompleto,
        tipoDocumentoId: tipoDocId,
        sexoId: sexoId,
        correoPersonal: correo || aprendizExistente.correoPersonal,
        telefono: telefono || aprendizExistente.telefono,
        fechaNacimiento: fechaNacimiento ? new Date(fechaNacimiento) : aprendizExistente.fechaNacimiento,
      },
    });

    // Si se especificó una ficha y cambió, actualizar relación en Formacion
    if (ficha) {
      const fichaTarget = await prisma.ficha.findUnique({
        where: { numeroFicha: String(ficha).trim() },
      });

      if (fichaTarget) {
        const formacion = await prisma.formacion.findFirst({
          where: { aprendizId: apActualizado.id },
        });

        if (formacion) {
          await prisma.formacion.update({
            where: { id: formacion.id },
            data: { fichaId: fichaTarget.id },
          });
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `Aprendiz ${apActualizado.nombreCompleto} actualizado correctamente.`,
      aprendiz: apActualizado,
    });
  } catch (error: any) {
    console.error("Error al actualizar aprendiz:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Error al actualizar en Supabase" },
      { status: 500 }
    );
  }
}

/* ─────────────────────────────────────────────────────────
   DELETE: Eliminar un aprendiz de Supabase (con confirmación)
───────────────────────────────────────────────────────── */
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const documento = searchParams.get("documento")?.trim();
    const id = searchParams.get("id")?.trim();

    if (!documento && !id) {
      return NextResponse.json(
        { success: false, error: "Se requiere el documento o ID del aprendiz para eliminar." },
        { status: 400 }
      );
    }

    const ap = await prisma.aprendiz.findFirst({
      where: id ? { id } : { numeroDocumento: documento },
    });

    if (!ap) {
      return NextResponse.json(
        { success: false, error: "Aprendiz no encontrado en la base de datos." },
        { status: 404 }
      );
    }

    // Eliminar aprendiz (Prisma schema aplica cascade a tablas satélites)
    await prisma.aprendiz.delete({
      where: { id: ap.id },
    });

    return NextResponse.json({
      success: true,
      message: `El aprendiz ${ap.nombreCompleto} (${ap.numeroDocumento}) fue eliminado correctamente de Supabase.`,
      documento: ap.numeroDocumento,
    });
  } catch (error: any) {
    console.error("Error al eliminar aprendiz:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Error al eliminar aprendiz en Supabase" },
      { status: 500 }
    );
  }
}
