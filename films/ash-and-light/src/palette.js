// Shared palette and small numeric helpers for every scene.
export const PAL = {
  bone: '#E8E2D2',
  paper: '#F4EFE3',
  paperDk: '#DCD4C2',
  ink: '#111417',
  ink2: '#1B1F23',
  ink3: '#2A3036',
  stage: '#080A0C',
  ember: '#E2603C',
  emberHi: '#F49B72',
  emberDk: '#8E3320',
  cool: '#7E9EA4',
  coolDk: '#3E5C66',
  slate: '#59636B',
};

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = t => t * t * (3 - 2 * t);
export const easeOut = t => 1 - Math.pow(1 - t, 3);
export const easeIn = t => t * t * t;
export const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Deterministic PRNG so every render(t) call is reproducible.
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rgb(hex) {
  if (Array.isArray(hex)) return hex;
  const s = String(hex).trim();
  if (s.startsWith('rgb')) return s.replace(/[^0-9.,]/g, '').split(',').slice(0, 3).map(Number);
  const h = s.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export function mix(a, b, t) {
  const A = rgb(a), B = rgb(b);
  const c = A.map((v, i) => Math.round(lerp(v, B[i], clamp(t))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
export function rgba(hex, a) {
  const c = rgb(hex);
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}
// Multiply a colour toward black / white without leaving the palette family.
export function shade(hex, k) {
  return k >= 0 ? mix(hex, '#FFFFFF', k) : mix(hex, '#000000', -k);
}
