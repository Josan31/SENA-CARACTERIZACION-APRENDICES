import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import ExcelJS from 'exceljs';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../database/prisma.service.js';
import { PRISMA_TRANSACTION_OPTIONS } from '../../database/prisma.constants.js';
import type { JwtPayload } from '../../common/strategies/jwt.strategy.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';
import {
  ACCIONES_AUDITORIA,
  ENTIDADES_AUDITORIA,
} from '../auditoria/auditoria.constants.js';
import type { AccionAuditoria } from '../auditoria/auditoria.constants.js';
import { enmascararHistorial } from '../auditoria/auditoria.utils.js';
import { ListarHistorialQueryDto } from './dto/listar-historial-query.dto.js';
import { RestaurarHistorialDto } from './dto/restaurar-historial.dto.js';
import {
  HISTORIAL_EXPORT_MAX_ROWS,
  type ExportarHistorialQueryDto,
} from './dto/exportar-historial-query.dto.js';
import { agruparHistorial, filtrarEventosAgrupados } from './historial-grouping.js';

const MODELOS_RESTAURABLES: Record<string, string> = {
  [ENTIDADES_AUDITORIA.USUARIO]: 'usuario',
  [ENTIDADES_AUDITORIA.ROL_PERMISO]: 'rolPermiso',
  [ENTIDADES_AUDITORIA.APRENDIZ]: 'aprendiz',
  [ENTIDADES_AUDITORIA.CARACTERIZACION]: 'caracterizacion',
  [ENTIDADES_AUDITORIA.FICHA]: 'ficha',
  [ENTIDADES_AUDITORIA.CATALOGO]: 'catalogo',
  [ENTIDADES_AUDITORIA.LOCALIZACION]: 'localizacion',
  [ENTIDADES_AUDITORIA.SERVICIO_PUBLICO]: 'servicioPublico',
  [ENTIDADES_AUDITORIA.FORMACION]: 'formacion',
  [ENTIDADES_AUDITORIA.SALUD]: 'salud',
  [ENTIDADES_AUDITORIA.SALUD_SEXUAL_REPRODUCTIVA]:
    'saludSexualReproductiva',
  [ENTIDADES_AUDITORIA.PARENTESCO_HOGAR]: 'parentescoHogar',
  [ENTIDADES_AUDITORIA.COVID19]: 'covid19',
  [ENTIDADES_AUDITORIA.SITUACION_ECONOMICA]: 'situacionEconomica',
  [ENTIDADES_AUDITORIA.POBLACION_RECONOCIDA]: 'poblacionReconocida',
  [ENTIDADES_AUDITORIA.APOYO_ESTADO]: 'apoyoEstado',
  [ENTIDADES_AUDITORIA.SITUACION_HOGAR]: 'situacionHogar',
  [ENTIDADES_AUDITORIA.PROBLEMATICA_SECTOR]: 'problematicaSector',
  [ENTIDADES_AUDITORIA.PERFIL_OCUPACIONAL]: 'perfilOcupacional',
  [ENTIDADES_AUDITORIA.ACEPTACION_POLITICA]: 'aceptacionPolitica',
  [ENTIDADES_AUDITORIA.FORMULARIO]: 'formulario',
  [ENTIDADES_AUDITORIA.PREGUNTA_FORMULARIO]: 'preguntaFormulario',
};

const ENTIDADES_CON_BORRADO_LOGICO = new Set<string>([
  ENTIDADES_AUDITORIA.USUARIO,
  ENTIDADES_AUDITORIA.APRENDIZ,
]);

const CAMPOS_NO_RESTAURABLES = new Set([
  'id',
  'createdAt',
  'updatedAt',
  'password',
  'deletedAt',
  'deletedBy',
]);

const ACCIONES_RESTAURABLES = new Set<string>([
  ACCIONES_AUDITORIA.CREAR,
  ACCIONES_AUDITORIA.ACTUALIZAR,
  ACCIONES_AUDITORIA.ELIMINAR,
  ACCIONES_AUDITORIA.RESTAURAR,
]);

function esObjetoRelacion(valor: unknown): boolean {
  return (
    valor !== null && typeof valor === 'object' && !(valor instanceof Date)
  );
}

@Injectable()
export class HistorialService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async listar(dto: ListarHistorialQueryDto, rol?: string | null, incluirRegistros = false) {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 20;
    const where = this.construirWhere();

    const registros = await this.prisma.historialCambio.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    const usuarioNombrePorId = await this.obtenerNombresUsuarios(registros);
    const eventos = filtrarEventosAgrupados(
      agruparHistorial(registros, rol, usuarioNombrePorId),
      dto,
    );
    const total = eventos.length;
    const datos = eventos.slice((page - 1) * limit, page * limit).map((evento) => ({
      ...evento,
      registros: incluirRegistros ? evento.registros : [],
    }));

    const porAccion: Record<string, number> = {};
    for (const accion of Object.values(ACCIONES_AUDITORIA)) {
      porAccion[accion] = 0;
    }
    for (const evento of eventos) {
      porAccion[evento.accion] = (porAccion[evento.accion] ?? 0) + 1;
    }

    return {
      datos,
      paginacion: {
        page,
        limit,
        total,
        totalPaginas: Math.max(1, Math.ceil(total / limit)),
      },
      resumen: {
        total,
        porAccion,
      },
    };
  }

  async exportar(
    dto: ExportarHistorialQueryDto,
    user: JwtPayload,
  ): Promise<{ buffer: Buffer; filename: string; filas: number }> {
    const limite = Math.min(
      dto.limite ?? HISTORIAL_EXPORT_MAX_ROWS,
      HISTORIAL_EXPORT_MAX_ROWS,
    );
    const { datos: registros } = await this.listar(
      {
        entidad: dto.entidad,
        entidadId: dto.entidadId,
        accion: dto.accion,
        usuarioId: dto.usuarioId,
        desde: dto.desde,
        hasta: dto.hasta,
        q: dto.q,
        page: 1,
        limit: limite,
      },
      user.rol,
      true,
    );

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'SENA - Caracterización de Aprendices';
    workbook.lastModifiedBy = 'SENA - Caracterización de Aprendices';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Historial de cambios');
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    sheet.columns = [
      { header: 'Fecha', key: 'fecha', width: 28 },
      { header: 'Evento', key: 'resumen', width: 60 },
      { header: 'Persona afectada', key: 'nombreRegistro', width: 30 },
      { header: 'Entidad', key: 'entidad', width: 24 },
      { header: 'Acción', key: 'accion', width: 16 },
      { header: 'Campos modificados', key: 'campos', width: 36 },
      { header: 'Usuario', key: 'usuario', width: 28 },
      { header: 'Rol', key: 'rol', width: 20 },
      { header: 'Motivo', key: 'motivo', width: 40 },
      { header: 'Qué se guardó', key: 'guardado', width: 45 },
      { header: 'Datos anteriores', key: 'anteriores', width: 60 },
      { header: 'Datos nuevos', key: 'nuevos', width: 60 },
    ];

    sheet.getColumn('fecha').numFmt = 'yyyy-mm-dd hh:mm:ss';
    sheet.getRow(1).font = { bold: true };
    sheet.autoFilter = { from: 'A1', to: 'L1' };

    for (const evento of registros) {
      sheet.addRow({
        fecha: evento.createdAt,
        resumen: this.celdaSegura(evento.resumen),
        nombreRegistro: this.celdaSegura(evento.nombreRegistro),
        entidad: this.celdaSegura(evento.entidad),
        accion: this.celdaSegura(evento.accion),
        campos: this.celdaSegura(evento.camposModificados.join(', ')),
        usuario: this.celdaSegura(evento.usuarioNombre ?? evento.usuarioRol ?? 'Sistema'),
        rol: this.celdaSegura(evento.usuarioRol),
        motivo: this.celdaSegura(evento.motivo),
        guardado: this.celdaSegura(evento.restauracion.deshacer.join(', ')),
        anteriores: JSON.stringify(evento.registros.map((registro) => ({
          registro: registro.nombreCotidiano,
          datos: registro.datosAnteriores,
        }))),
        nuevos: JSON.stringify(evento.registros.map((registro) => ({
          registro: registro.nombreCotidiano,
          datos: registro.datosNuevos,
        }))),
      });
    }

    const buffer = Buffer.from(
      (await workbook.xlsx.writeBuffer()) as ArrayBuffer,
    );
    const filename = `historial_cambios_${this.marcaTiempo()}.xlsx`;

    await this.auditoria.registrar(this.prisma, {
      entidad: ENTIDADES_AUDITORIA.EXPORTACION,
      entidadId: randomUUID(),
      accion: ACCIONES_AUDITORIA.EXPORTAR,
      datosNuevos: {
        formato: 'xlsx',
        archivo: filename,
        filas: registros.length,
        limite,
        filtros: {
          entidad: dto.entidad ?? null,
          entidadId: dto.entidadId ?? null,
          accion: dto.accion ?? null,
          usuarioId: dto.usuarioId ?? null,
          desde: dto.desde ?? null,
          hasta: dto.hasta ?? null,
          q: dto.q ?? null,
        },
      },
    });

    return { buffer, filename, filas: registros.length };
  }

  async obtenerPorId(id: string, rol: string) {
    const registro = await this.prisma.historialCambio.findUnique({
      where: { id },
    });

    if (!registro) {
      throw new NotFoundException('Registro de historial no encontrado.');
    }

    const registros = registro.requestId
      ? await this.prisma.historialCambio.findMany({
          where: { requestId: registro.requestId },
          orderBy: { createdAt: 'asc' },
        })
      : [registro];

    const usuarioNombrePorId = await this.obtenerNombresUsuarios(registros);
    return agruparHistorial(registros, rol, usuarioNombrePorId)[0];
  }

  private async obtenerNombresUsuarios(registros: Array<{ usuarioId: string | null }>): Promise<Map<string, string>> {
    const ids = [...new Set(
      registros
        .map((registro) => registro.usuarioId)
        .filter((id): id is string => !!id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)),
    )];

    const mapa = new Map<string, string>();
    if (ids.length === 0) return mapa;

    const [usuarios, aprendices] = await Promise.all([
      this.prisma.usuario.findMany({ where: { id: { in: ids } }, select: { id: true, nombre: true } }),
      this.prisma.aprendiz.findMany({ where: { id: { in: ids } }, select: { id: true, nombreCompleto: true } }),
    ]);

    for (const usuario of usuarios) mapa.set(usuario.id, usuario.nombre);
    for (const aprendiz of aprendices) mapa.set(aprendiz.id, aprendiz.nombreCompleto);
    return mapa;
  }

  async restaurar(
    id: string,
    dto: RestaurarHistorialDto,
    rol: string,
  ) {
    const historial = await this.prisma.historialCambio.findUnique({
      where: { id },
    });

    if (!historial) {
      throw new NotFoundException('Registro de historial no encontrado.');
    }

    if (!ACCIONES_RESTAURABLES.has(historial.accion)) {
      throw new BadRequestException('Esta acción no se puede restaurar.');
    }

    const grupo = historial.requestId
      ? await this.prisma.historialCambio.findMany({
          where: { requestId: historial.requestId },
          orderBy: { createdAt: 'asc' },
        })
      : [historial];

    const registros = grupo.filter((registro) => MODELOS_RESTAURABLES[registro.entidad]);
    if (registros.length === 0) {
      throw new BadRequestException('Esta acción no se puede restaurar.');
    }

    const ordenados = [...registros].sort(
      (a, b) => this.ordenRestauracion(a, historial.accion) - this.ordenRestauracion(b, historial.accion),
    );

    const resultado = await this.prisma.$transaction(async (tx) => {
      for (const registro of ordenados) {
        const modelo = MODELOS_RESTAURABLES[registro.entidad];
        if (!modelo) continue;
        const delegado = (tx as unknown as Record<string, any>)[modelo];
        const actual = await delegado.findUnique({ where: { id: registro.entidadId } });

        if (historial.accion === ACCIONES_AUDITORIA.CREAR) {
          await this.restaurarCreacion(registro.entidad, delegado, actual, registro.entidadId);
          continue;
        }

        if (historial.accion === ACCIONES_AUDITORIA.ELIMINAR || historial.accion === ACCIONES_AUDITORIA.RESTAURAR) {
          await this.restaurarEliminado(registro.entidad, delegado, actual, registro);
          continue;
        }

        if (!registro.datosAnteriores) continue;

        const datosRestauracionBase = this.prepararDatosRestauracion(
          registro.datosAnteriores as Record<string, unknown>,
        );
        const datosRestauracion =
          registro.entidad === ENTIDADES_AUDITORIA.USUARIO
            ? { ...datosRestauracionBase, debeRestablecerPassword: true }
            : datosRestauracionBase;

        if (!actual) {
          await delegado.create({
            data: { ...datosRestauracion, id: registro.entidadId },
          });
          continue;
        }

        if (ENTIDADES_CON_BORRADO_LOGICO.has(registro.entidad) && actual.deletedAt) {
          throw new ConflictException('La acción no se puede restaurar en este momento.');
        }

        await delegado.update({
          where: { id: registro.entidadId },
          data: datosRestauracion,
        });
      }

      await this.auditoria.registrar(tx, {
        entidad: historial.entidad,
        entidadId: historial.entidadId,
        accion: ACCIONES_AUDITORIA.RESTAURAR,
        datosAnteriores: grupo.map((registro) => ({
          entidad: registro.entidad,
          datos: registro.datosAnteriores,
        })),
        datosNuevos: grupo.map((registro) => ({
          entidad: registro.entidad,
          datos: registro.datosNuevos,
        })),
        restauradoDeId: historial.id,
        motivo: dto.motivo,
      });

      return { restaurados: ordenados.length };
    }, PRISMA_TRANSACTION_OPTIONS);

    return {
      success: true,
      historialId: historial.id,
      entidad: historial.entidad,
      entidadId: historial.entidadId,
      accionOriginal: historial.accion as AccionAuditoria,
      rol,
      registro: resultado,
    };
  }

  private async restaurarCreacion(
    entidad: string,
    delegado: any,
    actual: any,
    entidadId: string,
  ) {
    if (!actual) return;

    if (ENTIDADES_CON_BORRADO_LOGICO.has(entidad)) {
      await delegado.update({
        where: { id: entidadId },
        data: { deletedAt: new Date(), deletedBy: null },
      });
      return;
    }

    await delegado.delete({ where: { id: entidadId } });
  }

  private async restaurarEliminado(
    entidad: string,
    delegado: any,
    actual: any,
    historial: any,
  ) {
    if (!historial.datosAnteriores) return;

    const datosRestauracionBase = this.prepararDatosRestauracion(
      historial.datosAnteriores as Record<string, unknown>,
    );
    const datos = {
      ...datosRestauracionBase,
      ...(ENTIDADES_CON_BORRADO_LOGICO.has(entidad)
        ? { deletedAt: null, deletedBy: null }
        : {}),
      ...(entidad === ENTIDADES_AUDITORIA.USUARIO ? { debeRestablecerPassword: true } : {}),
    };

    if (actual) {
      await delegado.update({ where: { id: historial.entidadId }, data: datos });
    } else {
      await delegado.create({ data: { ...datos, id: historial.entidadId } });
    }
  }

  private ordenRestauracion(registro: { entidad: string }, accion: string): number {
    const creacion = [
      ENTIDADES_AUDITORIA.ACEPTACION_POLITICA,
      ENTIDADES_AUDITORIA.FORMACION,
      ENTIDADES_AUDITORIA.LOCALIZACION,
      ENTIDADES_AUDITORIA.CARACTERIZACION,
      ENTIDADES_AUDITORIA.SERVICIO_PUBLICO,
      ENTIDADES_AUDITORIA.APRENDIZ,
      ENTIDADES_AUDITORIA.FICHA,
      ENTIDADES_AUDITORIA.CATALOGO,
      ENTIDADES_AUDITORIA.ROL_PERMISO,
    ];
    const restauracion = [
      ENTIDADES_AUDITORIA.APRENDIZ,
      ENTIDADES_AUDITORIA.USUARIO,
      ENTIDADES_AUDITORIA.FICHA,
      ENTIDADES_AUDITORIA.CATALOGO,
      ENTIDADES_AUDITORIA.CARACTERIZACION,
      ENTIDADES_AUDITORIA.FORMACION,
      ENTIDADES_AUDITORIA.LOCALIZACION,
      ENTIDADES_AUDITORIA.ACEPTACION_POLITICA,
    ];
    const lista = accion === ACCIONES_AUDITORIA.CREAR ? creacion : restauracion;
    const indice = (lista as readonly string[]).indexOf(registro.entidad);
    return indice === -1 ? lista.length : indice;
  }

  private construirWhere(): Prisma.HistorialCambioWhereInput {
    const where: Prisma.HistorialCambioWhereInput = {};
    return where;
  }

  private serializarSnapshot(
    entidad: string,
    datos: unknown,
    rol: string,
  ): string {
    if (datos === null || datos === undefined) return '';
    const enmascarado = enmascararHistorial(entidad, datos, rol);
    const serializado = JSON.stringify(enmascarado);
    return serializado ? this.textoCeldaSeguro(serializado) : '';
  }

  private celdaSegura(
    valor: unknown,
  ): string | number | boolean | Date | null {
    if (valor === null || valor === undefined) return '';
    if (valor instanceof Date) return valor;
    if (typeof valor === 'number' || typeof valor === 'boolean') return valor;
    if (typeof valor === 'object') {
      return this.textoCeldaSeguro(JSON.stringify(valor) ?? '');
    }
    if (typeof valor === 'string') return this.textoCeldaSeguro(valor);
    if (typeof valor === 'bigint') return this.textoCeldaSeguro(valor.toString());
    return '';
  }

  private textoCeldaSeguro(texto: string): string {
    return /^\s*[=+\-@]/.test(texto) ? `'${texto}` : texto;
  }

  private marcaTiempo(): string {
    const ahora = new Date();
    const dosDigitos = (valor: number) => String(valor).padStart(2, '0');
    return [
      ahora.getFullYear(),
      dosDigitos(ahora.getMonth() + 1),
      dosDigitos(ahora.getDate()),
      dosDigitos(ahora.getHours()),
      dosDigitos(ahora.getMinutes()),
      dosDigitos(ahora.getSeconds()),
    ].join('');
  }

  private prepararDatosRestauracion(
    datos: Record<string, unknown>,
  ): Record<string, unknown> {
    return Object.fromEntries(
      Object.entries(datos).filter(
        ([campo, valor]) =>
          !CAMPOS_NO_RESTAURABLES.has(campo) && !esObjetoRelacion(valor),
      ),
    );
  }

  private presentar(registro: any, rol: string) {
    return {
      ...registro,
      datosAnteriores: enmascararHistorial(
        registro.entidad,
        registro.datosAnteriores,
        rol,
      ),
      datosNuevos: enmascararHistorial(
        registro.entidad,
        registro.datosNuevos,
        rol,
      ),
    };
  }
}
