// Type: SF Pro Display with -4% tracking everywhere (per the brief).
import { PAL } from './palette.js';

const TRACK = -0.04;
const FILES = [
  ['SFProReg', 'SFPRODISPLAYREGULAR.OTF'],
  ['SFProMed', 'SFPRODISPLAYMEDIUM.OTF'],
  ['SFProBold', 'SFPRODISPLAYBOLD.OTF'],
  ['SFProSemiIt', 'SFPRODISPLAYSEMIBOLDITALIC.OTF'],
  ['SFProLightIt', 'SFPRODISPLAYLIGHTITALIC.OTF'],
];
export const FAM = {
  reg: 'SFProReg, "SF Pro Display", "Helvetica Neue", Arial, sans-serif',
  med: 'SFProMed, "SF Pro Display", "Helvetica Neue", Arial, sans-serif',
  bold: 'SFProBold, "SF Pro Display", "Helvetica Neue", Arial, sans-serif',
  semiIt: 'SFProSemiIt, "SF Pro Display", "Helvetica Neue", Arial, sans-serif',
  lightIt: 'SFProLightIt, "SF Pro Display", "Helvetica Neue", Arial, sans-serif',
};

let loaded = false;
export async function loadFonts(base = './fonts/') {
  if (loaded) return;
  const jobs = FILES.map(async ([name, file]) => {
    try {
      const face = new FontFace(name, `url(${base}${file})`);
      await face.load();
      document.fonts.add(face);
    } catch (e) {
      console.warn(`font ${file} unavailable, falling back to system stack`);
    }
  });
  await Promise.all(jobs);
  loaded = true;
}

// Canvas has no reliable per-context letter-spacing across engines, so spacing is
// applied per glyph. Returns the drawn advance width.
export function drawText(ctx, text, x, y, o = {}) {
  const size = o.size || 48;
  const weight = o.weight || 'reg';
  const color = o.color || PAL.bone;
  const align = o.align || 'left';
  const track = o.track ?? TRACK;
  ctx.save();
  ctx.font = `${size}px ${FAM[weight] || FAM.reg}`;
  ctx.fillStyle = color;
  ctx.textBaseline = o.baseline || 'alphabetic';
  const chars = [...text];
  const sp = size * track;
  let total = 0;
  for (const c of chars) total += ctx.measureText(c).width + sp;
  total -= sp;
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  for (const c of chars) {
    ctx.fillText(c, cx, y);
    cx += ctx.measureText(c).width + sp;
  }
  ctx.restore();
  return total;
}

export function measureText(ctx, text, size, weight = 'reg', track = TRACK) {
  ctx.save();
  ctx.font = `${size}px ${FAM[weight] || FAM.reg}`;
  const sp = size * track;
  let total = 0;
  for (const c of [...text]) total += ctx.measureText(c).width + sp;
  ctx.restore();
  return total - sp;
}

// Laid-out line of mixed-size words on one baseline, centred on x.
// tokens: [{ s, size, weight }]
export function layoutTokens(ctx, tokens, size) {
  const gap = size * 0.30;
  let total = 0;
  const parts = tokens.map((tk, i) => {
    const w = measureText(ctx, tk.s, tk.size, tk.weight || 'bold');
    return { ...tk, w, x: 0 };
  });
  let cx = 0;
  parts.forEach((p, i) => {
    const g = i < parts.length - 1 ? Math.max(p.size, parts[i + 1].size) * 0.26 : 0;
    p.x = cx;
    cx += p.w + g;
  });
  total = cx;
  return { parts, total };
}

export function drawTokens(ctx, tokens, x, y, size, opts = {}) {
  const { parts, total } = layoutTokens(ctx, tokens, size);
  const start = x - total / 2;
  const boxes = [];
  for (const p of parts) {
    const px = start + p.x;
    const a = p.alpha ?? 1;
    if (a > 0.01) {
      ctx.save();
      ctx.globalAlpha = a * (opts.alpha ?? 1);
      drawText(ctx, p.s, px, y + (p.dy || 0), {
        size: p.size, weight: p.weight || 'bold', color: opts.color || PAL.bone, track: opts.track,
      });
      ctx.restore();
    }
    boxes.push({ id: p.s, text: p.s, x: px, y: y - p.size * 0.74, w: p.w, h: p.size });
  }
  return { boxes, total, start };
}
