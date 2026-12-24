// Renders the temporary product images locally with three.js in headless Chromium.
// No image API is called and nothing is downloaded. Usage: npm run render:standins [name]
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { execSync } from 'node:child_process';
import sharp from 'sharp';
const require = createRequire(import.meta.url);
const PW = process.env.PW || path.join(execSync('npm root -g').toString().trim(), 'playwright');
const { chromium } = require(PW);
const root = path.resolve(import.meta.dirname, '..');
const three = path.join(root, 'node_modules/three');
const server = http.createServer(async (q, r) => {
  try {
    const u = new URL(q.url, 'http://x').pathname;
    if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end('<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><script type="module" src="/scene.js"></script>'); }
    const f = u === '/scene.js' ? path.join(import.meta.dirname, 'standin-scene.js') : path.join(three, u.replace('/three/', ''));
    r.setHeader('content-type', 'text/javascript'); r.end(await readFile(f));
  } catch { r.statusCode = 404; r.end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const out = path.join(root, 'public/standins');
await mkdir(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage();
p.on('pageerror', e => console.error(String(e)));
p.on('console', m => m.type() === 'error' && console.error(m.text()));
await p.goto(url);
await p.waitForFunction('window.ready', null, { timeout: 60000 });
const only = process.argv[2];
for (const n of await p.evaluate('window.names')) {
  if (only && !n.startsWith(only)) continue;
  const data = await p.evaluate(n => window.shoot(n), n);
  let img = sharp(Buffer.from(data.split(',')[1], 'base64'));
  img = sharp(await img.trim({ threshold: 2 }).png().toBuffer());
  const info = await img.webp({ quality: 86, alphaQuality: 95 }).toFile(path.join(out, n + '.webp'));
  console.log(n, info.width, info.height, info.size);
}
await b.close(); server.close();
