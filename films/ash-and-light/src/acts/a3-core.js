// ACT 3 · 3.5–5.6  The core. The ember becomes plutonium; the casing builds
// around it in depth; thirty-two lenses close inward in a ripple; the camera
// orbits twenty degrees. One label only: 6.2 KG.
import { PAL, clamp, seg, smooth, easeInOut, easeOut, mulberry, rgba } from '../palette.js';
import { drawText, measureText } from '../type.js';

const W = 1920, H = 1080;
const CX = W * 0.5, CY = H * 0.5;

let orbit = -0.62, RX = 0.15, SCALE = 330;

function proj(x, y, z) {
  const cy = Math.cos(orbit), sy = Math.sin(orbit);
  const x1 = x * cy - z * sy;
  const z1 = x * sy + z * cy;
  const cx = Math.cos(RX), sx = Math.sin(RX);
  const y1 = y * cx - z1 * sx;
  const z2 = y * sx + z1 * cx;
  const k = 6 / (6 + z2);
  return [CX + x1 * SCALE * k, CY + y1 * SCALE * k, z2];
}

export function init() {}

function glowPoint(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.35, rgba(color, alpha * 0.45));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.3);
  ctx.fill();
}

// one latitude ring of the shell
function ringPts(lat, R, n = 56) {
  const pts = [];
  const y = Math.sin(lat) * R, r = Math.cos(lat) * R;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push(proj(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  return pts;
}

function stroke(ctx, pts, w, color, alpha) {
  if (pts.length < 2) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.globalAlpha = alpha;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.stroke();
}

export function draw(ctx, t, lt) {
  ctx.fillStyle = PAL.stage;
  ctx.fillRect(0, 0, W, H);

  orbit = -0.62 + 0.35 * easeInOut(seg(lt, 0.0, 2.1));
  SCALE = 378 + 30 * easeOut(seg(lt, 0, 2.1));

  const build = smooth(seg(lt, 0.0, 0.62));
  const ripple = seg(lt, 0.72, 1.62);
  const lock = smooth(seg(lt, 1.28, 1.52));
  const critical = seg(lt, 1.72, 2.10);

  // ---- haze behind everything
  ctx.save();
  glowPoint(ctx, CX, CY, W * 0.62, PAL.cool, 0.13);
  ctx.restore();

  // ---- floating dust with depth of field
  const r = mulberry(23);
  ctx.save();
  for (let i = 0; i < 70; i++) {
    const a = r() * 6.28, rad = 0.6 + r() * 2.6;
    const h = (r() - 0.5) * 2.2;
    const x = CX + Math.cos(a) * rad * SCALE * (0.9 + 0.1 * Math.sin(t + i));
    const y = CY + h * SCALE * 0.7 + Math.sin(t * 0.4 + i) * 8;
    const d = Math.abs(h);
    ctx.globalAlpha = 0.10 + 0.30 * (1 - clamp(d / 1.2));
    ctx.fillStyle = PAL.cool;
    const s = 0.8 + r() * 1.6;
    if (d > 0.75) { ctx.globalAlpha *= 0.35; }
    ctx.fillRect(x, y, s, s);
  }
  ctx.restore();

  // ---- the shell: latitude rings building outward in depth
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i <= 9; i++) {
    const lat = -Math.PI / 2 + (i / 9) * Math.PI;
    const appear = clamp((build - Math.abs(i - 4.5) * 0.05) * 3.4);
    if (appear <= 0.01) continue;
    const R = 1.0 * (0.4 + 0.6 * appear);
    const pts = ringPts(lat, R);
    const depth = Math.abs(Math.sin(lat));
    stroke(ctx, pts, 1.6 - depth * 0.9, PAL.cool, 0.55 * appear);
  }
  // meridians
  for (let j = 0; j < 12; j++) {
    const lon = (j / 12) * Math.PI * 2;
    const appear = clamp((build - 0.15) * 2.6);
    if (appear <= 0.01) continue;
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const lat = -Math.PI / 2 + (i / 40) * Math.PI;
      const R = 0.4 + 0.6 * appear;
      pts.push(proj(Math.cos(lat) * Math.cos(lon) * R, Math.sin(lat) * R, Math.cos(lat) * Math.sin(lon) * R));
    }
    stroke(ctx, pts, 0.9, PAL.cool, 0.30 * appear);
  }
  ctx.restore();

  // ---- 32 lenses, closing inward with a ripple
  const NL = 32;
  for (let i = 0; i < NL; i++) {
    const row = i < 16 ? 0 : 1;
    const k = i % 16;
    const lon = (k / 16) * Math.PI * 2 + row * (Math.PI / 16);
    const lat = row === 0 ? 0.42 : -0.42;
    const phase = clamp(ripple * 1.55 - (k / 16) * 0.55);
    const appear = clamp((build - 0.55) * 3);
    if (appear <= 0.01) continue;
    const R = (1.02 - 0.34 * easeInOut(phase)) * (0.55 + 0.45 * appear);
    const size = 0.19;
    const quad = [];
    for (const [dl, dt] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const la = lat + dt * size * 0.55, lo = lon + dl * size * 0.55;
      quad.push(proj(
        Math.cos(la) * Math.cos(lo) * R,
        Math.sin(la) * R,
        Math.cos(la) * Math.sin(lo) * R,
      ));
    }
    const near = 0.6 + 0.4 * Math.cos(lon - orbit);
    const heat = clamp(phase * 1.4 - 0.2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    quad.forEach((p, q) => (q ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.strokeStyle = heat > 0.4 ? PAL.ember : PAL.cool;
    ctx.globalAlpha = (0.25 + 0.5 * near) * appear;
    ctx.lineWidth = 0.9 + 1.1 * near;
    ctx.stroke();
    ctx.globalAlpha = 0.05 * near;
    ctx.fillStyle = heat > 0.4 ? PAL.ember : PAL.cool;
    ctx.fill();
    ctx.restore();
  }

  // ---- the core
  const coreR = 0.20 * SCALE * (1 + 0.10 * critical);
  const pulse = 0.85 + 0.15 * Math.sin(t * 7);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowPoint(ctx, CX, CY, coreR * 5.5, PAL.ember, 0.35 * pulse);
  glowPoint(ctx, CX, CY, coreR * 2.2, '#FFB27A', 0.85 * pulse);
  glowPoint(ctx, CX, CY, coreR * 0.95, '#FFF3DA', 1);
  ctx.restore();
  // core wire
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let j = 0; j < 3; j++) {
    const pts = [];
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      if (j === 0) pts.push([CX + Math.cos(a) * coreR, CY + Math.sin(a) * coreR, 0]);
      if (j === 1) pts.push([CX + Math.cos(a) * coreR * 0.98, CY + Math.sin(a) * coreR * 0.30, 0]);
      if (j === 2) pts.push([CX + Math.cos(a) * coreR * 0.32, CY + Math.sin(a) * coreR, 0]);
    }
    stroke(ctx, pts.map(p => [p[0], p[1]]), 1.2, '#FFE7C4', 0.55);
  }
  ctx.restore();

  // ---- one label
  if (lock > 0.01) {
    const lx = CX + coreR * 2.9, ly = CY - coreR * 2.2;
    ctx.save();
    ctx.globalAlpha = lock;
    ctx.strokeStyle = PAL.bone;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(CX + coreR * 1.15, CY - coreR * 0.55);
    ctx.lineTo(lx, ly + 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CX + coreR * 1.1, CY - coreR * 0.5, 3.2, 0, 6.3);
    ctx.fillStyle = PAL.bone;
    ctx.fill();
    ctx.restore();
    drawText(ctx, '6.2 KG', lx + 14, ly + 2, { size: 44, weight: 'bold', color: rgba(PAL.bone, lock) });
  }

  // ---- bloom pass on the core
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowPoint(ctx, CX, CY, coreR * 1.8, '#FFC98F', 0.30 * (0.6 + critical));
  ctx.restore();

  const boxes = lock > 0.05 ? [{
    id: 'mass', text: '6.2 KG',
    x: CX + coreR * 2.9 + 14, y: CY - coreR * 2.2 - 34,
    w: measureText(ctx, '6.2 KG', 44, 'bold'), h: 44,
  }] : [];
  void easeOut;
  return boxes;
}

export function texts() { return []; }
