#!/usr/bin/env node
// Capture the round-3 stills at full 1920x1080.
//   node tools/stills.mjs face core shadows
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.otf': 'font/otf', '.OTF': 'font/otf', '.css': 'text/css' };

const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;

const { chromium } = await import('playwright-core');
const exe = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'].find(p => fs.existsSync(p));
const browser = await chromium.launch({
  executablePath: exe,
  args: ['--no-sandbox', '--font-render-hinting=none', '--force-color-profile=srgb',
         '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('[console] ' + m.text()); });

const shots = process.argv.slice(2).filter(a => !a.startsWith('-'));
const outDir = path.resolve(ROOT, 'review/round3');
fs.mkdirSync(outDir, { recursive: true });

for (const s of shots) {
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${port}/stills.html?shot=${s}`, { waitUntil: 'load' });
  await page.evaluate(() => window.READY);
  const f = path.join(outDir, `${s}.jpg`);
  await page.screenshot({ path: f, type: 'jpeg', quality: 95 });
  console.log(f, (Date.now() - t0) + 'ms');
}
if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exitCode = 1; }
await browser.close();
srv.close();
