// Texture and reference loading. Everything here is public domain or CC0 —
// see assets.md for the source and licence of each file.
export const IMG = {};

const TEX = ['paper', 'wood', 'rooftile', 'plaster', 'concrete', 'asphalt', 'fabric'];

export function loadAssets(base = './') {
  const jobs = TEX.map(n => new Promise(res => {
    const i = new Image();
    i.onload = () => { IMG[n] = i; res(); };
    i.onerror = () => res();
    i.src = `${base}tex/${n}.jpg`;
  }));
  jobs.push(new Promise(res => {
    const i = new Image();
    i.onload = () => { IMG.portrait = i; res(); };
    i.onerror = () => res();
    i.src = `${base}refs/oppenheimer-westcott-1946.jpg`;
  }));
  return Promise.all(jobs);
}

export function pattern(ctx, name, scale = 1, ox = 0, oy = 0, rot = 0) {
  const img = IMG[name];
  if (!img) return '#888';
  const p = ctx.createPattern(img, 'repeat');
  if (!p) return '#888';
  const m = new DOMMatrix();
  m.translateSelf(ox, oy);
  m.rotateSelf(rot);
  m.scaleSelf(scale, scale);
  p.setTransform(m);
  return p;
}

// fill an arbitrary path with a texture, tinted and shaded
export function texFill(ctx, pathFn, name, scale, tint, alpha = 1, shadeAmt = 0) {
  ctx.save();
  ctx.globalAlpha = alpha;
  pathFn();
  ctx.clip();
  ctx.fillStyle = pattern(ctx, name, scale);
  ctx.fill();
  if (tint) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = tint;
    ctx.fill();
  }
  if (shadeAmt) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = shadeAmt > 0 ? `rgba(255,244,220,${shadeAmt})` : `rgba(0,0,0,${-shadeAmt})`;
    ctx.fill();
  }
  ctx.restore();
}
