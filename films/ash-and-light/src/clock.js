// The wall clock. It carries the circle from the collapse into the town and
// stays on screen, broken, to the last frame.
import { PAL, clamp, rgba } from './palette.js';
import { pattern, IMG } from './tex.js';

export function drawClock(ctx, cx, cy, R, hh, mm, o = {}) {
  const broken = o.broken || 0;

  // case
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.10, 0, 6.3);
  const cg = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  cg.addColorStop(0, '#3A3B38');
  cg.addColorStop(0.45, '#6C6A62');
  cg.addColorStop(0.75, '#2B2C29');
  cg.addColorStop(1, '#4A4944');
  ctx.fillStyle = cg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(12,12,10,0.75)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // dial
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, 6.3);
  const dg = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
  dg.addColorStop(0, '#FBF6EA');
  dg.addColorStop(0.75, '#EDE5D2');
  dg.addColorStop(1, '#D6CCB6');
  ctx.fillStyle = dg;
  ctx.fill();
  ctx.clip();

  // hour batons
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const r0 = R * 0.80, r1 = R * 0.90;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = i % 3 === 0 ? R * 0.035 : R * 0.018;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  // minute ticks
  for (let i = 0; i < 60; i++) {
    if (i % 5 === 0) continue;
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = 'rgba(26,30,32,0.55)';
    ctx.lineWidth = R * 0.008;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * R * 0.855, cy + Math.sin(a) * R * 0.855);
    ctx.lineTo(cx + Math.cos(a) * R * 0.90, cy + Math.sin(a) * R * 0.90);
    ctx.stroke();
  }

  // hands: hour then minute
  const hand = (frac, len, w, col) => {
    const a = frac * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(a) * R * 0.10, cy - Math.sin(a) * R * 0.10);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  };
  hand(((hh % 12) + mm / 60) / 12, R * 0.50, R * 0.055, PAL.ink);
  hand(mm / 60, R * 0.76, R * 0.035, PAL.ink);

  // pin
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.035, 0, 6.3);
  ctx.fillStyle = PAL.ink;
  ctx.fill();

  // glass
  const gl = ctx.createLinearGradient(cx - R, cy - R, cx + R * 0.5, cy + R);
  gl.addColorStop(0, 'rgba(255,255,255,0.30)');
  gl.addColorStop(0.35, 'rgba(255,255,255,0.04)');
  gl.addColorStop(0.6, 'rgba(255,255,255,0)');
  ctx.fillStyle = gl;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

  // spider crack when broken
  if (broken > 0.01) {
    ctx.strokeStyle = `rgba(20,22,20,${0.85 * broken})`;
    ctx.lineWidth = Math.max(1, R * 0.012);
    const r = (n) => (Math.sin(n * 91.7) * 43758.5) % 1;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.28 + 0.4;
      let px = cx + Math.cos(a) * R * 0.12, py = cy + Math.sin(a) * R * 0.12;
      ctx.beginPath();
      ctx.moveTo(px, py);
      for (let s = 1; s <= 3; s++) {
        px = cx + Math.cos(a + (r(i + s) - 0.5) * 0.5) * R * 0.42 * s;
        py = cy + Math.sin(a + (r(i + s + 3) - 0.5) * 0.5) * R * 0.42 * s;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }
  ctx.restore();

  // soot and dust over the glass
  if (o.grime) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, 6.3);
    ctx.clip();
    ctx.globalAlpha = 0.5 * o.grime;
    ctx.fillStyle = pattern(ctx, 'concrete', R * 0.006, cx, cy);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fill();
    ctx.restore();
  }
  void IMG;
  void clamp;
  void rgba;
}
