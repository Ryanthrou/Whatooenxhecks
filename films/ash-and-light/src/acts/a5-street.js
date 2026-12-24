// ACT 5 · 6.0–7.5  Nagasaki, morning, low and close. Hills, laundry, a bicycle,
// a tram, small people. Rack focus from the street to the wall clock at 11:01.
import { PAL, clamp, seg, smooth, easeInOut, mulberry, rgba } from '../palette.js';
import { pattern, IMG } from '../tex.js';
import { drawClock } from '../clock.js';

const W = 1920, H = 1080;
const VP = { x: W * 0.30, y: H * 0.545 };
export const CLK = { x: W * 0.5, y: H * 0.5, r: 152 };

// wall face: near vertical edge -> far vertical edge (receding right)
export const WN = { x: W * 0.455, t: H * 0.015, b: H * 1.10 };
const WF = { x: W * 1.10, t: H * 0.20, b: H * 0.98 };
export const wallPt = (u, v) => [
  WN.x + (WF.x - WN.x) * u,
  (WN.t + (WF.t - WN.t) * u) * (1 - v) + (WN.b + (WF.b - WN.b) * u) * v,
];

export function init() {}

function sky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.58);
  g.addColorStop(0, '#A9B7BE');
  g.addColorStop(0.45, '#CBD0C6');
  g.addColorStop(0.78, '#E7DCC2');
  g.addColorStop(1, '#F2E4C6');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H * 0.60);
  // low sun, left, behind the hill line
  const sx = W * 0.16, sy = H * 0.40;
  const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, W * 0.34);
  sg.addColorStop(0, 'rgba(255,246,224,0.95)');
  sg.addColorStop(0.25, 'rgba(255,232,186,0.55)');
  sg.addColorStop(1, 'rgba(255,226,180,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, W, H * 0.75);
  ctx.restore();
}

function hills(ctx) {
  const ridge = (yBase, amp, col, seed, freq) => {
    const r = mulberry(seed);
    ctx.beginPath();
    ctx.moveTo(-20, H);
    for (let x = -20; x <= W + 20; x += 26) {
      const n = Math.sin(x * freq + seed) * amp + Math.sin(x * freq * 2.7 + seed * 3) * amp * 0.35;
      ctx.lineTo(x, yBase + n + (r() - 0.5) * 2);
    }
    ctx.lineTo(W + 20, H);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };
  ridge(H * 0.435, 26, '#8C9484', 3, 0.0032);
  ridge(H * 0.475, 20, '#6E7A6C', 7, 0.0045);
  ridge(H * 0.515, 14, '#525E53', 11, 0.0065);
}

function town(ctx, focus) {
  ctx.save();
  ctx.filter = `blur(${(2.0 * focus).toFixed(2)}px)`;
  // roofs stepping down to the street
  const r = mulberry(31);
  for (let i = 0; i < 14; i++) {
    const px = 20 + i * 60 + (r() - 0.5) * 26;
    const py = H * 0.545 - (r() * 30);
    const w = 62 + r() * 46, h = 26 + r() * 18;
    ctx.fillStyle = '#4A4C44';
    ctx.fillRect(px, py, w, h);
    // tiled roof
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(px - 8, py);
    ctx.lineTo(px + w / 2, py - 22 - r() * 8);
    ctx.lineTo(px + w + 8, py);
    ctx.closePath();
    ctx.fillStyle = pattern(ctx, 'rooftile', 0.16, px, py);
    ctx.fill();
    ctx.fillStyle = 'rgba(58,62,58,0.45)';
    ctx.fill();
    ctx.restore();
  }
  void IMG;
  ctx.restore();
}

function street(ctx, focus) {
  ctx.save();
  ctx.filter = `blur(${(3.4 * focus).toFixed(2)}px)`;
  // road
  ctx.beginPath();
  ctx.moveTo(-40, H + 20);
  ctx.lineTo(VP.x, VP.y);
  ctx.lineTo(W * 0.62, H + 20);
  ctx.closePath();
  ctx.fillStyle = pattern(ctx, 'asphalt', 0.5, 0, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(120,112,96,0.42)';
  ctx.fill();

  // kerb and rails, converging
  const rail = (off, col, w) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(VP.x + off * 0.02, VP.y);
    ctx.lineTo(VP.x + off, H + 30);
    ctx.stroke();
  };
  rail(-150, 'rgba(40,42,40,0.55)', 5);
  rail(-120, 'rgba(40,42,40,0.55)', 5);
  rail(210, 'rgba(40,42,40,0.45)', 4);
  rail(238, 'rgba(40,42,40,0.45)', 4);

  // tram, mid distance
  const tx = VP.x - 40, ty = H * 0.505, tw = 150, th = 74;
  ctx.fillStyle = '#3E423C';
  ctx.fillRect(tx, ty - th, tw, th);
  ctx.fillStyle = '#D9D2BC';
  ctx.fillRect(tx + 6, ty - th + 8, tw - 12, 20);
  ctx.fillStyle = '#2F332E';
  for (let i = 0; i < 5; i++) ctx.fillRect(tx + 10 + i * 27, ty - th + 10, 18, 16);
  ctx.fillStyle = '#6B6F64';
  ctx.fillRect(tx - 6, ty - th - 8, tw + 12, 10);
  // long shadow toward camera
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#3A3F3A';
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx + tw, ty);
  ctx.lineTo(W * 0.52, H);
  ctx.lineTo(W * 0.30, H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function people(ctx, focus) {
  ctx.save();
  ctx.filter = `blur(${(2.8 * focus).toFixed(2)}px)`;
  const fig = (x, y, h, lean) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(lean);
    ctx.fillStyle = '#2A2E2C';
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.86, h * 0.10, h * 0.11, 0, 0, 6.3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-h * 0.11, -h * 0.74);
    ctx.lineTo(h * 0.11, -h * 0.74);
    ctx.lineTo(h * 0.07, -h * 0.28);
    ctx.lineTo(-h * 0.07, -h * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-h * 0.07, -h * 0.30, h * 0.055, h * 0.30);
    ctx.fillRect(h * 0.015, -h * 0.30, h * 0.055, h * 0.30);
    ctx.restore();
    // shadow
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#3A3F3A';
    ctx.beginPath();
    ctx.ellipse(x + h * 0.5, y + 2, h * 0.55, h * 0.07, 0, 0, 6.3);
    ctx.fill();
    ctx.restore();
  };
  fig(W * 0.315, H * 0.845, 132, 0.02);
  fig(VP.x + 70, H * 0.63, 74, 0.04);
  fig(VP.x + 118, H * 0.645, 66, -0.02);
  fig(VP.x + 152, H * 0.655, 58, 0.03);
  ctx.restore();
}

function poles(ctx, focus) {
  ctx.save();
  ctx.filter = `blur(${(2.2 * focus).toFixed(2)}px)`;
  const px = [W * 0.055, W * 0.175, W * 0.285];
  const py = [H * 0.93, H * 0.72, H * 0.60];
  const pt = [H * 0.10, H * 0.26, H * 0.38];
  px.forEach((x, i) => {
    ctx.strokeStyle = '#3B3A34';
    ctx.lineWidth = 7 - i * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, py[i]);
    ctx.lineTo(x, pt[i]);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 26, pt[i] + 26);
    ctx.lineTo(x + 26, pt[i] + 26);
    ctx.stroke();
  });
  // wires
  ctx.strokeStyle = 'rgba(38,40,38,0.75)';
  ctx.lineWidth = 1.6;
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    for (let i = 0; i < px.length - 1; i++) {
      const x0 = px[i], y0 = pt[i] + 28 + k * 9, x1 = px[i + 1], y1 = pt[i + 1] + 28 + k * 9;
      for (let s = 0; s <= 12; s++) {
        const u = s / 12;
        const x = x0 + (x1 - x0) * u;
        const y = y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * 14;
        s ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

function laundry(ctx, focus) {
  ctx.save();
  ctx.filter = `blur(${(2.4 * focus).toFixed(2)}px)`;
  const x0 = W * 0.175, x1 = W * 0.285;
  const y0 = H * 0.325, y1 = H * 0.415;
  // the line itself
  ctx.strokeStyle = 'rgba(40,42,38,0.6)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let s = 0; s <= 16; s++) {
    const u = s / 16;
    const x = x0 + (x1 - x0) * u;
    const y = y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * 8;
    s ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
  const r = mulberry(77);
  const cols = ['#E9E1CB', '#C9C0A6', '#AEB9B7', '#DCC7AC', '#BDB6A6', '#D8D2C0'];
  for (let i = 0; i < 8; i++) {
    const u = (i + 0.5) / 8;
    const x = x0 + (x1 - x0) * u;
    const y = y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * 8;
    const w = 26 + r() * 22, h = 40 + r() * 40;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((r() - 0.5) * 0.12);
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    ctx.quadraticCurveTo(0, -5, w / 2, 0);
    ctx.lineTo(w / 2 + (r() - 0.5) * 10, h);
    ctx.quadraticCurveTo(0, h + 9, -w / 2 + (r() - 0.5) * 10, h);
    ctx.closePath();
    ctx.fill();
    // fold shadow
    ctx.fillStyle = 'rgba(66,62,50,0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(w / 2, 0);
    ctx.lineTo(w / 2 + 3, h);
    ctx.lineTo(0, h + 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function bicycle(ctx, focus) {
  ctx.save();
  ctx.filter = `blur(${(1.2 * focus).toFixed(2)}px)`;
  const bx = W * 0.395, by = H * 0.935;
  ctx.translate(bx, by);
  ctx.rotate(-0.05);
  ctx.scale(1.15, 1.15);
  const wheel = (x) => {
    ctx.beginPath(); ctx.arc(x, -44, 44, 0, 6.3);
    ctx.strokeStyle = '#22251F'; ctx.lineWidth = 7; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, -44, 38, 0, 6.3);
    ctx.strokeStyle = 'rgba(210,200,178,0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = '#2A2D26'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.28;
      ctx.beginPath();
      ctx.moveTo(x, -44);
      ctx.lineTo(x + Math.cos(a) * 37, -44 + Math.sin(a) * 37);
      ctx.stroke();
    }
  };
  wheel(-56); wheel(62);
  ctx.strokeStyle = '#23261F'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-56, -44); ctx.lineTo(-4, -96); ctx.lineTo(48, -100);
  ctx.moveTo(-4, -96); ctx.lineTo(26, -44);
  ctx.moveTo(-56, -44); ctx.lineTo(26, -44);
  ctx.moveTo(48, -100); ctx.lineTo(62, -44);
  ctx.stroke();
  // saddle, bars, basket
  ctx.fillStyle = '#2A2D26';
  ctx.beginPath(); ctx.ellipse(-8, -100, 15, 5, -0.1, 0, 6.3); ctx.fill();
  ctx.strokeStyle = '#23261F'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(48, -100); ctx.lineTo(62, -122); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(48, -122); ctx.lineTo(76, -122); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,110,88,0.85)'; ctx.lineWidth = 2.5;
  ctx.strokeRect(58, -122, 34, 26);
  // shadow on the ground
  ctx.save();
  ctx.rotate(0.05);
  ctx.globalAlpha = 0.30;
  ctx.fillStyle = '#2E332D';
  ctx.beginPath(); ctx.ellipse(4, 2, 96, 14, 0, 0, 6.3); ctx.fill();
  ctx.restore();
  ctx.restore();
}

export function wall(ctx, focus) {
  ctx.save();
  ctx.filter = `blur(${(6.5 * (1 - focus)).toFixed(2)}px)`;
  // face
  ctx.beginPath();
  ctx.moveTo(WN.x, WN.t);
  ctx.lineTo(WF.x, WF.t);
  ctx.lineTo(WF.x, WF.b);
  ctx.lineTo(WN.x, WN.b);
  ctx.closePath();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = pattern(ctx, 'plaster', 0.55, 0, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(214,201,174,0.34)';
  ctx.fill();
  // vertical boards receding
  for (let i = 1; i < 16; i++) {
    const u = i / 16;
    const a = wallPt(u, 0), b = wallPt(u, 1);
    ctx.strokeStyle = i % 4 === 0 ? 'rgba(48,44,36,0.55)' : 'rgba(70,64,52,0.30)';
    ctx.lineWidth = i % 4 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
  // raking sunlight across the boards
  const sun = ctx.createLinearGradient(WN.x, 0, WF.x, 0);
  sun.addColorStop(0, 'rgba(255,238,206,0.30)');
  sun.addColorStop(0.35, 'rgba(255,232,196,0.10)');
  sun.addColorStop(1, 'rgba(96,88,72,0.34)');
  ctx.fillStyle = sun;
  ctx.fill();
  // weather stains and a long shadow from the eave
  const sh = ctx.createLinearGradient(0, H * 0.02, 0, H * 0.55);
  sh.addColorStop(0, 'rgba(28,30,26,0.55)');
  sh.addColorStop(1, 'rgba(28,30,26,0)');
  ctx.fillStyle = sh;
  ctx.fill();
  ctx.restore();
  // a doorway and its frame, so the wall has a reason to be there
  ctx.save();
  const q = (u0, u1, v0, v1, fill, stroke, lw) => {
    const a = wallPt(u0, v0), b = wallPt(u1, v0), c = wallPt(u1, v1), d = wallPt(u0, v1);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  };
  q(0.34, 0.60, 0.30, 1.02, '#241F19', null);
  q(0.34, 0.60, 0.30, 1.02, null, 'rgba(52,44,34,0.9)', 5);
  // inner glow deep in the room
  const ig = ctx.createLinearGradient(0, H * 0.55, 0, H * 0.92);
  ig.addColorStop(0, 'rgba(96,74,48,0.35)');
  ig.addColorStop(1, 'rgba(24,20,16,0)');
  q(0.35, 0.59, 0.34, 1.0, ig, null);
  // sliding screen frame
  ctx.strokeStyle = 'rgba(120,102,78,0.55)';
  ctx.lineWidth = 2.4;
  q(0.47, 0.47, 0.31, 1.01, null, 'rgba(120,102,78,0.5)', 2.4);
  q(0.34, 0.60, 0.52, 0.52, null, 'rgba(120,102,78,0.5)', 2.4);
  // weathering streaks under the eave
  for (let i = 0; i < 26; i++) {
    const u = 0.03 + (i / 26) * 0.94;
    const a = wallPt(u, 0.12), b = wallPt(u + 0.006, 0.42 + (i % 5) * 0.04);
    ctx.strokeStyle = `rgba(96,86,68,${0.05 + (i % 3) * 0.03})`;
    ctx.lineWidth = 2 + (i % 4);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  }
  // stone base
  q(0.0, 1.0, 0.955, 1.0, 'rgba(74,68,56,0.85)', null);
  ctx.restore();

  // top eave board
  ctx.beginPath();
  ctx.moveTo(WN.x - 14, WN.t);
  ctx.lineTo(WF.x, WF.t - 6);
  ctx.lineTo(WF.x, WF.t + 16);
  ctx.lineTo(WN.x - 14, WN.t + 20);
  ctx.closePath();
  ctx.fillStyle = '#2F2C26';
  ctx.fill();
  ctx.restore();
}

export function bracket(ctx, focus) {
  ctx.save();
  ctx.filter = `blur(${(6.5 * (1 - focus)).toFixed(2)}px)`;
  const ax = WN.x + 12;
  const ay = CLK.y - CLK.r * 1.02;
  ctx.strokeStyle = '#1E201B';
  ctx.lineCap = 'round';
  // top arm into the wall
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(ax + 10, ay - 6);
  ctx.lineTo(CLK.x, ay - 6);
  ctx.stroke();
  // diagonal brace
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(ax + 6, ay - 4);
  ctx.lineTo(CLK.x - 34, ay + 52);
  ctx.stroke();
  // wall plate
  ctx.fillStyle = '#1E201B';
  ctx.fillRect(ax - 10, ay - 34, 16, 56);
  // hang rod to the clock
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(CLK.x, ay - 4);
  ctx.lineTo(CLK.x, CLK.y - CLK.r * 1.10);
  ctx.stroke();
  ctx.restore();
}

function dust(ctx, t) {
  const r = mulberry(5);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 60; i++) {
    const x = r() * W, y = H * 0.25 + r() * H * 0.65;
    const s = 1 + r() * 2.2;
    const a = 0.10 + 0.20 * Math.abs(Math.sin(t * 0.6 + i));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#FFF3D8';
    ctx.beginPath();
    ctx.arc(x + Math.sin(t * 0.5 + i) * 6, y + Math.cos(t * 0.4 + i) * 8, s, 0, 6.3);
    ctx.fill();
  }
  ctx.restore();
}

export function scene(ctx, focus, opts = {}) {
  sky(ctx);
  hills(ctx);
  town(ctx, focus);
  street(ctx, focus);
  if (opts.people !== false) people(ctx, focus);
  poles(ctx, focus);
  laundry(ctx, focus);
  bicycle(ctx, focus);
  wall(ctx, focus);
  bracket(ctx, focus);
}

export function draw(ctx, t, lt) {
  ctx.fillStyle = '#0B0C0D';
  ctx.fillRect(0, 0, W, H);
  const focus = smooth(seg(lt, 0.50, 1.22));

  scene(ctx, focus);

  // the clock: circle at centre, coming into focus
  ctx.save();
  ctx.filter = `blur(${(7.0 * (1 - focus)).toFixed(2)}px)`;
  drawClock(ctx, CLK.x, CLK.y, CLK.r, 11, 1, {});
  ctx.restore();

  dust(ctx, t);

  // grade: hold the blacks, warm the light
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  const vg = ctx.createLinearGradient(0, H * 0.35, 0, H);
  vg.addColorStop(0, 'rgba(255,244,222,1)');
  vg.addColorStop(1, 'rgba(206,196,172,1)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  void easeInOut; void clamp;
  return [];
}

export function texts() { return []; }
