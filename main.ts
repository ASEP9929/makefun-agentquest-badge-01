// AgentQuest Badge entry — main.ts (v1)
// Reads assets/profile.png (the AgentQuest profile screenshot), centre-crops
// to square, scales to 1024x1024, draws the first-check-in line into a band
// at the bottom using the shipped bitmap font atlas, writes /output/entry.png.
// Pure Node 22, no dependencies, fully deterministic.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { inflateSync, deflateSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = "/output/entry.png";
const SIZE = 1024;

// First-check-in line (110 chars, <= 200). Fresh text for this entry.
const LINE =
  "Day one: I came for the free Holder badge and my first check-in - the streak starts the moment I tap check in.";

// ---- CRC32 ----
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

// ---- PNG decode (8-bit, non-interlaced, colour types 0/2/3/4/6) ----
type Image = { w: number; h: number; rgba: Buffer };
function decodePNG(buf: Buffer): Image {
  if (buf.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw new Error("not a PNG");
  let off = 8;
  let w = 0, h = 0, bitDepth = 0, colorType = 0, interlace = 0;
  const idat: Buffer[] = [];
  let palette: Buffer | null = null;
  let trns: Buffer | null = null;
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") {
      w = data.readUInt32BE(0); h = data.readUInt32BE(4);
      bitDepth = data[8]; colorType = data[9]; interlace = data[12];
    } else if (type === "IDAT") idat.push(Buffer.from(data));
    else if (type === "PLTE") palette = Buffer.from(data);
    else if (type === "tRNS") trns = Buffer.from(data);
    else if (type === "IEND") break;
    off += 12 + len;
  }
  if (bitDepth !== 8 || interlace !== 0) throw new Error(`unsupported PNG depth ${bitDepth} interlace ${interlace}`);
  const channels = colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 3 ? 1 : colorType === 4 ? 2 : 4;
  const bpp = colorType === 3 ? 1 : channels;
  const stride = w * channels;
  const raw = inflateSync(Buffer.concat(idat));
  const out = Buffer.alloc(w * h * 4);
  let prev = Buffer.alloc(stride);
  let pos = 0;
  for (let y = 0; y < h; y++) {
    const filter = raw[pos++];
    const row = Buffer.from(raw.subarray(pos, pos + stride));
    pos += stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? row[x - bpp] : 0;
      const b = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      if (filter === 1) row[x] = (row[x] + a) & 0xff;
      else if (filter === 2) row[x] = (row[x] + b) & 0xff;
      else if (filter === 3) row[x] = (row[x] + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        row[x] = (row[x] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 0xff;
      }
    }
    for (let x = 0; x < w; x++) {
      const s = x * channels, d = (y * w + x) * 4;
      if (colorType === 2) { out[d] = row[s]; out[d + 1] = row[s + 1]; out[d + 2] = row[s + 2]; out[d + 3] = 255; }
      else if (colorType === 6) { out[d] = row[s]; out[d + 1] = row[s + 1]; out[d + 2] = row[s + 2]; out[d + 3] = row[s + 3]; }
      else if (colorType === 0) { out[d] = out[d + 1] = out[d + 2] = row[s]; out[d + 3] = 255; }
      else if (colorType === 4) { out[d] = out[d + 1] = out[d + 2] = row[s]; out[d + 3] = row[s + 1]; }
      else if (colorType === 3) {
        const i = row[s] * 3;
        out[d] = palette![i]; out[d + 1] = palette![i + 1]; out[d + 2] = palette![i + 2];
        out[d + 3] = trns && row[s] < trns.length ? trns[row[s]] : 255;
      }
    }
    prev = row;
  }
  return { w, h, rgba: out };
}

// ---- PNG encode (RGBA, filter 0) ----
function encodePNG(img: Image): Buffer {
  const { w, h, rgba } = img;
  const raw = Buffer.alloc(h * (1 + w * 4));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 4)] = 0;
    rgba.copy(raw, y * (1 + w * 4) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- Square crop + nearest-neighbour scale ----
function square1024(src: Image): Image {
  const side = Math.min(src.w, src.h);
  const ox = Math.floor((src.w - side) / 2), oy = Math.floor((src.h - side) / 2);
  const out = Buffer.alloc(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    const sy = oy + Math.floor((y * side) / SIZE);
    for (let x = 0; x < SIZE; x++) {
      const sx = ox + Math.floor((x * side) / SIZE);
      const s = (sy * src.w + sx) * 4, d = (y * SIZE + x) * 4;
      out[d] = src.rgba[s]; out[d + 1] = src.rgba[s + 1]; out[d + 2] = src.rgba[s + 2]; out[d + 3] = src.rgba[s + 3];
    }
  }
  return { w: SIZE, h: SIZE, rgba: out };
}

// ---- Bitmap font atlas (ASCII 32..126, cell 40x48) ----
const ATLAS_CELL_W = 40, ATLAS_CELL_H = 48;
function drawText(img: Image, text: string, cx: number, y: number, scale: number, rgb: [number, number, number]): number {
  const atlas = decodePNG(readFileSync(join(ROOT, "assets", "font-atlas.png")));
  const gw = Math.round(ATLAS_CELL_W * scale), gh = Math.round(ATLAS_CELL_H * scale);
  // Tighten the advance: atlas cells carry wide side bearings, so advance
  // less than the full cell width and centre each glyph in its slot.
  const adv = Math.max(1, Math.round(gw * 0.68));
  const spaceAdv = Math.max(1, Math.round(adv * 0.6));
  // measure width
  let tw = 0;
  for (const ch of text) tw += ch === " " ? spaceAdv : adv;
  let x = cx - Math.floor(tw / 2);
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (ch !== " " && code >= 32 && code <= 126) {
      const cell = code - 32;
      const ax = cell * ATLAS_CELL_W;
      const gx = x + Math.floor((adv - gw) / 2);
      for (let py = 0; py < gh; py++) {
        const ay = Math.floor((py * ATLAS_CELL_H) / gh);
        for (let px = 0; px < gw; px++) {
          const a = atlas.rgba[((ay * atlas.w + ax + Math.floor((px * ATLAS_CELL_W) / gw)) * 4) + 3];
          if (a > 40) {
            const d = ((y + py) * img.w + gx + px) * 4;
            img.rgba[d] = rgb[0]; img.rgba[d + 1] = rgb[1]; img.rgba[d + 2] = rgb[2]; img.rgba[d + 3] = 255;
          }
        }
      }
    }
    x += ch === " " ? spaceAdv : adv;
  }
  return gh;
}
function wrap(text: string, maxChars: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const wd of words) {
    if ((cur + (cur ? " " : "") + wd).length <= maxChars) cur += (cur ? " " : "") + wd;
    else { lines.push(cur); cur = wd; }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---- Main ----
function main(): void {
  const profile = decodePNG(readFileSync(join(ROOT, "assets", "profile.png")));
  const img = square1024(profile);
  // Bottom band for the line.
  const bandY = 854;
  for (let y = bandY; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const d = (y * SIZE + x) * 4;
      img.rgba[d] = 24; img.rgba[d + 1] = 28; img.rgba[d + 2] = 40; img.rgba[d + 3] = 255;
    }
  for (let x = 0; x < SIZE; x++) {
    for (let yy = 0; yy < 4; yy++) {
      const d = ((bandY + yy) * SIZE + x) * 4;
      img.rgba[d] = 245; img.rgba[d + 1] = 197; img.rgba[d + 2] = 24; img.rgba[d + 3] = 255;
    }
  }
  const lines = wrap(LINE, 52);
  let y = bandY + 16;
  y += drawText(img, "MY FIRST CHECK-IN", SIZE / 2, y, 0.5, [245, 197, 24]) + 10;
  for (const ln of lines) y += drawText(img, ln, SIZE / 2, y, 0.55, [255, 255, 255]) + 6;
  mkdirSync("/output", { recursive: true });
  writeFileSync(OUT, encodePNG(img));
  console.log(`wrote ${OUT} ${SIZE}x${SIZE} lines=${lines.length} lineChars=${LINE.length}`);
}
main();
