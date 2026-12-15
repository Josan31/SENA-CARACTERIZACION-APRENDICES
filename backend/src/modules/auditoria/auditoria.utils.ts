import type { Prisma } from '@prisma/client';
import { isDeepStrictEqual } from 'node:util';
import {
  NIVELES_CAMPO,
  obtenerNivelCampo,
} from './auditoria.constants.js';

const CAMPOS_IGNORADOS_DIFF = new Set(['updatedAt', 'updated_at']);

export const MARCA_SECRETO = '[REDACTADO]';
export const MARCA_SENSIBLE = '[ENMASCARADO]';
export const MARCA_PERSONAL = '[PERSONAL]';

export function normalizarJson(
  valor: unknown,
): Prisma.InputJsonValue | undefined {
  if (valor === undefined || valor === null) return undefined;

  const serializado = JSON.stringify(valor, (_clave, value) =>
    typeof value === 'bigint' ? value.toString() : value,
  );

  if (serializado === undefined) return undefined;
  return JSON.parse(serializado) as Prisma.InputJsonValue;
}

export function calcularCamposModificados(
  anteriores?: unknown,
  nuevos?: unknown,
): string[] {
  if (!anteriores || !nuevos) return [];
  if (
    typeof anteriores !== 'object' ||
    typeof nuevos !== 'object' ||
    Array.isArray(anteriores) ||
    Array.isArray(nuevos)
  ) {
    return [];
  }

  const claves = new Set([
    ...Object.keys(anteriores as Record<string, unknown>),
    ...Object.keys(nuevos as Record<string, unknown>),
  ]);

  return [...claves]
    .filter((clave) => !CAMPOS_IGNORADOS_DIFF.has(clave))
    .filter(
      (clave) =>
        !isDeepStrictEqual(
          (anteriores as Record<string, unknown>)[clave],
          (nuevos as Record<string, unknown>)[clave],
        ),
    )
    .sort();
}

/**
 * Función central de enmascarado. Debe ser la única utilizada por
 * GET /historial, GET /historial/:id, la línea de tiempo y la exportación.
 */
export function enmascararHistorial(
  entidad: string,
  datos: unknown,
  rol?: string | null,
): unknown {
  return enmascararDatos(entidad, datos, rol === 'admin');
}

function enmascararDatos(
  entidad: string,
  datos: unknown,
  esAdmin: boolean,
): unknown {
  if (Array.isArray(datos)) {
    return datos.map((item) => enmascararDatos(entidad, item, esAdmin));
  }

  if (!datos || typeof datos !== 'object') return datos;

  const salida: Record<string, unknown> = {};
  for (const [campo, valor] of Object.entries(datos as Record<string, unknown>)) {
    salida[campo] = enmascararCampo(entidad, campo, valor, esAdmin);
  }
  return salida;
}

function enmascararCampo(
  entidad: string,
  campo: string,
  valor: unknown,
  esAdmin: boolean,
): unknown {
  const nivel = obtenerNivelCampo(entidad, campo);

  if (nivel === NIVELES_CAMPO.SECRETO) return MARCA_SECRETO;
  if (esAdmin) return valor;
  if (nivel === NIVELES_CAMPO.SENSIBLE) return MARCA_SENSIBLE;
  if (nivel === NIVELES_CAMPO.PERSONAL) {
    if (Array.isArray(valor)) {
      return valor.map((item) => enmascararPersonal(campo, item));
    }
    return enmascararPersonal(campo, valor);
  }

  return valor;
}

function enmascararPersonal(campo: string, valor: unknown): unknown {
  if (valor === null || valor === undefined) return valor;

  if (campo.toLowerCase().includes('correo')) {
    return enmascararCorreo(valor);
  }

  if (
    campo === 'numeroDocumento' ||
    campo === 'usuario'
  ) {
    return enmascararDocumento(valor);
  }

  if (campo.toLowerCase().includes('telefono')) {
    return enmascararTelefono(valor);
  }

  if (campo === 'direccion') {
    return enmascararDireccion(valor);
  }

  if (campo === 'fechaNacimiento') {
    return enmascararFecha(valor);
  }

  if (campo === 'contactoEmergenciaNombre') {
    return enmascararNombreCorto(valor);
  }

  if (campo === 'barrioId') {
    return enmascararIdentificador(valor);
  }

  return MARCA_PERSONAL;
}

function enmascararCorreo(valor: unknown): string {
  const correo = String(valor).trim();
  const [local, dominio] = correo.split('@');
  if (!local || !dominio) return MARCA_PERSONAL;
  return `${local.slice(0, 1)}***@${dominio}`;
}

function enmascararDocumento(valor: unknown): string {
  const texto = String(valor).trim();
  if (texto.length <= 4) return MARCA_PERSONAL;
  return `${texto.slice(0, 2)}${'*'.repeat(Math.max(4, texto.length - 4))}${texto.slice(-2)}`;
}

function enmascararTelefono(valor: unknown): string {
  const texto = String(valor).trim();
  if (texto.length <= 5) return MARCA_PERSONAL;
  return `${texto.slice(0, 2)}${'*'.repeat(Math.max(4, texto.length - 5))}${texto.slice(-3)}`;
}

function enmascararDireccion(valor: unknown): string {
  const texto = String(valor).trim();
  if (!texto) return texto;

  const conDigitosOcultos = texto.replace(/\d/g, '*');
  if (conDigitosOcultos !== texto) return conDigitosOcultos;

  return texto.length > 4
    ? `${texto.slice(0, 3)}***`
    : MARCA_PERSONAL;
}

function enmascararFecha(valor: unknown): string {
  const texto = String(valor);
  const anio = texto.match(/\d{4}/)?.[0];
  return anio ? `${anio}-**-**` : MARCA_PERSONAL;
}

function enmascararNombreCorto(valor: unknown): string {
  const texto = String(valor).trim();
  return texto ? `${texto.slice(0, 1)}***` : texto;
}

function enmascararIdentificador(valor: unknown): string {
  const texto = String(valor).trim();
  if (texto.length <= 8) return MARCA_PERSONAL;
  return `${texto.slice(0, 4)}…${texto.slice(-4)}`;
}
