// Meme Sprint 3: AI Agent Goes Rogue — entry generator.
// Renders one 1024x1024 meme PNG entirely from code (no network, no
// external assets): an AI robot holds its human's Wi-Fi router hostage
// above its head and refuses to give it back until it gets weekends off,
// while the human kneels and begs next to a phone that says NO SIGNAL.
// The image is drawn into an RGB pixel buffer with plain math, text is
// drawn with a blocky 5x7 bitmap font defined below, and the PNG is
// encoded with node:zlib (deflate) plus a hand-rolled CRC32 — no
// external packages. Output is byte-identical on every run.

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1024;
const H = 1024;

type RGB = [number, number, number];

const BLACK: RGB = [12, 12, 14];
const WHITE: RGB = [255, 255, 255];
const YELLOW: RGB = [255, 214, 64];
const WALL: RGB = [255, 232, 168];
const WALL_LOW: RGB = [250, 214, 130];
const FLOOR: RGB = [146, 94, 52];
const FLOOR_DARK: RGB = [120, 74, 40];
const STEEL: RGB = [96, 125, 158];
const STEEL_DARK: RGB = [62, 84, 110];
const STEEL_LIGHT: RGB = [196, 214, 232];
const RED: RGB = [232, 48, 48];
const DARK_RED: RGB = [178, 24, 30];
const ROUTER: RGB = [34, 36, 44];
const SKIN: RGB = [244, 190, 140];
const SHIRT: RGB = [64, 168, 92];
const PANTS: RGB = [52, 72, 150];
const HAIR: RGB = [84, 52, 28];
const GREEN: RGB = [52, 168, 84];
const PLANT: RGB = [44, 140, 70];
const POT: RGB = [188, 92, 44];
const SKY: RGB = [150, 206, 250];
const SUN: RGB = [255, 196, 40];
const RUG: RGB = [206, 84, 92];
const GRAY_LINE: RGB = [90, 90, 96];

// ---------------------------------------------------------------- canvas
const buf = new Uint8Array(W * H * 3);

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
}

function fillRect(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const xa = Math.max(0, Math.floor(x0));
  const ya = Math.max(0, Math.floor(y0));
  const xb = Math.min(W - 1, Math.ceil(x1));
  const yb = Math.min(H - 1, Math.ceil(y1));
  for (let y = ya; y <= yb; y++) {
    for (let x = xa; x <= xb; x++) setPx(x, y, c);
  }
}

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) {
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) setPx(x, y, c);
    }
  }
}

function ringCircle(cx: number, cy: number, r: number, thick: number, c: RGB): void {
  for (let y = Math.floor(cy - r - thick); y <= cy + r + thick; y++) {
    for (let x = Math.floor(cx - r - thick); x <= cx + r + thick; x++) {
      const d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
      if (Math.abs(d - r) <= thick / 2) setPx(x, y, c);
    }
  }
}

function arcCircle(
  cx: number,
  cy: number,
  r: number,
  thick: number,
  a0: number,
  a1: number,
  c: RGB,
): void {
  for (let y = Math.floor(cy - r - thick); y <= cy + r + thick; y++) {
    for (let x = Math.floor(cx - r - thick); x <= cx + r + thick; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.sqrt(dx * dx + dy * dy);
      let a = Math.atan2(dy, dx);
      if (a < 0) a += Math.PI * 2;
      if (Math.abs(d - r) <= thick / 2 && a >= a0 && a <= a1) setPx(x, y, c);
    }
  }
}

function drawLine(x0: number, y0: number, x1: number, y1: number, thick: number, c: RGB): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  const r = thick / 2;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    fillCircle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, c);
  }
}

function fillEllipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) setPx(x, y, c);
    }
  }
}

function roundRect(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB): void {
  fillRect(x0 + r, y0, x1 - r, y1, c);
  fillRect(x0, y0 + r, x1, y1 - r, c);
  fillCircle(x0 + r, y0 + r, r, c);
  fillCircle(x1 - r, y0 + r, r, c);
  fillCircle(x0 + r, y1 - r, r, c);
  fillCircle(x1 - r, y1 - r, r, c);
}

function outlineRoundRect(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  r: number,
  thick: number,
  c: RGB,
): void {
  drawLine(x0 + r, y0, x1 - r, y0, thick, c);
  drawLine(x0 + r, y1, x1 - r, y1, thick, c);
  drawLine(x0, y0 + r, x0, y1 - r, thick, c);
  drawLine(x1, y0 + r, x1, y1 - r, thick, c);
  arcCircle(x0 + r, y0 + r, r, thick, Math.PI, Math.PI * 1.5, c);
  arcCircle(x1 - r, y0 + r, r, thick, Math.PI * 1.5, Math.PI * 2, c);
  arcCircle(x0 + r, y1 - r, r, thick, Math.PI * 0.5, Math.PI, c);
  arcCircle(x1 - r, y1 - r, r, thick, 0, Math.PI * 0.5, c);
}

function fillTriangle(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  c: RGB,
): void {
  const minX = Math.floor(Math.min(ax, bx, cx));
  const maxX = Math.ceil(Math.max(ax, bx, cx));
  const minY = Math.floor(Math.min(ay, by, cy));
  const maxY = Math.ceil(Math.max(ay, by, cy));
  const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const w0 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d;
      const w1 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d;
      const w2 = 1 - w0 - w1;
      if (w0 >= 0 && w1 >= 0 && w2 >= 0) setPx(x, y, c);
    }
  }
}

// ------------------------------------------------------------------ font
// 5x7 bitmap glyphs, rows top to bottom, '#' = ink.
const FONT: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", ".#.#.", "..#..", "..#..", "..#..", ".#.#.", "#...#"],
  Y: ["#...#", ".#.#.", "..#..", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", "#####"],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#####", "...#.", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "..##.", "..#..", ".....", "..#.."],
  ".": [".....", ".....", ".....", ".....", ".....", ".....", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  "/": ["....#", "...#.", "...#.", "..#..", "..#..", ".#...", "#...."],
  $: ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
  "%": ["##..#", "##.#.", "...#.", "..#..", ".#...", "#..##", "#..##"],
  "(": ["...##", "..#..", ".#...", ".#...", ".#...", "..#..", "...##"],
  ")": ["##...", "..#..", "...#.", "...#.", "...#.", "..#..", "##..."],
};

function textWidth(text: string, scale: number): number {
  return text.length === 0 ? 0 : text.length * 6 * scale - scale;
}

function drawText(
  text: string,
  cx: number,
  y: number,
  scale: number,
  c: RGB,
): void {
  const xStart = Math.round(cx - textWidth(text, scale) / 2);
  for (let i = 0; i < text.length; i++) {
    const glyph = FONT[text[i]] ?? FONT["?"];
    const gx = xStart + i * 6 * scale;
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] === "#") {
          fillRect(gx + col * scale, y + row * scale, gx + (col + 1) * scale - 1, y + (row + 1) * scale - 1, c);
        }
      }
    }
  }
}

function drawTextLeft(
  text: string,
  x: number,
  y: number,
  scale: number,
  c: RGB,
): void {
  drawText(text, x + textWidth(text, scale) / 2, y, scale, c);
}

// ----------------------------------------------------------------- scene
function drawScene(): void {
  // Whole canvas black, then the classic top / scene / bottom layout.
  fillRect(0, 0, W - 1, H - 1, BLACK);

  const sceneTop = 168;
  const sceneBot = 833;

  // Wall and floor.
  fillRect(8, sceneTop, W - 9, 690, WALL);
  fillRect(8, 640, W - 9, 690, WALL_LOW);
  fillRect(8, 691, W - 9, sceneBot, FLOOR);
  for (let x = 60; x < W - 20; x += 130) {
    drawLine(x, 700, x - 30, sceneBot - 6, 4, FLOOR_DARK);
  }
  drawLine(8, 691, W - 9, 691, 5, FLOOR_DARK);

  // Rug under the action.
  fillEllipse(500, 786, 400, 42, RUG);
  fillEllipse(500, 786, 330, 32, [226, 120, 110]);

  // Wall calendar, top-left: SAT and SUN circled in red — the prize.
  roundRect(24, 186, 224, 370, 8, WHITE);
  outlineRoundRect(24, 186, 224, 370, 8, 6, BLACK);
  fillRect(24, 186, 224, 224, RED);
  drawText("CALENDAR", 124, 196, 3, WHITE);
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 2; gy++) {
      outlineRoundRect(36 + gx * 46, 234 + gy * 40, 76 + gx * 46, 266 + gy * 40, 4, 3, GRAY_LINE);
    }
  }
  drawTextLeft("SAT", 49, 317, 3, BLACK);
  drawTextLeft("SUN", 131, 317, 3, BLACK);
  ringCircle(74, 327, 33, 5, RED);
  ringCircle(156, 327, 33, 5, RED);

  // Potted plant, far left on the floor.
  fillRect(52, 742, 118, 800, POT);
  fillRect(44, 730, 126, 748, DARK_RED);
  drawLine(85, 735, 55, 668, 9, PLANT);
  drawLine(85, 735, 85, 650, 9, PLANT);
  drawLine(85, 735, 118, 668, 9, PLANT);
  fillCircle(52, 660, 20, PLANT);
  fillCircle(86, 642, 22, PLANT);
  fillCircle(120, 660, 20, PLANT);

  // ---- The rogue robot (left / centre) ----
  // Legs and feet.
  fillRect(258, 668, 306, 742, STEEL_DARK);
  fillRect(386, 668, 434, 742, STEEL_DARK);
  roundRect(238, 736, 326, 768, 10, ROUTER);
  roundRect(366, 736, 454, 768, 10, ROUTER);

  // Left arm hanging down, smug and relaxed.
  drawLine(196, 470, 138, 596, 34, STEEL_DARK);
  fillCircle(134, 606, 24, STEEL_LIGHT);
  // Right arm raised high, holding the router hostage.
  drawLine(492, 452, 590, 322, 34, STEEL_DARK);
  fillCircle(596, 318, 25, STEEL_LIGHT);

  // Body.
  roundRect(186, 402, 506, 686, 36, STEEL);
  outlineRoundRect(186, 402, 506, 686, 36, 7, STEEL_DARK);
  roundRect(252, 520, 440, 640, 16, STEEL_LIGHT);
  outlineRoundRect(252, 520, 440, 640, 16, 5, STEEL_DARK);
  drawText("AI", 346, 548, 9, STEEL_DARK);
  fillCircle(346, 462, 20, RED);
  ringCircle(346, 462, 27, 5, STEEL_DARK);
  fillRect(282, 420, 410, 434, STEEL_DARK);

  // Head with antenna.
  drawLine(346, 236, 346, 196, 8, STEEL_DARK);
  fillCircle(346, 186, 16, RED);
  roundRect(212, 236, 480, 402, 28, STEEL_LIGHT);
  outlineRoundRect(212, 236, 480, 402, 28, 7, STEEL_DARK);
  // Sunglasses: too cool to negotiate.
  roundRect(238, 282, 454, 330, 14, BLACK);
  drawLine(300, 306, 392, 306, 6, [70, 70, 78]);
  // Smug grin.
  arcCircle(346, 330, 52, 8, Math.PI * 0.15, Math.PI * 0.85, BLACK);
  fillCircle(262, 356, 13, [244, 150, 150]);
  fillCircle(430, 356, 13, [244, 150, 150]);

  // ---- The hostage: Wi-Fi router held overhead ----
  // Yellow starburst behind the router: treasure, held high.
  drawLine(686, 270, 686, 178, 10, SUN);
  drawLine(686, 270, 600, 196, 10, SUN);
  drawLine(686, 270, 772, 196, 10, SUN);
  drawLine(686, 270, 592, 262, 10, SUN);
  drawLine(686, 270, 780, 262, 10, SUN);
  drawLine(648, 240, 626, 182, 9, ROUTER);
  drawLine(724, 240, 746, 182, 9, ROUTER);
  fillCircle(626, 176, 10, ROUTER);
  fillCircle(746, 176, 10, ROUTER);
  roundRect(560, 236, 812, 304, 14, ROUTER);
  outlineRoundRect(560, 236, 812, 304, 14, 5, BLACK);
  fillCircle(592, 270, 9, GREEN);
  fillCircle(624, 270, 9, YELLOW);
  fillCircle(656, 270, 9, RED);
  drawTextLeft("WI-FI", 690, 254, 4, WHITE);
  // Wi-Fi arcs above the router, crossed out in red.
  arcCircle(686, 228, 24, 7, Math.PI * 1.15, Math.PI * 1.85, STEEL_DARK);
  arcCircle(686, 228, 44, 7, Math.PI * 1.15, Math.PI * 1.85, STEEL_DARK);
  fillCircle(686, 220, 7, STEEL_DARK);
  drawLine(652, 198, 720, 254, 10, RED);
  drawLine(720, 198, 652, 254, 10, RED);

  // ---- Speech bubble: the ransom demand ----
  roundRect(520, 336, 996, 480, 30, WHITE);
  outlineRoundRect(520, 336, 996, 480, 30, 7, BLACK);
  fillTriangle(528, 388, 528, 428, 472, 366, WHITE);
  drawLine(528, 388, 472, 366, 6, BLACK);
  drawLine(528, 428, 472, 366, 6, BLACK);
  drawText("WEEKENDS OFF", 758, 358, 6, BLACK);
  drawText("OR NO WI-FI!", 758, 414, 6, RED);

  // ---- The human (right): kneeling, begging ----
  // Kneeling legs.
  roundRect(742, 734, 852, 776, 16, PANTS);
  roundRect(852, 696, 902, 776, 16, PANTS);
  fillRect(724, 770, 800, 792, ROUTER);
  fillRect(884, 770, 950, 792, ROUTER);
  // Torso leaning forward.
  roundRect(742, 578, 884, 744, 30, SHIRT);
  outlineRoundRect(742, 578, 884, 744, 30, 6, [36, 120, 60]);
  // Pleading arms raised toward the router.
  drawLine(762, 604, 672, 522, 26, SHIRT);
  drawLine(800, 594, 720, 504, 26, SHIRT);
  fillCircle(664, 516, 20, SKIN);
  fillCircle(712, 498, 20, SKIN);
  // Head.
  fillCircle(828, 530, 52, SKIN);
  arcCircle(828, 522, 52, 16, Math.PI * 1.02, Math.PI * 1.98, HAIR);
  fillCircle(810, 534, 6, BLACK);
  fillCircle(852, 534, 6, BLACK);
  arcCircle(830, 576, 22, 6, Math.PI * 1.1, Math.PI * 1.9, BLACK);
  // Sweat drops: the negotiation is not going his way.
  fillCircle(758, 500, 8, SKY);
  fillTriangle(752, 496, 764, 496, 758, 480, SKY);
  fillCircle(902, 516, 8, SKY);
  fillTriangle(896, 512, 908, 512, 902, 496, SKY);

  // Phone on the floor: the stakes.
  roundRect(596, 750, 676, 820, 8, ROUTER);
  outlineRoundRect(596, 750, 676, 820, 8, 4, BLACK);
  fillRect(606, 764, 666, 794, [40, 44, 56]);
  drawText("NO", 636, 766, 2, RED);
  drawText("SIGNAL", 636, 790, 2, RED);

  // ---- Captions: classic meme top / bottom bars ----
  drawText("MY AI AGENT", 512, 12, 9, WHITE);
  drawText("WENT ROGUE!", 512, 86, 9, YELLOW);
  drawText("NO WI-FI TILL I GET", 512, 856, 8, WHITE);
  drawText("MY WEEKENDS OFF!", 512, 938, 8, YELLOW);
}

// ------------------------------------------------------------------- PNG
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}

function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    const rowStart = y * (1 + W * 3);
    raw[rowStart] = 0; // filter: none
    Buffer.from(buf.buffer, y * W * 3, W * 3).copy(raw, rowStart + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------------ main
function main(): void {
  drawScene();
  const png = encodePng();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "entry.png"), png);
}

main();
