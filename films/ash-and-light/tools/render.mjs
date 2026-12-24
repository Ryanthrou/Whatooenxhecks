#!/usr/bin/env node
// Render stills from the film page. Self-contained: serves this folder, drives the
// page with playwright-core, screenshots window.render(t).
//
//   node tools/render.mjs 0.8 2.4 4.0            # specific times -> stills/
//   node tools/render.mjs --range 0:10:0.5       # sample a range
//   node tools/render.mjs --sheet                 # render sheet.html -> review/contact-sheet.jpg
//
// playwright-core is resolved from PLAYWRIGHT_MODULE, then the local install, then
// the lemo-opuscar library.
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json',
  '.otf': 'font/otf', '.OTF': 'font/otf', '.ttf': 'font/ttf',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.webp': 'image/webp',
};

function serve(root) {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/index.html';
      const f = path.join(root, p);
      if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
        res.writeHead(404); res.end('not found'); return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

async function loadPlaywright() {
  const cands = [
    process.env.PLAYWRIGHT_MODULE,
    'playwright-core',
    path.join(process.env.HOME || '', 'lemo-opuscar/node_modules/playwright-core/index.js'),
  ].filter(Boolean);
  for (const c of cands) {
    try {
      const spec = c.startsWith('/') ? pathToFileURL(c).href : c;
      const m = await import(spec);
      const chromium = m.chromium || (m.default && m.default.chromium);
      if (chromium) return { chromium };
    } catch { /* try next */ }
  }
  throw new Error('playwright-core not found: set PLAYWRIGHT_MODULE or npm i');
}

const args = process.argv.slice(2);
const take = k => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : null; };
const outDir = path.resolve(ROOT, take('--out') || 'stills');
const range = take('--range');
const size = take('--size') || '1920x1080';
const sheet = args.includes('--sheet');
if (sheet) args.splice(args.indexOf('--sheet'), 1);
const only = take('--page');
const prefix = take('--prefix') || 'f';

let times = args.map(Number).filter(n => Number.isFinite(n));
if (range) {
  const [a, b, st] = range.split(':').map(Number);
  for (let x = a; x <= b + 1e-9; x += st) times.push(+x.toFixed(3));
}

const [{ chromium }, { port }] = await Promise.all([loadPlaywright(), serve(ROOT).then(srv => ({ port: srv.address().port, srv }))]);
const [w, h] = size.split('x').map(Number);
const exeCandidates = [process.env.CHROME_PATH, '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'];
const exe = exeCandidates.find(p => p && fs.existsSync(p));
const browser = await chromium.launch({
  executablePath: exe,
  args: ['--no-sandbox', '--font-render-hinting=none', '--force-color-profile=srgb',
         '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
         '--disable-lcd-text'],
});
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('[console] ' + m.text()); });

const url = `http://127.0.0.1:${port}/${only || 'index.html'}`;
await page.goto(url, { waitUntil: 'load' });
await page.evaluate(() => window.READY);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

if (sheet) {
  fs.mkdirSync(path.resolve(ROOT, 'review'), { recursive: true });
  const out = path.resolve(ROOT, 'review/contact-sheet.jpg');
  await page.evaluate(() => window.buildSheet && window.buildSheet());
  await page.screenshot({ path: out, type: 'jpeg', quality: 94 });
  if (errors.length) console.error('PAGE ERRORS:\n' + errors.join('\n'));
  console.log(out);
} else {
  fs.mkdirSync(outDir, { recursive: true });
  for (const t of times) {
    const t0 = Date.now();
    await page.evaluate(tt => window.render(tt), t);
    const f = path.join(outDir, `${prefix}_${t.toFixed(2)}.jpg`);
    await page.screenshot({ path: f, type: 'jpeg', quality: 93 });
    console.log(f, (Date.now() - t0) + 'ms');
  }
  if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exit(1); }
}
await browser.close();
process.exit(0);
