import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';
import { PRISMA_TRANSACTION_OPTIONS } from '../../database/prisma.constants.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';
import { ACCIONES_AUDITORIA, ENTIDADES_AUDITORIA } from '../auditoria/auditoria.constants.js';
import { CrearFormularioDto, GuardarPreguntasDto } from './dto/formulario.dto.js';

@Injectable()
export class FormulariosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async listar() {
    return this.prisma.formulario.findMany({
      where: { activo: true },
      orderBy: { createdAt: 'asc' },
      include: { preguntas: { where: { activo: true }, orderBy: { orden: 'asc' } } },
    });
  }

  async obtener(id: string) {
    const formulario = await this.prisma.formulario.findFirst({
      where: { OR: [{ id }, { moduloId: id }], activo: true },
      include: { preguntas: { orderBy: { orden: 'asc' } } },
    });
    if (!formulario) throw new NotFoundException('Formulario no encontrado.');
    return formulario;
  }

  async crear(dto: CrearFormularioDto) {
    const nombre = dto.nombre.trim();
    const moduloId = this.slug(dto.moduloId?.trim() || nombre);

    return this.prisma.$transaction(async (tx) => {
      const creado = await tx.formulario.create({
        data: { moduloId, nombre, descripcion: dto.descripcion?.trim() || null, activo: true },
      });

      await this.auditoria.registrar(tx, {
        entidad: ENTIDADES_AUDITORIA.FORMULARIO,
        entidadId: creado.id,
        accion: ACCIONES_AUDITORIA.CREAR,
        datosNuevos: creado,
      });

      return creado;
    }, PRISMA_TRANSACTION_OPTIONS);
  }

  async listarPreguntas(moduloId: string) {
    const formulario = await this.obtenerFormularioPorModulo(moduloId);
    if (!formulario) return [];
    return formulario.preguntas.filter((pregunta) => pregunta.activo);
  }

  async guardarPreguntas(moduloId: string, dto: GuardarPreguntasDto) {
    return this.prisma.$transaction(async (tx) => {
      const formulario = await tx.formulario.findUnique({ where: { moduloId } });
      const base = formulario ?? await this.crearFormularioBaseTx(tx, moduloId);
      const anteriores = await tx.preguntaFormulario.findMany({ where: { formularioId: base.id }, orderBy: { orden: 'asc' } });

      await tx.preguntaFormulario.deleteMany({ where: { formularioId: base.id } });

      const preguntas = dto.preguntas
        .filter((pregunta) => pregunta.label.trim() !== '')
        .map((pregunta, index) => ({
          moduloId,
          seccion: pregunta.seccion?.trim() || 'General',
          label: pregunta.label.trim(),
          tipo: pregunta.tipo?.trim() || 'text',
          placeholder: pregunta.placeholder?.trim() || null,
          requerido: pregunta.requerido ?? false,
          orden: pregunta.orden ?? index + 1,
          activo: pregunta.activo ?? true,
          opciones: pregunta.opciones ? pregunta.opciones as Prisma.InputJsonValue : Prisma.JsonNull,
        }));

      if (preguntas.length > 0) {
        await tx.preguntaFormulario.createMany({ data: preguntas.map((pregunta) => ({ ...pregunta, formularioId: base.id })) });
      }

      const nuevas = await tx.preguntaFormulario.findMany({ where: { formularioId: base.id }, orderBy: { orden: 'asc' } });

      for (const pregunta of anteriores) {
        await this.auditoria.registrar(tx, {
          entidad: ENTIDADES_AUDITORIA.PREGUNTA_FORMULARIO,
          entidadId: pregunta.id,
          accion: ACCIONES_AUDITORIA.ELIMINAR,
          datosAnteriores: pregunta,
          motivo: 'Reemplazo de preguntas del formulario',
        });
      }

      for (const pregunta of nuevas) {
        await this.auditoria.registrar(tx, {
          entidad: ENTIDADES_AUDITORIA.PREGUNTA_FORMULARIO,
          entidadId: pregunta.id,
          accion: ACCIONES_AUDITORIA.CREAR,
          datosNuevos: pregunta,
        });
      }

      return nuevas;
    }, PRISMA_TRANSACTION_OPTIONS);
  }

  async eliminar(moduloIdOid: string) {
    return this.prisma.$transaction(async (tx) => {
      const formulario = await tx.formulario.findFirst({ where: { OR: [{ id: moduloIdOid }, { moduloId: moduloIdOid }] } });
      if (!formulario) throw new NotFoundException('Formulario no encontrado.');
      const anteriores = await tx.preguntaFormulario.findMany({ where: { formularioId: formulario.id } });

      await tx.formulario.update({ where: { id: formulario.id }, data: { activo: false } });

      await this.auditoria.registrar(tx, {
        entidad: ENTIDADES_AUDITORIA.FORMULARIO,
        entidadId: formulario.id,
        accion: ACCIONES_AUDITORIA.ELIMINAR,
        datosAnteriores: formulario,
        datosNuevos: { ...formulario, activo: false },
      });

      for (const pregunta of anteriores) {
        await this.auditoria.registrar(tx, {
          entidad: ENTIDADES_AUDITORIA.PREGUNTA_FORMULARIO,
          entidadId: pregunta.id,
          accion: ACCIONES_AUDITORIA.ELIMINAR,
          datosAnteriores: pregunta,
        });
      }

      return { success: true };
    }, PRISMA_TRANSACTION_OPTIONS);
  }

  private async obtenerFormularioPorModulo(moduloId: string) {
    return this.prisma.formulario.findUnique({ where: { moduloId }, include: { preguntas: true } });
  }

  private async crearFormularioBaseTx(tx: Prisma.TransactionClient, moduloId: string) {
    if (!moduloId.trim()) throw new BadRequestException('El módulo es obligatorio.');
    const creado = await tx.formulario.create({ data: { moduloId, nombre: moduloId } });
    await this.auditoria.registrar(tx, {
      entidad: ENTIDADES_AUDITORIA.FORMULARIO,
      entidadId: creado.id,
      accion: ACCIONES_AUDITORIA.CREAR,
      datosNuevos: creado,
    });
    return creado;
  }

  private slug(valor: string): string {
    return valor
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || `formulario-${Date.now()}`;
  }
}
