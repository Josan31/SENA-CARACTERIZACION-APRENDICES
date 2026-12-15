import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

export interface EstadisticasPanel {
  aprendicesActivos: number;
  fichasActivas: number;
  usuariosActivos: number;
  caracterizacionesCompletas: number;
  caracterizacionesEnCurso: number;
  caracterizacionesPendienteActualizar: number;
  aprendicesSinIniciar: number;
  aprendicesConCaracterizacionCompleta: number;
  aprendicesConCaracterizacionEnCurso: number;
  aprendicesConCaracterizacionPendienteActualizar: number;
  generadoEn: string;
  cacheTtlSegundos: number;
}

const ESTADO_COMPLETA = 'completa';
const ESTADO_EN_CURSO = 'en_curso';
const ESTADO_PENDIENTE_ACTUALIZAR = 'pendiente_actualizar';
const CACHE_TTL_MS = 45_000;

@Injectable()
export class EstadisticasService {
  private cache: { data: EstadisticasPanel; expiresAt: number } | null = null;

  constructor(private readonly prisma: PrismaService) {}

  /** Caché corta para no saturar la base en planes gratuitos. */
  async obtenerPanel(): Promise<EstadisticasPanel> {
    const ahora = Date.now();
    if (this.cache && this.cache.expiresAt > ahora) {
      return this.cache.data;
    }

    const data = await this.calcular();
    this.cache = { data, expiresAt: ahora + CACHE_TTL_MS };
    return data;
  }

  invalidarCache(): void {
    this.cache = null;
  }

  private async calcular(): Promise<EstadisticasPanel> {
    const [
      aprendices,
      fichasActivas,
      usuariosActivos,
    ] = await Promise.all([
      this.prisma.aprendiz.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          caracterizaciones: {
            select: { estado: true, version: true },
            orderBy: { version: 'desc' },
          },
        },
      }),
      this.prisma.ficha.count({ where: { activo: true } }),
      this.prisma.usuario.count({ where: { deletedAt: null, activo: true } }),
    ]);

    let caracterizacionesCompletas = 0;
    let caracterizacionesEnCurso = 0;
    let caracterizacionesPendienteActualizar = 0;

    let aprendicesSinIniciar = 0;
    let aprendicesConCaracterizacionCompleta = 0;
    let aprendicesConCaracterizacionEnCurso = 0;
    let aprendicesConCaracterizacionPendienteActualizar = 0;

    for (const aprendiz of aprendices) {
      const caracterizaciones = aprendiz.caracterizaciones ?? [];

      for (const c of caracterizaciones) {
        if (c.estado === ESTADO_COMPLETA) caracterizacionesCompletas++;
        else if (c.estado === ESTADO_EN_CURSO) caracterizacionesEnCurso++;
        else if (c.estado === ESTADO_PENDIENTE_ACTUALIZAR) caracterizacionesPendienteActualizar++;
      }

      const latest = caracterizaciones[0];
      if (!latest) {
        aprendicesSinIniciar++;
      } else if (latest.estado === ESTADO_COMPLETA) {
        aprendicesConCaracterizacionCompleta++;
      } else if (latest.estado === ESTADO_EN_CURSO) {
        aprendicesConCaracterizacionEnCurso++;
      } else if (latest.estado === ESTADO_PENDIENTE_ACTUALIZAR) {
        aprendicesConCaracterizacionPendienteActualizar++;
      } else {
        aprendicesSinIniciar++;
      }
    }

    return {
      aprendicesActivos: aprendices.length,
      fichasActivas,
      usuariosActivos,
      caracterizacionesCompletas,
      caracterizacionesEnCurso,
      caracterizacionesPendienteActualizar,
      aprendicesSinIniciar,
      aprendicesConCaracterizacionCompleta,
      aprendicesConCaracterizacionEnCurso,
      aprendicesConCaracterizacionPendienteActualizar,
      generadoEn: new Date().toISOString(),
      cacheTtlSegundos: CACHE_TTL_MS / 1000,
    };
  }
}
