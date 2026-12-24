// 1-bit ordered dithering. The art is painted in tone at full resolution, then
// reduced to a small buffer and thresholded against an 8x8 Bayer matrix, which
// gives the printed halftone look the style is built on.
import { clamp, rgb } from './palette.js';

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

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// src: full-resolution art canvas. Returns an (w x h) canvas of paper + ink only.
export function ditherFrom(src, w, h, opt = {}) {
  const { paper = '#F4EFE3', ink = '#111417', lo = 0.06, hi = 0.94, gamma = 1, invert = false, strength = 1 } = opt;
  const tmp = makeCanvas(w, h);
  const tc = tmp.getContext('2d', { willReadFrequently: true });
  tc.imageSmoothingEnabled = true;
  tc.imageSmoothingQuality = 'high';
  tc.drawImage(src, 0, 0, w, h);
  const d = tc.getImageData(0, 0, w, h).data;

  const out = makeCanvas(w, h);
  const oc = out.getContext('2d');
  const img = oc.createImageData(w, h);
  const o = img.data;
  const P = rgb(paper);
  const I = rgb(ink);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
      l = Math.pow(clamp((l - lo) / (hi - lo)), gamma);
      const b = (BAYER[y & 7][x & 7] + 0.5) / 64;
      let isInk = 1 - l > b;
      if (invert) isInk = !isInk;
      const c = isInk ? I : P;
      // strength < 1 lets a little ink density through while a transition runs
      const k = strength >= 1 ? 1 : (isInk ? strength : 1 - strength * 0.0);
      const j = (y * w + x) * 4;
      o[j] = isInk ? c[0] : P[0] + (c[0] - P[0]) * (1 - k);
      o[j + 1] = isInk ? c[1] : P[1] + (c[1] - P[1]) * (1 - k);
      o[j + 2] = isInk ? c[2] : P[2] + (c[2] - P[2]) * (1 - k);
      o[j + 3] = 255;
    }
  }
  oc.putImageData(img, 0, 0);
  return out;
}

// Nearest-neighbour upscale keeps each dither dot a clean square block.
export function presentDither(ctx, dCanvas, W, H) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(dCanvas, 0, 0, W, H);
  ctx.restore();
}

// Ink rising from the bottom of the frame, with an irregular soaking edge.
export function inkFlood(ctx, W, H, level, seed = 1) {
  if (level <= 0) return;
  const top = H * (1 - clamp(level));
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, top + Math.sin(seed) * 6);
  const steps = 26;
  for (let i = 1; i <= steps; i++) {
    const x = (W * i) / steps;
    const ph = i * 1.7 + seed * 3.1;
    const wobble = Math.sin(ph) * 10 + Math.sin(ph * 2.3 + 1.4) * 5 + Math.sin(ph * 0.7) * 14;
    ctx.lineTo(x, top + wobble);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fillStyle = '#111417';
  ctx.fill();
  ctx.restore();
}
