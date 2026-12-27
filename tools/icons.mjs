// Bespoke Nordic Feriepenger icon (clean % + calendar badge in fjord-spruce & warm paper).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq)) : 0;
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const bg = 0x245348; // Nordic fjord-spruce
  const fg = 0xf5f3ec; // Warm paper
  const gold = 0xd9a84e; // Subtle Nordic amber dot/accent
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;
      // Rounded card outline
      const inFrame = u >= 0.16 && u <= 0.84 && v >= 0.18 && v <= 0.84;
      const border = inFrame && (u <= 0.22 || u >= 0.78 || v <= 0.24 || v >= 0.78);
      // Top calendar rings
      const ringL = Math.abs(u - 0.34) <= 0.032 && v >= 0.11 && v <= 0.24;
      const ringR = Math.abs(u - 0.66) <= 0.032 && v >= 0.11 && v <= 0.24;
      // Crisp "%" glyph inside
      const slash = distSegment(u, v, 0.35, 0.68, 0.65, 0.36) <= 0.034;
      const dot1 = Math.hypot(u - 0.38, v - 0.40) <= 0.056;
      const dot2 = Math.hypot(u - 0.62, v - 0.64) <= 0.056;
      let color = bg;
      if (border || ringL || ringR || slash) color = fg;
      else if (dot1 || dot2) color = gold;
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
