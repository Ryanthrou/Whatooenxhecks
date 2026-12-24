// The film. One timeline, seven acts, one finish. Every cut is on the circle.
import { weave, applyFinish } from './finish.js';
import { loadAssets } from './tex.js';
import { drawQuote } from './quote.js';
import * as a1 from './acts/a1-ember.js';
import * as a2 from './acts/a2-city.js';
import * as a3 from './acts/a3-core.js';
import * as a4 from './acts/a4-collapse.js';
import * as a5 from './acts/a5-street.js';
import * as a6 from './acts/a6-flash.js';
import * as a7 from './acts/a7-ash.js';

export const W = 1920, H = 1080;
export const DURATION = 10;

const ACTS = [
  { from: 0.0, to: 2.5, mod: a1, name: 'ember' },
  { from: 2.5, to: 3.5, mod: a2, name: 'city' },
  { from: 3.5, to: 5.6, mod: a3, name: 'core' },
  { from: 5.6, to: 6.0, mod: a4, name: 'collapse' },
  { from: 6.0, to: 7.5, mod: a5, name: 'street' },
  { from: 7.5, to: 8.8, mod: a6, name: 'flash' },
  { from: 8.8, to: 10.01, mod: a7, name: 'ash' },
];

export async function init() {
  await loadAssets('./');
  for (const a of ACTS) if (a.mod.init) a.mod.init();
}

export function actAt(t) {
  return ACTS.find(a => t >= a.from && t < a.to) || ACTS[ACTS.length - 1];
}

let last = [];
export function lastBoxes() { return last; }

export function drawFrame(ctx, t, canvas) {
  t = Math.max(0, Math.min(DURATION, t));
  const act = actAt(t);
  const wv = weave(t);

  ctx.save();
  // gate weave, with a hair of overscan so no edge shows
  ctx.translate(wv.x, wv.y);
  ctx.scale(1.014, 1.014);
  ctx.translate(-W * 0.007, -H * 0.007);
  const boxes = act.mod.draw(ctx, t, t - act.from) || [];
  ctx.restore();

  let all = boxes.slice();
  all = all.concat(drawQuote(ctx, t));

  applyFinish(ctx, t, canvas, {
    halation: act.name === 'street' || act.name === 'ash' ? 0.26 : 0.20,
    grain: 0.20,
  });
  last = all;
  return all;
}

export function textsAt(t) { return last; }
