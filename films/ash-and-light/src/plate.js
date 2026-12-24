// 1-bit halftone plate: 4 px dots on a screen-locked grid, paper fibre under,
// ink bleed on top, pattern cadence quantised to 12 fps so it never shimmers.
import { PAL, clamp, mulberry, rgba } from './palette.js';

const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
].map(v => (v + 0.5) / 64);

export function makeField(img, crop, W = 480, H = 270) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data;
  const lum = new Float32Array(W * H);
  for (let i = 0, p = 0; i < lum.length; i++, p += 4) {
    lum[i] = (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]) / 255;
  }
  return { lum, W, H };
}

export function fieldAt(f, u, v) {
  const x = clamp(Math.round(u * (f.W - 1)), 0, f.W - 1);
  const y = clamp(Math.round(v * (f.H - 1)), 0, f.H - 1);
  return f.lum[y * f.W + x];
}

// field can be an image field or a procedural fn(u,v)->0..1
export function sample(src, u, v) {
  return typeof src === 'function' ? clamp(src(u, v)) : fieldAt(src, u, v);
}

/**
 * Draw the dither.
 * opts: { src, t, zoom, panX, panY, grid, ink, paper, light:{u,v,r,gain},
 *         assemble:{p,max,fall}, tone:{lo,hi,gamma}, invert, dotsOn }
 */
export function dither(ctx, opts) {
  const {
    src, W = 1920, H = 1080, grid = 4,
    ink = PAL.ink, paper = PAL.paper,
    zoom = 1, panX = 0.5, panY = 0.5,
    light = null, assemble = null, tone = {}, invert = false,
    dotsOn = 1,
  } = opts;
  const lo = tone.lo ?? 0.06, hi = tone.hi ?? 0.96, gamma = tone.gamma ?? 1;
  const cols = Math.ceil(W / grid), rows = Math.ceil(H / grid);
  const cx = W / 2, cy = H / 2;

  if (paper) {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, W, H);
  }
  if (dotsOn <= 0) return;

  ctx.save();
  ctx.fillStyle = ink;
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const px = gx * grid, py = gy * grid;
      const u = 0.5 + ((px - cx) / zoom) / W + (panX - 0.5);
      const v = 0.5 + ((py - cy) / zoom) / H + (panY - 0.5);
      if (u < 0 || u > 1 || v < 0 || v > 1) continue;
      let l = sample(src, u, v);
      l = clamp((l - lo) / (hi - lo));
      l = Math.pow(l, gamma);

      if (light) {
        const dx = (px - light.u * W) / (light.r * W);
        const dy = (py - light.v * H) / (light.r * W);
        const d = Math.sqrt(dx * dx + dy * dy);
        const fall = Math.pow(clamp(1 - d), 1.6) * (light.gain ?? 1.35);
        l = l * (0.02 + fall);
      }
      // ink sits in the dark: bright areas become bare paper
      let ink = 1 - clamp(l);
      if (assemble) {
        const dx = (px - cx) / W, dy = (py - cy) / W;
        const d = Math.sqrt(dx * dx + dy * dy) * 2;
        const reach = assemble.p * assemble.max;
        const a = clamp((reach - d) / (assemble.fall ?? 0.25));
        ink = ink * a + (1 - a) * 1.0;
      }
      if (invert) ink = 1 - ink;

      const th = BAYER[(gy & 7) * 8 + (gx & 7)];
      if (ink > th) {
        // let the dots close up in the deepest ink so black is actually black
        const g2 = grid - 1 + clamp((ink - 0.72) / 0.26) * 2.0;
        ctx.fillRect(px, py, g2, g2);
      }
    }
  }
  ctx.restore();
}

// paper fibre + a whisper of ink bleed over a finished dither pass
export function ditherFinish(ctx, img, W, H, strength = 1) {
  if (img) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.28 * strength;
    const p = ctx.createPattern(img, 'repeat');
    ctx.fillStyle = p;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

// a soft ember: the film's recurring circle
export function ember(ctx, cx, cy, r, t, { hot = 1, alpha = 1, seed = 7 } = {}) {
  const rnd = mulberry(seed);
  ctx.save();
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 3.4);
  g.addColorStop(0, `rgba(255,246,226,${0.98 * hot})`);
  g.addColorStop(0.16, `rgba(255,208,138,${0.95 * hot})`);
  g.addColorStop(0.36, rgba(PAL.ember, 0.72 * hot));
  g.addColorStop(0.7, rgba(PAL.ember, 0.18 * hot));
  g.addColorStop(1, rgba(PAL.ember, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 3.4, 0, 6.3);
  ctx.fill();
  // licking tongues
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.28 + Math.sin(t * 3 + i) * 0.5;
    const rr = r * (0.9 + 0.5 * Math.sin(t * 9 + i * 2.3));
    const x = cx + Math.cos(a) * rr * 0.35;
    const y = cy + Math.sin(a) * rr * 0.35 - r * 0.25;
    const gg = ctx.createRadialGradient(x, y, 0, x, y, rr * 0.8);
    gg.addColorStop(0, rgba('#FFD9A0', 0.30 * hot));
    gg.addColorStop(1, 'rgba(255,180,120,0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(x, y, rr * 0.8, 0, 6.3);
    ctx.fill();
  }
  void rnd;
  ctx.restore();
}
