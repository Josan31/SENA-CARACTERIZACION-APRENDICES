/**
 * Genera los íconos de la app a partir del logo oficial SENA
 * (public/sena-logo-reporte.png, 359x351, figura + texto "SENA").
 *
 * A 16 px el texto "SENA" no se lee, así que se usa SOLO el símbolo
 * (cabeza + barra de brazos + piernas), reensamblado con los píxeles
 * originales del logo (sin redibujar nada), a máxima escala y sin márgenes.
 *
 * Uso: node scripts/generate-favicon.mjs   (sharp ya viene con Next)
 */
import sharp from "sharp";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const SRC = ROOT + "public/sena-logo-reporte.png";
const APP_DIR = ROOT + "src/app/";

// Bandas verticales del logo original (detectadas por cobertura de alfa):
//   y   2..78  -> cabeza
//   y  90..144 -> texto "SENA" (se descarta)
//   y 155..348 -> barra de brazos + piernas
const HEAD_BAND = { top: 2, bottom: 78 };
const FIGURE_BAND = { top: 155, bottom: 348 };
const GAP = 6; // separación cabeza/cuerpo al reensamblar

const transparent = { r: 0, g: 0, b: 0, alpha: 0 };

const SRC_META = await sharp(SRC).metadata();

async function bboxInBand(band) {
  const { data, info } = await sharp(SRC)
    .ensureAlpha()
    .extract({
      left: 0,
      top: band.top,
      width: SRC_META.width,
      height: band.bottom - band.top + 1,
    })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const ch = info.channels;
  let minx = w, maxx = 0, miny = h, maxy = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * ch + 3] > 32) {
        if (x < minx) minx = x;
        if (x > maxx) maxx = x;
        if (y < miny) miny = y;
        if (y > maxy) maxy = y;
      }
    }
  }
  return {
    left: minx,
    top: band.top + miny,
    width: maxx - minx + 1,
    height: maxy - miny + 1,
  };
}

async function buildSymbol() {
  const head = await bboxInBand(HEAD_BAND);
  const figure = await bboxInBand(FIGURE_BAND);
  const width = Math.max(head.width, figure.width);
  const height = head.height + GAP + figure.height;

  const headBuf = await sharp(SRC).extract(head).png().toBuffer();
  const figureBuf = await sharp(SRC).extract(figure).png().toBuffer();

  return sharp({
    create: { width, height, channels: 4, background: transparent },
  })
    .composite([
      { input: headBuf, left: Math.round((width - head.width) / 2), top: 0 },
      {
        input: figureBuf,
        left: Math.round((width - figure.width) / 2),
        top: head.height + GAP,
      },
    ])
    .png()
    .toBuffer();
}

async function toSquare(symbol, size) {
  const margin = Math.max(1, Math.round(size * 0.04));
  const inner = size - margin * 2;
  const resized = await sharp(symbol)
    .resize(inner, inner, { fit: "contain", background: transparent })
    .png()
    .toBuffer();
  return sharp({
    create: { width: size, height: size, channels: 4, background: transparent },
  })
    .composite([{ input: resized, left: margin, top: margin }])
    .png()
    .toBuffer();
}

function icoFromPngs(pngs) {
  const count = pngs.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(count, 4);
  const dir = Buffer.alloc(16 * count);
  let offset = 6 + 16 * count;
  pngs.forEach(({ size, data }, i) => {
    const p = i * 16;
    dir.writeUInt8(size >= 256 ? 0 : size, p + 0); // width
    dir.writeUInt8(size >= 256 ? 0 : size, p + 1); // height
    dir.writeUInt8(0, p + 2); // palette
    dir.writeUInt8(0, p + 3); // reserved
    dir.writeUInt16LE(1, p + 4); // planes
    dir.writeUInt16LE(32, p + 6); // bpp
    dir.writeUInt32LE(data.length, p + 8);
    dir.writeUInt32LE(offset, p + 12);
    offset += data.length;
  });
  return Buffer.concat([header, dir, ...pngs.map((p) => p.data)]);
}

const symbol = await buildSymbol();
writeFileSync(ROOT + "screenshots/_sym-source.png", symbol);

const icoSizes = [16, 32, 48];
const icoPngs = [];
for (const size of icoSizes) {
  icoPngs.push({ size, data: await toSquare(symbol, size) });
}
writeFileSync(APP_DIR + "favicon.ico", icoFromPngs(icoPngs));
writeFileSync(APP_DIR + "icon.png", await toSquare(symbol, 512));
writeFileSync(APP_DIR + "apple-icon.png", await toSquare(symbol, 180));

console.log("ICO sizes:", icoSizes.join(", "));
console.log("Generated: src/app/favicon.ico, src/app/icon.png, src/app/apple-icon.png");
