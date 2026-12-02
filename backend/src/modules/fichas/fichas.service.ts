import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { PRISMA_TRANSACTION_OPTIONS } from '../../database/prisma.constants.js';
import { JwtPayload } from '../../common/strategies/jwt.strategy.js';
import { ROLES } from '../../common/constants/roles.constant.js';
import {
  ACCIONES_AUDITORIA,
  ENTIDADES_AUDITORIA,
} from '../auditoria/auditoria.constants.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';
import { EliminarFichaQueryDto } from './dto/eliminar-ficha-query.dto.js';

@Injectable()
export class FichasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async eliminar(query: EliminarFichaQueryDto, user: JwtPayload) {
    const numeroFicha = String(query.numeroFicha ?? '').trim();
    const eliminarTodo =
      query.all === 'true' ||
      ['all', 'todas'].includes(numeroFicha.toLowerCase());

    if (eliminarTodo) {
      return this.eliminarTodas(query.preview === 'true', user);
    }

    if (!numeroFicha) {
      throw new BadRequestException(
        'El número de ficha es obligatorio para eliminar.',
      );
    }

    const ficha = await this.prisma.ficha.findUnique({
      where: { numeroFicha },
      include: {
        programa: true,
        formaciones: { select: { aprendizId: true } },
      },
    });

    if (!ficha) {
      throw new NotFoundException(
        `La ficha '${numeroFicha}' no existe.`,
      );
    }

    const aprendizIds = [
      ...new Set(ficha.formaciones.map((formacion) => formacion.aprendizId)),
    ];
    const totalAprendices = await this.prisma.aprendiz.count({
      where: { id: { in: aprendizIds }, deletedAt: null },
    });

    if (query.preview === 'true') {
      return {
        success: true,
        preview: true,
        numeroFicha: ficha.numeroFicha,
        programa: ficha.programa?.valor ?? 'Sin programa',
        totalAprendices,
      };
    }

    if (user.rol !== ROLES.ADMIN) {
      throw new ForbiddenException(
        'Solo un administrador puede eliminar una ficha completa.',
      );
    }

    const fichaAuditoria = this.sinRelaciones(ficha);

    return this.prisma.$transaction(async (tx) => {
      const formaciones = await tx.formacion.findMany({
        where: { fichaId: ficha.id },
      });

      for (const formacion of formaciones) {
        const aprendiz = await tx.aprendiz.findFirst({
          where: { id: formacion.aprendizId, deletedAt: null },
        });
        if (!aprendiz) continue;

        const actualizado = await tx.aprendiz.update({
          where: { id: aprendiz.id },
          data: { deletedAt: new Date(), deletedBy: user.sub },
        });
        await this.auditoria.registrar(tx, {
          entidad: ENTIDADES_AUDITORIA.APRENDIZ,
          entidadId: actualizado.id,
          accion: ACCIONES_AUDITORIA.ELIMINAR,
          datosAnteriores: aprendiz,
          datosNuevos: actualizado,
          motivo: `Eliminación de la ficha ${ficha.numeroFicha}`,
        });
      }

      for (const formacion of formaciones) {
        await this.auditoria.registrar(tx, {
          entidad: ENTIDADES_AUDITORIA.FORMACION,
          entidadId: formacion.id,
          accion: ACCIONES_AUDITORIA.ELIMINAR,
          datosAnteriores: formacion,
          motivo: `Eliminación de la ficha ${ficha.numeroFicha}`,
        });
      }

      await tx.formacion.deleteMany({ where: { fichaId: ficha.id } });

      await this.auditoria.registrar(tx, {
        entidad: ENTIDADES_AUDITORIA.FICHA,
        entidadId: ficha.id,
        accion: ACCIONES_AUDITORIA.ELIMINAR,
        datosAnteriores: fichaAuditoria,
        motivo: 'Eliminación de ficha con confirmación administrativa',
      });
      await tx.ficha.delete({ where: { id: ficha.id } });

      return {
        success: true,
        message: `Ficha ${ficha.numeroFicha} eliminada con éxito. Los aprendices quedaron inactivos y conservan su historial.`,
        numeroFicha: ficha.numeroFicha,
        aprendicesEliminados: totalAprendices,
      };
    }, PRISMA_TRANSACTION_OPTIONS);
  }

  private async eliminarTodas(preview: boolean, user: JwtPayload) {
    const [totalAprendices, totalFichas] = await Promise.all([
      this.prisma.aprendiz.count({ where: { deletedAt: null } }),
      this.prisma.ficha.count(),
    ]);

    if (preview) {
      return {
        success: true,
        preview: true,
        totalAprendices,
        totalFichas,
      };
    }

    if (user.rol !== ROLES.ADMIN) {
      throw new ForbiddenException(
        'Solo un administrador puede eliminar todas las fichas y aprendices.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const aprendices = await tx.aprendiz.findMany({
        where: { deletedAt: null },
      });
      for (const aprendiz of aprendices) {
        const actualizado = await tx.aprendiz.update({
          where: { id: aprendiz.id },
          data: { deletedAt: new Date(), deletedBy: user.sub },
        });
        await this.auditoria.registrar(tx, {
          entidad: ENTIDADES_AUDITORIA.APRENDIZ,
          entidadId: actualizado.id,
          accion: ACCIONES_AUDITORIA.ELIMINAR,
          datosAnteriores: aprendiz,
          datosNuevos: actualizado,
          motivo: 'Limpieza administrativa de todos los aprendices',
        });
      }

      const formaciones = await tx.formacion.findMany();
      for (const formacion of formaciones) {
        await this.auditoria.registrar(tx, {
          entidad: ENTIDADES_AUDITORIA.FORMACION,
          entidadId: formacion.id,
          accion: ACCIONES_AUDITORIA.ELIMINAR,
          datosAnteriores: formacion,
          motivo: 'Limpieza administrativa de todas las formaciones',
        });
      }
      await tx.formacion.deleteMany({});

      const fichas = await tx.ficha.findMany();
      for (const ficha of fichas) {
        await this.auditoria.registrar(tx, {
          entidad: ENTIDADES_AUDITORIA.FICHA,
          entidadId: ficha.id,
          accion: ACCIONES_AUDITORIA.ELIMINAR,
          datosAnteriores: ficha,
          motivo: 'Limpieza administrativa de todas las fichas',
        });
      }
      await tx.ficha.deleteMany({});

      return {
        success: true,
        message: `Se eliminaron lógicamente ${totalAprendices} aprendices y ${totalFichas} fichas.`,
        totalAprendices,
        totalFichas,
      };
    }, PRISMA_TRANSACTION_OPTIONS);
  }

  private sinRelaciones<T extends { id: string }>(
    registro: T,
  ): Record<string, unknown> {
    return Object.fromEntries(
      Object.entries(registro).filter(
        ([, valor]) =>
          valor === null ||
          typeof valor !== 'object' ||
          (valor as Date) instanceof Date,
      ),
    );
  }
}
