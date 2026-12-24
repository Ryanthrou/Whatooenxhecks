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
