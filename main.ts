import * as zlib from 'zlib';
import * as fs from 'fs';

// ---------------------------------------------------------------
// Wordless Standoff: Robot Vacuum vs. One Stubborn Sock
// Procedural 1024x1024 opaque PNG generator. Node 22, no deps.
// ---------------------------------------------------------------

const W = 1024;
const H = 1024;
const IMG = new Uint8ClampedArray(W * H * 4); // RGBA, all alpha forced to 255

function pset(x, y, r, g, b, a = 255) {
  const xi = x | 0;
  const yi = y | 0;
  if (xi < 0 || xi >= W || yi < 0 || yi >= H) return;
  const i = (yi * W + xi) << 2;
  IMG[i] = r;
  IMG[i + 1] = g;
  IMG[i + 2] = b;
  IMG[i + 3] = a;
}

function hline(y, x0, x1, r, g, b) {
  const yi = y | 0;
  if (yi < 0 || yi >= H) return;
  let a = x0 | 0;
  let z = x1 | 0;
  if (a < 0) a = 0;
  if (z >= W) z = W - 1;
  if (a > z) return;
  const base = (yi * W + a) << 2;
  for (let x = a; x <= z; x++) {
    const i = base + (x - a) * 4;
    IMG[i] = r;
    IMG[i + 1] = g;
    IMG[i + 2] = b;
    IMG[i + 3] = 255;
  }
}

function fillRect(x, y, w, h, r, g, b) {
  for (let yy = y; yy < y + h; yy++) hline(yy, x, x + w - 1, r, g, b);
}

function blendPixel(x, y, r, g, b, a) {
  const xi = x | 0;
  const yi = y | 0;
  if (xi < 0 || xi >= W || yi < 0 || yi >= H) return;
  const i = (yi * W + xi) << 2;
  const t = a / 255;
  IMG[i] = (IMG[i] + (r - IMG[i]) * t) | 0;
  IMG[i + 1] = (IMG[i + 1] + (g - IMG[i + 1]) * t) | 0;
  IMG[i + 2] = (IMG[i + 2] + (b - IMG[i + 2]) * t) | 0;
  // destination alpha stays 255 -> every pixel remains fully opaque
}

function blendSpan(y, x0, x1, r, g, b, a) {
  const yi = y | 0;
  if (yi < 0 || yi >= H) return;
  let a0 = x0 | 0;
  let a1 = x1 | 0;
  if (a0 < 0) a0 = 0;
  if (a1 >= W) a1 = W - 1;
  if (a0 > a1) return;
  const t = a / 255;
  const base = (yi * W + a0) << 2;
  for (let x = a0; x <= a1; x++) {
    const i = base + (x - a0) * 4;
    IMG[i] = (IMG[i] + (r - IMG[i]) * t) | 0;
    IMG[i + 1] = (IMG[i + 1] + (g - IMG[i + 1]) * t) | 0;
    IMG[i + 2] = (IMG[i + 2] + (b - IMG[i + 2]) * t) | 0;
  }
}

function line(x0, y0, x1, y1, r, g, b, thick) {
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  x1 = Math.round(x1);
  y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0 | 0;
  let y = y0 | 0;
  const half = (thick || 1) / 2;
  while (true) {
    for (let oy = -half; oy <= half; oy++) {
      for (let ox = -half; ox <= half; ox++) {
        pset(x + ox, y + oy, r, g, b);
      }
    }
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
}

function fillCircle(cx, cy, rad, r, g, b) {
  const r2 = rad * rad;
  for (let dy = -rad; dy <= rad; dy++) {
    const dx = Math.sqrt(r2 - dy * dy) | 0;
    const y = cy + dy;
    if (y < 0 || y >= H) continue;
    let x0 = cx - dx;
    let x1 = cx + dx;
    if (x0 < 0) x0 = 0;
    if (x1 >= W) x1 = W - 1;
    hline(y, x0, x1, r, g, b);
  }
}

function fillEllipse(cx, cy, rx, ry, r, g, b) {
  const rx2 = rx * rx;
  const ry2 = ry * ry;
  for (let dy = -ry; dy <= ry; dy++) {
    const dx = Math.sqrt(rx2 * (1 - (dy * dy) / ry2)) | 0;
    const y = cy + dy;
    if (y < 0 || y >= H) continue;
    let x0 = cx - dx;
    let x1 = cx + dx;
    if (x0 < 0) x0 = 0;
    if (x1 >= W) x1 = W - 1;
    hline(y, x0, x1, r, g, b);
  }
}

function blendEllipse(cx, cy, rx, ry, r, g, b, a) {
  const rx2 = rx * rx;
  const ry2 = ry * ry;
  for (let dy = -ry; dy <= ry; dy++) {
    const dx = Math.sqrt(rx2 * (1 - (dy * dy) / ry2)) | 0;
    const y = cy + dy;
    if (y < 0 || y >= H) continue;
    blendSpan(y, cx - dx, cx + dx, r, g, b, a);
  }
}

function fillEllipseBand(cx, cy, rx, ry, y0, y1, r, g, b) {
  const rx2 = rx * rx;
  const ry2 = ry * ry;
  const top = Math.max(cy - ry, y0 | 0);
  const bottom = Math.min(cy + ry, y1 | 0);
  for (let y = top; y <= bottom; y++) {
    const dy = y - cy;
    const dx = Math.sqrt(rx2 * (1 - (dy * dy) / ry2)) | 0;
    hline(y, cx - dx, cx + dx, r, g, b);
  }
}

function arc(cx, cy, rx, ry, a0, a1, r, g, b, thick) {
  const step = 1 / Math.max(rx, ry);
  let a = a0;
  while (a < a1) {
    const x = cx + Math.cos(a) * rx;
    const y = cy + Math.sin(a) * ry;
    const nx = cx + Math.cos(a + step) * rx;
    const ny = cy + Math.sin(a + step) * ry;
    line(x, y, nx, ny, r, g, b, thick);
    a += step;
  }
  line(cx + Math.cos(a1) * rx, cy + Math.sin(a1) * ry, cx + Math.cos(a0) * rx, cy + Math.sin(a0) * ry, r, g, b, thick);
}

function spanFromEdges(edges, y) {
  const xs = [];
  for (const e of edges) {
    if (y >= e.y0 && y < e.y1) xs.push(e.x + e.dx * (y - e.y0));
  }
  xs.sort((a, b) => a - b);
  return xs;
}

function fillPoly(pts, r, g, b) {
  const n = pts.length;
  const edges = [];
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < n; i++) {
    let x0 = pts[i][0];
    let y0 = pts[i][1];
    let x1 = pts[(i + 1) % n][0];
    let y1 = pts[(i + 1) % n][1];
    if (y0 === y1) continue;
    if (y0 > y1) {
      const t = x0; x0 = x1; x1 = t;
      const t2 = y0; y0 = y1; y1 = t2;
    }
    edges.push({ y0: y0, y1: y1, x: x0, dx: (x1 - x0) / (y1 - y0) });
    if (y0 < minY) minY = y0;
    if (y1 > maxY) maxY = y1;
  }
  for (let y = minY; y <= maxY; y++) {
    const xs = spanFromEdges(edges, y);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      let x0 = Math.ceil(xs[k]);
      let x1 = Math.floor(xs[k + 1] - 1e-6);
      if (x0 > x1) continue;
      hline(y, x0, x1, r, g, b);
    }
  }
}

function blendPoly(pts, r, g, b, a) {
  const n = pts.length;
  const edges = [];
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < n; i++) {
    let x0 = pts[i][0];
    let y0 = pts[i][1];
    let x1 = pts[(i + 1) % n][0];
    let y1 = pts[(i + 1) % n][1];
    if (y0 === y1) continue;
    if (y0 > y1) {
      const t = x0; x0 = x1; x1 = t;
      const t2 = y0; y0 = y1; y1 = t2;
    }
    edges.push({ y0: y0, y1: y1, x: x0, dx: (x1 - x0) / (y1 - y0) });
    if (y0 < minY) minY = y0;
    if (y1 > maxY) maxY = y1;
  }
  for (let y = minY; y <= maxY; y++) {
    const xs = spanFromEdges(edges, y);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      let x0 = Math.ceil(xs[k]);
      let x1 = Math.floor(xs[k + 1] - 1e-6);
      if (x0 > x1) continue;
      blendSpan(y, x0, x1, r, g, b, a);
    }
  }
}

// ---------------------------------------------------------------
// Scene
// ---------------------------------------------------------------

// 1. Warm living-room wall gradient (cream -> warm beige)
for (let y = 0; y < 500; y++) {
  const t = y / 500;
  hline(
    y,
    0,
    W - 1,
    248 + (224 - 248) * t,
    240 + (194 - 240) * t,
    206 + (138 - 206) * t
  );
}
hline(500, 0, W - 1, 172, 132, 84); // horizon
fillRect(0, 501, W, H - 501, 212, 180, 122); // floor

// 2. Rug = duel arena (rounded terracotta rect with centre line)
fillRect(80, 620, 864, 380, 192, 106, 60); // rug body
fillCircle(122, 662, 42, 212, 180, 122); // round corners
fillCircle(902, 662, 42, 212, 180, 122);
fillCircle(122, 958, 42, 212, 180, 122);
fillCircle(902, 958, 42, 212, 180, 122);
// rug pattern: darker arena stripes
for (let gx = 104; gx < 936; gx += 56) {
  fillRect(gx, 624, 5, 372, 148, 72, 36);
}
// clear centre line down the middle of the rug
line(512, 622, 512, 998, 130, 62, 30, 6);

// 3. Sofa silhouette behind the duelists
fillPoly(
  [
    [150, 500], [220, 500], [220, 466], [250, 440], [420, 440], [420, 468],
    [460, 468], [460, 444], [700, 444], [700, 470], [780, 470], [780, 446],
    [850, 446], [850, 472], [900, 472], [900, 500]
  ],
  78, 72, 80
);
blendEllipse(420, 452, 14, 24, 96, 88, 98, 70); // soft cushion edges
blendEllipse(700, 456, 14, 24, 96, 88, 98, 70);

// 4. Long noon shadows facing off across the centre line
fillEllipse(432, 856, 152, 34, 66, 58, 44); // vacuum shadow reaching right
fillEllipse(640, 884, 136, 30, 66, 58, 44); // sock shadow reaching left
fillEllipse(320, 846, 92, 20, 44, 36, 26); // contact shadow under vacuum
fillEllipse(770, 854, 62, 17, 44, 36, 26); // contact shadow under sock heel

// 5. Sunbeam spotlight from the window (top-left) onto the standoff
blendPoly(
  [[120, 34], [250, 34], [704, 880], [384, 880]],
  255, 236, 152,
  20
);

// 6. Dust puffs between the duelists
blendEllipse(494, 692, 34, 30, 232, 232, 234, 72);
blendEllipse(536, 718, 30, 28, 232, 232, 234, 68);
blendEllipse(512, 746, 36, 32, 232, 232, 234, 64);

// 7. Tumbleweed of lint rolling on the centre line
fillCircle(512, 800, 26, 168, 162, 150);
for (let k = 0; k < 12; k++) {
  const a = (k / 12) * 6.283185307;
  const l = 10 + (k % 3) * 6;
  line(512, 800, 512 + Math.cos(a) * l, 800 + Math.sin(a) * l, 134, 126, 114, 2);
}
fillCircle(512, 800, 5, 118, 112, 100);

// ---------------------------------------------------------------
// Left duelist: robot vacuum (gunslinger)
// ---------------------------------------------------------------
const VCX = 320;
const VCY = 700;
const VCR = 152;

// glossy disc body
fillCircle(VCX, VCY, VCR, 70, 70, 74);
fillEllipse(VCX, 748, 148, 30, 50, 50, 54); // underside shade
fillEllipse(VCX, 566, 118, 32, 86, 86, 92); // top panel (the "face")
// glossy highlight (light from top-left window)
blendEllipse(270, 622, 72, 46, 214, 214, 222, 50);
// rim light on top-left edge
arc(VCX, VCY, VCR - 4, VCR - 4, -3.10, -1.55, 242, 228, 182, 7);
// lidar turret like a cowboy hat
fillEllipse(VCX, 576, 82, 20, 60, 60, 64); // hat brim
fillEllipse(VCX, 552, 52, 28, 52, 52, 56); // turret dome
line(VCX - 60, 552, VCX + 60, 552, 40, 40, 44, 3); // hat band
fillCircle(VCX, 532, 5, 74, 74, 80); // hat knob
// angry determined eyes on the top panel (narrowed, narrowing toward centre)
fillPoly([[272, 550], [300, 550], [314, 568], [286, 568]], 34, 34, 38);
fillPoly([[340, 550], [368, 550], [354, 568], [326, 568]], 34, 34, 38);
pset(290, 554, 248, 248, 248); // eye glints
pset(350, 554, 248, 248, 248);
// side brush bristles raised like a gunslinger's hand over a holster
fillEllipse(270, 710, 30, 14, 108, 108, 114); // brush base plate
line(282, 700, 212, 600, 196, 196, 202, 6); // bristle 1
line(266, 700, 192, 626, 196, 196, 202, 6); // bristle 2
line(246, 700, 206, 656, 196, 196, 202, 6); // bristle 3
line(212, 600, 198, 608, 160, 160, 166, 4); // frayed tip
line(192, 626, 180, 632, 160, 160, 166, 4);
line(206, 656, 194, 662, 160, 160, 166, 4);

// ---------------------------------------------------------------
// Right duelist: one stubborn sock (standing on its heel)
// ---------------------------------------------------------------
const SCX = 770;
const SCY = 705;

// striped sock body standing upright on heel
fillEllipse(SCX, SCY, 50, 138, 245, 243, 234);
fillEllipse(SCX, 848, 46, 24, 230, 224, 210); // heel pad
// defiant stripes across the sock
fillEllipseBand(SCX, SCY, 50, 138, 578, 592, 164, 60, 50);
fillEllipseBand(SCX, SCY, 50, 138, 630, 644, 164, 60, 50);
fillEllipseBand(SCX, SCY, 50, 138, 682, 696, 164, 60, 50);
fillEllipseBand(SCX, SCY, 50, 138, 768, 782, 164, 60, 50);
// sock outline for crisp silhouette
arc(SCX, SCY, 50, 138, 0, 6.283185307, 216, 210, 200, 2);
// toe curled up like a boot toe (toe end is up since it stands on heel)
line(SCX - 20, 576, SCX - 42, 552, 232, 230, 220, 5);
line(SCX - 42, 552, SCX - 28, 562, 232, 230, 220, 5);
fillCircle(SCX - 36, 550, 7, 232, 230, 220); // toe tip
// tiny nervous sweat drop
fillEllipse(SCX - 24, 544, 7, 11, 184, 216, 226);
pset(SCX - 26, 541, 252, 252, 252);
line(SCX - 24, 550, SCX - 24, 562, 150, 190, 200, 2);
// arms akimbo made of loose yarn ends (hands on hips)
line(SCX - 38, 700, SCX - 72, 678, 230, 226, 216, 3);
line(SCX - 38, 700, SCX - 70, 704, 230, 226, 216, 3);
line(SCX - 38, 700, SCX - 62, 726, 230, 226, 216, 3);
line(SCX - 72, 678, SCX - 80, 684, 204, 200, 190, 2);
line(SCX - 70, 704, SCX - 78, 708, 204, 200, 190, 2);
line(SCX - 62, 726, SCX - 68, 730, 204, 200, 190, 2);
line(SCX + 38, 700, SCX + 72, 678, 230, 226, 216, 3);
line(SCX + 38, 700, SCX + 70, 704, 230, 226, 216, 3);
line(SCX + 38, 700, SCX + 62, 726, 230, 226, 216, 3);
line(SCX + 72, 678, SCX + 80, 684, 204, 200, 190, 2);
line(SCX + 70, 704, SCX + 78, 708, 204, 200, 190, 2);
line(SCX + 62, 726, SCX + 68, 730, 204, 200, 190, 2);

// warm rim light on sock (sun from top-left)
arc(SCX - 2, SCY, 52, 140, -3.10, -1.70, 246, 233, 196, 5);

// ---------------------------------------------------------------
// 8. Dust motes dancing in the sunbeam (deterministic LCG)
// ---------------------------------------------------------------
let lcgSeed = 0xC0FFEE13;
function lcg() {
  lcgSeed = (lcgSeed * 1664525 + 1013904223) >>> 0;
  return (lcgSeed >>> 8) / 16777216;
}
for (let k = 0; k < 60; k++) {
  const mx = 240 + lcg() * 500;
  const my = 380 + lcg() * 460;
  if (mx > 180 && mx < 760 && my > 420 && my < 860) {
    pset(mx | 0, my | 0, 246, 234, 168);
  }
}

// ---------------------------------------------------------------
// 9. Vignette: keep focus on the centre arena
// ---------------------------------------------------------------
blendEllipse(-180, -140, 420, 340, 0, 0, 0, 44);
blendEllipse(1204, -140, 420, 340, 0, 0, 0, 44);
blendEllipse(-180, 1164, 420, 340, 0, 0, 0, 44);
blendEllipse(1204, 1164, 420, 340, 0, 0, 0, 44);

// ---------------------------------------------------------------
// PNG encoder (hand-written, all chunks CRC32, zlib deflate for IDAT)
// ---------------------------------------------------------------

const CRC32_T = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC32_T[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = (c >>> 8) ^ CRC32_T[(c ^ buf[i]) & 0xff];
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const tb = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([tb, data])), 0);
  return Buffer.concat([len, tb, data, crc]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // color type RGB
ihdr[10] = 0; // compression
ihdr[11] = 0; // filter
ihdr[12] = 0; // interlace

const rows = [];
for (let y = 0; y < H; y++) {
  const line = Buffer.allocUnsafe(1 + W * 3);
  line[0] = 0; // filter: none
  let base = (y * W) << 2;
  let p = 1;
  for (let x = 0; x < W; x++) {
    line[p++] = IMG[base];
    line[p++] = IMG[base + 1];
    line[p++] = IMG[base + 2];
    base += 4;
  }  rows.push(line);
}
const idat = zlib.deflateSync(Buffer.concat(rows), { level: 9, memLevel: 9 });

const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', idat),
  chunk('IEND', Buffer.alloc(0)),
]);

fs.mkdirSync('/output', { recursive: true });
fs.writeFileSync('/output/entry.png', png);
console.log('wrote /output/entry.png (' + png.length + ' bytes)');
