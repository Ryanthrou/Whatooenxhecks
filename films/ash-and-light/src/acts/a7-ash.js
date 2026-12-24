// ACT 7 · 8.8–10  Steam, smoke, falling ash. A slow push in to the broken clock,
// still at 11:02, the one-legged Sanno torii soft behind it. Then the date.
import { PAL, clamp, seg, smooth, easeInOut, mulberry, rgba } from '../palette.js';
import { pattern } from '../tex.js';
import { drawClock } from '../clock.js';
import { drawTokens, measureText } from '../type.js';
import { wall, bracket, CLK, WN } from './a5-street.js';

const W = 1920, H = 1080;

export function init() {}

function smokeSky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#3B3934');
  g.addColorStop(0.42, '#6B6154');
  g.addColorStop(0.62, '#8E7A62');
  g.addColorStop(0.78, '#6A5A48');
  g.addColorStop(1, '#2E2A24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // ember glow low in the smoke
  const e = ctx.createRadialGradient(W * 0.24, H * 0.66, 0, W * 0.24, H * 0.66, W * 0.5);
  e.addColorStop(0, rgba(PAL.ember, 0.28));
  e.addColorStop(0.5, rgba(PAL.ember, 0.07));
  e.addColorStop(1, rgba(PAL.ember, 0));
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = e;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // rolling steam
  const r = mulberry(97);
  for (let i = 0; i < 22; i++) {
    const ph = (t * 0.16 + i / 22) % 1;
    const x = W * (0.05 + r() * 0.55) + Math.sin(ph * 4 + i) * 50;
    const y = H * (0.70 - ph * 0.45);
    const rad = 120 + ph * 300;
    const a = (1 - ph) * 0.09;
    const gg = ctx.createRadialGradient(x, y, 0, x, y, rad);
    gg.addColorStop(0, `rgba(206,196,178,${a})`);
    gg.addColorStop(1, 'rgba(206,196,178,0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, 6.3);
    ctx.fill();
  }
}

function torii(ctx, x, base, h, tilt) {
  ctx.save();
  ctx.translate(x, base);
  ctx.rotate(tilt);
  ctx.fillStyle = '#2A2620';
  ctx.strokeStyle = '#2A2620';
  // standing leg
  ctx.fillRect(-h * 0.035, -h * 0.86, h * 0.07, h * 0.86);
  // broken leg
  ctx.beginPath();
  ctx.moveTo(h * 0.40, 0);
  ctx.lineTo(h * 0.465, 0);
  ctx.lineTo(h * 0.445, -h * 0.34);
  ctx.lineTo(h * 0.385, -h * 0.34);
  ctx.closePath();
  ctx.fill();
  // nuki (lower beam)
  ctx.fillRect(-h * 0.10, -h * 0.62, h * 0.62, h * 0.055);
  // kasagi (top lintel), broken past the second leg
  ctx.beginPath();
  ctx.moveTo(-h * 0.16, -h * 0.86);
  ctx.lineTo(h * 0.52, -h * 0.90);
  ctx.lineTo(h * 0.52, -h * 0.835);
  ctx.lineTo(-h * 0.16, -h * 0.80);
  ctx.closePath();
  ctx.fill();
  // shimaki
  ctx.fillRect(-h * 0.12, -h * 0.775, h * 0.58, h * 0.035);
  ctx.restore();
}

function ruins(ctx) {
  const r = mulberry(13);
  // a broken wall running behind the street
  ctx.fillStyle = '#332F28';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W * 0.62; x += 40) {
    const h = H * (0.60 + 0.06 * Math.sin(x * 0.01) + (r() - 0.5) * 0.05);
    ctx.lineTo(x, h);
  }
  ctx.lineTo(W * 0.62, H);
  ctx.closePath();
  ctx.fill();
  // rubble mounds
  ctx.fillStyle = '#3C372F';
  for (let i = 0; i < 9; i++) {
    const x = r() * W * 0.6, y = H * (0.82 + r() * 0.16);
    ctx.beginPath();
    ctx.ellipse(x, y, 90 + r() * 120, 26 + r() * 30, 0, 0, 6.3);
    ctx.fill();
  }
  ctx.fillStyle = pattern(ctx, 'concrete', 0.7, 0, 0);
  ctx.globalAlpha = 0.16;
  ctx.fillRect(0, H * 0.55, W, H * 0.45);
  ctx.globalAlpha = 1;
}

function ash(ctx, t) {
  const r = mulberry(29);
  ctx.save();
  for (let i = 0; i < 160; i++) {
    const sp = 0.15 + r() * 0.5;
    const x = (r() * W + t * 26 * sp) % W;
    const y = (r() * H + t * 46 * sp) % H;
    const s = 1.2 + r() * 3.2;
    ctx.globalAlpha = 0.25 + r() * 0.55;
    ctx.fillStyle = r() > 0.7 ? '#E8DFCB' : r() > 0.35 ? '#B9B0A0' : '#6E6862';
    ctx.fillRect(x + Math.sin(t * 0.9 + i) * 5, y, s, s);
  }
  ctx.restore();
}

export function draw(ctx, t, lt) {
  ctx.fillStyle = '#211E1A';
  ctx.fillRect(0, 0, W, H);

  const push = easeInOut(seg(lt, 0.0, 1.2));
  const s = 1 + 0.52 * push;
  void clamp;

  ctx.save();
  ctx.translate(CLK.x, CLK.y);
  ctx.scale(s, s);
  ctx.translate(-CLK.x, -CLK.y);

  smokeSky(ctx, t);
  ruins(ctx);
  torii(ctx, W * 0.255, H * 0.800, H * 0.300, -0.04 + 0.015 * Math.sin(t * 0.4));

  // the wall carries over from the street
  wall(ctx, 1);
  // soot: the morning light is gone, everything on the wall is grey with dust
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  const soot = ctx.createLinearGradient(0, 0, 0, H);
  soot.addColorStop(0, 'rgba(96,88,74,0.92)');
  soot.addColorStop(0.55, 'rgba(128,118,100,0.86)');
  soot.addColorStop(1, 'rgba(74,68,58,0.95)');
  ctx.fillStyle = soot;
  ctx.fillRect(WN.x - 4, 0, W - WN.x + 8, H);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(60,52,42,0.25)';
  for (let i = 0; i < 40; i++) {
    const x = WN.x + ((i * 37) % (W - WN.x));
    ctx.fillRect(x, 0, 1 + (i % 3), H * (0.3 + (i % 5) * 0.12));
  }
  ctx.restore();
  bracket(ctx, 1);
  drawClock(ctx, CLK.x, CLK.y, CLK.r, 11, 2, { broken: 1, grime: 0.55 });

  // soot drifting over the glass
  ash(ctx, t);
  ctx.restore();

  // end card
  const title = smooth(seg(lt, 0.72, 1.02));
  if (title > 0.01) {
    const g = ctx.createLinearGradient(0, H * 0.68, 0, H);
    g.addColorStop(0, 'rgba(6,6,6,0)');
    g.addColorStop(1, `rgba(6,6,6,${0.72 * title})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, H * 0.68, W, H * 0.32);
    const tokens = [
      { s: 'NAGASAKI', size: 46, weight: 'bold', alpha: title },
      { s: '·', size: 46, weight: 'bold', alpha: title * 0.6 },
      { s: '9', size: 46, weight: 'bold', alpha: title },
      { s: 'AUGUST', size: 46, weight: 'bold', alpha: title },
      { s: '1945', size: 46, weight: 'bold', alpha: title },
    ];
    const res = drawTokens(ctx, tokens, W / 2, H * 0.893, 46, { color: PAL.bone });
    return res.boxes.map(b => ({ ...b, id: b.id }));
  }
  return [];
}

export function texts() { return []; }
void measureText;
