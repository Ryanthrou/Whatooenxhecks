// ACT 4 · 5.6–6.0  The core gives up its volume. Shell rails fall inward, the
// light shrinks to a pin, the pin goes out. Then nothing but black and silence.
import { PAL, seg, smooth, clamp, rgba } from '../palette.js';

const W = 1920, H = 1080;
const CX = W * 0.5, CY = H * 0.5;

export function init() {}

export function draw(ctx, t, lt) {
  ctx.fillStyle = '#040507';
  ctx.fillRect(0, 0, W, H);

  const k = smooth(seg(lt, 0.0, 0.30));
  const out = smooth(seg(lt, 0.26, 0.36));

  // shell rails imploding
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const sx = Math.cos(a) * 0.86, sy = Math.sin(a) * 0.86;
    const rr = 1 - k;
    const p0 = [CX + sx * 560 * rr, CY + sy * 380 * rr];
    const p1 = [CX + sx * 20, CY + sy * 14];
    ctx.strokeStyle = PAL.cool;
    ctx.globalAlpha = 0.35 * (1 - k) * out;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.lineTo(p1[0], p1[1]);
    ctx.stroke();
  }
  ctx.restore();

  // the pin of light
  if (out > 0.001) {
    const r = 90 * (1 - k) + 3;
    const g = ctx.createRadialGradient(CX, CY, 0, CX, CY, r * 7);
    g.addColorStop(0, `rgba(255,248,232,${out})`);
    g.addColorStop(0.12, `rgba(255,206,158,${out * 0.9})`);
    g.addColorStop(0.4, rgba(PAL.ember, out * 0.35));
    g.addColorStop(1, rgba(PAL.ember, 0));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(CX, CY, r * 7, 0, 6.3);
    ctx.fill();
    ctx.restore();
  }

  // flash frame at the bottom of the collapse
  if (lt > 0.30 && lt < 0.40) {
    const f = 1 - Math.abs((lt - 0.35) / 0.05);
    ctx.save();
    ctx.globalAlpha = clamp(f) * 0.9;
    ctx.fillStyle = '#FFF8EA';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  return [];
}

export function texts() { return []; }
