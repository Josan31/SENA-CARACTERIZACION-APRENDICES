import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';
import { PRISMA_TRANSACTION_OPTIONS } from '../../database/prisma.constants.js';
import type { JwtPayload } from '../../common/strategies/jwt.strategy.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';
import {
  ACCIONES_AUDITORIA,
  ENTIDADES_AUDITORIA,
} from '../auditoria/auditoria.constants.js';
import { ImportarRegionalCentroDto } from './dto/importar-regional-centro.dto.js';
import {
  CSV_PLANTILLA,
  MAX_CSV_BYTES,
  MAX_CSV_FILAS,
} from './regional-centro.constants.js';

export { CSV_PLANTILLA, MAX_CSV_BYTES, MAX_CSV_FILAS };

export interface ErrorLineaCsv {
  linea: number;
  regional?: string;
  centro?: string;
  motivo: string;
}

export interface FilaRegionalCentroCsv {
  linea: number;
  regional: string;
  centro: string;
}

export interface ResultadoImportacionRegionalCentro {
  ok: boolean;
  dryRun: boolean;
  totalLineas: number;
  regionalesACrear: string[];
  regionalesExistentes: string[];
  centrosACrear: { regional: string; centro: string }[];
  centrosExistentes: { regional: string; centro: string }[];
  errores: ErrorLineaCsv[];
}

interface RegistroCsv {
  linea: number;
  campos: string[];
}

function parseCsvRegistros(input: string): { registros: RegistroCsv[]; errores: ErrorLineaCsv[] } {
  const registros: RegistroCsv[] = [];
  const errores: ErrorLineaCsv[] = [];
  let campo = '';
  let campos: string[] = [];
  let enComillas = false;
  let lineaRegistro = 1;
  let lineaActual = 1;
  let i = input.charCodeAt(0) === 0xfeff ? 1 : 0;

  const pushRegistro = () => {
    campos.push(campo);
    registros.push({ linea: lineaRegistro, campos });
    campos = [];
    campo = '';
  };

  for (; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (enComillas) {
      if (ch === '"' && next === '"') {
        campo += '"';
        i++;
      } else if (ch === '"') {
        enComillas = false;
      } else {
        campo += ch;
        if (ch === '\n') lineaActual++;
      }
      continue;
    }

    if (ch === '"' && campo === '') {
      enComillas = true;
    } else if (ch === ',') {
      campos.push(campo);
      campo = '';
    } else if (ch === '\n') {
      pushRegistro();
      lineaActual++;
      lineaRegistro = lineaActual;
    } else if (ch === '\r') {
      pushRegistro();
      if (next === '\n') i++;
      lineaActual++;
      lineaRegistro = lineaActual;
    } else {
      campo += ch;
    }
  }

  if (enComillas) errores.push({ linea: lineaRegistro, motivo: 'Comillas sin cerrar.' });
  if (campo !== '' || campos.length > 0) pushRegistro();

  return { registros, errores };
}

export function parsearCsvRegionalCentro(csv: string): { filas: FilaRegionalCentroCsv[]; errores: ErrorLineaCsv[] } {
  const { registros, errores } = parseCsvRegistros(csv);
  const filas: FilaRegionalCentroCsv[] = [];

  if (registros.length === 0) {
    return { filas, errores: [...errores, { linea: 1, motivo: `El CSV está vacío. Usa el encabezado ${CSV_PLANTILLA}.` }] };
  }

  const header = registros[0].campos.map((c) => c.trim().toLowerCase());
  if (header.length !== 2 || header[0] !== 'regional' || header[1] !== 'centro') {
    errores.push({ linea: registros[0].linea, motivo: `Encabezado inválido. Usa exactamente: ${CSV_PLANTILLA}.` });
    return { filas, errores };
  }

  const datos = registros
    .slice(1)
    .filter((r) => !(r.campos.length === 1 && r.campos[0].trim() === ''));

  if (datos.length > MAX_CSV_FILAS) {
    errores.push({ linea: registros[1]?.linea ?? 1, motivo: `Máximo ${MAX_CSV_FILAS} líneas por importación.` });
  }

  for (const registro of datos.slice(0, MAX_CSV_FILAS)) {
    const regional = (registro.campos[0] ?? '').trim();
    const centro = (registro.campos[1] ?? '').trim();
    if (regional === '') {
      errores.push({ linea: registro.linea, regional, centro, motivo: 'Regional es obligatoria.' });
      continue;
    }
    if (centro === '') {
      errores.push({ linea: registro.linea, regional, centro, motivo: 'Centro es obligatorio.' });
      continue;
    }
    if (regional.length > 150 || centro.length > 150) {
      errores.push({ linea: registro.linea, regional, centro, motivo: 'Regional y Centro no pueden superar 150 caracteres.' });
      continue;
    }
    if (registro.campos.length > 2) {
      errores.push({ linea: registro.linea, regional, centro, motivo: 'Demasiadas columnas; usa regional,centro.' });
      continue;
    }
    filas.push({ linea: registro.linea, regional, centro });
  }

  return { filas, errores };
}

@Injectable()
export class RegionalCentroService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async listarRegionales() {
    return this.prisma.regional.findMany({
      where: { activo: true },
      select: { id: true, nombre: true },
      orderBy: { nombre: 'asc' },
    });
  }

  async listarCentros(regionalId?: string) {
    return this.prisma.centroFormacion.findMany({
      where: { activo: true, ...(regionalId ? { regionalId } : {}) },
      select: { id: true, nombre: true, regionalId: true },
      orderBy: { nombre: 'asc' },
    });
  }

  async importarCsv(
    dto: ImportarRegionalCentroDto,
    currentUser?: JwtPayload,
  ): Promise<ResultadoImportacionRegionalCentro> {
    const csv = String(dto.csv ?? '');
    const dryRun = dto.dryRun === true;

    if (Buffer.byteLength(csv, 'utf8') > MAX_CSV_BYTES) {
      throw new BadRequestException(`El CSV no puede superar ${Math.floor(MAX_CSV_BYTES / 1024)} KB.`);
    }

    const { filas, errores } = parsearCsvRegionalCentro(csv);
    const erroresExtra: ErrorLineaCsv[] = [];

    const regionalesRepetidas = new Map<string, number>();
    const centrosRepetidos = new Map<string, number>();
    for (const fila of filas) {
      if (regionalesRepetidas.has(fila.regional)) {
        // Una Regional puede repetirse para listar varios Centros; no es error.
      } else {
        regionalesRepetidas.set(fila.regional, fila.linea);
      }
      const clave = `${fila.regional}\0${fila.centro}`;
      if (centrosRepetidos.has(clave)) {
        erroresExtra.push({
          linea: fila.linea,
          regional: fila.regional,
          centro: fila.centro,
          motivo: `Duplicado en el CSV; primera aparición en la línea ${centrosRepetidos.get(clave)}.`,
        });
      } else {
        centrosRepetidos.set(clave, fila.linea);
      }
    }

    const regionalesDb = await this.prisma.regional.findMany();
    const centrosDb = await this.prisma.centroFormacion.findMany();
    const regionalesPorNombre = new Map(regionalesDb.map((r) => [r.nombre, r]));
    const centrosPorClave = new Set(centrosDb.map((c) => `${c.regionalId}\0${c.nombre}`));

    const nombresRegionalCsv = new Set(filas.map((f) => f.regional));
    const regionalesACrear = [...nombresRegionalCsv].filter((nombre) => !regionalesPorNombre.has(nombre)).sort();
    const regionalesExistentes = [...nombresRegionalCsv].filter((nombre) => regionalesPorNombre.has(nombre)).sort();

    const centrosACrear: { regional: string; centro: string }[] = [];
    const centrosExistentes: { regional: string; centro: string }[] = [];

    for (const fila of filas) {
      const regionalDb = regionalesPorNombre.get(fila.regional);
      const existe = regionalDb ? centrosPorClave.has(`${regionalDb.id}\0${fila.centro}`) : false;
      if (existe) centrosExistentes.push({ regional: fila.regional, centro: fila.centro });
      else centrosACrear.push({ regional: fila.regional, centro: fila.centro });
    }

    const todosErrores = [...errores, ...erroresExtra].sort((a, b) => a.linea - b.linea);
    const resultadoBase = {
      dryRun,
      totalLineas: filas.length,
      regionalesACrear,
      regionalesExistentes,
      centrosACrear,
      centrosExistentes,
      errores: todosErrores,
    };

    if (todosErrores.length > 0) return { ok: false, ...resultadoBase };
    if (dryRun) return { ok: true, ...resultadoBase };

    await this.prisma.$transaction(async (tx) => {
      const regionalIds = new Map<string, string>();
      for (const [nombre, regional] of regionalesPorNombre) regionalIds.set(nombre, regional.id);

      for (const nombre of regionalesACrear) {
        const creada = await tx.regional.create({ data: { nombre } });
        regionalIds.set(nombre, creada.id);
      }

      let centrosCreados = 0;
      let centrosExistentesCount = 0;
      for (const fila of filas) {
        const regionalId = regionalIds.get(fila.regional);
        if (!regionalId) throw new BadRequestException('No se pudo resolver la Regional.');
        const clave = `${regionalId}\0${fila.centro}`;
        if (centrosPorClave.has(clave)) {
          centrosExistentesCount++;
          continue;
        }
        await tx.centroFormacion.create({ data: { nombre: fila.centro, regionalId } });
        centrosPorClave.add(clave);
        centrosCreados++;
      }

      await this.auditoria.registrar(tx, {
        entidad: ENTIDADES_AUDITORIA.REGIONAL_CENTRO,
        entidadId: randomUUID(),
        accion: ACCIONES_AUDITORIA.CREAR,
        datosAnteriores: null,
        datosNuevos: {
          totalLineas: filas.length,
          regionalesCreadas: regionalesACrear.length,
          regionalesExistentes: regionalesExistentes.length,
          centrosCreados,
          centrosExistentes: centrosExistentesCount,
          errores: 0,
          origen: 'CSV',
        },
        camposModificados: ['regionales', 'centros_formacion'],
        motivo: `${currentUser?.nombre ?? 'Administrador'} importó Regional/Centro por CSV`,
      });
    }, PRISMA_TRANSACTION_OPTIONS);

    return { ok: true, ...resultadoBase, errores: [] };
  }
}

export async function validarRegionalCentro(
  db: Pick<Prisma.TransactionClient, 'regional' | 'centroFormacion'>,
  regionalId?: string | null,
  centroId?: string | null,
): Promise<void> {
  const regional = regionalId?.trim() || null;
  const centro = centroId?.trim() || null;

  if (!regional && centro) throw new BadRequestException('Elige una Regional antes de elegir un Centro.');
  if (!regional && !centro) return;

  const regionalDb = await db.regional.findUnique({ where: { id: regional! } });
  if (!regionalDb) throw new BadRequestException('La Regional seleccionada no existe.');
  if (!centro) return;

  const centroDb = await db.centroFormacion.findUnique({ where: { id: centro } });
  if (!centroDb) throw new BadRequestException('El Centro seleccionado no existe.');
  if (centroDb.regionalId !== regional) {
    throw new BadRequestException('El Centro elegido no pertenece a la Regional seleccionada.');
  }
}
