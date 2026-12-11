import {
  Injectable,
  Logger,
  ForbiddenException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { PRISMA_TRANSACTION_OPTIONS } from '../../database/prisma.constants.js';
import { GENERIC_ERROR_MESSAGE } from '../../common/constants/error.constant.js';
import { CatalogoResolverService } from './services/catalogo-resolver.service.js';
import { CreateCaracterizacionDto } from './dto/create-caracterizacion.dto.js';
import { CaracterizacionResponseDto } from './dto/caracterizacion-response.dto.js';
import { ActualizarCaracterizacionPropiaDto } from './dto/actualizar-caracterizacion-propia.dto.js';
import { ROLES } from '../../common/constants/roles.constant.js';
import { JwtPayload } from '../../common/strategies/jwt.strategy.js';
import {
  ACCIONES_AUDITORIA,
  ENTIDADES_AUDITORIA,
} from '../auditoria/auditoria.constants.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';

@Injectable()
export class CaracterizacionesService {
  private readonly logger = new Logger(CaracterizacionesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly catalogoResolver: CatalogoResolverService,
    private readonly auditoria: AuditoriaService,
  ) {}

  /**
   * Crea una caracterización completa dentro de una transacción atómica ($transaction).
   * Mapea todas las respuestas del gestor a las tablas satélite de la BD.
   */
  async crearCaracterizacion(
    dto: CreateCaracterizacionDto,
    user: JwtPayload,
  ): Promise<CaracterizacionResponseDto> {
    // Control de seguridad: Si es un aprendiz autenticado, solo puede caracterizarse a sí mismo
    if (user.rol === ROLES.APRENDIZ && user.numeroDocumento !== dto.numero_documento) {
      throw new ForbiddenException(
        'Acceso denegado: un aprendiz solo puede registrar su propia caracterización',
      );
    }

    const { modulos } = dto;
    const { basica, salud, socioeconomica, formativo } = modulos;

    // --- PRE-RESOLUCIÓN DE CATÁLOGOS (R1 y R7) ---
    // Resuelve antes de entrar a la transacción para fallar rápido en caso de error 422
    const tipoDocumentoId = (await this.catalogoResolver.resolver(
      'tipo_documento',
      basica.tipoDoc,
      'tipoDoc',
    ))!;
    const sexoId = (await this.catalogoResolver.resolver(
      'sexo',
      basica.sexo,
      'sexo',
    ))!;
    const orientacionId =
      basica.orientacion === 'Prefiero no responder'
        ? null
        : await this.catalogoResolver.resolver(
            'orientacion_sexual',
            basica.orientacion,
            'orientacion',
            true,
          );
    const estadoCivilId = (await this.catalogoResolver.resolver(
      'estado_civil',
      basica.estadoCivil,
      'estadoCivil',
    ))!;
    const parentescoAcudienteId = await this.catalogoResolver.resolver(
      'parentesco_acudiente',
      basica.parentesco,
      'parentesco',
      true,
    );
    const ciudadId = (await this.catalogoResolver.resolver(
      'ciudad',
      basica.municipio,
      'municipio',
    ))!;
    const estratoId = (await this.catalogoResolver.resolver(
      'estrato',
      basica.estrato,
      'estrato',
    ))!;

    // Salud
    const epsId = (await this.catalogoResolver.resolver(
      'eps',
      salud.eps,
      'eps',
    ))!;
    const regimenSaludId = (await this.catalogoResolver.resolver(
      'regimen_salud',
      salud.regimenSalud,
      'regimenSalud',
    ))!;
    const sisbenEstadoId = (await this.catalogoResolver.resolver(
      'sisben_estado',
      salud.sisben,
      'sisben',
    ))!;
    const grupoSisbenId = await this.catalogoResolver.resolver(
      'grupo_sisben',
      salud.grupoSisben,
      'grupoSisben',
      true,
    );
    const tipoDiscapacidadId =
      salud.tipoDiscapacidad === 'Ninguna'
        ? null
        : await this.catalogoResolver.resolver(
            'tipo_discapacidad',
            salud.tipoDiscapacidad,
            'tipoDiscapacidad',
            true,
          );
    const metodoAnticonceptivoId =
      salud.utilizaMetodoPlanificacion === 'No' ||
      salud.utilizaMetodoPlanificacion === 'Prefiero no responder'
        ? null
        : await this.catalogoResolver.resolver(
            'metodo_anticonceptivo',
            salud.utilizaMetodoPlanificacion,
            'utilizaMetodoPlanificacion',
            true,
          );

    // Socioeconómica
    const sustentoPrincipalId = (await this.catalogoResolver.resolver(
      'sustento_principal',
      socioeconomica.jefaturaHogar,
      'jefaturaHogar',
    ))!;
    const rangoIngresosId = (await this.catalogoResolver.resolver(
      'rango_ingresos',
      socioeconomica.rangoIngresosMensuales,
      'rangoIngresosMensuales',
    ))!;
    const fuenteIngresosId = (await this.catalogoResolver.resolver(
      'fuente_ingresos',
      socioeconomica.fuenteIngresos,
      'fuenteIngresos',
    ))!;
    const grupoEtnicoId = (await this.catalogoResolver.resolver(
      'grupo_etnico',
      socioeconomica.grupoEtnico,
      'grupoEtnico',
    ))!;
    const apoyoEstadoId = await this.catalogoResolver.resolver(
      'apoyo_estado',
      socioeconomica.apoyosEstatales || 'Ninguno',
      'apoyosEstatales',
      true,
    );

    // Formativo
    const nivelFormacionPrevioId = (await this.catalogoResolver.resolver(
      'nivel_formacion_previo',
      formativo.nivelEducativoPrevio,
      'nivelEducativoPrevio',
    ))!;
    const motivacionId = (await this.catalogoResolver.resolver(
      'motivacion',
      formativo.motivacionIngreso,
      'motivacionIngreso',
    ))!;
    const vacunaCovidId = await this.catalogoResolver.resolver(
      'vacuna_covid',
      formativo.biologico,
      'biologico',
      true,
    );

    // --- REGLAS DE TRANSFORMACIÓN R2, R3, R4, R6 ---
    const toBool = (val?: string | boolean | null): boolean => {
      if (typeof val === 'boolean') return val;
      if (!val) return false;
      const v = val.trim().toLowerCase();
      return v.startsWith('si') || v.startsWith('sí');
    };

    const toNullableBool = (val?: string | null): boolean | null => {
      if (!val) return null;
      const v = val.trim().toLowerCase();
      if (v.includes('no aplica') || v.includes('prefiero no')) return null;
      if (v.startsWith('si') || v.startsWith('sí')) return true;
      if (v.startsWith('no')) return false;
      return null;
    };

    const toInt = (val?: string | number | null, fallback = 0): number => {
      if (typeof val === 'number') return isNaN(val) ? fallback : Math.floor(val);
      if (!val) return fallback;
      const n = parseInt(String(val), 10);
      return isNaN(n) ? fallback : n;
    };

    // Coherencia del trigger fn_se_bandera_coherente en situacion_economica:
    // jefe_hogar y sostiene_hogar DEBEN ser TRUE exactamente cuando sustento es 'El propio aprendiz'
    const esPropioAprendiz =
      socioeconomica.jefaturaHogar.trim().toLowerCase() === 'el propio aprendiz';

    // R3: Gestación y semana de gestación (CHECK: semana_gestacion IS NULL OR en_gestacion = TRUE)
    const enGestacion = toNullableBool(salud.gestacion);
    let semanaGestacion: number | null = null;
    if (enGestacion === true && salud.semanaGestacion) {
      const parsedSemana = toInt(salud.semanaGestacion, 0);
      semanaGestacion = parsedSemana >= 1 && parsedSemana <= 42 ? parsedSemana : null;
    }

    // R4: Dosis (CHECK: dosis IS NULL OR dosis BETWEEN 0 AND 4)
    let dosis: number | null = null;
    if (formativo.dosis != null && String(formativo.dosis).trim() !== '') {
      const parsedDosis = toInt(formativo.dosis, -1);
      dosis = parsedDosis >= 0 && parsedDosis <= 4 ? parsedDosis : null;
    }

    // --- TRANSACCIÓN ATÓMICA ($transaction) ---
    try {
      return await this.prisma.$transaction(async (tx) => {
        // 1. Upsert Aprendiz (Datos Básicos)
        const fechaNac = new Date(basica.fechaNac);
        const aprendizAnterior = await tx.aprendiz.findUnique({
          where: { numeroDocumento: dto.numero_documento },
        });
        const aprendiz = await tx.aprendiz.upsert({
          where: { numeroDocumento: dto.numero_documento },
          update: {
            nombreCompleto: basica.nombre.trim(),
            tipoDocumentoId,
            fechaNacimiento: fechaNac,
            sexoId,
            seReconoceLgbtiq: toBool(basica.lgbtiq),
            orientacionSexualId: orientacionId,
            estadoCivilId,
            correoPersonal: basica.correoPersonal.trim().toLowerCase(),
            correoInstitucional: basica.correoInst ? basica.correoInst.trim().toLowerCase() : null,
            telefono: basica.telefono ? basica.telefono.trim() : null,
            contactoEmergenciaNombre: basica.acudiente ? basica.acudiente.trim() : null,
            contactoEmergenciaTelefono: basica.telAcudiente ? basica.telAcudiente.trim() : null,
            contactoEmergenciaParentescoId: parentescoAcudienteId,
          },
          create: {
            usuario: dto.numero_documento,
            numeroDocumento: dto.numero_documento,
            nombreCompleto: basica.nombre.trim(),
            tipoDocumentoId,
            fechaNacimiento: fechaNac,
            sexoId,
            seReconoceLgbtiq: toBool(basica.lgbtiq),
            orientacionSexualId: orientacionId,
            estadoCivilId,
            correoPersonal: basica.correoPersonal.trim().toLowerCase(),
            correoInstitucional: basica.correoInst ? basica.correoInst.trim().toLowerCase() : null,
            telefono: basica.telefono ? basica.telefono.trim() : null,
            contactoEmergenciaNombre: basica.acudiente ? basica.acudiente.trim() : null,
            contactoEmergenciaTelefono: basica.telAcudiente ? basica.telAcudiente.trim() : null,
            contactoEmergenciaParentescoId: parentescoAcudienteId,
          },
        });

        await this.auditoria.registrar(tx, {
          entidad: ENTIDADES_AUDITORIA.APRENDIZ,
          entidadId: aprendiz.id,
          accion: aprendizAnterior
            ? ACCIONES_AUDITORIA.ACTUALIZAR
            : ACCIONES_AUDITORIA.CREAR,
          datosAnteriores: aprendizAnterior,
          datosNuevos: aprendiz,
        });

        // 2. Cálculo de versión: MAX(version) + 1 por aprendiz
        const versionAgg = await tx.caracterizacion.aggregate({
          where: { aprendizId: aprendiz.id },
          _max: { version: true },
        });
        const nuevaVersion = (versionAgg._max.version ?? 0) + 1;

        // 3. Generación del Radicado Oficial con secuencia radicado_seq
        const fechaCaract = dto.fecha ? new Date(dto.fecha) : new Date();
        const anio = fechaCaract.getFullYear();
        let radicado: string;
        try {
          const seq = await tx.$queryRaw<{ nextval: bigint }[]>`SELECT nextval('radicado_seq') AS nextval`;
          if (!seq[0]) throw new Error('No se obtuvo siguiente valor');
          radicado = `RAD-SENA-${anio}-${String(Number(seq[0].nextval)).padStart(6, '0')}`;
        } catch {
          throw new InternalServerErrorException(
            'No se pudo generar un radicado real único. Intenta nuevamente.',
          );
        }

        // 4. Creación de Caracterización Cabecera (estado completa)
        const caracterizacion = await tx.caracterizacion.create({
          data: {
            aprendizId: aprendiz.id,
            fecha: fechaCaract,
            version: nuevaVersion,
            estado: 'completa',
            radicado,
          },
        });
        await this.auditarCreacion(
          tx,
          ENTIDADES_AUDITORIA.CARACTERIZACION,
          caracterizacion,
        );

        // 5. Localización Geográfica (1:1)
        const localizacion = await tx.localizacion.create({
          data: {
            aprendizId: aprendiz.id,
            caracterizacionId: caracterizacion.id,
            direccion: basica.direccion.trim(),
            ciudadId,
            estratoId,
          },
        });
        await this.auditarCreacion(
          tx,
          ENTIDADES_AUDITORIA.LOCALIZACION,
          localizacion,
        );

        // 6. Salud (1:1)
        const saludCreada = await tx.salud.create({
          data: {
            aprendizId: aprendiz.id,
            caracterizacionId: caracterizacion.id,
            afiliadoSalud: true,
            epsId,
            regimenSaludId,
            sisbenEstadoId,
            grupoSisbenId,
            discapacidadCertificada: toBool(salud.tieneDiscapacidad),
            presentaDiscapacidad: toBool(salud.tieneDiscapacidad),
            tipoDiscapacidadId,
            enfermedadOtra: toBool(salud.enfermedadCronica)
              ? salud.descripcionEnfermedad || 'Enfermedad crónica reportada'
              : null,
            requiereMedicamento: toBool(salud.tomaMedicamentos),
          },
        });
        await this.auditarCreacion(
          tx,
          ENTIDADES_AUDITORIA.SALUD,
          saludCreada,
        );

        // 7. Salud Sexual y Reproductiva (1:1)
        const saludSexualCreada = await tx.saludSexualReproductiva.create({
          data: {
            aprendizId: aprendiz.id,
            caracterizacionId: caracterizacion.id,
            enGestacion,
            semanaGestacion,
            enLactancia: toNullableBool(salud.lactancia),
            cabezaFamilia: toBool(salud.madrePadreCabezaFamilia),
            numHijos: toInt(salud.hijosACargo, 0),
            numPersonasHogar: Math.max(
              1,
              toInt(socioeconomica.totalPersonasHogar || salud.totalPersonasHogar, 1),
            ),
            metodoAnticonceptivoId,
          },
        });
        await this.auditarCreacion(
          tx,
          ENTIDADES_AUDITORIA.SALUD_SEXUAL_REPRODUCTIVA,
          saludSexualCreada,
        );

        // 8. Situación Económica (1:1)
        const situacionEconomicaCreada = await tx.situacionEconomica.create({
          data: {
            aprendizId: aprendiz.id,
            caracterizacionId: caracterizacion.id,
            sustentoPrincipalId,
            jefeHogar: esPropioAprendiz,
            sostieneHogar: esPropioAprendiz,
            personasACargo: toInt(socioeconomica.personasACargo, 0),
            rangoIngresosId,
            fuenteIngresosId,
            grupoEtnicoId,
          },
        });
        await this.auditarCreacion(
          tx,
          ENTIDADES_AUDITORIA.SITUACION_ECONOMICA,
          situacionEconomicaCreada,
        );

        // 9. Perfil Ocupacional (1:1)
        const perfilOcupacionalCreado = await tx.perfilOcupacional.create({
          data: {
            aprendizId: aprendiz.id,
            caracterizacionId: caracterizacion.id,
            nivelFormacionPrevioId,
            formacionPreviaSena: toBool(formativo.formacionPreviaSena),
            motivacionId,
            trabajaActualmente: toBool(socioeconomica.trabajaActualmente),
          },
        });
        await this.auditarCreacion(
          tx,
          ENTIDADES_AUDITORIA.PERFIL_OCUPACIONAL,
          perfilOcupacionalCreado,
        );

        // 10. Covid-19 (1:1)
        const covidCreado = await tx.covid19.create({
          data: {
            aprendizId: aprendiz.id,
            caracterizacionId: caracterizacion.id,
            vacunado: toBool(formativo.vacunado),
            vacunaId: vacunaCovidId,
            dosis,
            esquemaCompleto: toBool(formativo.esquemaCompleto),
          },
        });
        await this.auditarCreacion(
          tx,
          ENTIDADES_AUDITORIA.COVID19,
          covidCreado,
        );

        // 11. Apoyo del Estado (Multivalor)
        if (apoyoEstadoId) {
          const apoyoCreado = await tx.apoyoEstado.create({
            data: {
              aprendizId: aprendiz.id,
              caracterizacionId: caracterizacion.id,
              tipoApoyoId: apoyoEstadoId,
              detalleOtra: socioeconomica.apoyosEstatales?.includes('Otro')
                ? socioeconomica.apoyosEstatales
                : null,
            },
          });
          await this.auditarCreacion(
            tx,
            ENTIDADES_AUDITORIA.APOYO_ESTADO,
            apoyoCreado,
          );
        }

        // 12. Aceptación de Política (Habeas Data)
        const aceptacionCreada = await tx.aceptacionPolitica.create({
          data: {
            aprendizId: aprendiz.id,
            aceptado: true,
            textoVersion: 'v2026-01',
          },
        });
        await this.auditarCreacion(
          tx,
          ENTIDADES_AUDITORIA.ACEPTACION_POLITICA,
          aceptacionCreada,
        );

        return {
          aprendiz_id: aprendiz.id,
          caracterizacion_id: caracterizacion.id,
          version: caracterizacion.version,
          estado: caracterizacion.estado,
          radicado: caracterizacion.radicado,
          fecha: fechaCaract.toISOString().split('T')[0],
        };
      }, PRISMA_TRANSACTION_OPTIONS);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      const stack = error instanceof Error ? error.stack : undefined;
      this.logger.error(`Error en transacción de caracterización: ${message}`, stack);
      if (error instanceof ForbiddenException) throw error;
      throw new InternalServerErrorException(GENERIC_ERROR_MESSAGE);
    }
  }

  /**
   * Obtiene la caracterización activa/última del aprendiz autenticado con todas sus tablas satélite.
   */
  async obtenerMiCaracterizacion(user: JwtPayload) {
    const aprendiz = await this.prisma.aprendiz.findFirst({
      where: {
        deletedAt: null,
        OR: [
          { id: user.sub },
          { numeroDocumento: user.numeroDocumento || '' },
          { usuario: user.numeroDocumento || '' },
        ],
      },
      include: {
        tipoDocumento: true,
        sexo: true,
        orientacionSexual: true,
        estadoCivil: true,
        contactoEmergenciaParentesco: true,
      },
    });

    if (!aprendiz) {
      throw new NotFoundException('No se encontró el registro del aprendiz');
    }

    const caracterizacion = await this.prisma.caracterizacion.findFirst({
      where: { aprendizId: aprendiz.id },
      orderBy: { version: 'desc' },
      include: {
        aprendiz: {
          include: {
            tipoDocumento: true,
            sexo: true,
            orientacionSexual: true,
            estadoCivil: true,
            contactoEmergenciaParentesco: true,
          },
        },
        localizaciones: {
          include: { ciudad: true, estrato: true, barrio: true, zona: true },
        },
        saludes: {
          include: {
            eps: true,
            regimenSalud: true,
            sisbenEstado: true,
            grupoSisben: true,
            tipoDiscapacidad: true,
          },
        },
        saludesSexuales: {
          include: { metodoAnticonceptivo: true },
        },
        situaciones: {
          include: {
            sustentoPrincipal: true,
            rangoIngresos: true,
            fuenteIngresos: true,
            grupoEtnico: true,
          },
        },
        covids19: {
          include: { vacuna: true },
        },
        perfiles: {
          include: { nivelFormacionPrevio: true, motivacion: true },
        },
        apoyos: {
          include: { tipoApoyo: true },
        },
      },
    });

    return {
      aprendiz: caracterizacion?.aprendiz || aprendiz,
      caracterizacion: caracterizacion || null,
      estado: caracterizacion ? caracterizacion.estado : 'pendiente',
    };
  }

  /**
   * Obtiene el detalle completo de una caracterización por su ID único (para funcionarios/admin).
   */
  async obtenerPorId(id: string) {
    const caracterizacion = await this.prisma.caracterizacion.findFirst({
      where: { id, aprendiz: { deletedAt: null } },
      include: {
        aprendiz: {
          include: {
            tipoDocumento: true,
            sexo: true,
            orientacionSexual: true,
            estadoCivil: true,
            contactoEmergenciaParentesco: true,
          },
        },
        localizaciones: {
          include: { ciudad: true, estrato: true, barrio: true, zona: true },
        },
        saludes: {
          include: {
            eps: true,
            regimenSalud: true,
            sisbenEstado: true,
            grupoSisben: true,
            tipoDiscapacidad: true,
          },
        },
        saludesSexuales: {
          include: { metodoAnticonceptivo: true },
        },
        situaciones: {
          include: {
            sustentoPrincipal: true,
            rangoIngresos: true,
            fuenteIngresos: true,
            grupoEtnico: true,
          },
        },
        covids19: {
          include: { vacuna: true },
        },
        perfiles: {
          include: { nivelFormacionPrevio: true, motivacion: true },
        },
        apoyos: {
          include: { tipoApoyo: true },
        },
      },
    });

    if (!caracterizacion) {
      throw new NotFoundException('Caracterización no encontrada');
    }

    return caracterizacion;
  }

  /**
   * Actualizacion parcial de la caracterizacion PROPIA del aprendiz autenticado.
   * id siempre de la sesion. Si no cambia nada, no registra evento.
   */
  async actualizarMiCaracterizacion(
    dto: ActualizarCaracterizacionPropiaDto,
    user: JwtPayload,
  ) {
    const aprendiz = await this.prisma.aprendiz.findFirst({
      where: {
        deletedAt: null,
        OR: [
          { id: user.sub },
          { numeroDocumento: user.numeroDocumento || '' },
          { usuario: user.numeroDocumento || '' },
        ],
      },
    });
    if (!aprendiz) throw new ForbiddenException('No puedes editar el perfil de otra persona.');

    const caracterizacion = await this.prisma.caracterizacion.findFirst({
      where: { aprendizId: aprendiz.id },
      orderBy: { version: 'desc' },
    });
    if (!caracterizacion) {
      throw new NotFoundException('No tienes una caracterización registrada para actualizar.');
    }

    const esIgual = (a: unknown, b: unknown) => {
      if (a === b) return true;
      if (a == null) return b == null || b === '';
      if (b == null) return a == null || a === '';
      if (a instanceof Date || b instanceof Date) {
        return (a instanceof Date ? a : new Date(String(a))).getTime() === (b instanceof Date ? b : new Date(String(b))).getTime();
      }
      return String(a).trim() === String(b).trim();
    };

    return this.prisma.$transaction(async (tx) => {
      const registros: Array<{ entidad: string; id: string; anterior: unknown; nuevo: unknown; campos: string[] }> = [];

      const datosCar: Record<string, Date> = {};
      if (dto.fecha !== undefined) {
        const f = new Date(dto.fecha);
        if (!isNaN(f.getTime()) && !esIgual(caracterizacion.fecha, f)) datosCar.fecha = f;
      }
      if (Object.keys(datosCar).length > 0) {
        const anterior = { ...caracterizacion };
        const nuevo = await tx.caracterizacion.update({ where: { id: caracterizacion.id }, data: datosCar });
        registros.push({ entidad: ENTIDADES_AUDITORIA.CARACTERIZACION, id: caracterizacion.id, anterior, nuevo, campos: Object.keys(datosCar) });
      }

      const datosAprendiz: Record<string, string | null> = {};
      if (dto.contactoEmergenciaNombre !== undefined) {
        const v = dto.contactoEmergenciaNombre.trim() || null;
        if (!esIgual(aprendiz.contactoEmergenciaNombre, v)) datosAprendiz.contactoEmergenciaNombre = v;
      }
      if (dto.contactoEmergenciaTelefono !== undefined) {
        const v = dto.contactoEmergenciaTelefono.trim() || null;
        if (!esIgual(aprendiz.contactoEmergenciaTelefono, v)) datosAprendiz.contactoEmergenciaTelefono = v;
      }
      if (dto.contactoEmergenciaParentescoId !== undefined) {
        const v = dto.contactoEmergenciaParentescoId.trim() || null;
        if (!esIgual(aprendiz.contactoEmergenciaParentescoId, v)) datosAprendiz.contactoEmergenciaParentescoId = v;
      }
      if (Object.keys(datosAprendiz).length > 0) {
        const anterior = { ...aprendiz };
        const nuevo = await tx.aprendiz.update({ where: { id: aprendiz.id }, data: datosAprendiz });
        registros.push({ entidad: ENTIDADES_AUDITORIA.APRENDIZ, id: aprendiz.id, anterior, nuevo, campos: Object.keys(datosAprendiz) });
      }

      const datosLoc: Record<string, string> = {};
      const loc = await tx.localizacion.findFirst({ where: { caracterizacionId: caracterizacion.id } });
      if (loc) {
        if (dto.direccion !== undefined && dto.direccion.trim() && !esIgual(loc.direccion, dto.direccion.trim())) datosLoc.direccion = dto.direccion.trim();
        if (dto.ciudadId !== undefined && !esIgual(loc.ciudadId, dto.ciudadId)) datosLoc.ciudadId = dto.ciudadId;
        if (dto.estratoId !== undefined && !esIgual(loc.estratoId, dto.estratoId)) datosLoc.estratoId = dto.estratoId;
        if (Object.keys(datosLoc).length > 0) {
          const anterior = { ...loc };
          const nuevo = await tx.localizacion.update({ where: { id: loc.id }, data: datosLoc });
          registros.push({ entidad: ENTIDADES_AUDITORIA.LOCALIZACION, id: loc.id, anterior, nuevo, campos: Object.keys(datosLoc) });
        }
      }

      for (const r of registros) {
        await this.auditoria.registrar(tx, {
          entidad: r.entidad,
          entidadId: r.id,
          accion: ACCIONES_AUDITORIA.ACTUALIZAR,
          datosAnteriores: r.anterior,
          datosNuevos: r.nuevo,
          camposModificados: r.campos,
          motivo: `${aprendiz.nombreCompleto} actualizó su caracterización`,
        });
      }

      return { caracterizacionId: caracterizacion.id, cambios: registros.length };
    }, PRISMA_TRANSACTION_OPTIONS);
  }

  private async auditarCreacion(
    tx: any,
    entidad: string,
    registro: { id: string },
  ): Promise<void> {
    await this.auditoria.registrar(tx, {
      entidad,
      entidadId: registro.id,
      accion: ACCIONES_AUDITORIA.CREAR,
      datosNuevos: registro,
    });
  }
}
