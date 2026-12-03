import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';
import { PRISMA_TRANSACTION_OPTIONS } from '../../database/prisma.constants.js';
import { JwtPayload } from '../../common/strategies/jwt.strategy.js';
import {
  ACCIONES_AUDITORIA,
  ENTIDADES_AUDITORIA,
} from '../auditoria/auditoria.constants.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';
import { CrearFichaDto } from './dto/crear-ficha.dto.js';
import { ActualizarFichaDto } from './dto/actualizar-ficha.dto.js';
import { ListarFichasQueryDto } from './dto/listar-fichas-query.dto.js';

const NUMERO_FICHA_REGEX = /^\d+$/;

const FICHA_INCLUDE = {
  programa: true,
  jornada: true,
  modalidad: true,
  nivelFormacion: true,
} as const;

@Injectable()
export class FichasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async listar(query: ListarFichasQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const search = query.search?.trim() ?? '';

    const where: Prisma.FichaWhereInput = {};

    if (query.activo === 'true') where.activo = true;
    else if (query.activo === 'false') where.activo = false;

    if (search) {
      where.OR = [
        { numeroFicha: { contains: search, mode: 'insensitive' } },
        { programa: { valor: { contains: search, mode: 'insensitive' } } },
        { instructorResponsable: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [total, fichas] = await this.prisma.$transaction([
      this.prisma.ficha.count({ where }),
      this.prisma.ficha.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { numeroFicha: 'asc' },
        include: {
          ...FICHA_INCLUDE,
          _count: { select: { formaciones: { where: { aprendiz: { deletedAt: null } } } } },
        },
      }),
    ]);

    return {
      fichas: fichas.map((f) => this.aRespuesta(f)),
      pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  async listarActivas() {
    const fichas = await this.prisma.ficha.findMany({
      where: { activo: true },
      orderBy: { numeroFicha: 'asc' },
      include: {
        ...FICHA_INCLUDE,
        _count: { select: { formaciones: { where: { aprendiz: { deletedAt: null } } } } },
      },
    });
    return fichas.map((f) => this.aRespuesta(f));
  }

  async obtenerPorId(id: string) {
    const ficha = await this.prisma.ficha.findUnique({
      where: { id },
      include: {
        ...FICHA_INCLUDE,
        _count: { select: { formaciones: { where: { aprendiz: { deletedAt: null } } } } },
      },
    });
    if (!ficha) throw new NotFoundException('La ficha no existe.');
    return this.aRespuesta(ficha);
  }

  async crear(dto: CrearFichaDto, _user: JwtPayload) {
    const numeroFicha = this.normalizarNumeroFicha(dto.numeroFicha);

    return this.prisma.$transaction(async (tx) => {
      await this.asegurarNumeroDisponible(tx, numeroFicha, null);

      const programa = await this.obtenerCatalogo(tx, dto.programaId, 'programa', 'El programa no es válido.');
      const jornada = await this.obtenerCatalogo(tx, dto.jornadaId, 'jornada', 'La jornada no es válida.');
      const modalidad = await this.obtenerCatalogo(tx, dto.modalidadId, 'modalidad', 'La modalidad no es válida.');
      const nivel = await this.obtenerCatalogo(tx, dto.nivelFormacionId, 'nivel_formacion', 'El nivel de formación no es válido.');

      const creada = await tx.ficha.create({
        data: {
          numeroFicha,
          programaId: programa.id,
          jornadaId: jornada.id,
          modalidadId: modalidad.id,
          nivelFormacionId: nivel.id,
          instructorResponsable: dto.instructorResponsable?.trim() || null,
          activo: true,
        },
        include: FICHA_INCLUDE,
      });

      await this.auditoria.registrar(tx, {
        entidad: ENTIDADES_AUDITORIA.FICHA,
        entidadId: creada.id,
        accion: ACCIONES_AUDITORIA.CREAR,
        datosNuevos: this.datosAuditoria(creada, programa.valor),
      });

      return this.aRespuesta({ ...creada, _count: { formaciones: 0 } });
    }, PRISMA_TRANSACTION_OPTIONS);
  }

  async actualizar(id: string, dto: ActualizarFichaDto, _user: JwtPayload) {
    return this.prisma.$transaction(async (tx) => {
      const actual = await tx.ficha.findUnique({ where: { id }, include: FICHA_INCLUDE });
      if (!actual) throw new NotFoundException('La ficha no existe.');

      const data: Prisma.FichaUpdateInput = {};

      if (dto.numeroFicha !== undefined) {
        const numeroFicha = this.normalizarNumeroFicha(dto.numeroFicha);
        await this.asegurarNumeroDisponible(tx, numeroFicha, id);
        data.numeroFicha = numeroFicha;
      }

      let programaValor = actual.programa?.valor ?? '';

      if (dto.programaId !== undefined) {
        const programa = await this.obtenerCatalogo(tx, dto.programaId, 'programa', 'El programa no es válido.');
        data.programa = { connect: { id: programa.id } };
        programaValor = programa.valor;
      }

      if (dto.jornadaId !== undefined) {
        const jornada = await this.obtenerCatalogo(tx, dto.jornadaId, 'jornada', 'La jornada no es válida.');
        data.jornada = { connect: { id: jornada.id } };
      }

      if (dto.modalidadId !== undefined) {
        const modalidad = await this.obtenerCatalogo(tx, dto.modalidadId, 'modalidad', 'La modalidad no es válida.');
        data.modalidad = { connect: { id: modalidad.id } };
      }

      if (dto.nivelFormacionId !== undefined) {
        const nivel = await this.obtenerCatalogo(tx, dto.nivelFormacionId, 'nivel_formacion', 'El nivel de formación no es válido.');
        data.nivelFormacion = { connect: { id: nivel.id } };
      }

      if (dto.instructorResponsable !== undefined) {
        data.instructorResponsable = dto.instructorResponsable.trim() || null;
      }

      const actualizada = await tx.ficha.update({
        where: { id },
        data,
        include: FICHA_INCLUDE,
      });

      await this.auditoria.registrar(tx, {
        entidad: ENTIDADES_AUDITORIA.FICHA,
        entidadId: id,
        accion: ACCIONES_AUDITORIA.ACTUALIZAR,
        datosAnteriores: this.datosAuditoria(actual, actual.programa?.valor ?? ''),
        datosNuevos: this.datosAuditoria(actualizada, programaValor),
      });

      return this.aRespuesta(actualizada);
    }, PRISMA_TRANSACTION_OPTIONS);
  }

  async desactivar(id: string, _user: JwtPayload) {
    return this.cambiarActivo(id, false);
  }

  async activar(id: string, _user: JwtPayload) {
    return this.cambiarActivo(id, true);
  }

  private async cambiarActivo(id: string, activo: boolean) {
    return this.prisma.$transaction(async (tx) => {
      const actual = await tx.ficha.findUnique({ where: { id }, include: FICHA_INCLUDE });
      if (!actual) throw new NotFoundException('La ficha no existe.');

      const actualizada = await tx.ficha.update({
        where: { id },
        data: { activo },
        include: FICHA_INCLUDE,
      });

      await this.auditoria.registrar(tx, {
        entidad: ENTIDADES_AUDITORIA.FICHA,
        entidadId: id,
        accion: activo ? ACCIONES_AUDITORIA.RESTAURAR : ACCIONES_AUDITORIA.ELIMINAR,
        datosAnteriores: this.datosAuditoria(actual, actual.programa?.valor ?? ''),
        datosNuevos: this.datosAuditoria(actualizada, actualizada.programa?.valor ?? ''),
        motivo: activo ? 'Activar ficha' : 'Desactivar ficha (borrado lógico)',
      });

      return this.aRespuesta(actualizada);
    }, PRISMA_TRANSACTION_OPTIONS);
  }

  private normalizarNumeroFicha(valor: string): string {
    const numero = (valor ?? '').trim();
    if (!numero) throw new BadRequestException('El código de ficha es obligatorio.');
    if (!NUMERO_FICHA_REGEX.test(numero)) throw new BadRequestException('El código de ficha debe ser numérico.');
    if (numero.length > 20) throw new BadRequestException('El código de ficha no puede superar 20 dígitos.');
    return numero;
  }

  private async asegurarNumeroDisponible(
    tx: Prisma.TransactionClient,
    numeroFicha: string,
    excluirId: string | null,
  ): Promise<void> {
    const existente = await tx.ficha.findUnique({ where: { numeroFicha } });
    if (existente && existente.id !== excluirId) {
      throw new ConflictException(`Ya existe una ficha con el código ${numeroFicha}.`);
    }
  }

  private async obtenerCatalogo(
    tx: Prisma.TransactionClient,
    id: string,
    categoria: string,
    mensaje: string,
  ) {
    const catalogo = await tx.catalogo.findFirst({ where: { id, categoria, activo: true } });
    if (!catalogo) throw new BadRequestException(mensaje);
    return catalogo;
  }

  private datosAuditoria(ficha: Record<string, unknown>, programa: string): Record<string, unknown> {
    return {
      id: ficha.id,
      numeroFicha: ficha.numeroFicha,
      programaId: ficha.programaId,
      jornadaId: ficha.jornadaId,
      modalidadId: ficha.modalidadId,
      nivelFormacionId: ficha.nivelFormacionId,
      instructorResponsable: ficha.instructorResponsable ?? null,
      activo: ficha.activo ?? true,
      programa,
      createdAt: ficha.createdAt ?? null,
      updatedAt: ficha.updatedAt ?? null,
    };
  }

  private aRespuesta(f: {
    id: string;
    numeroFicha: string;
    programaId: string;
    jornadaId: string;
    modalidadId: string;
    nivelFormacionId: string;
    instructorResponsable: string | null;
    activo: boolean;
    createdAt: Date;
    updatedAt: Date;
    programa?: { valor: string } | null;
    jornada?: { valor: string } | null;
    modalidad?: { valor: string } | null;
    nivelFormacion?: { valor: string } | null;
    _count?: { formaciones: number };
  }) {
    return {
      id: f.id,
      numeroFicha: f.numeroFicha,
      programaId: f.programaId,
      jornadaId: f.jornadaId,
      modalidadId: f.modalidadId,
      nivelFormacionId: f.nivelFormacionId,
      instructorResponsable: f.instructorResponsable ?? null,
      activo: f.activo,
      createdAt: f.createdAt.toISOString(),
      updatedAt: f.updatedAt.toISOString(),
      programa: f.programa?.valor ?? null,
      jornada: f.jornada?.valor ?? null,
      modalidad: f.modalidad?.valor ?? null,
      nivelFormacion: f.nivelFormacion?.valor ?? null,
      totalAprendices: f._count?.formaciones ?? 0,
    };
  }
}
