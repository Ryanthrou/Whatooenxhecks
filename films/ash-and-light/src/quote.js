// The quote. One line, word by word with the voice, DEATH and WORLDS larger.
// It lives at film level so it survives the match cut from the face into the fire.
import { PAL, seg, smooth, clamp } from './palette.js';
import { drawTokens } from './type.js';

const W = 1920, H = 1080;
const BASE = 46, BIG = 78;

const WORDS = [
  { s: 'NOW', t: 0.72, size: BASE },
  { s: 'I', t: 0.94, size: BASE },
  { s: 'AM', t: 1.08, size: BASE },
  { s: 'BECOME', t: 1.28, size: BASE },
  { s: 'DEATH', t: 1.92, size: BIG },
  { s: 'THE', t: 2.62, size: BASE, line: 2 },
  { s: 'DESTROYER', t: 2.78, size: BASE, line: 2 },
  { s: 'OF', t: 3.04, size: BASE, line: 2 },
  { s: 'WORLDS', t: 3.18, size: BIG, line: 2 },
];

export function drawQuote(ctx, t) {
  if (t < 0.66 || t > 3.62) return [];
  const boxes = [];
  const fade = 1 - smooth(seg(t, 3.30, 3.58));

  // burn-in scrim so bone type holds against paper, coat and fire alike
  const g = ctx.createLinearGradient(0, H * 0.52, 0, H);
  g.addColorStop(0, 'rgba(4,6,8,0)');
  g.addColorStop(0.45, `rgba(4,6,8,${0.62 * fade})`);
  g.addColorStop(1, `rgba(4,6,8,${0.90 * fade})`);
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(0, H * 0.52, W, H * 0.48);
  ctx.restore();

  const mk = (line, y) => WORDS.filter(w => (w.line || 1) === line).map(w => {
    const a = smooth(seg(t, w.t, w.t + 0.13)) * fade;
    const rise = (1 - smooth(seg(t, w.t, w.t + 0.20))) * 16;
    return {
      s: w.s, size: w.size, weight: 'bold',
      alpha: a, dy: rise,
    };
  });

  const l1 = mk(1, 0);
  const r1 = drawTokens(ctx, l1, W / 2, H * 0.815, BASE, { color: PAL.bone, alpha: 1 });
  boxes.push(...r1.boxes.filter(b => b.w > 0));

  const l2 = mk(2, 0);
  if (l2.some(w => w.alpha > 0.01)) {
    const r2 = drawTokens(ctx, l2, W / 2, H * 0.912, BASE, { color: PAL.bone, alpha: 1 });
    boxes.push(...r2.boxes.filter(b => b.w > 0));
  }
  void clamp;
  return boxes;
}
