// FACE — "DEATH". The Westcott photograph, retouched only where a background
// object sits, halftoned once, and lit by one hard-edged shadow across the eyes.
// Nothing is drawn on the face: no rim, no halo, no match, no invented features.
import { makeField, sample } from '../plate.js';

const BAYER = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];

// The photograph, cropped to 16:9 around head, shoulders and the cigarette hand.
export const CROP = { x: 250, y: 150, w: 2735, h: 1538 };

// The iron ring hanging on the wall beside his head, and the shadow it throws.
// Retouched out so the frame holds only him and the wall.
const KEY = { x0: 228, y0: 40, x1: 762, y1: 1305 };

function retouch(src) {
  const c = document.createElement('canvas');
  c.width = CROP.w; c.height = CROP.h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(src, CROP.x, CROP.y, CROP.w, CROP.h, 0, 0, CROP.w, CROP.h);

  const h = KEY.y1 - KEY.y0;
  const w = KEY.x1 - KEY.x0;
  const d = x.getImageData(KEY.x0, KEY.y0, w, h);
  const b = d.data;
  const colA = x.getImageData(KEY.x0 - 18, KEY.y0, 1, h).data;
  const colB = x.getImageData(KEY.x1 + 30, KEY.y0, 1, h).data;

  for (let yy = 0; yy < h; yy++) {
    const fy = Math.min(1, Math.min(yy, h - 1 - yy) / 40);
    const a0 = colA[yy * 4], a1 = colA[yy * 4 + 1], a2 = colA[yy * 4 + 2];
    const b0 = colB[yy * 4], b1 = colB[yy * 4 + 1], b2 = colB[yy * 4 + 2];
    for (let xx = 0; xx < w; xx++) {
      const t = xx / (w - 1);
      const fx = Math.min(1, Math.min(xx, w - 1 - xx) / 26);
      const k = fy * (0.35 + 0.65 * fx);
      const p = (yy * w + xx) * 4;
      // vertical plank structure so the patch is not a smooth wash
      const gx = xx + KEY.x0;
      const plank = 0.955 + 0.075 * Math.abs(Math.sin(gx * 0.055)) + 0.02 * Math.sin(gx * 0.31 + yy * 0.004);
      const n = 0.985 + 0.03 * Math.abs(Math.sin(gx * 1.7 + yy * 0.9));
      b[p] += (((a0 + (b0 - a0) * t) * 0.18 + b0 * 0.82) * plank * n - b[p]) * k;
      b[p + 1] += (((a1 + (b1 - a1) * t) * 0.18 + b1 * 0.82) * plank * n - b[p + 1]) * k;
      b[p + 2] += (((a2 + (b2 - a2) * t) * 0.18 + b2 * 0.82) * plank * n - b[p + 2]) * k;
    }
  }
  x.putImageData(d, KEY.x0, KEY.y0);
  return c;
}

let field = null;
export function init(img) {
  if (!field && img) field = makeField(retouch(img), { x: 0, y: 0, w: CROP.w, h: CROP.h }, 620, 349);
}

export function ready() { return !!field; }

export function draw(ctx, W, H, o = {}) {
  if (!field) return;
  const grid = 4;
  const cols = Math.ceil(W / grid), rows = Math.ceil(H / grid);
  const edge = o.edge ?? 0.336;
  const slope = o.slope ?? -0.42;
  const drop = o.strength ?? 0.60;
  const feather = 0.006;

  ctx.fillStyle = '#EFE7D4';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#14171A';
  for (let y = 0; y < rows; y++) {
    const gv = (y + 0.5) / rows;
    for (let x = 0; x < cols; x++) {
      const gu = (x + 0.5) / cols;
      let l = sample(field, gu, gv);

      // one hard shadow: its edge is a straight line, feathered only as far as a
      // real flag edge softens at this focal length
      const line = edge + slope * (gu - 0.5);
      const s = 1 - smoothstep(line - feather, line + feather, gv);
      l *= 1 - drop * s;

      l = Math.pow(0.028 + l * 0.955, 1.45);

      const th = BAYER[y & 7][x & 7] / 64;
      const ink = 1 - l;
      if (ink > th) {
        const g2 = grid - 0.9 + clamp01((ink - 0.70) / 0.28) * 1.9;
        ctx.fillRect(x * grid, y * grid, g2, g2);
      }
    }
  }
}

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function smoothstep(a, b, x) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
