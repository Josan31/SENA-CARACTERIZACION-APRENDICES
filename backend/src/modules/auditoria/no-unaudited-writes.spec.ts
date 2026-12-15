import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ESCRITURAS = /(?:this\.prisma|\btx|\bdelegado)\.[a-zA-Z0-9_]+\.(create|createMany|update|updateMany|upsert|delete|deleteMany)\s*\(|(?:this\.prisma|\btx)\.\$executeRaw\s*`|(?:this\.prisma|\btx|\bdelegado)\.(create|createMany|update|updateMany|upsert|delete|deleteMany)\s*\(/;
const SERVICIOS_AUDITADOS = [
  '/modules/auditoria/',
  '/modules/historial/',
  '/modules/aprendices/',
  '/modules/auth/',
  '/modules/caracterizaciones/',
  '/modules/catalogos/',
  '/modules/formularios/',
  '/modules/fichas/',
  '/modules/usuarios/',
  '/modules/regional-centro/',
  '/database/',
  '.spec.ts',
];

function archivosTs(dir: string): string[] {
  return readdirSync(dir).flatMap((entrada) => {
    const ruta = join(dir, entrada);
    if (statSync(ruta).isDirectory()) return archivosTs(ruta);
    if (!ruta.endsWith('.ts')) return [];
    return [ruta];
  });
}

describe('auditoría de escrituras', () => {
  it('no permite escrituras directas fuera de servicios auditados', () => {
    const root = resolve(__dirname, '../..');
    const hallazgos = archivosTs(root)
      .filter((ruta) => !SERVICIOS_AUDITADOS.some((parte) => ruta.replace(/\\/g, '/').includes(parte)))
      .filter((ruta) => ESCRITURAS.test(readFileSync(ruta, 'utf8')));

    expect(hallazgos).toEqual([]);
  });
});
