import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import bcrypt from 'bcrypt';
import { PrismaService } from '../../database/prisma.service.js';
import { PRISMA_TRANSACTION_OPTIONS } from '../../database/prisma.constants.js';
import type { JwtPayload } from '../../common/strategies/jwt.strategy.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';
import {
  ACCIONES_AUDITORIA,
  ENTIDADES_AUDITORIA,
} from '../auditoria/auditoria.constants.js';
import { LoginDto } from './dto/login.dto.js';
import { CambiarPasswordDto } from './dto/cambiar-password.dto.js';
import { EditarPerfilDto } from './dto/editar-perfil.dto.js';
import { AuthResponseDto, AuthUserDto } from './dto/auth-response.dto.js';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly auditoria: AuditoriaService,
  ) {}

  /**
   * Autenticación unificada: evalúa primero funcionarios SENA (tabla usuarios)
   * y posteriormente aprendices (tabla aprendices).
   */
  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    const rawId = loginDto.identificador.trim();
    const cleanId = rawId.toLowerCase();
    const cleanPass = loginDto.password.trim();
    const cleanTipoDoc = loginDto.tipoDocumento?.trim().toUpperCase();

    // --------------------------------------------------------------------------
    // 1. INTENTO: FUNCIONARIO SENA (tabla usuarios)
    // --------------------------------------------------------------------------
    const usuarioSena = await this.buscarUsuarioFuncionario(cleanId);

    if (usuarioSena) {
      if (!usuarioSena.activo) {
        throw new UnauthorizedException(
          'Su cuenta se encuentra inactiva o deshabilitada. Contacte al Administrador del Sistema.',
        );
      }

      const passwordValida = await this.verificarPasswordFuncionario(
        cleanPass,
        usuarioSena.password,
      );

      if (passwordValida) {
        return this.generarRespuestaFuncionario(usuarioSena);
      }
      throw new UnauthorizedException(
        'Contraseña incorrecta para funcionario o administrador.',
      );
    }

    // --------------------------------------------------------------------------
    // 2. INTENTO: APRENDIZ SENA (tabla aprendices)
    // --------------------------------------------------------------------------
    const aprendiz = await this.buscarAprendiz(rawId);

    if (aprendiz) {
      // Validación cruzada estricta: Tipo de Documento seleccionado vs BD
      if (cleanTipoDoc && aprendiz.tipoDocumento?.valor) {
        const codigoRegistrado = this.extraerCodigoTipoDocumento(aprendiz.tipoDocumento.valor);
        if (cleanTipoDoc !== codigoRegistrado) {
          throw new UnauthorizedException(
            `Discrepancia en el documento: Tu número figura en el SENA con ${aprendiz.tipoDocumento.valor}. Por favor selecciona '${codigoRegistrado}' en el tipo de documento o acércate a Administración Educativa para actualizarlo.`,
          );
        }
      }

      const passwordValida = this.verificarPasswordAprendiz(
        cleanPass,
        aprendiz.numeroDocumento,
        aprendiz.nombreCompleto,
      );

      if (passwordValida) {
        return this.generarRespuestaAprendiz(aprendiz);
      }
      throw new UnauthorizedException(
        'Contraseña incorrecta para aprendiz. Tu clave predeterminada es tu número de documento o tu primer nombre.',
      );
    }

    throw new UnauthorizedException(
      'Usuario o documento no registrado en el sistema de Caracterización.',
    );
  }

  /**
   * Obtiene la información detallada del perfil según el token JWT verificado
   */
  async obtenerPerfil(payload: JwtPayload): Promise<AuthUserDto> {
    if (payload.tipo === 'funcionario') {
      const user = await this.prisma.usuario.findFirst({
        where: { id: payload.sub, deletedAt: null },
      });
      if (user && user.activo) {
        return {
          id: user.id,
          nombre: user.nombre,
          correo: user.correo,
          rol: user.rol,
          tipo: 'funcionario',
          telefono: user.telefono,
          tipoDocumento: payload.tipoDocumento || 'CC',
          centro: 'Centro de Teleinformática y Producción Industrial - Cauca',
          debeRestablecerPassword: user.debeRestablecerPassword,
        };
      }
    }

    if (payload.tipo === 'aprendiz') {
      const aprendiz = await this.prisma.aprendiz.findFirst({
        where: { id: payload.sub, deletedAt: null },
        include: {
          tipoDocumento: true,
          formaciones: {
            take: 1,
            include: {
              ficha: {
                include: { programa: true },
              },
            },
          },
        },
      });

      if (aprendiz) {
        const formacionActiva = aprendiz.formaciones[0];
        const codigoTipoDoc = aprendiz.tipoDocumento?.valor
          ? this.extraerCodigoTipoDocumento(aprendiz.tipoDocumento.valor)
          : payload.tipoDocumento || 'CC';

        return {
          id: aprendiz.id,
          nombre: aprendiz.nombreCompleto,
          correo: aprendiz.correoInstitucional || aprendiz.correoPersonal,
          rol: 'aprendiz',
          tipo: 'aprendiz',
          tipoDocumento: codigoTipoDoc,
          numeroDocumento: aprendiz.numeroDocumento,
          telefono: aprendiz.telefono,
          ficha: formacionActiva?.ficha?.numeroFicha || payload.ficha || '2670142',
          programa:
            formacionActiva?.ficha?.programa?.valor ||
            payload.programa ||
            'ADSO - Análisis y Desarrollo de Software',
          centro: 'Centro de Teleinformática y Producción Industrial - Cauca',
        };
      }
    }

    // Retorno desde el propio payload verificado si no se halla en BD
    return {
      id: payload.sub,
      nombre: payload.nombre,
      correo: payload.correo,
        rol: payload.rol,
        tipo: payload.tipo,
        telefono: null,
        tipoDocumento: payload.tipoDocumento || 'CC',
      numeroDocumento: payload.numeroDocumento,
      ficha: payload.ficha,
      programa: payload.programa,
      centro: 'Centro de Teleinformática y Producción Industrial - Cauca',
    };
  }

  async editarPerfil(
    payload: JwtPayload,
    dto: EditarPerfilDto,
  ): Promise<AuthUserDto> {
    const nombre = dto.nombre?.trim();
    if (nombre !== undefined && nombre.length < 2) {
      throw new BadRequestException('El nombre debe tener al menos 2 caracteres.');
    }

    if (payload.tipo === 'funcionario') {
      const usuario = await this.prisma.usuario.findFirst({
        where: { id: payload.sub, deletedAt: null, activo: true },
      });
      if (!usuario) throw new UnauthorizedException('No se pudo validar tu sesión.');

      const data: { nombre?: string; telefono?: string | null } = {};
      if (nombre !== undefined) data.nombre = nombre;
      if (dto.telefono !== undefined) data.telefono = dto.telefono.trim() || null;

      return this.prisma.$transaction(async (tx) => {
        const anterior = { ...usuario };
        const actualizado = await tx.usuario.update({ where: { id: usuario.id }, data });
        await this.auditoria.registrar(tx, {
          entidad: ENTIDADES_AUDITORIA.USUARIO,
          entidadId: usuario.id,
          accion: ACCIONES_AUDITORIA.ACTUALIZAR,
          datosAnteriores: anterior,
          datosNuevos: actualizado,
        });

        return {
          id: actualizado.id,
          nombre: actualizado.nombre,
          correo: actualizado.correo,
          rol: actualizado.rol,
          tipo: 'funcionario',
          telefono: actualizado.telefono,
          tipoDocumento: payload.tipoDocumento || 'CC',
          centro: 'Centro de Teleinformática y Producción Industrial - Cauca',
          debeRestablecerPassword: actualizado.debeRestablecerPassword,
        };
      }, PRISMA_TRANSACTION_OPTIONS);
    }

    const aprendiz = await this.prisma.aprendiz.findFirst({
      where: {
        deletedAt: null,
        OR: [
          { id: payload.sub },
          { numeroDocumento: payload.numeroDocumento || '' },
          { usuario: payload.numeroDocumento || '' },
        ],
      },
    });
    if (!aprendiz) throw new UnauthorizedException('No se pudo validar tu sesión.');

    const data: {
      nombreCompleto?: string;
      telefono?: string | null;
      contactoEmergenciaNombre?: string | null;
      contactoEmergenciaTelefono?: string | null;
    } = {};
    if (nombre !== undefined) data.nombreCompleto = nombre;
    if (dto.telefono !== undefined) data.telefono = dto.telefono.trim() || null;
    if (dto.contactoNombre !== undefined) data.contactoEmergenciaNombre = dto.contactoNombre.trim() || null;
    if (dto.contactoTelefono !== undefined) data.contactoEmergenciaTelefono = dto.contactoTelefono.trim() || null;

    return this.prisma.$transaction(async (tx) => {
      const anterior = { ...aprendiz };
      const actualizado = await tx.aprendiz.update({ where: { id: aprendiz.id }, data });
      await this.auditoria.registrar(tx, {
        entidad: ENTIDADES_AUDITORIA.APRENDIZ,
        entidadId: aprendiz.id,
        accion: ACCIONES_AUDITORIA.ACTUALIZAR,
        datosAnteriores: anterior,
        datosNuevos: actualizado,
      });

      return {
        id: actualizado.id,
        nombre: actualizado.nombreCompleto,
        correo: actualizado.correoInstitucional || actualizado.correoPersonal,
        rol: 'aprendiz',
        tipo: 'aprendiz',
        tipoDocumento: aprendiz.tipoDocumentoId,
        numeroDocumento: actualizado.numeroDocumento,
        telefono: actualizado.telefono,
        contactoEmergenciaNombre: actualizado.contactoEmergenciaNombre,
        contactoEmergenciaTelefono: actualizado.contactoEmergenciaTelefono,
        centro: 'Centro de Teleinformática y Producción Industrial - Cauca',
      };
    }, PRISMA_TRANSACTION_OPTIONS);
  }

  async cambiarPassword(
    payload: JwtPayload,
    dto: CambiarPasswordDto,
  ): Promise<{ success: boolean; message: string }> {
    if (payload.tipo !== 'funcionario') {
      throw new BadRequestException(
        'El cambio de contraseña solo aplica a funcionarios y administradores SENA.',
      );
    }

    const usuario = await this.prisma.usuario.findFirst({
      where: { id: payload.sub, deletedAt: null },
    });

    if (!usuario || !usuario.activo) {
      throw new UnauthorizedException(
        'La cuenta no existe, está inactiva o fue eliminada.',
      );
    }

    const passwordValida = await this.verificarPasswordFuncionario(
      dto.passwordActual,
      usuario.password,
    );

    if (!passwordValida) {
      throw new UnauthorizedException('La contraseña actual no es correcta.');
    }

    if (dto.passwordActual === dto.passwordNueva) {
      throw new BadRequestException(
        'La nueva contraseña debe ser diferente a la contraseña actual.',
      );
    }

    const passwordHash = await bcrypt.hash(dto.passwordNueva, 10);

    await this.prisma.$transaction(async (tx) => {
      await tx.usuario.update({
        where: { id: usuario.id },
        data: {
          password: passwordHash,
          debeRestablecerPassword: false,
        },
      });

      await this.auditoria.registrar(tx, {
        entidad: ENTIDADES_AUDITORIA.USUARIO,
        entidadId: usuario.id,
        accion: ACCIONES_AUDITORIA.ACTUALIZAR,
        datosAnteriores: {
          id: usuario.id,
          password: usuario.password,
          debeRestablecerPassword: usuario.debeRestablecerPassword,
        },
        datosNuevos: {
          id: usuario.id,
          password: passwordHash,
          debeRestablecerPassword: false,
        },
        camposModificados: ['password', 'debeRestablecerPassword'],
      });
    }, PRISMA_TRANSACTION_OPTIONS);

    return {
      success: true,
      message: 'Contraseña actualizada correctamente.',
    };
  }

  // ============================================================================
  // MÉTODOS PRIVADOS AUXILIARES
  // ============================================================================

  /**
   * Extrae la sigla del tipo de documento (ej: "TI - Tarjeta de Identidad" -> "TI")
   */
  private extraerCodigoTipoDocumento(valorCatalogo: string): string {
    if (!valorCatalogo) return 'CC';
    const partes = valorCatalogo.trim().split(/\s*-\s*|\s+/);
    return partes[0]?.toUpperCase() || valorCatalogo.toUpperCase();
  }

  private async buscarUsuarioFuncionario(cleanId: string) {
    const esUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      cleanId,
    );

    return this.prisma.usuario.findFirst({
      where: {
        deletedAt: null,
        OR: [
          { correo: { equals: cleanId, mode: 'insensitive' } },
          ...(esUuid ? [{ id: cleanId }] : []),
        ],
      },
    });
  }

  private async buscarAprendiz(identificador: string) {
    return this.prisma.aprendiz.findFirst({
      where: {
        deletedAt: null,
        OR: [
          { numeroDocumento: identificador },
          { usuario: identificador },
          { correoPersonal: identificador },
          { correoInstitucional: identificador },
        ],
      },
      include: {
        tipoDocumento: true,
        formaciones: {
          take: 1,
          include: {
            ficha: {
              include: { programa: true },
            },
          },
        },
      },
    });
  }

  private async verificarPasswordFuncionario(
    passwordIngresada: string,
    hashGuardado: string,
  ): Promise<boolean> {
    if (!hashGuardado.startsWith('$2a$') && !hashGuardado.startsWith('$2b$')) {
      return false;
    }

    try {
      return await bcrypt.compare(passwordIngresada, hashGuardado);
    } catch {
      return false;
    }
  }

  private verificarPasswordAprendiz(
    passwordIngresada: string,
    numeroDocumentoAprendiz: string,
    nombreCompletoAprendiz: string = '',
  ): boolean {
    const pass = passwordIngresada.trim();
    const doc = (numeroDocumentoAprendiz || '').trim();
    const primerNombre = (nombreCompletoAprendiz || '').trim().split(/\s+/)[0] || '';
    const ultimos4 = doc.slice(-4);

    if (!pass || !doc) return false;

    // 1. En base al número de documento
    if (pass === doc) return true;
    if (pass.toLowerCase() === `sena${doc}`.toLowerCase()) return true;

    // 2. En base al nombre
    if (primerNombre && pass.toLowerCase() === primerNombre.toLowerCase()) return true;
    if (primerNombre && pass.toLowerCase() === `${primerNombre}${doc}`.toLowerCase()) return true;
    if (primerNombre && pass.toLowerCase() === `${primerNombre}${ultimos4}`.toLowerCase()) return true;

    return false;
  }

  private async generarRespuestaFuncionario(usuario: any): Promise<AuthResponseDto> {
    const payload: JwtPayload = {
      sub: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
      tipo: 'funcionario',
      tipoDocumento: 'CC',
    };

    const expiresIn = this.configService.get<string>('JWT_EXPIRES_IN', '8h');
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      expiresIn,
      user: {
        id: usuario.id,
        nombre: usuario.nombre,
        correo: usuario.correo,
        rol: usuario.rol,
        tipo: 'funcionario',
        telefono: usuario.telefono ?? null,
        tipoDocumento: 'CC',
        centro: 'Centro de Teleinformática y Producción Industrial - Cauca',
        debeRestablecerPassword: usuario.debeRestablecerPassword,
      },
    };
  }

  private async generarRespuestaAprendiz(aprendiz: any): Promise<AuthResponseDto> {
    const formacion = aprendiz.formaciones?.[0];
    const fichaNumero = formacion?.ficha?.numeroFicha || '2670142';
    const programaNombre =
      formacion?.ficha?.programa?.valor ||
      'ADSO - Análisis y Desarrollo de Software';
    const codigoTipoDoc = aprendiz.tipoDocumento?.valor
      ? this.extraerCodigoTipoDocumento(aprendiz.tipoDocumento.valor)
      : 'CC';

    const payload: JwtPayload = {
      sub: aprendiz.id,
      nombre: aprendiz.nombreCompleto,
      correo: aprendiz.correoInstitucional || aprendiz.correoPersonal,
      rol: 'aprendiz',
      tipo: 'aprendiz',
      tipoDocumento: codigoTipoDoc,
      numeroDocumento: aprendiz.numeroDocumento,
      ficha: fichaNumero,
      programa: programaNombre,
    };

    const expiresIn = this.configService.get<string>('JWT_EXPIRES_IN', '8h');
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      expiresIn,
      user: {
        id: aprendiz.id,
        nombre: aprendiz.nombreCompleto,
        correo: aprendiz.correoInstitucional || aprendiz.correoPersonal,
        rol: 'aprendiz',
        tipo: 'aprendiz',
        tipoDocumento: codigoTipoDoc,
        numeroDocumento: aprendiz.numeroDocumento,
        telefono: aprendiz.telefono,
        ficha: fichaNumero,
        programa: programaNombre,
        centro: 'Centro de Teleinformática y Producción Industrial - Cauca',
      },
    };
  }

}
