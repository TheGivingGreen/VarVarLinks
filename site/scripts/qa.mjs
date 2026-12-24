// Browser checks against a running production build. Usage: npm run build && npm start, then npm run qa
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { motion, widths } from './qa-motion.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PW || path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const BASE = process.env.BASE || 'http://localhost:3000';
const out = path.resolve(import.meta.dirname, '../qa'); await mkdir(out, { recursive: true });
const b = await chromium.launch();
const results = [], errors = [], external = new Set();
const ok = (name, pass, info = '') => results.push([pass ? 'PASS' : 'FAIL', name, pass ? '' : info]);
const SIZES = [[320, 568], [360, 640], [390, 844], [768, 1024], [1440, 900]];
async function open(size, opts = {}) {
  const c = await b.newContext({ viewport: { width: size[0], height: size[1] }, permissions: ['clipboard-read', 'clipboard-write'], ...opts });
  const p = await c.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => errors.push(String(e))); p.on('console', m => m.type() === 'error' && errors.push(m.text()));
  p.on('request', r => { if (!/^(blob|data):/.test(r.url()) && new URL(r.url()).origin !== BASE) external.add(r.url()); });
  return p;
}
const go = async (p, u) => { await p.goto(BASE + u); await p.waitForLoadState('networkidle'); };
// Text contrast against the nearest solid background (photos are judged by eye)
const contrast = () => {
  const lum = c => { const v = c.map(x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const rgb = s => s.match(/[\d.]+/g).map(Number), bad = [];
  for (const e of document.querySelectorAll('body *')) {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) || !e.checkVisibility({ visibilityProperty: true }) || e.closest('.sr,.word,[disabled],.hero,.video,option')) continue;
    let q = e, bg; while (q) { const c = rgb(getComputedStyle(q).backgroundColor); if (c.length < 4 || c[3] === 1) { bg = c; break; } q = q.parentElement; }
    const s = getComputedStyle(e), a = lum(rgb(s.color)), z = lum((bg ?? [255, 247, 234]).slice(0, 3)), r = (Math.max(a, z) + .05) / (Math.min(a, z) + .05);
    const big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && s.fontWeight >= 700);
    if (r < (big ? 3 : 4.5)) bad.push(`${e.textContent.trim().slice(0, 30)} ${r.toFixed(2)}`);
  }
  return bad;
};
const tests = {
  motion: () => motion({ open, go, ok }),
  widths: () => widths({ open, go, ok }),
  async layout() {
    await Promise.all(SIZES.map(async size => {
      const p = await open(size, { reducedMotion: 'reduce', deviceScaleFactor: 2 }), w = size[0];
      for (const u of ['/', '/repairs', '/build', '/components', '/on-the-bench']) {
        await go(p, u);
        const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        ok(`no sideways scroll ${u} @${w}`, o <= 0, o + 'px');
        const bad = await p.evaluate(contrast); ok(`contrast ${u} @${w}`, !bad.length, bad.join('; '));
        const small = await p.evaluate(() => [...document.querySelectorAll('button,.btn,input:not(.chip input):not(.ask input),select')].filter(e => e.checkVisibility() && e.getBoundingClientRect().height < 43).map(e => e.textContent || e.id)); ok(`44px targets ${u} @${w}`, !small.length, small.join('; '));
        const h1 = await p.locator('h1').count(); ok(`one h1 ${u} @${w}`, h1 === 1, String(h1));
        await p.screenshot({ path: `${out}/${u === '/' ? 'home' : u.slice(1)}-${w}.png` });
      }
      await go(p, '/');
      for (let i = 0; i < 3; i++) {
        await p.locator('.slider-tabs button').nth(i).click(); await p.waitForTimeout(200);
        const hit = await p.evaluate(() => {
          const s = document.querySelector('.slide.is-current'), r = e => e.getBoundingClientRect(), x = (a, c) => a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom;
          const items = [...s.querySelectorAll('.item')], ui = [...s.querySelectorAll('.slide-text > *'), ...document.querySelectorAll('.slider-controls button')], st = r(document.querySelector('.stage')), bad = [];
          for (const i of items) { if (!i.naturalWidth) bad.push('missing ' + i.src); for (const u of ui) if (x(r(i), r(u))) bad.push(i.src.split('/').pop() + ' over ' + (u.textContent || u.ariaLabel)); if (r(i).bottom > st.bottom) bad.push('clipped ' + i.src); }
          const range = document.createRange(); range.selectNodeContents(s.querySelector('.word')); const w = range.getBoundingClientRect(); if (w.left < 0 || w.right > innerWidth) bad.push('word clipped'); return bad;
        });
        ok(`slide ${i + 1} clear of controls @${w}`, !hit.length, hit.join('; '));
        await p.evaluate(() => scrollTo({ top: document.querySelector('.slider').offsetTop - document.querySelector('.header').offsetHeight, behavior: 'instant' }));
        await p.screenshot({ path: `${out}/slide-${i + 1}-${w}.png` });
      }
    }));
  },
  async slider() {
    const p = await open([1440, 900]); await go(p, '/');
    const cur = () => p.locator('.slide.is-current').getAttribute('aria-label');
    await p.locator('.stage').scrollIntoViewIfNeeded(); await p.evaluate(() => document.querySelector('.stage').scrollIntoView({ block: 'center', behavior: 'instant' }));
    await p.mouse.move(5, 5); await p.waitForTimeout(6500); ok('slider autoplays', (await cur()).includes('2 of 3'), await cur());
    await p.getByLabel('Next category').click(); await p.waitForTimeout(450); await p.screenshot({ path: `${out}/wipe-1440.png` }); await p.waitForTimeout(800);
    ok('next arrow', (await cur()).includes('3 of 3'), await cur()); ok('input stops autoplay', await p.getByLabel('Play slides').isVisible());
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1200); ok('arrow key wraps', (await cur()).includes('1 of 3'), await cur());
    const s = await p.locator('.stage').boundingBox(); await p.mouse.move(s.x + 900, s.y + 60); await p.mouse.down(); await p.mouse.move(s.x + 600, s.y + 70, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(1200); ok('swipe', (await cur()).includes('2 of 3'), await cur());
    for (const [i, c, n] of [[0, 'Shafts', 174], [1, 'Grips', 56], [2, 'Ferrules', 24]]) {
      await go(p, '/'); await p.locator('.slider-tabs button').nth(i).click(); await p.waitForTimeout(1200); await p.getByRole('link', { name: 'Shop ' + c.toLowerCase() }).click(); await p.waitForURL('**/components?category=' + c);
      const t = await p.locator('.count').textContent(); ok(`slide links to ${c}`, t.startsWith(n + ' '), t);
    }
  },
  async nav() {
    const p = await open([390, 844]); await go(p, '/');
    await p.keyboard.press('Tab'); ok('skip link first', await p.locator('.skip').evaluate(e => e === document.activeElement));
    const m = p.locator('.menu-toggle'); await m.click(); ok('menu opens', await p.locator('#site-nav').isVisible()); await p.screenshot({ path: `${out}/menu-390.png` });
    await p.keyboard.press('Escape'); ok('escape closes menu', !(await p.locator('#site-nav').isVisible()) && await m.evaluate(e => e === document.activeElement));
    for (const [l, u] of [['Custom Builds', '/build'], ['Repairs', '/repairs'], ['Components', '/components'], ['On the Bench', '/on-the-bench']]) { await m.click(); await p.locator('#site-nav').getByRole('link', { name: l }).click(); await p.waitForURL('**' + u); ok(`menu to ${u}`, !(await p.locator('#site-nav').isVisible())); }
    const d = await open([1440, 900]); await go(d, '/'); const bad = [];
    for (let i = 0; i < 45; i++) { await d.keyboard.press('Tab'); const r = await d.evaluate(() => { const e = document.activeElement; if (e === document.body) return ''; const s = getComputedStyle(e), q = e.getBoundingClientRect(); return s.outlineStyle === 'none' || !q.width ? e.outerHTML.slice(0, 80) : ''; }); if (r) bad.push(r); }
    ok('visible focus on every tab stop', !bad.length, bad.join(' | '));
  },
  async repair() {
    const p = await open([390, 844]); await go(p, '/repairs');
    await p.getByRole('button', { name: 'Review request' }).click(); ok('repair errors shown', await p.locator('.fields .error').count() === 5, String(await p.locator('.fields .error').count())); await p.screenshot({ path: `${out}/repair-errors-390.png` });
    ok('focus moves to first error', await p.evaluate(() => document.activeElement.name) === 'service');
    await p.getByLabel('Reshafting', { exact: true }).check(); await p.getByLabel('Which club or clubs?').fill('Test 7 iron'); await p.getByLabel('What is going on with it?').fill('Shaft snapped at the hosel');
    await p.locator('#photo').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('x') }); ok('non image refused', await p.getByText('That file is not an image.').isVisible());
    await p.locator('#photo').setInputFiles({ name: 'club.webp', mimeType: 'image/webp', buffer: await readFile(path.join(out, '../public/standins/ferrule.webp')) }); ok('photo preview', await p.locator('.photo img').isVisible());
    await p.getByLabel('Email', { exact: true }).check(); await p.getByLabel('Email address').fill('nope'); await p.getByLabel('Your town').fill('Aberdeen'); await p.getByRole('button', { name: 'Review request' }).click(); ok('bad email caught', await p.getByText('That email looks incomplete').isVisible());
    await p.getByLabel('Email address').fill('golfer@example.com'); await p.getByRole('button', { name: 'Review request' }).click(); await p.getByText('Nothing has been sent yet.').waitFor(); await p.waitForTimeout(900); const y = await p.locator('.review h2').evaluate(e => e.getBoundingClientRect().top); ok('review opens at its heading', y > 60 && y < 200, String(y)); await p.screenshot({ path: `${out}/repair-review-390.png` });
    await p.getByRole('button', { name: 'Copy request' }).click(); await p.getByRole('button', { name: 'Copied' }).waitFor(); const t = await p.evaluate(() => navigator.clipboard.readText()); ok('repair text copied', ['Reshafting', 'Test 7 iron', 'club.webp', 'golfer@example.com', 'Aberdeen'].every(x => t.includes(x)), t);
    ok('instagram link', await p.locator('.review a').getAttribute('href') === 'https://www.instagram.com/varvarlinks_golfco/');
    await p.goBack(); await p.getByLabel('Which club or clubs?').waitFor(); ok('browser back keeps answers and photo', await p.getByLabel('Which club or clubs?').inputValue() === 'Test 7 iron' && await p.locator('.photo img').isVisible());
  },
  async build() {
    const p = await open([1440, 900]); await go(p, '/components?category=Shafts&brand=Nippon'); const name = await p.locator('.results li h2').first().textContent();
    await p.getByRole('link', { name: /Add to a build/ }).first().click(); await p.waitForURL('**/build?item=*'); ok('item carried into build', (await p.locator('.notice').textContent()).includes(name));
    await p.getByRole('button', { name: 'Continue' }).click(); ok('build errors shown', await p.locator('.fields .error').count() === 3);
    await p.getByLabel('Iron set', { exact: true }).check(); await p.getByLabel('Left', { exact: true }).check(); await p.locator('.ask input').first().check(); await p.getByRole('button', { name: 'Continue' }).click();
    ok('shaft prefilled', (await p.getByLabel('Shaft', { exact: true }).inputValue()).includes(name)); await p.getByLabel('Stiff', { exact: true }).check(); await p.locator('.ask input').nth(1).check(); await p.getByRole('button', { name: 'Continue' }).click();
    await p.getByLabel('What do you want from this club?').fill('Higher flight'); await p.getByLabel('Instagram', { exact: true }).check(); await p.getByLabel('Instagram handle').fill('@testgolfer'); await p.getByLabel('Your town').fill('Raeford');
    await p.getByRole('button', { name: 'Back', exact: true }).click(); ok('back keeps specs', await p.getByLabel('Stiff', { exact: true }).isChecked()); await p.getByRole('button', { name: 'Continue' }).click(); ok('forward keeps goals', await p.getByLabel('What do you want from this club?').inputValue() === 'Higher flight');
    await p.getByRole('button', { name: 'Review request' }).click(); await p.locator('.flags').waitFor(); const f = await p.locator('.flags').textContent(); ok('open specs flagged for builder', f.includes('current head') && f.includes('length') && f.includes('Compatibility has not been checked'), f); await p.screenshot({ path: `${out}/build-review-1440.png`, fullPage: true });
    await p.getByRole('button', { name: 'Copy request' }).click(); await p.getByRole('button', { name: 'Copied' }).waitFor(); const t = await p.evaluate(() => navigator.clipboard.readText()); ok('build text copied', [name, 'Left', 'Higher flight', 'For builder review'].every(x => t.includes(x)), t);
    await go(p, '/components'); await go(p, '/build?step=4'); ok('draft survives leaving', await p.locator('.review').isVisible());
    await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('blocked')); }); await p.getByRole('button', { name: 'Copy request' }).click(); ok('blocked clipboard offers selectable text', (await p.locator('.fallback').inputValue()).includes('Higher flight'));
    const q = await open([390, 844]); await go(q, '/build?step=4'); ok('deep link cannot skip steps', await q.getByText('Step 1 of 3').isVisible());
  },
  async catalog() {
    const p = await open([1440, 900]); await go(p, '/components'); const n = () => p.locator('.count').textContent();
    ok('all public listings', (await n()).startsWith('254 '), await n()); ok('no shop supplies', !(await p.content()).includes('Shaft Extender'));
    await p.getByLabel('Search').fill('modus 120'); await p.waitForTimeout(150); const a = await n(); ok('search', parseInt(a) > 0 && parseInt(a) < 40, a);
    await p.getByLabel('Search').fill('zzzz'); await p.getByText('Nothing matches that').waitFor(); await p.screenshot({ path: `${out}/no-results-1440.png` }); await p.locator('.empty').getByRole('button').click(); ok('reset', (await n()).startsWith('254 ') && await p.getByLabel('Search').inputValue() === '');
    await p.getByLabel('Grips', { exact: true }).click(); await p.getByLabel('Brand', { exact: true }).selectOption('IOMIC'); ok('category and brand', (await n()).startsWith('22 '), await n());
    await p.reload(); await p.waitForLoadState('networkidle'); ok('filters live in the URL', (await n()).startsWith('22 ')); await p.goBack(); await p.waitForTimeout(200); ok('back undoes a filter', (await n()).startsWith('56 '), await n());
  },
  async video() {
    const p = await open([1440, 900]); await go(p, '/'); ok('nothing plays on load', await p.locator('video').count() === 0);
    await p.locator('.hero-play').click(); await p.locator('.modal .video-start').click(); await p.waitForFunction(() => document.querySelector('.modal video')?.currentTime > .5); ok('home episode plays', true);
    const cues = await p.evaluate(() => { const t = document.querySelector('.modal video').textTracks[0]; return [t.mode, t.cues?.length]; }); ok('captions on', cues[0] === 'showing' && cues[1] === 14, cues.join()); await p.screenshot({ path: `${out}/video-1440.png` });
    await p.keyboard.press('Escape'); ok('closing stops video', await p.locator('video').waitFor({ state: 'detached', timeout: 1000 }).then(() => true, () => false)); ok('focus returns', await p.locator('.hero-play').evaluate(e => e === document.activeElement));
    await go(p, '/on-the-bench'); for (const i of [0, 1]) { await p.locator('.video-start').first().click(); await p.waitForFunction(i => document.querySelectorAll('video')[i].currentTime > .3, i); ok(`bench video ${i + 1} plays`, true); }
  },
  async privacy() {
    for (const u of ['/private/source.xlsx', '/reference/catalog-preview.json', '/reference/homepage.png', '/data/catalog-preview.json', '/VarVarWeb.md', '/.env', '/CLAUDE.md']) { const r = await fetch(BASE + u); ok(`404 ${u}`, r.status === 404, String(r.status)); }
  },
};
const only = process.argv[2]?.split(',');
await Promise.all(Object.entries(tests).filter(([k]) => !only || only.includes(k)).map(([k, f]) => f().catch(e => ok(`${k} finished`, false, e.message.split('\n').slice(0, 4).join(' ')))));
await b.close();
const errs = errors.filter(e => !/404/.test(e)); ok('no console errors', !errs.length, errs.slice(0, 3).join(' | ')); ok('no outside requests', !external.size, [...external].join(' '));
for (const r of results.filter(r => r[0] === 'FAIL')) console.log(...r);
console.log(`${results.filter(r => r[0] === 'PASS').length} passed, ${results.filter(r => r[0] === 'FAIL').length} failed`);
process.exit(results.some(r => r[0] === 'FAIL') ? 1 : 0);
