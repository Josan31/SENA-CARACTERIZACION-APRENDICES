import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Aprendiz, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';
import { PRISMA_TRANSACTION_OPTIONS } from '../../database/prisma.constants.js';
import { JwtPayload } from '../../common/strategies/jwt.strategy.js';
import {
  ACCIONES_AUDITORIA,
  ENTIDADES_AUDITORIA,
} from '../auditoria/auditoria.constants.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';
import {
  ActualizarAprendizDto,
  AprendizItemDto,
  CrearAprendicesDto,
  EliminarAprendizQueryDto,
  VerificarDuplicadosDto,
} from './dto/aprendiz.dto.js';

const NOMBRES_MASC = [
  'Santiago',
  'Sebastián',
  'Mateo',
  'Nicolás',
  'Alejandro',
  'Samuel',
  'Diego Fernando',
  'Daniel Felipe',
  'Camilo Andrés',
  'Juan Pablo',
  'Carlos Mario',
  'David Esteban',
  'Julián David',
  'Brayan Alexis',
];

const NOMBRES_FEM = [
  'Valentina',
  'Mariana',
  'Camila',
  'Sofía',
  'Daniela',
  'Isabella',
  'Laura Marcela',
  'Paula Andrea',
  'Natalia',
  'Gabriela',
  'Juliana',
  'María José',
  'Sara Elizabeth',
  'Karen Dayana',
];

const APELLIDOS = [
  'Rodríguez',
  'Gómez',
  'González',
  'Martínez',
  'García',
  'López',
  'Hernández',
  'Sánchez',
  'Ramírez',
  'Pérez',
  'Díaz',
  'Muñoz',
  'Rojas',
  'Moreno',
  'Jiménez',
  'Torres',
  'Castro',
  'Vargas',
];

type ClienteCatalogo = Pick<Prisma.TransactionClient, 'catalogo'>;

interface CatalogosAprendiz {
  getTipoDocId: (code?: string) => string;
  getSexoId: (gender?: string) => string;
  estadoCivilId: string;
}

@Injectable()
export class AprendicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async crear(dto: CrearAprendicesDto) {
    const mode = dto.mode ?? 'single';

    if (mode === 'generate') return this.generar(dto);
    if (mode === 'bulk') return this.cargarMasivo(dto);
    if (mode === 'single' || dto.aprendiz) return this.crearIndividual(dto);

    throw new BadRequestException(
      "Modo de operación no válido ('generate', 'bulk', 'single')",
    );
  }

  async actualizar(
    id: string | undefined,
    dto: ActualizarAprendizDto,
  ) {
    const documento = this.texto(dto.documento ?? dto.numeroDocumento);
    if (!id && !documento) {
      throw new BadRequestException(
        'El número de documento es obligatorio para actualizar.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const anterior = await tx.aprendiz.findFirst({
        where: {
          deletedAt: null,
          ...(id ? { id } : { numeroDocumento: documento }),
        },
      });

      if (!anterior) {
        throw new NotFoundException('Aprendiz no encontrado.');
      }

      const maps = await this.obtenerCatalogos(tx);
      const datos: Prisma.AprendizUpdateInput = {};

      if (dto.nombre ?? dto.nombreCompleto) {
        datos.nombreCompleto = this.texto(dto.nombre ?? dto.nombreCompleto);
      }
      if (dto.tipoDoc ?? dto.tipoDocumento) {
        datos.tipoDocumento = {
          connect: {
            id: maps.getTipoDocId(dto.tipoDoc ?? dto.tipoDocumento),
          },
        };
      }
      if (dto.sexo ?? dto.genero) {
        datos.sexo = {
          connect: { id: maps.getSexoId(dto.sexo ?? dto.genero) },
        };
      }
      if (dto.correo) datos.correoPersonal = this.texto(dto.correo);
      if (dto.telefono !== undefined) datos.telefono = this.texto(dto.telefono);
      if (dto.fechaNacimiento) {
        datos.fechaNacimiento = this.fecha(dto.fechaNacimiento, '2003-01-01');
      }

      const actualizado = await tx.aprendiz.update({
        where: { id: anterior.id },
        data: datos,
      });

      await this.auditoria.registrar(tx, {
        entidad: ENTIDADES_AUDITORIA.APRENDIZ,
        entidadId: actualizado.id,
        accion: ACCIONES_AUDITORIA.ACTUALIZAR,
        datosAnteriores: anterior,
        datosNuevos: actualizado,
      });

      const fichaNumero = this.texto(dto.ficha ?? dto.numeroFicha);
      if (fichaNumero) {
        const ficha = await tx.ficha.findUnique({
          where: { numeroFicha: fichaNumero },
        });
        if (ficha) {
          const formacion = await tx.formacion.findFirst({
            where: { aprendizId: actualizado.id },
          });
          if (formacion && formacion.fichaId !== ficha.id) {
            const formacionActualizada = await tx.formacion.update({
              where: { id: formacion.id },
              data: { fichaId: ficha.id },
            });
            await this.auditoria.registrar(tx, {
              entidad: ENTIDADES_AUDITORIA.FORMACION,
              entidadId: formacionActualizada.id,
              accion: ACCIONES_AUDITORIA.ACTUALIZAR,
              datosAnteriores: formacion,
              datosNuevos: formacionActualizada,
            });
          }
        }
      }

      return {
        success: true,
        message: `Aprendiz ${actualizado.nombreCompleto} actualizado correctamente.`,
        aprendiz: actualizado,
      };
    }, PRISMA_TRANSACTION_OPTIONS);
  }

  async eliminar(query: EliminarAprendizQueryDto, user: JwtPayload) {
    const documento = this.texto(query.documento);
    const id = this.texto(query.id);

    if (!documento && !id) {
      throw new BadRequestException(
        'Se requiere el documento o código del aprendiz para eliminar.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const anterior = await tx.aprendiz.findFirst({
        where: {
          deletedAt: null,
          ...(id ? { id } : { numeroDocumento: documento }),
        },
      });

      if (!anterior) {
        throw new NotFoundException('Aprendiz no encontrado.');
      }

      const actualizado = await tx.aprendiz.update({
        where: { id: anterior.id },
        data: { deletedAt: new Date(), deletedBy: user.sub },
      });

      await this.auditoria.registrar(tx, {
        entidad: ENTIDADES_AUDITORIA.APRENDIZ,
        entidadId: actualizado.id,
        accion: ACCIONES_AUDITORIA.ELIMINAR,
        datosAnteriores: anterior,
        datosNuevos: actualizado,
        motivo: 'Eliminación lógica desde el módulo de aprendices',
      });

      return {
        success: true,
        message: `El aprendiz ${anterior.nombreCompleto} (${anterior.numeroDocumento}) fue eliminado correctamente.`,
        documento: anterior.numeroDocumento,
      };
    }, PRISMA_TRANSACTION_OPTIONS);
  }

  async verificarDuplicados(dto: VerificarDuplicadosDto) {
    const documents = (dto.documents ?? [])
      .map((documento) => documento.trim())
      .filter(Boolean);
    const emails = (dto.emails ?? [])
      .map((correo) => correo.trim().toLowerCase())
      .filter(Boolean);

    const [porDocumento, porCorreo] = await Promise.all([
      documents.length
        ? this.prisma.aprendiz.findMany({
            where: { deletedAt: null, numeroDocumento: { in: documents } },
            select: { numeroDocumento: true },
          })
        : [],
      emails.length
        ? this.prisma.aprendiz.findMany({
            where: {
              deletedAt: null,
              OR: [
                { correoPersonal: { in: emails, mode: 'insensitive' } },
                { correoInstitucional: { in: emails, mode: 'insensitive' } },
              ],
            },
            select: {
              correoPersonal: true,
              correoInstitucional: true,
            },
          })
        : [],
    ]);

    const correosEncontrados = new Set<string>();
    for (const aprendiz of porCorreo) {
      if (aprendiz.correoPersonal) {
        correosEncontrados.add(aprendiz.correoPersonal.toLowerCase());
      }
      if (aprendiz.correoInstitucional) {
        correosEncontrados.add(aprendiz.correoInstitucional.toLowerCase());
      }
    }

    return {
      success: true,
      existingDocuments: porDocumento.map((aprendiz) => aprendiz.numeroDocumento),
      existingEmails: [...correosEncontrados],
    };
  }

  private async generar(dto: CrearAprendicesDto) {
    const numeroFicha = this.texto(dto.fichaNumero);
    const cantidad = Math.min(Math.max(1, dto.count ?? 10), 100);

    const ficha = await this.prisma.ficha.findUnique({
      where: { numeroFicha },
      include: { programa: true },
    });

    if (!ficha) {
      throw new BadRequestException(
        `La ficha '${numeroFicha}' no existe.`,
      );
    }

    const maps = await this.obtenerCatalogos(this.prisma);
    const timestamp = Date.now().toString().slice(-6);
    let insertados = 0;

    for (let i = 1; i <= cantidad; i++) {
      const esFemenino = Math.random() > 0.48;
      const nombres = esFemenino ? NOMBRES_FEM : NOMBRES_MASC;
      const nombre = nombres[Math.floor(Math.random() * nombres.length)];
      const apellido1 = APELLIDOS[Math.floor(Math.random() * APELLIDOS.length)];
      const apellido2 = APELLIDOS[Math.floor(Math.random() * APELLIDOS.length)];
      const nombreCompleto = `${nombre} ${apellido1} ${apellido2}`;
      const documento = `${1000 + Math.floor(Math.random() * 900)}${timestamp}${String(i).padStart(3, '0')}`;
      const correo = `${nombre.toLowerCase().replace(/\s+/g, '')}.${apellido1.toLowerCase()}${i}@misena.edu.co`;
      const telefono = `31${Math.floor(10000000 + Math.random() * 89999999)}`;
      const anio = 2006 - Math.floor(Math.random() * 6);
      const mes = String(Math.floor(Math.random() * 12) + 1).padStart(2, '0');
      const dia = String(Math.floor(Math.random() * 28) + 1).padStart(2, '0');
      const fechaNacimiento = new Date(`${anio}-${mes}-${dia}T00:00:00.000Z`);
      const esCompleta = Math.random() > 0.4;
      const radicado = esCompleta
        ? `RAD-SENA-2026-${String(Math.floor(100000 + Math.random() * 900000))}`
        : null;

      await this.prisma.$transaction(async (tx) => {
        const { aprendiz } = await this.upsertAprendiz(
          tx,
          {
            documento,
            nombre: nombreCompleto,
            tipoDoc: Math.random() > 0.8 ? 'TI' : 'CC',
            sexo: esFemenino ? 'Mujer' : 'Hombre',
            correo,
            telefono,
            fechaNacimiento,
          },
          maps,
        );
        const caracterizacion = await this.asegurarCaracterizacion(
          tx,
          aprendiz.id,
          esCompleta ? 'completa' : 'en_curso',
          radicado,
        );
        await this.asegurarFormacion(
          tx,
          aprendiz.id,
          caracterizacion.id,
          ficha.id,
        );
        await this.registrarAceptacion(tx, aprendiz.id);
      }, PRISMA_TRANSACTION_OPTIONS);

      insertados++;
    }

    return {
      success: true,
      message: `Se generaron y cargaron exitosamente ${insertados} aprendices en la ficha ${numeroFicha} (${ficha.programa?.valor ?? 'Sin programa'}).`,
      totalGenerados: insertados,
      ficha: numeroFicha,
    };
  }

  private async cargarMasivo(dto: CrearAprendicesDto) {
    const filas = dto.aprendices ?? [];
    if (!filas.length) {
      throw new BadRequestException('La lista de aprendices está vacía.');
    }

    const targetFichaNumero = this.texto(
      dto.fichaNumero ?? filas[0]?.ficha ?? filas[0]?.numeroFicha,
    );
    const targetProgramaNombre = this.texto(dto.programaNombre);

    if (targetFichaNumero) {
      await this.prisma.$transaction((tx) =>
        this.getOrCreateFicha(tx, targetFichaNumero, targetProgramaNombre),
      PRISMA_TRANSACTION_OPTIONS);
    }

    const fichas = await this.prisma.ficha.findMany();
    const fichaMap = new Map<string, string>();
    for (const ficha of fichas) {
      fichaMap.set(ficha.numeroFicha.trim(), ficha.id);
    }

    const maps = await this.obtenerCatalogos(this.prisma);
    let procesados = 0;
    let creados = 0;
    let actualizados = 0;
    const errores: string[] = [];

    for (const item of filas) {
      const documento = this.texto(item.documento ?? item.numeroDocumento);
      const nombre = this.texto(item.nombre ?? item.nombreCompleto);
      const fichaNumero = this.texto(
        item.ficha ?? item.numeroFicha ?? targetFichaNumero,
      );

      if (!documento || !nombre) {
        errores.push('Fila omitida por datos incompletos.');
        continue;
      }

      try {
        const resultado = await this.prisma.$transaction(async (tx) => {
          let fichaId = fichaNumero ? fichaMap.get(fichaNumero) : undefined;
          let fichaCreada = false;

          if (!fichaId && fichaNumero) {
            const ficha = await this.getOrCreateFicha(
              tx,
              fichaNumero,
              targetProgramaNombre,
            );
            fichaId = ficha.id;
            fichaCreada = true;
          }

          if (!fichaId && fichas.length > 0) {
            fichaId = fichas[0].id;
          }

          if (!fichaId) {
            throw new BadRequestException(
              `No se pudo asociar una ficha válida para el aprendiz ${documento} - ${nombre}`,
            );
          }

          const { aprendiz, existente } = await this.upsertAprendiz(
            tx,
            {
              documento,
              nombre,
              tipoDoc: item.tipoDoc ?? item.tipoDocumento,
              sexo: item.sexo ?? item.genero,
              correo: item.correo ?? `${documento}@misena.edu.co`,
              telefono: item.telefono ?? '3000000000',
              fechaNacimiento: item.fechaNacimiento,
            },
            maps,
          );

          const caracterizacion = await this.asegurarCaracterizacion(
            tx,
            aprendiz.id,
            'en_curso',
            null,
          );
          await this.asegurarFormacion(
            tx,
            aprendiz.id,
            caracterizacion.id,
            fichaId,
          );
          await this.registrarAceptacion(tx, aprendiz.id);

          return { existente, fichaId, fichaCreada };
        }, PRISMA_TRANSACTION_OPTIONS);

        if (resultado.fichaCreada && fichaNumero) {
          fichaMap.set(fichaNumero, resultado.fichaId);
        }
        if (resultado.existente) actualizados++;
        else creados++;
        procesados++;
      } catch {
        errores.push(`No se pudo guardar el aprendiz ${documento}.`);
      }
    }

    return {
      success: true,
      message: `Se procesaron exitosamente ${procesados} registros (${creados} nuevos, ${actualizados} actualizados).`,
      procesados,
      creados,
      actualizados,
      errores,
    };
  }

  private async crearIndividual(dto: CrearAprendicesDto) {
    const data: AprendizItemDto = dto.aprendiz ?? dto;
    const documento = this.texto(data.documento ?? data.numeroDocumento);
    const nombre = this.texto(data.nombre ?? data.nombreCompleto);
    const fichaNumero = this.texto(data.ficha ?? data.numeroFicha);

    if (!documento || !nombre) {
      throw new BadRequestException(
        'El número de documento y el nombre completo son obligatorios.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      let ficha = fichaNumero
        ? await this.getOrCreateFicha(
            tx,
            fichaNumero,
            data.programa,
          )
        : null;

      if (!ficha) {
        ficha = await tx.ficha.findFirst({
          where: { activo: true },
          include: { programa: true },
        });
      }
      if (!ficha) {
        throw new BadRequestException(
          'No hay fichas activas. Crea una ficha antes de registrar aprendices.',
        );
      }

      const maps = await this.obtenerCatalogos(tx);
      const { aprendiz } = await this.upsertAprendiz(
        tx,
        {
          documento,
          nombre,
          tipoDoc: data.tipoDoc ?? data.tipoDocumento,
          sexo: data.sexo ?? data.genero,
          correo: data.correo ?? `${documento}@misena.edu.co`,
          telefono: data.telefono ?? '',
          fechaNacimiento: data.fechaNacimiento ?? '2004-01-01',
        },
        maps,
      );

      const caracterizacion = await this.asegurarCaracterizacion(
        tx,
        aprendiz.id,
        'en_curso',
        null,
      );
      await this.asegurarFormacion(
        tx,
        aprendiz.id,
        caracterizacion.id,
        ficha.id,
      );
      await this.registrarAceptacion(tx, aprendiz.id);

      return {
        success: true,
        message: `Aprendiz ${nombre} (${documento}) registrado exitosamente en la ficha ${ficha.numeroFicha}.`,
        aprendiz,
      };
    }, PRISMA_TRANSACTION_OPTIONS);
  }

  private async obtenerCatalogos(
    db: ClienteCatalogo,
  ): Promise<CatalogosAprendiz> {
    const catalogos = await db.catalogo.findMany({
      where: {
        categoria: { in: ['tipo_documento', 'sexo', 'estado_civil'] },
        activo: true,
      },
    });

    const tipoDocumentos = catalogos.filter(
      (catalogo) => catalogo.categoria === 'tipo_documento',
    );
    const sexos = catalogos.filter(
      (catalogo) => catalogo.categoria === 'sexo',
    );
    const estadosCiviles = catalogos.filter(
      (catalogo) => catalogo.categoria === 'estado_civil',
    );

    if (!tipoDocumentos.length || !sexos.length || !estadosCiviles.length) {
      throw new BadRequestException(
        'Faltan catálogos base (tipo_documento, sexo o estado_civil) para registrar aprendices.',
      );
    }

    return {
      getTipoDocId: (code?: string) => {
        const limpio = (code || 'CC').trim().toUpperCase();
        const match = tipoDocumentos.find((tipo) =>
          tipo.valor.toUpperCase().startsWith(limpio),
        );
        return (match ?? tipoDocumentos[0]).id;
      },
      getSexoId: (gender?: string) => {
        const limpio = (gender || 'Hombre').trim().toLowerCase();
        const match = sexos.find((sexo) =>
          sexo.valor.toLowerCase().startsWith(limpio.slice(0, 3)),
        );
        return (match ?? sexos[0]).id;
      },
      estadoCivilId: (
        estadosCiviles.find((estado) =>
          estado.valor.toLowerCase().includes('soltero'),
        ) ?? estadosCiviles[0]
      ).id,
    };
  }

  private async getOrCreateFicha(
    tx: Prisma.TransactionClient,
    numeroFicha: string,
    programaNombre: string | undefined,
  ) {
    const numero = this.texto(numeroFicha);
    if (!numero) {
      throw new BadRequestException('El número de ficha es obligatorio.');
    }

    const existente = await tx.ficha.findUnique({
      where: { numeroFicha: numero },
      include: { programa: true },
    });
    if (existente) return existente;

    const nombrePrograma = this.texto(programaNombre);
    if (!nombrePrograma) {
      throw new BadRequestException(
        'El programa es obligatorio para crear la ficha.',
      );
    }
    const programa = await this.obtenerOCrearCatalogo(
      tx,
      'programa',
      nombrePrograma,
      nombrePrograma.slice(0, 8),
    );
    const jornada = await tx.catalogo.findFirst({
      where: { categoria: 'jornada' },
    });
    const modalidad = await tx.catalogo.findFirst({
      where: { categoria: 'modalidad' },
    });
    const nivel = await tx.catalogo.findFirst({
      where: { categoria: 'nivel_formacion' },
    });

    if (!jornada || !modalidad || !nivel) {
      throw new BadRequestException(
        'Faltan catálogos base para crear la ficha.',
      );
    }

    const ficha = await tx.ficha.create({
      data: {
        numeroFicha: numero,
        programaId: programa.id,
        jornadaId: jornada.id,
        modalidadId: modalidad.id,
        nivelFormacionId: nivel.id,
        instructorResponsable: null,
      },
      include: { programa: true },
    });

    await this.auditarCreacion(tx, ENTIDADES_AUDITORIA.FICHA, ficha);
    return ficha;
  }

  private async obtenerOCrearCatalogo(
    tx: Prisma.TransactionClient,
    categoria: string,
    valor: string,
    coincidencia?: string,
  ) {
    const encontrado = await tx.catalogo.findFirst({
      where: {
        categoria,
        ...(coincidencia
          ? { valor: { contains: coincidencia, mode: 'insensitive' } }
          : { valor }),
      },
    });
    if (encontrado) return encontrado;

    const creado = await tx.catalogo.create({
      data: { categoria, valor, activo: true },
    });
    await this.auditarCreacion(tx, ENTIDADES_AUDITORIA.CATALOGO, creado);
    return creado;
  }

  private async upsertAprendiz(
    tx: Prisma.TransactionClient,
    datos: {
      documento: string;
      nombre: string;
      tipoDoc?: string;
      sexo?: string;
      correo?: string;
      telefono?: string;
      fechaNacimiento?: string | Date;
    },
    maps: CatalogosAprendiz,
  ): Promise<{ aprendiz: Aprendiz; existente: boolean }> {
    const documento = this.texto(datos.documento);
    const nombre = this.texto(datos.nombre);
    const correo = this.texto(datos.correo) || `${documento}@misena.edu.co`;
    const telefono = this.texto(datos.telefono);
    const fechaNacimiento = datos.fechaNacimiento
      ? datos.fechaNacimiento instanceof Date
        ? datos.fechaNacimiento
        : this.fecha(datos.fechaNacimiento)
      : undefined;
    const tipoDocumentoId = maps.getTipoDocId(datos.tipoDoc);
    const sexoId = maps.getSexoId(datos.sexo);

    const anterior = await tx.aprendiz.findUnique({
      where: { numeroDocumento: documento },
    });

    const aprendiz = await tx.aprendiz.upsert({
      where: { numeroDocumento: documento },
      update: {
        nombreCompleto: nombre,
        tipoDocumentoId,
        sexoId,
        correoPersonal: correo,
        telefono,
        ...(fechaNacimiento ? { fechaNacimiento } : {}),
        deletedAt: null,
        deletedBy: null,
      },
      create: {
        usuario: documento,
        nombreCompleto: nombre,
        tipoDocumentoId,
        numeroDocumento: documento,
        fechaNacimiento: fechaNacimiento ?? this.fecha(undefined),
        sexoId,
        estadoCivilId: maps.estadoCivilId,
        correoPersonal: correo,
        correoInstitucional: correo,
        telefono,
      },
    });

    await this.auditoria.registrar(tx, {
      entidad: ENTIDADES_AUDITORIA.APRENDIZ,
      entidadId: aprendiz.id,
      accion: anterior
        ? ACCIONES_AUDITORIA.ACTUALIZAR
        : ACCIONES_AUDITORIA.CREAR,
      datosAnteriores: anterior,
      datosNuevos: aprendiz,
    });

    return { aprendiz, existente: Boolean(anterior) };
  }

  private async asegurarCaracterizacion(
    tx: Prisma.TransactionClient,
    aprendizId: string,
    estado: string,
    radicado: string | null,
  ) {
    const version = 1;
    const anterior = await tx.caracterizacion.findUnique({
      where: { aprendizId_version: { aprendizId, version } },
    });
    const caracterizacion = await tx.caracterizacion.upsert({
      where: { aprendizId_version: { aprendizId, version } },
      update: {},
      create: {
        aprendizId,
        version,
        fecha: new Date(),
        estado,
        radicado,
      },
    });

    if (!anterior) {
      await this.auditarCreacion(
        tx,
        ENTIDADES_AUDITORIA.CARACTERIZACION,
        caracterizacion,
      );
    }

    return caracterizacion;
  }

  private async asegurarFormacion(
    tx: Prisma.TransactionClient,
    aprendizId: string,
    caracterizacionId: string,
    fichaId: string,
  ) {
    const anterior = await tx.formacion.findFirst({
      where: { aprendizId, caracterizacionId },
    });

    if (!anterior) {
      const formacion = await tx.formacion.create({
        data: { aprendizId, caracterizacionId, fichaId },
      });
      await this.auditarCreacion(
        tx,
        ENTIDADES_AUDITORIA.FORMACION,
        formacion,
      );
      return formacion;
    }

    if (anterior.fichaId !== fichaId) {
      const formacion = await tx.formacion.update({
        where: { id: anterior.id },
        data: { fichaId },
      });
      await this.auditoria.registrar(tx, {
        entidad: ENTIDADES_AUDITORIA.FORMACION,
        entidadId: formacion.id,
        accion: ACCIONES_AUDITORIA.ACTUALIZAR,
        datosAnteriores: anterior,
        datosNuevos: formacion,
      });
      return formacion;
    }

    return anterior;
  }

  private async registrarAceptacion(
    tx: Prisma.TransactionClient,
    aprendizId: string,
  ) {
    const anterior = await tx.aceptacionPolitica.findFirst({
      where: { aprendizId, aceptado: true },
    });
    if (anterior) return anterior;

    const aceptacion = await tx.aceptacionPolitica.create({
      data: {
        aprendizId,
        aceptado: true,
        textoVersion: 'v2026-01',
      },
    });
    await this.auditarCreacion(
      tx,
      ENTIDADES_AUDITORIA.ACEPTACION_POLITICA,
      aceptacion,
    );
    return aceptacion;
  }

  private async auditarCreacion(
    tx: Prisma.TransactionClient,
    entidad: string,
    registro: { id: string },
  ) {
    await this.auditoria.registrar(tx, {
      entidad,
      entidadId: registro.id,
      accion: ACCIONES_AUDITORIA.CREAR,
      datosNuevos: registro,
    });
  }

  private texto(valor?: string | null): string {
    return String(valor ?? '').trim();
  }

  private fecha(valor?: string, fallback = '2004-01-01'): Date {
    const fecha = new Date(this.texto(valor) || fallback);
    if (Number.isNaN(fecha.getTime())) {
      throw new BadRequestException('La fecha de nacimiento no es válida.');
    }
    return fecha;
  }
}
