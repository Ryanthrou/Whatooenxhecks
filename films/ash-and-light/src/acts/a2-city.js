// ACT 2 · 2.5–3.5  Dive. The camera goes into the ember and the same dot field
// comes out the other side as a city seen from above, burning outward.
import { PAL, clamp, seg, smooth, easeInOut, mulberry, rgba } from '../palette.js';
import { dither, ditherFinish, ember } from '../plate.js';
import { IMG } from '../tex.js';

const W = 1920, H = 1080;

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// luminance of the city, 0..1, across the whole frame
function cityField(lt, ringR) {
  return (u, v) => {
    const x = (u - 0.5) * 2 * (16 / 9);
    const y = (v - 0.5) * 2;
    const ca = Math.cos(0.42), sa = Math.sin(0.42);
    const X = x * ca - y * sa, Y = x * sa + y * ca;
    const d = Math.hypot(X, Y);

    const rv = Math.abs(Y + 0.30 + 0.10 * Math.sin(X * 1.7));
    if (rv < 0.045) return 0.04;

    const G = 20;
    const bx = Math.floor(X * G + 90), by = Math.floor(Y * G + 90);
    const fx = X * G + 90 - bx, fy = Y * G + 90 - by;
    const cX = (bx - 90 + 0.5) / G, cY = (by - 90 + 0.5) / G;
    const cd = Math.hypot(cX, cY);
    const street = fx < 0.13 || fy < 0.13;

    let l;
    const tail = ringR - 0.20;
    if (cd < tail) {
      // burnt out: ash, a few embers still going
      l = 0.028 + (hash(bx * 2.3, by * 4.1) > 0.955 ? 0.34 : 0);
    } else if (cd < ringR) {
      // the fire front
      l = 0.40 + 0.60 * hash(bx * 3.1, by * 5.7);
    } else {
      // intact city, dark, a few windows
      l = 0.045 + hash(bx, by) * 0.055;
      if (hash(bx + 7, by + 13) > 0.972) l += 0.5;
    }
    if (street) l = cd < ringR ? 0.22 : 0.30;
    const flick = 0.8 + 0.2 * hash(Math.floor(X * 120 + lt * 9), Math.floor(Y * 120));
    l *= flick;
    return l;
  };
}

export function init() {}

export function draw(ctx, t, lt) {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  const plunge = smooth(seg(lt, 0.0, 0.30));
  const emerge = smooth(seg(lt, 0.26, 0.52));
  const ringR = 0.10 + 1.05 * easeInOut(seg(lt, 0.30, 1.0));

  if (plunge < 1) {
    const r = 60 + 1500 * Math.pow(plunge, 2.2);
    ember(ctx, W * 0.5, H * 0.55, r, t, { hot: 1, alpha: 1 - emerge * 0.15 });
  }

  if (emerge > 0.001) {
    const zoom = 2.9 - 1.9 * (1 - Math.pow(1 - seg(lt, 0.26, 0.66), 2));
    dither(ctx, {
      src: cityField(lt, ringR),
      zoom,
      grid: 4,
      light: null,
      tone: { lo: 0.02, hi: 0.92, gamma: 1.05 },
    });
    ditherFinish(ctx, IMG.paper, W, H, 0.8);
    const px = ringR * 540;
    const tg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.max(0, px - 90), W * 0.5, H * 0.5, px + 90);
    tg.addColorStop(0, 'rgba(226,96,60,0)');
    tg.addColorStop(0.5, rgba(PAL.ember, 0.45 * emerge));
    tg.addColorStop(1, 'rgba(226,96,60,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = tg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const g = ctx.createRadialGradient(W * 0.5, H * 0.5, 0, W * 0.5, H * 0.5, W * 0.62);
    g.addColorStop(0, rgba(PAL.ember, 0.12 * emerge));
    g.addColorStop(0.45, rgba(PAL.ember, 0.07 * emerge));
    g.addColorStop(1, rgba(PAL.ember, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (lt < 0.42) {
    const k = 1 - seg(lt, 0.08, 0.42);
    const g = ctx.createRadialGradient(W * 0.5, H * 0.55, 0, W * 0.5, H * 0.55, W * 0.45);
    g.addColorStop(0, `rgba(255,248,232,${0.95 * k})`);
    g.addColorStop(0.4, `rgba(255,210,150,${0.5 * k})`);
    g.addColorStop(1, 'rgba(255,180,120,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (emerge > 0.2) {
    const r = mulberry(17);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 90; i++) {
      const a = r() * 6.28, rr = Math.sqrt(r()) * ringR * 0.95;
      const x = W * 0.5 + Math.cos(a) * rr * (W * 0.5) * 0.55;
      const y = H * 0.5 + Math.sin(a) * rr * H * 0.55;
      ctx.globalAlpha = (0.25 + r() * 0.6) * emerge * (1 - seg(lt, 0.75, 1.0));
      ctx.fillStyle = r() > 0.4 ? '#FFD9A0' : PAL.ember;
      const s = 1.5 + r() * 2.5;
      ctx.fillRect(x, y, s, s);
    }
    ctx.restore();
  }
  return [];
}

export function texts() { return []; }
