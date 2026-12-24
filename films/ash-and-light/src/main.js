import { loadFonts } from './type.js';
import { initFinish } from './finish.js';
import * as film from './film.js';

let ctx = null, canvas = null;

export async function boot(c) {
  canvas = c;
  ctx = c.getContext('2d', { alpha: false, willReadFrequently: false });
  await loadFonts('./fonts/');
  await film.init();
  initFinish(c.width, c.height);
  render(0);
  return true;
}

export function render(t) {
  return film.drawFrame(ctx, t, canvas);
}

export function TEXTS(t) {
  render(t);
  return film.lastBoxes();
}
