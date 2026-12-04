// node dev/still.mjs out_prefix t1 t2 ...   -> renders frames via the real pipeline (canvas only), one browser
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve('.'); const types = {'.mp3':'audio/mpeg', '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.wav': 'audio/wav', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
const port = 9100 + Math.floor(Math.random() * 800); await new Promise((r) => srv.listen(port, r));
const [, , pre, ...ts] = process.argv;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
pg.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log('[page]', m.text().slice(0, 400)); }); pg.on('pageerror', (e) => console.log('[pageerror]', e.message));
const t0 = Date.now();
await pg.goto(`http://localhost:${port}/index.html`); await pg.waitForFunction('window.ready===true', null, { timeout: 300000 });
console.log('load', ((Date.now() - t0) / 1000).toFixed(1), 's');
for (const t of ts) { const s = Date.now(); const url = await pg.evaluate((t) => { window.__ik.renderAt(+t); return document.getElementById('c').toDataURL('image/jpeg', .92); }, t);
  fs.writeFileSync(`${pre}_${String(t).padStart(5, '0')}.jpg`, Buffer.from(url.split(',')[1], 'base64')); console.log(t, ((Date.now() - s) / 1000).toFixed(2) + 's'); }
await b.close(); srv.close();
