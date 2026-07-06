import { readFileSync, writeFileSync } from "node:fs";
import { inflateSync, deflateSync } from "node:zlib";
import { resolve } from "node:path";

const SRC = resolve("public/icons/code.png");
const SIZES = [16, 48, 128];

function readPngChunks(buf) {
  const chunks = [];
  let offset = 8; // skip signature
  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString("ascii", offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + length);
    chunks.push({ type, data });
    offset += 12 + length;
  }
  return chunks;
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePng(buf) {
  const chunks = readPngChunks(buf);
  const ihdr = chunks.find((c) => c.type === "IHDR").data;
  const width = ihdr.readUInt32BE(0);
  const height = ihdr.readUInt32BE(4);
  const bitDepth = ihdr[8];
  const colorType = ihdr[9];
  if (bitDepth !== 8 || colorType !== 6) {
    throw new Error(`Unsupported PNG format (bitDepth=${bitDepth}, colorType=${colorType}); expected 8-bit RGBA`);
  }

  const idat = Buffer.concat(chunks.filter((c) => c.type === "IDAT").map((c) => c.data));
  const raw = inflateSync(idat);

  const bpp = 4;
  const stride = width * bpp;
  const pixels = Buffer.alloc(height * stride);

  for (let y = 0; y < height; y++) {
    const filterType = raw[y * (stride + 1)];
    const srcStart = y * (stride + 1) + 1;
    const dstStart = y * stride;
    for (let x = 0; x < stride; x++) {
      const raw_x = raw[srcStart + x];
      const a = x >= bpp ? pixels[dstStart + x - bpp] : 0;
      const b = y > 0 ? pixels[dstStart - stride + x] : 0;
      const c = x >= bpp && y > 0 ? pixels[dstStart - stride + x - bpp] : 0;
      let value;
      switch (filterType) {
        case 0:
          value = raw_x;
          break;
        case 1:
          value = raw_x + a;
          break;
        case 2:
          value = raw_x + b;
          break;
        case 3:
          value = raw_x + Math.floor((a + b) / 2);
          break;
        case 4:
          value = raw_x + paeth(a, b, c);
          break;
        default:
          throw new Error(`Unsupported filter type ${filterType}`);
      }
      pixels[dstStart + x] = value & 0xff;
    }
  }

  return { width, height, pixels };
}

/** Area-average downsampling (box filter) — good quality for shrinking icons. */
function resize(src, targetSize) {
  const { width: sw, height: sh, pixels } = src;
  const out = Buffer.alloc(targetSize * targetSize * 4);
  const scaleX = sw / targetSize;
  const scaleY = sh / targetSize;

  for (let ty = 0; ty < targetSize; ty++) {
    const sy0 = Math.floor(ty * scaleY);
    const sy1 = Math.max(sy0 + 1, Math.floor((ty + 1) * scaleY));
    for (let tx = 0; tx < targetSize; tx++) {
      const sx0 = Math.floor(tx * scaleX);
      const sx1 = Math.max(sx0 + 1, Math.floor((tx + 1) * scaleX));

      let r = 0, g = 0, b = 0, a = 0, count = 0;
      for (let sy = sy0; sy < sy1 && sy < sh; sy++) {
        for (let sx = sx0; sx < sx1 && sx < sw; sx++) {
          const idx = (sy * sw + sx) * 4;
          r += pixels[idx];
          g += pixels[idx + 1];
          b += pixels[idx + 2];
          a += pixels[idx + 3];
          count++;
        }
      }
      const outIdx = (ty * targetSize + tx) * 4;
      out[outIdx] = Math.round(r / count);
      out[outIdx + 1] = Math.round(g / count);
      out[outIdx + 2] = Math.round(b / count);
      out[outIdx + 3] = Math.round(a / count);
    }
  }
  return out;
}

function crc32(buf) {
  const table = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(tag, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const tagBuf = Buffer.from(tag);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([tagBuf, data])));
  return Buffer.concat([len, tagBuf, data, crcBuf]);
}

function encodePng(size, pixelsRgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0; // filter: None
    pixelsRgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = deflateSync(raw, { level: 9 });

  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

const srcBuf = readFileSync(SRC);
const decoded = decodePng(srcBuf);
console.log(`decoded ${SRC}: ${decoded.width}x${decoded.height}`);

for (const size of SIZES) {
  const resized = resize(decoded, size);
  const png = encodePng(size, resized);
  const outPath = resolve(`public/icons/icon${size}.png`);
  writeFileSync(outPath, png);
  console.log(`wrote ${outPath} (${png.length} bytes)`);
}
