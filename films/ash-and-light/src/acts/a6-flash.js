// ACT 6 · 7.5–8.8  The minute falls. White, and silence. Then the people are
// simply not there, and their shadows are. Afterwards the wave arrives: tiles
// peel, screens burst, dust rolls through the street.
import { PAL, clamp, seg, smooth, easeOut, mulberry, rgba } from '../palette.js';
import { drawClock } from '../clock.js';
import { scene, CLK, wallPt } from './a5-street.js';

const W = 1920, H = 1080;

export function init() {}

function shadowsOnWall(ctx, k) {
  if (k <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = 0.86 * k;
  ctx.globalCompositeOperation = 'multiply';
  ctx.filter = 'blur(2.4px)';
  ctx.fillStyle = '#2B2721';

  // a human silhouette: head, shoulders, tapering body, two legs, a lean
  const fig = (u, v, s, lean) => {
    const p = wallPt(u, v);
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.rotate(lean);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.ellipse(0, -104, 15, 19, -0.1, 0, 6.3);       // head
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-13, -88);
    ctx.quadraticCurveTo(-24, -84, -27, -70);          // left shoulder
    ctx.quadraticCurveTo(-22, -56, -19, -44);
    ctx.lineTo(-16, -6);                               // left leg
    ctx.lineTo(-4, -6);
    ctx.lineTo(-2, -44);
    ctx.lineTo(4, -44);
    ctx.lineTo(9, -6);
    ctx.lineTo(20, -6);
    ctx.lineTo(18, -52);
    ctx.quadraticCurveTo(23, -66, 26, -74);            // right shoulder
    ctx.quadraticCurveTo(20, -86, 12, -88);
    ctx.closePath();
    ctx.fill();
    // arm hanging
    ctx.beginPath();
    ctx.moveTo(-25, -70);
    ctx.quadraticCurveTo(-31, -44, -27, -18);
    ctx.lineTo(-19, -18);
    ctx.quadraticCurveTo(-21, -44, -18, -66);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  fig(0.205, 0.255, 1.0, -0.05);
  fig(0.285, 0.310, 0.86, 0.07);
  fig(0.135, 0.235, 0.72, 0.02);
  ctx.restore();
}

function debris(ctx, k, t) {
  if (k <= 0.01) return;
  const r = mulberry(61);
  ctx.save();
  for (let i = 0; i < 96; i++) {
    const a = -0.5 + r() * 1.1;
    const sp = 0.35 + r() * 0.8;
    const d = (t * sp * 900) % 1500;
    const x = W * 0.72 - Math.cos(a) * d * 0.9;
    const y = H * 0.30 + Math.sin(a) * d * 0.5 + Math.pow(d / 1500, 2) * 700;
    const s = 12 + r() * 46;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(r() * 6.3 + t * (r() - 0.5) * 6);
    ctx.globalAlpha = clamp(k * (1 - d / 1500)) * 0.9;
    ctx.fillStyle = r() > 0.5 ? '#3A342C' : '#6E6354';
    ctx.fillRect(-s / 2, -s / 4, s, s / 2);
    ctx.restore();
  }
  ctx.restore();
}

function dust(ctx, k, t) {
  if (k <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const r = mulberry(83);
  for (let i = 0; i < 40; i++) {
    const ph = (t * 0.5 + i / 40) % 1;
    const x = W * 0.55 + (r() - 0.5) * W * 0.7 - ph * 200;
    const y = H * 0.55 + (r() - 0.5) * H * 0.6 + ph * 60;
    const rad = 90 + ph * 260;
    const a = (1 - ph) * 0.16 * k;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(214,200,172,${a})`);
    g.addColorStop(1, 'rgba(214,200,172,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, 6.3);
    ctx.fill();
  }
  ctx.restore();
}

export function draw(ctx, t, lt) {
  ctx.fillStyle = '#0B0C0D';
  ctx.fillRect(0, 0, W, H);

  const flash = lt < 0.14 ? smooth(seg(lt, 0.055, 0.10)) : 1 - smooth(seg(lt, 0.14, 0.50));
  const gone = smooth(seg(lt, 0.10, 0.18));
  const wave = smooth(seg(lt, 0.58, 0.95));
  const shake = wave * (1 - smooth(seg(lt, 1.0, 1.3)));

  const sx = Math.sin(lt * 61) * 9 * shake + Math.sin(lt * 37) * 5 * shake;
  const sy = Math.cos(lt * 53) * 7 * shake + Math.cos(lt * 29) * 4 * shake;

  ctx.save();
  ctx.translate(sx, sy);
  scene(ctx, 1, { people: gone < 0.5 });
  shadowsOnWall(ctx, gone);
  debris(ctx, wave, t);
  dust(ctx, wave, t);

  // clock: 11:01 -> 11:02 on the beat, then cracked by the wave
  const min = lt < 0.055 ? 1 : 2;
  drawClock(ctx, CLK.x, CLK.y, CLK.r, 11, min, { broken: wave * 0.8 });
  ctx.restore();

  // bleach: the world goes white, and comes back too bright
  const bleach = Math.max(flash, 0.40 * (1 - smooth(seg(lt, 0.18, 0.95))) * gone);
  if (bleach > 0.002) {
    ctx.save();
    ctx.globalAlpha = clamp(bleach);
    ctx.fillStyle = '#FFF9EC';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // the wave itself: a luminous front rolling through
  if (wave > 0.01 && wave < 0.99) {
    const fx = W * (0.15 + wave * 1.1);
    const g = ctx.createLinearGradient(fx - 160, 0, fx + 60, 0);
    g.addColorStop(0, 'rgba(255,240,214,0)');
    g.addColorStop(0.7, `rgba(255,240,214,${0.20 * (1 - wave)})`);
    g.addColorStop(1, 'rgba(255,240,214,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  void easeOut; void rgba;
  return [];
}

export function texts() { return []; }
