// ACT 1 · 0.0–2.5  The match. The ember is the only light; the face is built out
// of dither dots around it. On "Death" the brow closes and the eyes go.
import { PAL, clamp, seg, smooth, easeOut, mulberry, rgba } from '../palette.js';
import { IMG } from '../tex.js';
import { makeField, dither, ditherFinish, ember } from '../plate.js';

const W = 1920, H = 1080;
const CROP = { x: 420, y: 130, w: 2440, h: 1373 };

let field = null;
export function init() {
  if (IMG.portrait) field = makeField(IMG.portrait, CROP, 520, 292);
}

function smoke(ctx, cx, cy, t, amt) {
  if (amt <= 0.01) return;
  const r = mulberry(41);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 16; i++) {
    const ph = (t * 0.20 + i / 16) % 1;
    const rise = ph * 420;
    const x = cx + Math.sin(ph * 5 + i) * (46 + ph * 120) + (r() - 0.5) * 30;
    const y = cy - rise;
    const rad = 34 + ph * 130;
    const a = (1 - ph) * 0.14 * amt;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(214,208,196,${a})`);
    g.addColorStop(1, 'rgba(214,208,196,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, 6.3);
    ctx.fill();
  }
  ctx.restore();
}

export function draw(ctx, t, lt) {
  ctx.fillStyle = '#05070A';
  ctx.fillRect(0, 0, W, H);
  if (!field) return [];

  const strike = smooth(seg(lt, 0.02, 0.20));
  const lit = smooth(seg(lt, 0.50, 1.45));
  const death = smooth(seg(lt, 1.86, 2.16));
  const pull = easeOut(seg(lt, 0.30, 2.50));
  const zoom = 1.34 - 0.34 * pull;
  const flick = 1 + 0.06 * Math.sin(lt * 21) + 0.035 * Math.sin(lt * 47);

  // the plate: dots assemble outward from the ember as the camera pulls back
  dither(ctx, {
    src: field,
    zoom,
    panX: 0.5,
    panY: 0.5,
    grid: 4,
    light: { u: 0.5, v: 0.585, r: 0.56, gain: 1.42 * flick },
    assemble: { p: smooth(seg(lt, 0.42, 1.95)), max: 1.6, fall: 0.34 },
    tone: { lo: 0.01, hi: 0.80, gamma: 1.42 },
  });
  ditherFinish(ctx, IMG.paper, W, H, 1);

  // brow shadow: on DEATH the brim of shadow drops over the eyes
  if (death > 0.01) {
    const cy = H * 0.355, hh = H * (0.075 + 0.075 * death);
    const g = ctx.createLinearGradient(0, cy - hh * 1.8, 0, cy + hh * 1.5);
    g.addColorStop(0, 'rgba(6,8,10,0)');
    g.addColorStop(0.42, `rgba(6,8,10,${0.86 * death})`);
    g.addColorStop(0.72, `rgba(6,8,10,${0.62 * death})`);
    g.addColorStop(1, 'rgba(6,8,10,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = g;
    ctx.fillRect(0, cy - hh * 1.8, W, hh * 3.3);
    ctx.restore();
    const eg = ctx.createRadialGradient(W * 0.5, H * 0.35, 10, W * 0.5, H * 0.35, W * 0.26);
    eg.addColorStop(0, `rgba(6,8,10,${0.68 * death})`);
    eg.addColorStop(0.55, `rgba(6,8,10,${0.34 * death})`);
    eg.addColorStop(1, 'rgba(6,8,10,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = eg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // the match: a dark stick under the flame, so the light has a source
  const mx = W * 0.5, my = H * 0.585;
  ctx.save();
  ctx.strokeStyle = '#0A0C0E';
  ctx.lineCap = 'round';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(mx, my + 4);
  ctx.quadraticCurveTo(mx + 16, my + 120, mx + 30, my + 250);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(226,96,60,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mx - 3, my + 10);
  ctx.quadraticCurveTo(mx + 13, my + 120, mx + 27, my + 250);
  ctx.stroke();
  ctx.restore();

  // the ember — the film's first circle, dead centre
  const er = (22 + 6 * Math.sin(lt * 12.5) + 3 * Math.sin(lt * 27)) * (0.45 + 0.55 * strike) * (0.8 + 0.2 * lit);
  ember(ctx, mx, my - 6, er, t, { hot: 0.55 + 0.45 * strike, alpha: 1 });

  // match-strike sparks
  if (lt < 0.45) {
    const k = 1 - seg(lt, 0.02, 0.45);
    const r = mulberry(9);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 22; i++) {
      const a = r() * 6.28, d = 20 + r() * 150 * (1 - k * 0.4);
      const x = mx + Math.cos(a) * d, y = my + Math.sin(a) * d * 0.6;
      ctx.globalAlpha = k * (0.3 + r() * 0.7);
      ctx.fillStyle = r() > 0.5 ? '#FFE2AC' : PAL.ember;
      ctx.fillRect(x, y, 1.6 + r() * 2.2, 1.6 + r() * 2.2);
    }
    ctx.restore();
  }

  smoke(ctx, mx, my - 40, t, smooth(seg(lt, 0.55, 1.5)));

  // the lamp itself: a warm pool under the ember
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(mx, my, 0, mx, my, H * 0.75);
  g.addColorStop(0, rgba(PAL.ember, 0.10 * (0.4 + strike)));
  g.addColorStop(1, rgba(PAL.ember, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  void clamp;
  return [];
}

export function texts() { return []; }
