// S1 · THE WORD — 1-bit dither.
//
// What went wrong before: a modelled 3D head cannot survive an 8x8 Bayer threshold
// at 960 wide — it collapses into a bright mask with two holes, and a hand-painted
// vector face never read as Oppenheimer. This version does what a print plate does:
// it reproduces the supplied photograph as a halftone, so the likeness is exact, and
// typesets the verse in solid ink beside it where the dither can never grey it out.
import { PAL, clamp, seg, easeOut, mulberry } from './palette.js';
import { makeCanvas, ditherFrom, inkFlood } from './dither.js';
import { drawText, measureText } from './type.js';

const W = 1920, H = 1080;
let plate = null;      // dithered photo plate
let plateInv = null;
let grain = null;
let boxes = [];

function loadImage(src) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => rej(new Error('cannot load ' + src));
    im.src = src;
  });
}

export async function init() {
  const img = await loadImage('./refs/ref1.jpeg');

  // Fit the 800x1024 photograph inside the left column, preserving aspect.
  const region = { x: W * 0.055, y: H * 0.075, w: W * 0.42, h: H * 0.85 };
  const s = Math.min(region.w / img.width, region.h / img.height);
  const pw = Math.round(img.width * s);
  const ph = Math.round(img.height * s);

  // Paint at plate resolution, then dither at half so each dot is a clean 2px block.
  const art = makeCanvas(pw, ph);
  const a = art.getContext('2d');
  a.fillStyle = '#F4EFE3';
  a.fillRect(0, 0, pw, ph);
  a.filter = 'grayscale(1) brightness(1.10) contrast(1.02) blur(0.7px)';
  a.drawImage(img, 0, 0, pw, ph);
  a.filter = 'none';

  const dw = Math.round(pw / 2), dh = Math.round(ph / 2);
  plate = ditherFrom(art, dw, dh, { paper: PAL.paper, ink: PAL.ink, lo: 0.05, hi: 0.96, gamma: 0.94 });
  plateInv = ditherFrom(art, dw, dh, { paper: PAL.paper, ink: PAL.ink, lo: 0.05, hi: 0.96, gamma: 0.94, invert: true });
  plate.geom = { x: region.x + (region.w - pw) / 2, y: region.y + (region.h - ph) / 2, pw, ph };

  grain = makeCanvas(W, H);
  const g = grain.getContext('2d');
  const rnd = mulberry(11);
  const id = g.createImageData(W, H);
  for (let i = 0; i < id.data.length; i += 4) {
    const v = 236 + Math.round((rnd() - 0.5) * 16);
    id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
    id.data[i + 3] = 255;
  }
  g.putImageData(id, 0, 0);
}

export function draw(ctx, t) {
  boxes = [];
  const push = 1.0 + 0.05 * easeOut(seg(t, 0, 4.6));
  const lamp = clamp((t - 0.02) / 0.22);
  const G = plate.geom;

  // paper
  ctx.save();
  ctx.fillStyle = PAL.paper;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.5;
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(grain, 0, 0);
  ctx.restore();

  // printed keylines around the plate
  ctx.save();
  ctx.strokeStyle = PAL.ink;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 2;
  ctx.strokeRect(G.x - 14, G.y - 14, G.pw + 28, G.ph + 28);
  ctx.lineWidth = 6;
  ctx.strokeRect(G.x - 24, G.y - 24, G.pw + 48, G.ph + 48);
  ctx.restore();

  // the halftone plate, pushed in about its own centre
  ctx.save();
  ctx.translate(G.x + G.pw / 2, G.y + G.ph / 2);
  ctx.scale(push, push);
  ctx.translate(-G.pw / 2, -G.ph / 2);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(plate, 0, 0, G.pw, G.ph);
  ctx.restore();

  drawText(ctx, 'J. ROBERT OPPENHEIMER', G.x - 24, G.y + G.ph + 58, { size: 20, weight: 'med', color: PAL.ink });
  drawText(ctx, '1963', G.x + G.pw + 24, G.y + G.ph + 58, { size: 20, weight: 'med', color: PAL.slate, align: 'right' });

  // ---- right column: the verse
  const colX = W * 0.545;
  const colR = W * 0.925;
  drawText(ctx, 'THE WORD', colX, H * 0.215, { size: 22, weight: 'med', color: PAL.slate });
  ctx.save();
  ctx.strokeStyle = PAL.ink;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(colX, H * 0.245);
  ctx.lineTo(colR, H * 0.245);
  ctx.stroke();
  ctx.restore();

  const avail = colR - colX;
  const lines = ['NOW I AM BECOME', 'DEATH, THE DESTROYER', 'OF WORLDS.'];
  let size = 104;
  const widest = () => Math.max(...lines.map(l => measureText(ctx, l, size, 'bold')));
  while (widest() > avail) size *= 0.96;

  const lead = size * 1.06;
  let y = H * 0.40;
  for (const ln of lines) {
    const w = drawText(ctx, ln, colX, y, { size, weight: 'bold', color: PAL.ink });
    boxes.push({ id: ln, text: ln, x: colX, y: y - size * 0.78, w, h: size * 0.95, size });
    y += lead;
  }

  const attrY = y + size * 0.35;
  drawText(ctx, 'BHAGAVAD GITA 11.32', colX, attrY, { size: 26, weight: 'med', color: PAL.ink });
  drawText(ctx, 'TRINITY · 16 JULY 1945', colX, attrY + 40, { size: 22, weight: 'reg', color: PAL.slate });

  // lower-right context block balances the column
  const blockY = H * 0.80;
  ctx.save();
  ctx.strokeStyle = PAL.ink;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(colX, blockY);
  ctx.lineTo(colR, blockY);
  ctx.stroke();
  ctx.restore();
  drawText(ctx, 'Detonated at 05:29:45 in the Jornada del Muerto', colX, blockY + 44, { size: 23, weight: 'reg', color: PAL.slate });
  drawText(ctx, 'desert, New Mexico, before first light.', colX, blockY + 80, { size: 23, weight: 'reg', color: PAL.slate });

  // ---- lamp up: the frame begins in ink and is lit
  if (lamp < 1) {
    ctx.save();
    ctx.fillStyle = `rgba(8,10,12,${(1 - lamp) * 0.98})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // ---- ink floods the plate and the verse
  const flood = seg(t, 4.22, 4.58);
  if (flood > 0) inkFlood(ctx, W, H, flood, 1.3 + t * 2);

  // ---- one held inversion on the final beat
  if (t >= 4.05 && t < 4.12) {
    ctx.save();
    ctx.globalCompositeOperation = 'difference';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  return boxes;
}

export function texts() { return boxes; }
