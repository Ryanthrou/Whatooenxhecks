// One finish over every act: 35 mm grain, halation on highlights, gate weave,
// gentle vignette. Nothing in the film is graded outside this pass.
import { clamp, mulberry, rgba, PAL } from './palette.js';

let buf = null, bctx = null, tiles = [], W = 0, H = 0;

function makeTile(size, seed) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  const d = x.createImageData(size, size);
  const r = mulberry(seed);
  for (let i = 0; i < d.data.length; i += 4) {
    // sum of uniforms -> roughly gaussian, biased to mid grey
    const g = (r() + r() + r() + r() - 2) / 4;
    const v = clamp(128 + g * 255 * 0.9, 0, 255);
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  return c;
}

export function initFinish(w, h) {
  W = w; H = h;
  buf = document.createElement('canvas');
  buf.width = w; buf.height = h;
  bctx = buf.getContext('2d');
  if (!tiles.length) tiles = [makeTile(256, 11), makeTile(256, 29), makeTile(256, 53), makeTile(256, 71)];
}

// gate weave offset for a given time (1-2 px, 24 fps)
export function weave(t) {
  const s = t * 24;
  return {
    x: Math.sin(s * 2.13) * 0.9 + Math.sin(s * 0.61) * 0.5,
    y: Math.cos(s * 1.71) * 1.1 + Math.sin(s * 0.43) * 0.4,
  };
}

export function applyFinish(ctx, t, srcCanvas, opts = {}) {
  const halation = opts.halation ?? 0.22;
  const grain = opts.grain ?? 0.18;

  // halation — bloom the highlights, warm
  if (halation > 0) {
    bctx.globalCompositeOperation = 'copy';
    bctx.filter = 'none';
    bctx.drawImage(srcCanvas, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = halation;
    ctx.filter = 'blur(16px) brightness(1.34) saturate(1.15)';
    ctx.drawImage(buf, 0, 0);
    ctx.globalAlpha = halation * 0.5;
    ctx.filter = 'blur(5px) brightness(1.12)';
    ctx.drawImage(buf, 0, 0);
    ctx.restore();
  }

  // grain — one tile per frame, offset so it never sits still
  if (grain > 0 && tiles.length) {
    const f = Math.round(t * 24);
    const tile = tiles[f % tiles.length];
    const ox = (f * 37) % 256, oy = (f * 61) % 256;
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = grain;
    const p = ctx.createPattern(tile, 'repeat');
    if (p && p.setTransform) {
      const m = new DOMMatrix();
      m.translateSelf(-ox, -oy);
      p.setTransform(m);
    }
    ctx.fillStyle = p;
    ctx.fillRect(0, 0, W, H);
    // a second, coarser pass gives the soft 35 mm clumping
    ctx.globalAlpha = grain * 0.6;
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // vignette
  const g = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.34, W / 2, H * 0.52, H * 0.92);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(4,6,8,0.55)');
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // a hair of warm black lift, the way print sits
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = rgba(PAL.bone, 0.06);
  ctx.restore();
}
