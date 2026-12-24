// S3 · THE TOWN — tilt-shift miniature.
// The first build read as "low-poly slop" because the buildings were untextured
// boxes. This draws the town as an axonometric miniature with painted surfaces:
// tile courses down every roof slope, plaster and timber facades, shoji lattices,
// cast shadows, a river with ripples, poles and catenary wires, a pagoda and a
// torii. Focus is a horizontal band: objects blur with their distance from it,
// which is what makes a big town read as a table-top model.
import { PAL, clamp, seg, smooth, easeOut, easeInOut, mulberry, mix, rgba, shade } from './palette.js';
import { drawText } from './type.js';

const W = 1920, H = 1080;

// ---- axonometric camera ---------------------------------------------------
let CX = W * 0.50, CY = H * 0.13, S = 25.5;
const CA = Math.cos(Math.PI / 6), SA = Math.sin(Math.PI / 6);
function P(x, y, z) {
  return [CX + (x - z) * CA * S, CY + (x + z) * SA * S * 0.62 - y * S];
}
const depthOf = (x, z) => x + z;

// ---- palette --------------------------------------------------------------
const C = {
  ground: '#C9BBA3',
  groundDk: '#B4A48B',
  road: '#8D8474',
  roadLt: '#9C9483',
  water: '#486E76',
  waterHi: '#6E97A0',
  plaster: '#E7DDC6',
  plasterDk: '#CFC3A8',
  timber: '#4A3B30',
  timberLt: '#6B5847',
  tile: '#40505C',
  tile2: '#4E5F6B',
  tileBr: '#6A5544',
  ridge: '#5E6E7A',
  vermilion: '#BE4A30',
  leaf: '#4E7A46',
  leafDk: '#3C6238',
  trunk: '#4A3A2C',
  stone: '#9A9486',
  ember: '#E2603C',
  bone: '#EFE9DA',
};

let build = [];      // static objects, sorted by depth
let people = [];
let poles = [];
let rnd;
let focusY = H * 0.55;

export function init() {
  rnd = mulberry(1234);
  build = [];
  people = [];
  poles = [];

  // ---- blocks of machiya houses on a street grid
  const blockX = [4, 13.5, 23, 32.5, 41];
  const blockZ = [4, 12.5, 24, 32.5];
  for (const bz of blockZ) {
    for (const bx of blockX) {
      if (bx > 27 && bz < 13) continue; // leave a square for the temple
      if (bx > 34 && bz > 24) continue; // riverbank gap
      const cols = rnd() < 0.45 ? 3 : 2;
      const bw = 8.4;
      const bd = 6.4;
      for (let i = 0; i < cols; i++) {
        const w = bw / cols - 0.35;
        const x = bx + (i + 0.5) * (bw / cols);
        const two = rnd() < 0.55;
        const h = two ? 3.0 + rnd() * 1.4 : 2.2 + rnd() * 0.7;
        build.push({
          kind: 'house',
          x, z: bz + bd * 0.5, w, d: bd * (0.6 + rnd() * 0.3), h,
          roofH: 1.0 + rnd() * 0.5,
          axis: rnd() < 0.5 ? 'x' : 'z',
          tile: rnd() < 0.22 ? C.tileBr : C.tile,
          wall: rnd() < 0.3 ? C.plasterDk : C.plaster,
          two,
        });
      }
    }
  }

  // ---- a couple of bigger civic buildings
  build.push({ kind: 'house', x: 17.6, z: 20.2, w: 7.4, d: 5.2, h: 4.6, roofH: 2.0, axis: 'x', tile: C.tile2, wall: C.plaster, two: true, tall: true });
  build.push({ kind: 'temple', x: 34.0, z: 6.6, w: 6.6, d: 5.6, h: 3.0, roofH: 2.2 });
  build.push({ kind: 'pagoda', x: 28.5, z: 6.5, w: 3.6, d: 3.6, h: 9.5 });
  build.push({ kind: 'torii', x: 15.0, z: 18.0, w: 4.4, h: 4.6 });

  // ---- trees
  for (let i = 0; i < 30; i++) {
    const x = 2 + rnd() * 44, z = 2 + rnd() * 34;
    if (nearRiver(x, z)) continue;
    let clash = false;
    for (const b of build) if (Math.abs(b.x - x) < b.w * 0.7 + 1 && Math.abs(b.z - z) < (b.d || 4) * 0.7 + 1) clash = true;
    if (clash) continue;
    build.push({ kind: 'tree', x, z, h: 2.2 + rnd() * 1.6, r: 1.1 + rnd() * 0.6, seed: i });
  }

  // ---- utility poles along the main street
  for (let i = 0; i < 6; i++) poles.push({ x: 6 + i * 7.4, z: 18.6 });

  // ---- people (time-lapse)
  for (let i = 0; i < 34; i++) {
    people.push({
      x0: 2 + rnd() * 44, z0: 2 + rnd() * 34,
      ax: rnd() < 0.5, sp: (rnd() < 0.5 ? -1 : 1) * (1.4 + rnd() * 1.6),
      span: 6 + rnd() * 8, ph: rnd() * 6.28, tone: rnd() < 0.5 ? C.timber : '#7b6b58',
    });
  }

  build.sort((a, b) => depthOf(a.x, a.z) - depthOf(b.x, b.z));
}

function nearRiver(x, z) { return z > 15.2 && z < 19.2 && x > 30; }
const riverZ0 = 15.4, riverZ1 = 19.0;

// ---- primitives -----------------------------------------------------------
function poly(ctx, pts, fill, stroke, lw = 1) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function boxFaces(cx, cz, w, d, h, y0 = 0) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  return {
    top: [P(x0, y0 + h, z0), P(x1, y0 + h, z0), P(x1, y0 + h, z1), P(x0, y0 + h, z1)],
    east: [P(x1, y0, z1), P(x1, y0, z0), P(x1, y0 + h, z0), P(x1, y0 + h, z1)],
    south: [P(x0, y0, z1), P(x1, y0, z1), P(x1, y0 + h, z1), P(x0, y0 + h, z1)],
    corners: { x0, x1, z0, z1 },
  };
}

// tile courses clipped to a slope polygon
function tiles(ctx, quad, tone, rows = 7) {
  ctx.save();
  ctx.beginPath();
  quad.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  ctx.clip();
  // base
  const [a, b, c, dd] = quad;
  const g = ctx.createLinearGradient(a[0], a[1], c[0], c[1]);
  g.addColorStop(0, shade(tone, 0.10));
  g.addColorStop(1, shade(tone, -0.16));
  ctx.fillStyle = g;
  ctx.fillRect(Math.min(a[0], b[0], c[0], dd[0]) - 4, Math.min(a[1], b[1], c[1], dd[1]) - 4,
    Math.max(a[0], b[0], c[0], dd[0]) - Math.min(a[0], b[0], c[0], dd[0]) + 8,
    Math.max(a[1], b[1], c[1], dd[1]) - Math.min(a[1], b[1], c[1], dd[1]) + 8);
  // courses parallel to the ridge (a-b edge)
  ctx.strokeStyle = shade(tone, -0.42);
  ctx.lineWidth = 1.1;
  for (let i = 1; i < rows; i++) {
    const t = i / rows;
    const p0 = [a[0] + (dd[0] - a[0]) * t, a[1] + (dd[1] - a[1]) * t];
    const p1 = [b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t];
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
  }
  // tile ribs
  ctx.strokeStyle = shade(tone, 0.20);
  ctx.lineWidth = 1;
  const ribs = 14;
  for (let i = 1; i < ribs; i++) {
    const t = i / ribs;
    const p0 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const p1 = [dd[0] + (c[0] - dd[0]) * t, dd[1] + (c[1] - dd[1]) * t];
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
  }
  ctx.restore();
}

// gabled roof, ridge along axis
function gableRoof(ctx, cx, cz, w, d, y, rh, tile, axis, alpha = 1) {
  const ov = 0.42; // eaves overhang
  const hw = w / 2 + (axis === 'x' ? ov : 0.06);
  const hd = d / 2 + (axis === 'z' ? ov : 0.06);
  ctx.save();
  ctx.globalAlpha = alpha;
  if (axis === 'x') {
    const e0 = P(cx - hw, y, cz - hd), e1 = P(cx + hw, y, cz - hd);
    const e2 = P(cx + hw, y, cz + hd), e3 = P(cx - hw, y, cz + hd);
    const r0 = P(cx - hw, y + rh, cz), r1 = P(cx + hw, y + rh, cz);
    tiles(ctx, [r0, r1, e2, e3], tile, 7); // front slope (+z)
    tiles(ctx, [r1, r0, e0, e1], shade(tile, 0.14), 7); // back slope
    // ridge
    ctx.strokeStyle = C.ridge; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(r0[0], r0[1]); ctx.lineTo(r1[0], r1[1]); ctx.stroke();
    // gable ends
    poly(ctx, [P(cx - w / 2, y, cz - d / 2), P(cx - w / 2, y, cz + d / 2), P(cx - w / 2, y + rh, cz)], shade(C.plasterDk, -0.05));
    poly(ctx, [P(cx + w / 2, y, cz - d / 2), P(cx + w / 2, y + rh, cz), P(cx + w / 2, y, cz + d / 2)], shade(C.plasterDk, -0.16));
  } else {
    const e0 = P(cx - hw, y, cz - hd), e1 = P(cx + hw, y, cz - hd);
    const e2 = P(cx + hw, y, cz + hd), e3 = P(cx - hw, y, cz + hd);
    const r0 = P(cx, y + rh, cz - hd), r1 = P(cx, y + rh, cz + hd);
    tiles(ctx, [r0, r1, e2, e1], tile, 7);
    tiles(ctx, [r1, r0, e0, e3], shade(tile, 0.14), 7);
    ctx.strokeStyle = C.ridge; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(r0[0], r0[1]); ctx.lineTo(r1[0], r1[1]); ctx.stroke();
    poly(ctx, [P(cx - w / 2, y, cz - d / 2), P(cx, y + rh, cz - d / 2), P(cx + w / 2, y, cz - d / 2)], shade(C.plasterDk, -0.05));
  }
  ctx.restore();
}

function shadowFor(ctx, cx, cz, w, d, h) {
  // sun from the upper left: shadow falls to +x, +z
  const ox = h * 0.52, oz = h * 0.42;
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const pts = [
    P(x0, 0, z0), P(x1, 0, z0), P(x1, 0, z1), P(x0, 0, z1),
  ];
  const off = [
    P(x0 + ox, 0, z0 + oz), P(x1 + ox, 0, z0 + oz), P(x1 + ox, 0, z1 + oz), P(x0 + ox, 0, z1 + oz),
  ];
  ctx.save();
  ctx.globalAlpha = 0.24;
  ctx.fillStyle = '#3A3228';
  ctx.beginPath();
  const hull = [pts[0], pts[1], off[1], off[2], off[3], off[0]];
  hull.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function windows(ctx, f, cols, rows, tone = 'rgba(40,30,22,0.55)') {
  const [a, b, c, d] = f; // quad, a=bottom-left
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const u0 = (k + 0.18) / cols, u1 = (k + 0.82) / cols;
      const v0 = (r + 0.30) / rows, v1 = (r + 0.78) / rows;
      const lerp2 = (p, q, u, v) => [
        (p[0] * (1 - u) + q[0] * u) * (1 - v) + (d[0] * (1 - u) + c[0] * u) * v,
        (p[1] * (1 - u) + q[1] * u) * (1 - v) + (d[1] * (1 - u) + c[1] * u) * v,
      ];
      const q = [lerp2(a, b, u0, v0), lerp2(a, b, u1, v0), lerp2(a, b, u1, v1), lerp2(a, b, u0, v1)];
      poly(ctx, q, tone);
    }
  }
}

// ---- objects --------------------------------------------------------------
function drawRubble(ctx, b, dmg) {
  const r = mulberry(Math.floor(b.x * 131 + b.z * 17) + 3);
  const hh = 0.16 + r() * 0.55;
  const f = boxFaces(b.x, b.z, b.w * (0.82 + r() * 0.16), b.d * (0.82 + r() * 0.16), hh, 0);
  poly(ctx, f.south, shade('#3B322B', -0.05));
  poly(ctx, f.east, '#2C2620');
  poly(ctx, f.top, shade('#4C4239', r() * 0.15));
  // a standing wall fragment
  if (r() < 0.7) {
    const wf = boxFaces(b.x - b.w * 0.24, b.z - b.d * 0.22, b.w * (0.42 + r() * 0.2), b.d * 0.10, 0.45 + r() * 0.7, 0);
    poly(ctx, wf.south, shade('#4A4038', -0.05));
    poly(ctx, wf.east, '#2E2721');
    poly(ctx, wf.top, '#5A4E44');
  }
  // fallen beams and debris
  ctx.save();
  ctx.strokeStyle = '#241E19';
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const x0 = b.x + (r() - 0.5) * b.w, z0 = b.z + (r() - 0.5) * b.d;
    const a = P(x0, hh, z0);
    const c = P(x0 + (r() - 0.5) * 2.2, 0.04, z0 + (r() - 0.5) * 2.2);
    ctx.lineWidth = 1.2 + r() * 1.6;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
  }
  ctx.fillStyle = '#2A231E';
  for (let i = 0; i < 10; i++) {
    const p = P(b.x + (r() - 0.5) * b.w * 1.5, 0.05, b.z + (r() - 0.5) * b.d * 1.5);
    ctx.fillRect(p[0], p[1], 1.6 + r() * 2, 1.2 + r() * 1.6);
  }
  ctx.restore();
}

function drawHouse(ctx, b, damage) {
  if (damage > 0.62) { shadowFor(ctx, b.x, b.z, b.w, b.d, b.h * 0.4); drawRubble(ctx, b, damage); return; }
  const sink = damage * 0.45;
  const h = b.h * (1 - damage * 0.5);
  const y0 = -sink;
  const f = boxFaces(b.x, b.z, b.w, b.d, h, y0);
  const dark = damage * 0.5;

  shadowFor(ctx, b.x, b.z, b.w, b.d, b.h);

  // walls
  poly(ctx, f.south, shade(b.wall, -0.12 - dark), 'rgba(60,50,38,0.35)', 1);
  poly(ctx, f.east, shade(b.wall, -0.26 - dark), 'rgba(60,50,38,0.35)', 1);
  // timber posts + sill
  ctx.save();
  ctx.globalAlpha = 0.9;
  poly(ctx, [f.south[0], f.south[1], [f.south[1][0], f.south[1][1] - h * S * 0.12], [f.south[0][0], f.south[0][1] - h * S * 0.12]], shade(C.timber, -dark));
  ctx.restore();
  // windows on the two visible faces
  windows(ctx, f.south, Math.max(2, Math.round(b.w / 1.6)), b.two ? 2 : 1, rgba('#2A2018', 0.55));
  windows(ctx, f.east, Math.max(1, Math.round(b.d / 1.8)), b.two ? 2 : 1, rgba('#2A2018', 0.45));

  // ground-floor noren / door
  const dr = [f.south[0], [f.south[0][0] + (f.south[1][0] - f.south[0][0]) * 0.22, f.south[0][1] + (f.south[1][1] - f.south[0][1]) * 0.22],
    [f.south[3][0] + (f.south[2][0] - f.south[3][0]) * 0.22, f.south[3][1] + (f.south[2][1] - f.south[3][1]) * 0.22], f.south[3]];
  poly(ctx, dr, rgba('#1E2733', 0.55));

  // roof (lifts and tilts as the blast takes it)
  const lift = damage * 0.5;
  gableRoof(ctx, b.x + damage * 0.6, b.z + damage * 0.5, b.w, b.d, y0 + h + lift, b.roofH, shade(b.tile, -dark), b.axis, 1 - damage * 0.15);
}

function drawTemple(ctx, b) {
  const f = boxFaces(b.x, b.z, b.w, b.d, b.h, 0);
  shadowFor(ctx, b.x, b.z, b.w, b.d, b.h);
  poly(ctx, f.south, shade(C.plasterDk, -0.1), 'rgba(60,50,38,0.35)', 1);
  poly(ctx, f.east, shade(C.plasterDk, -0.24), 'rgba(60,50,38,0.35)', 1);
  // deep eave
  gableRoof(ctx, b.x, b.z, b.w * 1.18, b.d * 1.18, b.h, b.roofH, C.tile2, 'x');
  gableRoof(ctx, b.x, b.z, b.w * 0.82, b.d * 0.82, b.h + b.roofH * 0.62, b.roofH * 0.8, shade(C.tile2, 0.06), 'x');
}

function drawPagoda(ctx, b) {
  let y = 0;
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const s = 1 - i * 0.13;
    const f = boxFaces(b.x, b.z, b.w * s, b.d * s, b.h / tiers * 0.55, y);
    poly(ctx, f.south, shade(C.vermilion, -0.12), 'rgba(60,30,20,0.4)', 1);
    poly(ctx, f.east, shade(C.vermilion, -0.28), 'rgba(60,30,20,0.4)', 1);
    gableRoof(ctx, b.x, b.z, b.w * s * 1.35, b.d * s * 1.35, y + b.h / tiers * 0.55, b.h / tiers * 0.42, C.tile, 'x');
    y += b.h / tiers * 0.95;
  }
}

function drawTorii(ctx, b) {
  const p1 = P(b.x - b.w / 2, 0, b.z), p2 = P(b.x + b.w / 2, 0, b.z);
  const p1t = P(b.x - b.w / 2, b.h, b.z), p2t = P(b.x + b.w / 2, b.h, b.z);
  ctx.save();
  ctx.strokeStyle = C.vermilion; ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p1t[0], p1t[1]); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p2[0], p2[1]); ctx.lineTo(p2t[0], p2t[1]); ctx.stroke();
  ctx.lineWidth = 8;
  const t0 = P(b.x - b.w / 2 - 0.6, b.h * 0.82, b.z), t1 = P(b.x + b.w / 2 + 0.6, b.h * 0.82, b.z);
  ctx.beginPath(); ctx.moveTo(t0[0], t0[1]); ctx.lineTo(t1[0], t1[1]); ctx.stroke();
  const u0 = P(b.x - b.w / 2 - 0.3, b.h, b.z), u1 = P(b.x + b.w / 2 + 0.3, b.h, b.z);
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(u0[0], u0[1]); ctx.lineTo(u1[0], u1[1]); ctx.stroke();
  ctx.restore();
}

function drawTree(ctx, b) {
  const base = P(b.x, 0, b.z);
  const top = P(b.x, b.h, b.z);
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = '#3A3228';
  ctx.beginPath(); ctx.ellipse(base[0] + b.h * 7, base[1] + 2, b.r * S * 0.8, b.r * S * 0.34, 0, 0, 6.3); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = C.trunk; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(top[0], top[1]); ctx.stroke();
  const rr = b.r * S;
  for (let i = 0; i < 3; i++) {
    const ox = (i - 1) * rr * 0.5, oy = -i * rr * 0.22;
    ctx.fillStyle = i === 0 ? C.leafDk : C.leaf;
    ctx.beginPath();
    ctx.arc(top[0] + ox, top[1] + oy, rr * (0.85 - i * 0.12), 0, 6.3);
    ctx.fill();
  }
  // leaf dabs
  ctx.fillStyle = shade(C.leaf, 0.2);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28 + b.seed;
    ctx.beginPath(); ctx.arc(top[0] + Math.cos(a) * rr * 0.6, top[1] + Math.sin(a) * rr * 0.5 - rr * 0.25, rr * 0.16, 0, 6.3); ctx.fill();
  }
}

function drawPole(ctx, p) {
  const b = P(p.x, 0, p.z), t = P(p.x, 5.4, p.z);
  ctx.strokeStyle = '#5b5045'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(t[0], t[1]); ctx.stroke();
  for (const yy of [4.4, 3.8]) {
    const a = P(p.x - 1.0, yy, p.z), c = P(p.x + 1.0, yy, p.z);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
  }
}

// ---- ground, river, roads -------------------------------------------------
function drawGround(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#8E8574');
  g.addColorStop(0.18, C.ground);
  g.addColorStop(1, C.groundDk);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // field patches
  const pr = mulberry(9);
  for (let i = 0; i < 34; i++) {
    const x = pr() * 48, z = pr() * 38;
    if (nearRiver(x, z)) continue;
    const w = 2 + pr() * 4, d = 2 + pr() * 4;
    poly(ctx, [P(x, 0, z), P(x + w, 0, z), P(x + w, 0, z + d), P(x, 0, z + d)], pr() < 0.4 ? '#B9A98E' : '#C3B499');
  }

  // roads: run along x at fixed z, and along z at fixed x
  const roads = [[18, 2.6], [10.8, 2.2], [27.6, 2.2]];
  for (const [z, w] of roads) {
    poly(ctx, [P(0, 0, z - w / 2), P(48, 0, z - w / 2), P(48, 0, z + w / 2), P(0, 0, z + w / 2)], C.road);
    poly(ctx, [P(0, 0, z - 0.12), P(48, 0, z - 0.12), P(48, 0, z + 0.12), P(0, 0, z + 0.12)], rgba('#E8E2D2', 0.14));
  }
  for (const [x, w] of [[9, 2.2], [18.8, 2.4], [28.2, 2.2], [38, 2.0]]) {
    poly(ctx, [P(x - w / 2, 0, 0), P(x + w / 2, 0, 0), P(x + w / 2, 0, 38), P(x - w / 2, 0, 38)], C.roadLt);
  }

  // river
  poly(ctx, [P(0, 0, riverZ0), P(48, 0, riverZ0), P(48, 0, riverZ1), P(0, 0, riverZ1)], C.water);
  // banks
  poly(ctx, [P(0, 0, riverZ0 - 0.5), P(48, 0, riverZ0 - 0.5), P(48, 0, riverZ0), P(0, 0, riverZ0)], '#7d7361');
  poly(ctx, [P(0, 0, riverZ1), P(48, 0, riverZ1), P(48, 0, riverZ1 + 0.5), P(0, 0, riverZ1 + 0.5)], '#7d7361');
  // ripples
  ctx.save();
  for (let i = 0; i < 12; i++) {
    const zz = riverZ0 + 0.6 + (i / 12) * 3;
    ctx.strokeStyle = rgba('#BFD6DA', 0.28);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    const a = P(2 + (i % 3) * 6, 0, zz), b = P(8 + (i % 4) * 7, 0, zz);
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
  ctx.restore();

  // bridge
  const bz = (riverZ0 + riverZ1) / 2;
  poly(ctx, [P(23.0, 0.6, riverZ0 - 1), P(27.0, 0.6, riverZ0 - 1), P(27.0, 0.6, riverZ1 + 1), P(23.0, 0.6, riverZ1 + 1)], '#8A7E6C');
  poly(ctx, [P(23.0, 0.62, riverZ0 - 1), P(27.0, 0.62, riverZ0 - 1), P(27.0, 0.62, riverZ0 - 0.4), P(23.0, 0.62, riverZ0 - 0.4)], '#9A8E7B');
  for (const xx of [23.2, 26.8]) {
    const a = P(xx, 0.6, riverZ0 - 1), c = P(xx, 1.1, riverZ0 - 1);
    ctx.strokeStyle = '#6C6355'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
  }
}

// ---- people (time-lapse) --------------------------------------------------
function drawPeople(ctx, lt, damage) {
  for (const p of people) {
    if (damage > 0.2) continue;
    const step = Math.floor(lt * 8) / 8;
    const d = (Math.sin(step * 0.35 + p.ph) * 0.5 + 0.5) * p.span;
    const x = p.ax ? p.x0 + d : p.x0;
    const z = p.ax ? p.z0 : p.z0 + d;
    if (nearRiver(x, z)) continue;
    const b = P(x, 0, z);
    ctx.save();
    ctx.globalAlpha = 0.18; ctx.fillStyle = '#2E2820';
    ctx.beginPath(); ctx.ellipse(b[0] + 3, b[1] + 1, 3.4, 1.6, 0, 0, 6.3); ctx.fill();
    ctx.restore();
    ctx.fillStyle = p.tone;
    ctx.beginPath(); ctx.ellipse(b[0], b[1] - 3, 2.0, 4.2, 0, 0, 6.3); ctx.fill();
  }
}

// ---- destruction ----------------------------------------------------------
function blastAt(x, z, t) {
  const cx = 22, cz = 17;
  const d = Math.hypot(x - cx, z - cz);
  const R = seg(t, 0.42, 1.25) * 34;
  return clamp((R - d) / 3.4);
}

function drawBlastRing(ctx, t) {
  if (t < 0.42) return;
  const cx = 22, cz = 17;
  const R = seg(t, 0.42, 1.3) * 34;
  const k = clamp(1 - seg(t, 1.05, 1.9));
  if (k <= 0) return;
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2;
    const wob = 1 + 0.12 * Math.sin(i * 2.3 + t * 3);
    const x = cx + Math.cos(a) * R * wob, z = cz + Math.sin(a) * R * wob;
    const p = P(x, 0.3, z);
    const r = (26 + 20 * Math.sin(i * 1.7)) * k;
    const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
    g.addColorStop(0, rgba('#E4D8C2', 0.34 * k));
    g.addColorStop(1, rgba('#E4D8C2', 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 6.3); ctx.fill();
  }
}

function drawFlash(ctx, t, lt) {
  const cx = 22, cz = 17;
  const c = P(cx, 3, cz);
  const k = clamp(1 - seg(t, 0.42, 0.9));
  if (t < 0.40) {
    // pre-flash: nothing
    return;
  }
  ctx.save();
  const r = 120 + 900 * easeOut(seg(t, 0.42, 0.95));
  const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], r);
  g.addColorStop(0, rgba('#FFF6E2', 0.95 * k + 0.1));
  g.addColorStop(0.25, rgba('#FFE7B8', 0.7 * k));
  g.addColorStop(0.6, rgba(C.ember, 0.35 * k));
  g.addColorStop(1, rgba(C.ember, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, 6.3); ctx.fill();
  ctx.restore();
  void lt;
}

function drawFires(ctx, t) {
  if (t < 0.55) return;
  const pr = mulberry(77);
  for (let i = 0; i < 38; i++) {
    const ang = pr() * Math.PI * 2, rad = Math.sqrt(pr()) * 12;
    const x = 22 + Math.cos(ang) * rad, z = 17 + Math.sin(ang) * rad;
    const born = 0.55 + rad * 0.02;
    const k = seg(t, born, born + 0.45);
    if (k <= 0) continue;
    const base = P(x, 0.25, z);
    const fl = 0.62 + 0.38 * Math.sin(t * 16 + i * 2.1) * Math.sin(t * 5.1 + i * 0.7);
    const ht = (16 + 26 * fl) * k;
    const w = (5 + 6 * fl) * k;
    // ember bed
    const gg = ctx.createRadialGradient(base[0], base[1], 0, base[0], base[1], w * 2.6);
    gg.addColorStop(0, rgba(C.ember, 0.6 * k));
    gg.addColorStop(1, rgba(C.ember, 0));
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.ellipse(base[0], base[1], w * 2.6, w * 1.4, 0, 0, 6.3); ctx.fill();
    // flame
    const fg = ctx.createLinearGradient(base[0], base[1], base[0], base[1] - ht);
    fg.addColorStop(0, 'rgba(255,238,196,0.95)');
    fg.addColorStop(0.35, rgba('#F2A067', 0.85 * k));
    fg.addColorStop(1, rgba(C.ember, 0));
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(base[0], base[1]);
    ctx.bezierCurveTo(base[0] - w, base[1] - ht * 0.35, base[0] - w * 0.55, base[1] - ht * 0.82, base[0], base[1] - ht);
    ctx.bezierCurveTo(base[0] + w * 0.55, base[1] - ht * 0.82, base[0] + w, base[1] - ht * 0.35, base[0], base[1]);
    ctx.fill();
  }
}

function drawSmoke(ctx, t) {
  if (t < 0.7) return;
  const pr = mulberry(63);
  for (let i = 0; i < 34; i++) {
    const x = 22 + (pr() - 0.5) * 24, z = 17 + (pr() - 0.5) * 20;
    const d = Math.hypot(x - 22, z - 17);
    if (d > 13) continue;
    const born = 0.7 + d * 0.02;
    const k = seg(t, born, born + 0.7);
    if (k <= 0) continue;
    const rise = seg(t, born, 3.2) * (40 + pr() * 110);
    const p = P(x, 0, z);
    const r = 16 + 30 * k + rise * 0.22;
    const g = ctx.createRadialGradient(p[0], p[1] - rise, 0, p[0], p[1] - rise, r);
    g.addColorStop(0, rgba('#453C34', 0.55 * k));
    g.addColorStop(0.6, rgba('#6A5C4C', 0.34 * k));
    g.addColorStop(1, rgba('#6A5C4C', 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p[0], p[1] - rise, r, 0, 6.3); ctx.fill();
  }
}

function drawSteam(ctx, t) {
  if (t < 0.85) return;
  const pr = mulberry(41);
  const k0 = seg(t, 0.85, 1.4);
  for (let i = 0; i < 14; i++) {
    const x = 14 + pr() * 18, z = 10 + pr() * 14;
    const rise = seg(t, 0.9 + i * 0.03, 2.9) * (60 + pr() * 90);
    const b = P(x, 0, z);
    const r = 18 + 26 * (rise / 120);
    const g = ctx.createRadialGradient(b[0], b[1] - rise, 0, b[0], b[1] - rise, r);
    g.addColorStop(0, rgba('#F3EEE0', 0.30 * k0));
    g.addColorStop(1, rgba('#F3EEE0', 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(b[0], b[1] - rise, r, 0, 6.3); ctx.fill();
  }
}

// ---- frame ---------------------------------------------------------------
export function draw(ctx, t, lt) {
  const boxes = [];
  const damageT = lt;
  // camera: slow drift and a climb at the end
  CX = W * 0.50 - 34 * easeOut(seg(lt, 0, 3.0)) + 10 * Math.sin(lt * 0.5);
  CY = H * 0.13 - 20 * easeOut(seg(lt, 1.6, 3.0));
  S = 25.5 + 1.8 * easeOut(seg(lt, 0, 3.0));
  focusY = H * 0.54;

  drawGround(ctx);
  drawFlash(ctx, lt);
  drawBlastRing(ctx, lt);

  // depth-sorted world
  for (const b of build) {
    const dmg = (b.kind === 'house' || b.kind === 'temple') ? blastAt(b.x, b.z, damageT) : 0;
    // tilt-shift: blur rises with distance from the focus band
    const p = P(b.x, (b.h || 1) * 0.5, b.z);
    const dist = Math.abs(p[1] - focusY) / (H * 0.5);
    const blur = Math.pow(clamp((dist - 0.18) / 0.82), 1.4) * 5.6;
    ctx.save();
    if (blur > 0.35) ctx.filter = `blur(${blur.toFixed(2)}px)`;
    if (b.kind === 'house') drawHouse(ctx, b, dmg);
    else if (b.kind === 'temple') drawTemple(ctx, b);
    else if (b.kind === 'pagoda') drawPagoda(ctx, b);
    else if (b.kind === 'torii') drawTorii(ctx, b);
    else if (b.kind === 'tree') drawTree(ctx, b);
    ctx.restore();
  }

  for (const p of poles) drawPole(ctx, p);
  // wires
  ctx.save();
  ctx.strokeStyle = 'rgba(50,44,36,0.55)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < poles.length - 1; i++) {
    const a = P(poles[i].x + 1.0, 4.4, poles[i].z), b = P(poles[i + 1].x - 1.0, 4.4, poles[i + 1].z);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]);
    ctx.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 12, b[0], b[1]); ctx.stroke();
  }
  ctx.restore();

  drawPeople(ctx, lt, blastAt(22, 17, damageT));
  drawFires(ctx, lt);
  drawSmoke(ctx, lt);
  drawSteam(ctx, lt);

  // heat haze wash + grade
  ctx.save();
  if (lt > 0.5) {
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = rgba(C.ember, 0.18 * seg(lt, 0.5, 1.4));
    ctx.fillRect(0, 0, W, H);
  }
  // vignette
  const vg = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.4, W / 2, H * 0.5, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(30,22,16,0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // HUD: time code
  const secs = 11 * 3600 + 2 * 60 + Math.floor(seg(lt, 0, 3) * 8);
  const hh = String(Math.floor(secs / 3600)).padStart(2, '0');
  const mm = String(Math.floor((secs % 3600) / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');
  drawText(ctx, `${hh}:${mm}:${ss}`, W * 0.945, H * 0.09, { size: 26, weight: 'med', color: rgba(PAL.paper, 0.9), align: 'right' });
  drawText(ctx, 'NAGASAKI', W * 0.945, H * 0.125, { size: 15, weight: 'med', color: rgba(PAL.paper, 0.6), align: 'right' });
  boxes.push({ id: 'clock', text: `${hh}:${mm}:${ss}`, x: W * 0.86, y: H * 0.07, w: 160, h: 26, size: 26 });

  return boxes;
}

export function texts() { return []; }
