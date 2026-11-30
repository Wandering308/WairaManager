// Generates the PWA icons (a white kanban board on the brand blue) without external dependencies.
// Run with: pnpm icons
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BRAND = [37, 99, 235]; // #2563eb, matches --accent
const WHITE = [255, 255, 255];
const SUPERSAMPLE = 4; // anti-aliasing

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Is point (x, y) inside a rounded rectangle? All values are fractions of the icon size. */
function inRoundedRect(x, y, { left, top, width, height, radius }) {
  if (x < left || x > left + width || y < top || y > top + height) return false;
  const cx = Math.min(Math.max(x, left + radius), left + width - radius);
  const cy = Math.min(Math.max(y, top + radius), top + height - radius);
  return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2;
}

/**
 * @param size pixel size
 * @param options.fullBleed background covers the whole square (maskable / Apple icons)
 * @param options.scale content scale, smaller for maskable icons so it fits the safe zone
 */
function drawIcon(size, { fullBleed, scale }) {
  const background = fullBleed
    ? { left: 0, top: 0, width: 1, height: 1, radius: 0 }
    : { left: 0.04, top: 0.04, width: 0.92, height: 0.92, radius: 0.2 };

  // Three kanban columns of different heights, centred
  const columnWidth = 0.16 * scale;
  const gap = 0.07 * scale;
  const totalWidth = columnWidth * 3 + gap * 2;
  const top = 0.5 - 0.28 * scale;
  const columns = [0.56, 0.38, 0.46].map((height, i) => ({
    left: 0.5 - totalWidth / 2 + i * (columnWidth + gap),
    top,
    width: columnWidth,
    height: height * scale,
    radius: 0.035 * scale,
  }));

  const rgba = Buffer.alloc(size * size * 4);
  const samples = SUPERSAMPLE * SUPERSAMPLE;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let bg = 0;
      let fg = 0;
      for (let sy = 0; sy < SUPERSAMPLE; sy++) {
        for (let sx = 0; sx < SUPERSAMPLE; sx++) {
          const x = (px + (sx + 0.5) / SUPERSAMPLE) / size;
          const y = (py + (sy + 0.5) / SUPERSAMPLE) / size;
          if (!inRoundedRect(x, y, background)) continue;
          bg++;
          if (columns.some((c) => inRoundedRect(x, y, c))) fg++;
        }
      }
      const o = (py * size + px) * 4;
      const fgShare = bg ? fg / bg : 0;
      for (let ch = 0; ch < 3; ch++) rgba[o + ch] = Math.round(BRAND[ch] * (1 - fgShare) + WHITE[ch] * fgShare);
      rgba[o + 3] = Math.round((bg / samples) * 255);
    }
  }
  return encodePng(size, rgba);
}

const outputs = [
  { file: "public/icons/icon-192.png", size: 192, fullBleed: false, scale: 1 },
  { file: "public/icons/icon-512.png", size: 512, fullBleed: false, scale: 1 },
  // Maskable: launchers crop to a circle/squircle, so keep the content inside the 80% safe zone
  { file: "public/icons/maskable-512.png", size: 512, fullBleed: true, scale: 0.75 },
  // Next.js file conventions: favicon and Apple touch icon (iOS ignores transparency)
  { file: "src/app/icon.png", size: 64, fullBleed: false, scale: 1 },
  { file: "src/app/apple-icon.png", size: 180, fullBleed: true, scale: 0.85 },
];

for (const { file, size, ...options } of outputs) {
  const path = join(ROOT, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, drawIcon(size, options));
  console.log(`✓ ${file} (${size}x${size})`);
}
