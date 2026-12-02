import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import bcrypt from 'bcrypt';
import { PrismaService } from '../../database/prisma.service.js';
import { PRISMA_TRANSACTION_OPTIONS } from '../../database/prisma.constants.js';
import type { JwtPayload } from '../../common/strategies/jwt.strategy.js';
import {
  ACCIONES_AUDITORIA,
  ENTIDADES_AUDITORIA,
} from '../auditoria/auditoria.constants.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';
import { CreateUsuarioDto } from './dto/create-usuario.dto.js';
import { UpdateUsuarioDto } from './dto/update-usuario.dto.js';
import { UsuarioResponseDto } from './dto/usuario-response.dto.js';

@Injectable()
export class UsuariosService {
  private readonly logger = new Logger(UsuariosService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
  ) {}

  /**
   * Lista usuarios del sistema con filtros de búsqueda y rol
   */
  async listar(
    query?: string,
    rol?: string,
    activo?: boolean,
  ): Promise<UsuarioResponseDto[]> {
    const where: any = { deletedAt: null };

    if (query && query.trim() !== '') {
      const q = query.trim();
      where.OR = [
        { nombre: { contains: q, mode: 'insensitive' } },
        { correo: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (rol && rol.trim() !== '') {
      where.rol = rol.trim();
    }

    if (activo !== undefined) {
      where.activo = activo;
    }

    return this.prisma.usuario.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        nombre: true,
        correo: true,
        rol: true,
        telefono: true,
        activo: true,
        debeRestablecerPassword: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  /**
   * Obtiene un usuario específico por su UUID
   */
  async obtenerPorId(id: string): Promise<UsuarioResponseDto> {
    const usuario = await this.prisma.usuario.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        nombre: true,
        correo: true,
        rol: true,
        telefono: true,
        activo: true,
        debeRestablecerPassword: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!usuario) {
      throw new NotFoundException(`Usuario no encontrado.`);
    }

    return usuario;
  }

  /**
   * Crea un nuevo usuario funcionario o administrador con contraseña encriptada
   */
  async crear(
    dto: CreateUsuarioDto,
    currentUser?: JwtPayload,
  ): Promise<UsuarioResponseDto> {
    const correoLimpio = dto.correo.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(dto.password.trim(), 10);

    const nuevoUsuario = await this.prisma.$transaction(async (tx) => {
      // 1. Validar unicidad del correo electrónico
      const existente = await tx.usuario.findUnique({
        where: { correo: correoLimpio },
      });

      if (existente) {
        throw new ConflictException(
          `Ya existe una cuenta registrada con el correo ${correoLimpio}.`,
        );
      }

      // 3. Crear el usuario en PostgreSQL
      const creado = await tx.usuario.create({
        data: {
          nombre: dto.nombre.trim(),
          correo: correoLimpio,
          password: passwordHash,
          rol: dto.rol,
          activo: dto.activo !== undefined ? dto.activo : true,
        },
      });

      // 4. Historial de cambios dentro de la misma transacción
      await this.auditoria.registrar(tx, {
        entidad: ENTIDADES_AUDITORIA.USUARIO,
        entidadId: creado.id,
        accion: ACCIONES_AUDITORIA.CREAR,
        datosNuevos: creado,
      });

      return creado;
    }, PRISMA_TRANSACTION_OPTIONS);

    // 5. Registro de acceso (auditoria_accesos)
    await this.registrarAuditoria(
      currentUser?.sub,
      'crear',
      'usuarios',
      `Cuenta creada: ${nuevoUsuario.correo} (rol: ${nuevoUsuario.rol})`,
    );

    this.logger.log(
      `Usuario creado exitosamente: ${nuevoUsuario.correo} (${nuevoUsuario.id})`,
    );

    return this.aRespuesta(nuevoUsuario);
  }

  /**
   * Actualiza los datos de un usuario existente
   */
  async actualizar(
    id: string,
    dto: UpdateUsuarioDto,
    currentUser?: JwtPayload,
  ): Promise<UsuarioResponseDto> {
    const passwordHash = dto.password && dto.password.trim() !== ''
      ? await bcrypt.hash(dto.password.trim(), 10)
      : undefined;

    const usuarioActualizado = await this.prisma.$transaction(async (tx) => {
      const usuarioActual = await tx.usuario.findUnique({
        where: { id },
      });

      if (!usuarioActual || usuarioActual.deletedAt) {
        throw new NotFoundException(`Usuario no encontrado.`);
      }

      const dataParaActualizar: any = {};

      if (dto.nombre && dto.nombre.trim() !== '') {
        dataParaActualizar.nombre = dto.nombre.trim();
      }

      if (dto.correo && dto.correo.trim() !== '') {
        const nuevoCorreo = dto.correo.trim().toLowerCase();
        if (nuevoCorreo !== usuarioActual.correo) {
          const correoOcupado = await tx.usuario.findUnique({
            where: { correo: nuevoCorreo },
          });
          if (correoOcupado) {
            throw new ConflictException(
              `El correo ${nuevoCorreo} ya está en uso por otra cuenta.`,
            );
          }
          dataParaActualizar.correo = nuevoCorreo;
        }
      }

      if (passwordHash) {
        dataParaActualizar.password = passwordHash;
        dataParaActualizar.debeRestablecerPassword = false;
      }

      if (dto.rol) {
        dataParaActualizar.rol = dto.rol;
      }

      if (dto.activo !== undefined) {
        dataParaActualizar.activo = dto.activo;
      }

      const actualizado = await tx.usuario.update({
        where: { id },
        data: dataParaActualizar,
      });

      await this.auditoria.registrar(tx, {
        entidad: ENTIDADES_AUDITORIA.USUARIO,
        entidadId: id,
        accion: ACCIONES_AUDITORIA.ACTUALIZAR,
        datosAnteriores: usuarioActual,
        datosNuevos: actualizado,
      });

      return actualizado;
    }, PRISMA_TRANSACTION_OPTIONS);

    await this.registrarAuditoria(
      currentUser?.sub,
      'modificar',
      'usuarios',
      `Cuenta actualizada: ${usuarioActualizado.correo}`,
    );

    return this.aRespuesta(usuarioActualizado);
  }

  /**
   * Activa o desactiva la cuenta de un usuario
   */
  async toggleActivo(
    id: string,
    currentUser?: JwtPayload,
  ): Promise<UsuarioResponseDto> {
    if (currentUser?.sub === id) {
      throw new BadRequestException(
        'Por seguridad, no puedes desactivar tu propia cuenta mientras estás en sesión.',
      );
    }

    const actualizado = await this.prisma.$transaction(async (tx) => {
      const usuario = await tx.usuario.findUnique({
        where: { id },
      });

      if (!usuario || usuario.deletedAt) {
        throw new NotFoundException(`Usuario no encontrado.`);
      }

      const nuevoEstado = !usuario.activo;

      const modificado = await tx.usuario.update({
        where: { id },
        data: { activo: nuevoEstado },
      });

      await this.auditoria.registrar(tx, {
        entidad: ENTIDADES_AUDITORIA.USUARIO,
        entidadId: id,
        accion: ACCIONES_AUDITORIA.ACTUALIZAR,
        datosAnteriores: usuario,
        datosNuevos: modificado,
      });

      return modificado;
    }, PRISMA_TRANSACTION_OPTIONS);

    await this.registrarAuditoria(
      currentUser?.sub,
      'modificar',
      'usuarios',
      `Estado cambiado a ${actualizado.activo ? 'ACTIVO' : 'INACTIVO'} para: ${actualizado.correo}`,
    );

    return this.aRespuesta(actualizado);
  }

  /**
   * Elimina un usuario del sistema
   */
  async eliminar(
    id: string,
    currentUser?: JwtPayload,
  ): Promise<{ success: boolean; message: string }> {
    if (currentUser?.sub === id) {
      throw new BadRequestException(
        'Por seguridad, no puedes eliminar tu propia cuenta en sesión.',
      );
    }

    const usuario = await this.prisma.$transaction(async (tx) => {
      const encontrado = await tx.usuario.findUnique({
        where: { id },
      });

      if (!encontrado || encontrado.deletedAt) {
        throw new NotFoundException(`Usuario no encontrado.`);
      }

      const eliminado = await tx.usuario.update({
        where: { id },
        data: {
          deletedAt: new Date(),
          deletedBy: currentUser?.sub ?? null,
          activo: false,
        },
      });

      await this.auditoria.registrar(tx, {
        entidad: ENTIDADES_AUDITORIA.USUARIO,
        entidadId: id,
        accion: ACCIONES_AUDITORIA.ELIMINAR,
        datosAnteriores: encontrado,
        datosNuevos: eliminado,
      });

      return encontrado;
    }, PRISMA_TRANSACTION_OPTIONS);

    await this.registrarAuditoria(
      currentUser?.sub,
      'eliminar',
      'usuarios',
      `Cuenta eliminada lógicamente: ${usuario.correo} (rol: ${usuario.rol})`,
    );

    this.logger.log(`Usuario eliminado lógicamente: ${usuario.correo} (${id})`);

    return {
      success: true,
      message: `Cuenta de ${usuario.nombre} eliminada correctamente.`,
    };
  }

  private aRespuesta(usuario: any): UsuarioResponseDto {
    return {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
      telefono: usuario.telefono ?? null,
      activo: usuario.activo,
      debeRestablecerPassword: usuario.debeRestablecerPassword,
      createdAt: usuario.createdAt,
      updatedAt: usuario.updatedAt,
    };
  }

  /**
   * Auxiliar seguro para registrar auditoría sin romper la transacción principal
   */
  private async registrarAuditoria(
    usuarioId?: string | null,
    accion: string = 'consultar',
    tabla: string = 'usuarios',
    detalle?: string,
  ) {
    try {
      await this.prisma.auditoriaAcceso.create({
        data: {
          usuarioId: usuarioId || null,
          accion,
          tabla,
          detalle: detalle || null,
        },
      });
    } catch (err: any) {
      this.logger.warn(`No se pudo registrar auditoría: ${err.message}`);
    }
  }
}
