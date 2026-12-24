// Film timeline. One page draws all three scenes; the harness screenshots
// window.render(t) for any t in [0, DURATION).
import { loadFonts } from './type.js';
import * as S1 from './s1-word.js';
import * as S2 from './s2-machine.js';
import * as S3 from './s3-town.js';

export const DURATION = 10;
export const SCENES = [
  { id: 'word', from: 0.0, to: 4.6, mod: S1 },
  { id: 'machine', from: 4.6, to: 7.4, mod: S2 },
  { id: 'town', from: 7.4, to: 10.0, mod: S3 },
];

let ctx = null;
let lastBoxes = [];

export async function start(canvas) {
  ctx = canvas.getContext('2d', { alpha: false });
  await loadFonts('./fonts/');
  for (const s of SCENES) if (s.mod.init) await s.mod.init();
  render(0);
  return true;
}

export function render(t) {
  const W = 1920, H = 1080;
  t = Math.max(0, Math.min(DURATION - 1e-4, t));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#080A0C';
  ctx.fillRect(0, 0, W, H);
  const s = SCENES.find(x => t < x.to) || SCENES[SCENES.length - 1];
  lastBoxes = s.mod.draw(ctx, t, t - s.from, W, H) || [];
  lastBoxes.scene = s.id;
  return lastBoxes;
}

// Text boxes of the current frame, for the overflow / safe-area check.
export function TEXTS(t) {
  render(t);
  return lastBoxes;
}
