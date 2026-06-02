/**
 * Genera imágenes PNG sintéticas para tests de regresión visual.
 *
 * Uso:  bun scripts/generate-fixtures.mjs
 *
 * Requiere Node/Bun — no usa canvas, escribe PNGs mínimos con data raw.
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const outDir = join(root, "..", "src", "test", "fixtures");
mkdirSync(outDir, { recursive: true });

/**
 * Escribe un archivo PNG mínimo sin compresión real (truecolor RGBA).
 * Esto es suficiente para cargar como File en tests jsdom/browser.
 */
function createMinimalPng(width, height, fillRgba = [0, 255, 0, 255]) {
  // PNG signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  const ihdrChunk = createChunk("IHDR", ihdr);

  // IDAT chunk (uncompressed deflate)
  const rowSize = 1 + width * 4; // filter byte + RGBA per pixel
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    raw[y * rowSize] = 0; // filter: None
    for (let x = 0; x < width; x++) {
      const offset = y * rowSize + 1 + x * 4;
      raw[offset] = fillRgba[0];
      raw[offset + 1] = fillRgba[1];
      raw[offset + 2] = fillRgba[2];
      raw[offset + 3] = fillRgba[3];
    }
  }

  // Wrap in zlib (store block, no compression)
  const zlibData = createStoreZlib(raw);
  const idatChunk = createChunk("IDAT", zlibData);

  // IEND chunk
  const iendChunk = createChunk("IEND", Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function createChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeBuffer = Buffer.from(type, "ascii");
  const crcData = Buffer.concat([typeBuffer, data]);
  const crc = crc32(crcData);
  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(crc >>> 0);
  return Buffer.concat([length, typeBuffer, data, crcBuffer]);
}

function createStoreZlib(data) {
  // zlib header (no compression)
  const header = Buffer.from([0x78, 0x01]);
  // deflate store block
  const len = data.length;
  const block = Buffer.alloc(5);
  block[0] = 0x01; // final block, store
  block[1] = len & 0xff;
  block[2] = (len >> 8) & 0xff;
  block[3] = ~len & 0xff;
  block[4] = (~len >> 8) & 0xff;
  // adler32 checksum
  const adler = adler32(data);
  const adlerBuf = Buffer.alloc(4);
  adlerBuf.writeUInt32BE(adler >>> 0);
  return Buffer.concat([header, block, data, adlerBuf]);
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function adler32(buf) {
  let a = 1,
    b = 0;
  for (let i = 0; i < buf.length; i++) {
    a = (a + buf[i]) % 65521;
    b = (b + a) % 65521;
  }
  return (b << 16) | a;
}

// Generate fixtures
const fixtures = [
  { name: "grid_3x3_green_bg.png", w: 96, h: 96, rgba: [0, 255, 0, 255] },
  { name: "grid_2x4_transparent.png", w: 64, h: 128, rgba: [0, 0, 0, 0] },
  { name: "pixel_art_16x16.png", w: 16, h: 16, rgba: [15, 56, 15, 255] },
  { name: "single_asset.png", w: 32, h: 32, rgba: [255, 255, 255, 255] },
];

for (const { name, w, h, rgba } of fixtures) {
  const png = createMinimalPng(w, h, rgba);
  writeFileSync(join(outDir, name), png);
  console.log(`  ✓ ${name} (${w}×${h})`);
}

console.log(`\n${fixtures.length} fixtures generados en ${outDir}`);
