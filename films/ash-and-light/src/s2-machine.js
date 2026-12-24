// S2 · THE MACHINE — sci-fi hologram.
// The first build's device was an anonymous drum. This one is drawn from the
// supplied photograph: the Fat Man casing — bulbous egg, box tail fins, A-frame
// cradle — revolved as a wireframe, then cut away to the implosion assembly.
import { PAL, clamp, seg, smooth, easeOut, easeInOut, mulberry, rgba, mix } from './palette.js';
import { drawText, measureText } from './type.js';

const W = 1920, H = 1080;
let boxes = [];
let starfield = null;

const COOL = PAL.cool;
const BRIGHT = '#CFE6EA';
const HOT = PAL.ember;

// ---- projection -----------------------------------------------------------
let CX = W * 0.53, CY = H * 0.50, SCALE = 500;
const RY = -0.46, RX = 0.17, DIST = 7.2;
function proj(x, y, z) {
  const cy = Math.cos(RY), sy = Math.sin(RY);
  const x1 = x * cy - z * sy;
  const z1 = x * sy + z * cy;
  const cx = Math.cos(RX), sx = Math.sin(RX);
  const y1 = y * cx - z1 * sx;
  const z2 = y * sx + z1 * cx;
  const k = DIST / (DIST + z2);
  return [CX + x1 * SCALE * k, CY + y1 * SCALE * k, z2];
}

// Fat Man longitudinal profile: t 0 (tail) .. 1 (nose), radius in body units.
const PROF = [
  [0.00, 0.080], [0.03, 0.135], [0.10, 0.225], [0.20, 0.335], [0.32, 0.420],
  [0.44, 0.470], [0.56, 0.492], [0.66, 0.490], [0.75, 0.468], [0.83, 0.418],
  [0.90, 0.335], [0.95, 0.225], [1.00, 0.085],
];
function radius(t) {
  t = clamp(t);
  for (let i = 1; i < PROF.length; i++) {
    if (t <= PROF[i][0]) {
      const [t0, r0] = PROF[i - 1], [t1, r1] = PROF[i];
      const k = smooth((t - t0) / (t1 - t0 || 1));
      return r0 + (r1 - r0) * k;
    }
  }
  return PROF[PROF.length - 1][1];
}
const X0 = -1.02, X1 = 1.02; // body length in world units
const xOf = t => X0 + (X1 - X0) * t;

// ---- drawing helpers ------------------------------------------------------
function strokeGlow(ctx, pts, color, width, glow, alpha = 1, close = false) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (glow > 0) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  if (close) ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

const NSEG = 48; // ring resolution
function ring(t, rMul = 1) {
  const x = xOf(t), r = radius(t) * rMul;
  const out = [];
  for (let i = 0; i <= NSEG; i++) {
    const a = (i / NSEG) * Math.PI * 2;
    out.push(proj(x, Math.cos(a) * r, Math.sin(a) * r));
  }
  return out;
}
function ringAt(x, r, n = NSEG) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push(proj(x, Math.cos(a) * r, Math.sin(a) * r));
  }
  return out;
}

// split a polyline into runs of near-side points (z < zCut)
function frontRuns(pts, zCut = 0) {
  const runs = [];
  let cur = [];
  for (const p of pts) {
    if (p[2] < zCut) cur.push(p);
    else { if (cur.length > 1) runs.push(cur); cur = []; }
  }
  if (cur.length > 1) runs.push(cur);
  return runs;
}

export function init() {
  starfield = mulberry(23);
}

// ---- the device -----------------------------------------------------------
function drawBody(ctx, reveal, explode) {
  // casing: rings along the body, revealed in a scan from tail to nose
  const rv = reveal * 1.04;
  const rings = 22;
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    if (t > rv) break;
    const local = clamp((rv - t) / 0.12); // fade the leading ring in
    const pts = ring(t, 1 + explode * 0.05);
    const col = i === Math.floor(rv * rings) ? BRIGHT : COOL;
    const alpha = (explode > 0.05 ? 0.34 : 0.55) * local;
    if (explode > 0.4) {
      for (const run of frontRuns(pts, 0)) strokeGlow(ctx, run, col, 1.2, 6, alpha);
    } else {
      strokeGlow(ctx, pts, col, 1.2, 6, alpha);
    }
  }
  // longitudinal stringers
  const lon = 16;
  for (let j = 0; j < lon; j++) {
    const a = (j / lon) * Math.PI * 2;
    const pts = [];
    for (let i = 0; i <= 60; i++) {
      const t = (i / 60) * rv;
      const x = xOf(t), r = radius(t) * (1 + explode * 0.05);
      pts.push(proj(x, Math.cos(a) * r, Math.sin(a) * r));
    }
    const alpha = explode > 0.05 ? 0.18 : 0.3;
    strokeGlow(ctx, pts, COOL, 0.9, 3, alpha);
  }

  // box tail shroud, as on the photograph: a rectangular frame behind the egg
  if (rv > 0.02) {
    const k = clamp(rv * 5);
    const xT = xOf(0.085), back = xT - 0.30, hw = 0.33;
    const corners = x => [[x, -hw, -hw], [x, hw, -hw], [x, hw, hw], [x, -hw, hw]];
    const F = corners(xT).map(c => proj(...c));
    const B = corners(back).map(c => proj(...c));
    for (let i = 0; i < 4; i++) {
      strokeGlow(ctx, [F[i], F[(i + 1) % 4]], COOL, 1.0, 3, 0.42 * k);
      strokeGlow(ctx, [B[i], B[(i + 1) % 4]], COOL, 1.0, 3, 0.30 * k);
      strokeGlow(ctx, [F[i], B[i]], COOL, 0.9, 3, 0.28 * k);
    }
    // cross bracing inside the shroud
    strokeGlow(ctx, [B[0], B[2]], COOL, 0.7, 2, 0.22 * k);
    strokeGlow(ctx, [B[1], B[3]], COOL, 0.7, 2, 0.22 * k);
  }

  // panel seams across the casing
  if (rv > 0.55) {
    for (const t of [0.30, 0.48, 0.66, 0.80]) {
      const a = clamp((rv - t) / 0.2);
      if (a <= 0) continue;
      strokeGlow(ctx, ring(t), BRIGHT, 0.7, 2, 0.18 * a * (1 - explode));
    }
  }
}

function drawInternals(ctx, k, pulse) {
  if (k <= 0.001) return;
  const A = clamp(k);
  // exploding lens ring: two staggered rings of trapezoid blocks
  const lensX = xOf(0.42);
  for (const [row, x, rIn, rOut, n] of [[0, lensX - 0.16, 0.235, 0.335, 16], [1, lensX + 0.16, 0.235, 0.335, 16]]) {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 + row * 0.19;
      const a1 = ((i + 1) / n) * Math.PI * 2 + row * 0.19;
      const quad = [
        proj(x, Math.cos(a0) * rIn, Math.sin(a0) * rIn),
        proj(x, Math.cos(a0) * rOut, Math.sin(a0) * rOut),
        proj(x, Math.cos(a1) * rOut, Math.sin(a1) * rOut),
        proj(x, Math.cos(a1) * rIn, Math.sin(a1) * rIn),
      ];
      strokeGlow(ctx, quad, COOL, 1.1, 5, 0.72 * A, true);
    }
  }
  // U-238 tamper cylinder
  for (const x of [lensX - 0.34, lensX - 0.10, lensX + 0.14, lensX + 0.38]) {
    strokeGlow(ctx, ringAt(x, 0.205), BRIGHT, 1.0, 5, 0.5 * A);
  }
  // plutonium core
  const coreX = lensX + 0.02;
  const core = proj(coreX, 0, 0);
  const cr = 0.105 * SCALE * (DIST / (DIST + core[2]));
  ctx.save();
  ctx.globalAlpha = A;
  ctx.shadowColor = HOT;
  ctx.shadowBlur = 26 + pulse * 34;
  const g = ctx.createRadialGradient(core[0], core[1], 1, core[0], core[1], cr * 1.7);
  g.addColorStop(0, rgba(HOT, 0.95));
  g.addColorStop(0.35, rgba(HOT, 0.55));
  g.addColorStop(1, rgba(HOT, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(core[0], core[1], cr * 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  for (const rot of [0, 1, 2]) {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      if (rot === 0) pts.push(proj(coreX, Math.cos(a) * 0.105, Math.sin(a) * 0.105));
      if (rot === 1) pts.push(proj(coreX + Math.cos(a) * 0.105, 0, Math.sin(a) * 0.105));
      if (rot === 2) pts.push(proj(coreX + Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0));
    }
    strokeGlow(ctx, pts, HOT, 1.4, 12, 0.9 * A);
  }
  // detonator caps on the casing face
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = proj(lensX - 0.02, Math.cos(a) * 0.36, Math.sin(a) * 0.36);
    ctx.save();
    ctx.globalAlpha = 0.6 * A;
    ctx.fillStyle = rgba(HOT, 0.8);
    ctx.fillRect(p[0] - 3, p[1] - 3, 6, 6);
    ctx.restore();
  }
}

function drawCradle(ctx, reveal) {
  const z = [-0.42, 0.42];
  const yTop = -0.42, yBase = -0.72;
  const xs = [-0.52, 0.52];
  for (const zz of z) {
    for (const x of xs) {
      // A-frame legs
      strokeGlow(ctx, [proj(x, yTop, zz), proj(x + 0.16, yBase, zz * 1.25)], COOL, 0.9, 3, 0.32);
      strokeGlow(ctx, [proj(x, yTop, zz), proj(x - 0.16, yBase, zz * 1.25)], COOL, 0.9, 3, 0.32);
    }
    strokeGlow(ctx, [proj(xs[0], yTop, zz), proj(xs[1], yTop, zz)], COOL, 0.9, 3, 0.32);
  }
  // base rails
  for (const x of xs) strokeGlow(ctx, [proj(x + 0.16, yBase, z[1] * 1.25), proj(x + 0.16, yBase, z[0] * 1.25)], COOL, 0.9, 3, 0.3);
  // X bracing
  strokeGlow(ctx, [proj(xs[0], yTop, z[0]), proj(xs[1], yBase, z[0])], COOL, 0.7, 2, 0.22);
  strokeGlow(ctx, [proj(xs[1], yTop, z[0]), proj(xs[0], yBase, z[0])], COOL, 0.7, 2, 0.22);
  void reveal;
}

// ---- stage ---------------------------------------------------------------
function drawStage(ctx, lt) {
  // radial dot grid on the floor plane
  ctx.save();
  const g = ctx.createRadialGradient(CX, CY + H * 0.28, 20, CX, CY + H * 0.28, W * 0.55);
  g.addColorStop(0, 'rgba(20,34,38,0.9)');
  g.addColorStop(1, 'rgba(8,10,12,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // projector rings under the device
  for (let i = 0; i < 3; i++) {
    const ph = (lt * 0.5 + i / 3) % 1;
    const rx = W * (0.10 + 0.20 * ph);
    const ry = rx * 0.22;
    ctx.save();
    ctx.globalAlpha = 0.25 * (1 - ph);
    ctx.strokeStyle = COOL;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(CX, CY + H * 0.30, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // perspective floor dots
  ctx.save();
  ctx.fillStyle = rgba(COOL, 0.5);
  const rnd = mulberry(5);
  for (let i = 0; i < 260; i++) {
    const px = -1 + rnd() * 2;
    const pz = -1 + rnd() * 2;
    const p = proj(px * 1.6, -0.78, pz * 1.6);
    if (p[2] > 1.4) continue;
    const a = 0.10 + 0.28 * (1 - (p[2] + 1.6) / 3.2);
    ctx.globalAlpha = a;
    ctx.fillRect(p[0], p[1], 1.6, 1.6);
  }
  ctx.restore();
  void starfield;
}

// ---- HUD -----------------------------------------------------------------
function cornerBrackets(ctx, x, y, w, h, color, s = 18, alpha = 0.9) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * s, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * s);
    ctx.stroke();
  }
  ctx.restore();
}

function chip(ctx, x, y, label, value, t0, lt, unit = '') {
  const on = lt >= t0;
  const k = clamp((lt - t0) / 0.16);
  if (!on) return;
  const w = 380;
  const h = 62;
  ctx.save();
  ctx.globalAlpha = 0.9 * k;
  ctx.fillStyle = 'rgba(10,20,23,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = rgba(COOL, 0.5);
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = rgba(HOT, k);
  ctx.fillRect(x, y, 4, h);
  ctx.restore();
  drawText(ctx, label, x + 18, y + 25, { size: 15, weight: 'med', color: rgba(COOL, 0.85 * k) });
  drawText(ctx, value + unit, x + 18, y + 50, { size: 26, weight: 'bold', color: rgba(BRIGHT, k) });
  boxes.push({ id: label, text: label + ' ' + value, x, y, w, h, size: 26 });
}

function anchoredLabel(ctx, from3, text, lx, ly, t0, lt, ember = false) {
  const k = clamp((lt - t0) / 0.22);
  if (k <= 0) return;
  const p = proj(...from3);
  const col = ember ? HOT : COOL;
  // leader: elbow out to the label
  const mx = (p[0] + lx) / 2;
  ctx.save();
  ctx.globalAlpha = 0.8 * k;
  ctx.strokeStyle = col;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(p[0], p[1]);
  ctx.lineTo(mx, p[1]);
  ctx.lineTo(lx, ly + 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p[0], p[1], 3, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
  const tw = measureText(ctx, text, 20, 'med');
  const alignLeft = lx > p[0];
  const bx = alignLeft ? lx : lx - tw;
  ctx.save();
  ctx.globalAlpha = k;
  ctx.fillStyle = rgba(ember ? HOT : COOL, 0.10 * k);
  ctx.fillRect(bx - 8, ly - 18, tw + 16, 30);
  ctx.restore();
  drawText(ctx, text, bx, ly, { size: 20, weight: 'med', color: rgba(ember ? HOT : BRIGHT, k) });
  boxes.push({ id: text, text, x: bx - 8, y: ly - 20, w: tw + 16, h: 30, size: 20 });
}

// ---- frame ---------------------------------------------------------------
export function draw(ctx, t, lt) {
  boxes = [];
  ctx.fillStyle = PAL.stage;
  ctx.fillRect(0, 0, W, H);

  const reveal = smooth(seg(lt, 0.02, 0.90));
  const explode = smooth(seg(lt, 0.95, 1.60));
  const critical = seg(lt, 2.02, 2.42);
  const flash = seg(lt, 2.48, 2.82);

  // slow drift of the whole hologram
  CX = W * 0.555 + Math.sin(lt * 0.6) * 10;
  CY = H * 0.50 + Math.cos(lt * 0.5) * 6;
  SCALE = 462 * (1 + 0.03 * easeOut(seg(lt, 0, 2.8)));

  drawStage(ctx, lt);
  drawCradle(ctx, reveal);
  drawBody(ctx, reveal, explode);
  drawInternals(ctx, explode, critical);

  // ---- HUD: title block, top left
  const tx = W * 0.055, ty = H * 0.135;
  drawText(ctx, 'THE MACHINE', tx, ty, { size: 20, weight: 'med', color: rgba(COOL, 0.85) });
  ctx.save();
  ctx.strokeStyle = rgba(COOL, 0.5);
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(tx, ty + 18); ctx.lineTo(tx + 300, ty + 18); ctx.stroke();
  ctx.restore();
  drawText(ctx, 'FAT MAN', tx, ty + 92, { size: 72, weight: 'bold', color: BRIGHT });
  drawText(ctx, 'IMPLOSION DEVICE', tx, ty + 128, { size: 24, weight: 'med', color: rgba(COOL, 0.9) });
  cornerBrackets(ctx, tx - 18, ty - 34, 470, 210, rgba(COOL, 0.45), 20, 0.8);

  // ---- spec chips, bottom left
  const cxx = W * 0.055;
  let cy = H * 0.615;
  chip(ctx, cxx, cy, 'MASS', '4 670', 0.66, lt, ' KG');
  chip(ctx, cxx, cy + 74, 'LENGTH', '3.25', 0.86, lt, ' M');
  chip(ctx, cxx, cy + 148, 'EXPLOSIVE LENSES', '32', 1.12, lt, '');

  // ---- anchored part labels
  anchoredLabel(ctx, [xOf(0.62), 0.20], 'U-238 TAMPER', W * 0.60, H * 0.20, 1.28, lt);
  anchoredLabel(ctx, [xOf(0.70), 0.30], 'PU-239 CORE · 6.2 KG', W * 0.665, H * 0.295, 1.50, lt, true);
  anchoredLabel(ctx, [xOf(0.46), -0.34], 'DETONATORS', W * 0.60, H * 0.70, 1.70, lt);

  // ---- consequence readout, right edge
  const rx = W * 0.845;
  const stack = [
    ['YIELD', '21 KT', critical > 0.1 ? HOT : BRIGHT],
    ['TEMP AT CORE', '6 000 °C', BRIGHT],
    ['BLAST RADIUS', '4.8 KM', BRIGHT],
  ];
  stack.forEach(([lab, val, col], i) => {
    const yy = H * 0.50 + i * H * 0.135;
    drawText(ctx, lab, rx, yy, { size: 14, weight: 'med', color: rgba(COOL, 0.8) });
    drawText(ctx, val, rx, yy + 36, { size: 32, weight: 'bold', color: col });
    boxes.push({ id: lab, text: lab + ' ' + val, x: rx, y: yy - 12, w: 240, h: 56, size: 32 });
  });

  // ---- critical warning
  if (critical > 0.02) {
    const a = critical * (0.6 + 0.4 * Math.sin(lt * 22));
    ctx.save();
    ctx.globalAlpha = clamp(a);
    ctx.strokeStyle = HOT;
    ctx.lineWidth = 2;
    ctx.strokeRect(W * 0.055, H * 0.905, 340, 44);
    ctx.restore();
    drawText(ctx, 'CRITICAL', W * 0.055 + 16, H * 0.905 + 30, { size: 20, weight: 'bold', color: rgba(HOT, clamp(a)) });
  }

  // ---- scan sweep + scanlines
  const sweepY = ((lt * 0.55) % 1) * H;
  ctx.save();
  const sg = ctx.createLinearGradient(0, sweepY - 60, 0, sweepY + 60);
  sg.addColorStop(0, 'rgba(207,230,234,0)');
  sg.addColorStop(0.5, 'rgba(207,230,234,0.06)');
  sg.addColorStop(1, 'rgba(207,230,234,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(0, sweepY - 60, W, 120);
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = '#000';
  for (let yy = 0; yy < H; yy += 4) ctx.fillRect(0, yy, W, 1.5);
  ctx.restore();

  // ---- bloom-ish vignette + critical white
  if (critical > 0.15) {
    ctx.save();
    const cg = ctx.createRadialGradient(CX, CY, 20, CX, CY, W * 0.6);
    cg.addColorStop(0, rgba(HOT, 0.10 * critical));
    cg.addColorStop(1, rgba(HOT, 0));
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  if (flash > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(244,239,227,${easeInOut(flash)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  return boxes;
}

export function texts() { return boxes; }
