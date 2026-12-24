#!/usr/bin/env node
// Sample every frame's reported text boxes and flag anything that leaves the safe
// area or collides with another box. Prints a one-line summary plus offenders.
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.otf': 'font/otf', '.jpg': 'image/jpeg', '.png': 'image/png' };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;

const cands = [process.env.PLAYWRIGHT_MODULE, 'playwright-core', path.join(process.env.HOME || '', 'lemo-opuscar/node_modules/playwright-core/index.js')].filter(Boolean);
let chromium;
for (const c of cands) {
  try { const m = await import(c.startsWith('/') ? pathToFileURL(c).href : c); chromium = m.chromium || (m.default && m.default.chromium); if (chromium) break; } catch {}
}
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(`http://127.0.0.1:${port}/index.html`);
await page.evaluate(() => window.READY);

const W = 1920, H = 1080, SAFE = 24;
const report = await page.evaluate(({ W, H, SAFE }) => {
  const out = { frames: 0, boxes: 0, overflow: [], overlap: [], minH: 1e9, small: [] };
  const TIMES = [0.5, 1.2, 2.2, 3.4, 4.3, 5.0, 5.6, 6.2, 6.9, 7.3, 7.8, 8.4, 9.0, 9.6, 9.9];
  for (const t of TIMES) {
    const bs = window.TEXTS(t) || [];
    out.frames++;
    const list = bs.filter(b => b && b.w > 0);
    out.boxes += list.length;
    for (const b of list) {
      if (b.h > 0) {
        out.minH = Math.min(out.minH, b.h);
        if (b.h < 1080 * 0.04 - 0.5) out.small.push({ t: +t.toFixed(2), id: b.id, h: Math.round(b.h) });
      }
      if (b.x < SAFE || b.y < SAFE || b.x + b.w > W - SAFE || b.y + b.h > H - SAFE) {
        out.overflow.push({ t: +t.toFixed(1), id: b.id, x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h) });
      }
    }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 6 && oy > 6) out.overlap.push({ t: +t.toFixed(1), a: a.id, b: b.id, ox: Math.round(ox), oy: Math.round(oy) });
    }
  }
  return out;
}, { W, H, SAFE });

console.log(`frames ${report.frames} · boxes ${report.boxes} · overflow ${report.overflow.length} · overlaps ${report.overlap.length} · min height ${report.minH.toFixed(1)}px (${(report.minH / 1080 * 100).toFixed(1)}%) · under 4% ${report.small.length}`);
if (report.overflow.length) console.log('OVERFLOW', JSON.stringify(report.overflow.slice(0, 12), null, 1));
if (report.overlap.length) console.log('OVERLAP', JSON.stringify(report.overlap.slice(0, 12), null, 1));
await browser.close();
srv.close();
process.exit(report.overflow.length + report.overlap.length + report.small.length ? 1 : 0);
