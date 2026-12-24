// Slider collision checks in motion. Imported by qa.mjs.
// Time is driven by a fake clock and paused CSS animations, so every run samples the same frames.
const ROOM = 6; // px of clear space the shop button must keep from the controls
// [width, height, touch]. Both sides of each CSS breakpoint are here on purpose.
export const MOTION_SIZES = [
  [320, 568, 1], [344, 882, 1], [359, 640, 1], [360, 640, 1], [375, 667, 1], [390, 844, 1], [399, 860, 1], [400, 860, 1], [412, 915, 1], [430, 932, 1], [540, 720, 1], [699, 900, 1], [700, 900, 1],
  [667, 375, 1], [844, 390, 1], [768, 1024, 1], [820, 1180, 1], [999, 800], [1000, 800], [1024, 768], [1279, 800], [1280, 800], [1440, 900], [1920, 1080],
];

// Runs in the page. Compares what is visible right now, honoring the wipe's clip on each slide.
const probe = room => {
  const box = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const cut = (a, c) => ({ l: Math.max(a.l, c.l), t: Math.max(a.t, c.t), r: Math.min(a.r, c.r), b: Math.min(a.b, c.b) });
  const hit = (a, c, m = 0) => { const q = cut(a, { l: c.l - m, t: c.t - m, r: c.r + m, b: c.b + m }), w = q.r - q.l, h = q.b - q.t; return w > .5 && h > .5 ? `${w.toFixed(1)}x${h.toFixed(1)}px` : ''; };
  const st = box(document.querySelector('.stage')), W = st.r - st.l, out = [];
  const label = e => e.ariaLabel || e.textContent.trim().slice(0, 24);
  const controls = [...document.querySelectorAll('.slider-controls button')], head = [...document.querySelectorAll('.slider-tabs button, .slider-head h2')];
  const shown = [...document.querySelectorAll('.slide')].filter(s => getComputedStyle(s).visibility === 'visible'), moving = shown.length > 1;
  const wiped = s => { const m = s.style.clipPath.match(/^inset\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/\s+/).map(parseFloat); return { right: (v[1] ?? v[0]) / 100, left: (v[3] ?? v[1] ?? v[0]) / 100 }; };
  for (const s of shown) {
    const name = s.getAttribute('aria-label').split(': ')[1], view = { ...st }, own = wiped(s), over = moving && !own ? wiped(shown.find(x => x !== s)) : null;
    if (own) { view.r = st.r - W * own.right; view.l = st.l + W * own.left; }
    if (over) { if (over.right > 0) view.l = st.r - W * over.right; else view.r = st.l + W * over.left; }
    const text = [...s.querySelectorAll('.slide-text p, .slide-text a')], add = (a, u, h) => h && out.push(`${name}: ${a} on ${u} ${h}`);
    for (const i of s.querySelectorAll('.item')) {
      const file = i.src.split('/').pop(), glow = 2 * parseFloat(i.style.filter.match(/blur\(([\d.]+)/)?.[1] ?? 0), r = box(i), q = { l: r.l - glow, t: r.t - glow, r: r.r + glow, b: r.b + glow };
      if (!i.naturalWidth) out.push(`${name}: ${file} did not load`);
      for (const u of [...text, ...controls, ...head]) add(file, label(u), hit(cut(q, view), box(u)));
      if (!moving && (q.l < st.l - .5 || q.r > st.r + .5 || q.t < st.t - .5 || q.b > st.b + .5)) out.push(`${name}: ${file} cut off by the stage`);
    }
    const word = s.querySelector('.word'), range = document.createRange(); range.selectNodeContents(word);
    const w = box(range), half = parseFloat(getComputedStyle(word).fontSize) * .36, mid = (w.t + w.b) / 2, ink = { l: w.l, r: w.r, t: mid - half, b: mid + half };
    for (const u of [...text, ...controls, ...head]) add('giant word', label(u), hit(cut(ink, view), box(u)));
    if (!moving && (w.l < st.l - .5 || w.r > st.r + .5)) out.push(`${name}: giant word cut off by the stage`);
    for (const t of text) {
      const r = box(t);
      for (const c of controls) add(label(t), label(c), hit(cut(r, view), box(c), t.tagName === 'A' ? room : 0));
      if (!moving && (r.l < st.l || r.r > st.r || r.b > st.b)) out.push(`${name}: ${label(t)} cut off by the stage`);
    }
    add('description', 'shop button', hit(box(text[0]), box(text[1])));
  }
  controls.forEach((a, i) => { const r = box(a); if (r.l < st.l || r.r > st.r) out.push(`${label(a)} outside the stage`); for (const c of controls.slice(i + 1)) if (hit(r, box(c))) out.push(`${label(a)} on ${label(c)}`); });
  head.forEach((a, i) => { for (const c of head.slice(i + 1)) if (hit(box(a), box(c))) out.push(`${label(a)} on ${label(c)}`); });
  return { out, moving };
};
const FLOAT = 5200; // one way of the "bob" animation; it alternates
const setFloat = (p, t) => p.evaluate(t => document.querySelectorAll('.bob').forEach(e => e.getAnimations().forEach(a => { a.pause(); a.currentTime = t; })), t);

export async function motion({ open, go, ok }) {
  const queue = [...MOTION_SIZES]; let frames = 0, wiping = 0;
  const run = async ([w, h, touch]) => {
    const p = await open([w, h], { hasTouch: !!touch, isMobile: !!touch }), at = `@${w}x${h}`;
    await p.clock.install(); await go(p, '/');
    await p.evaluate(async () => {
      const im = [...document.querySelectorAll('.slide img')]; im.forEach(i => { i.loading = 'eager'; });
      document.querySelector('.stage').scrollIntoView({ block: 'center', behavior: 'instant' });
      await Promise.all([document.fonts.ready, ...im.map(i => i.decode().catch(() => {}))]);
    });
    const seen = { float: new Map(), wipe: new Map() }; let mid = 0;
    const look = async (kind, note) => { const r = await p.evaluate(probe, ROOM); frames++; if (r.moving) { mid++; wiping++; } for (const x of r.out) { const k = x.replace(/ [\d.]+x[\d.]+px$/, ''); if (!seen[kind].has(k)) seen[kind].set(k, `${x} (${note})`); } };
    const settle = () => p.clock.runFor(1300), tab = i => p.locator('.slider-tabs button').nth(i);
    for (let i = 0; i < 3; i++) {
      await tab(i).click(); await settle();
      for (let k = 0; k <= 16; k++) { const t = FLOAT * (1 + k / 8); await setFloat(p, t); await look('float', `float ${Math.round(t % FLOAT)} ms`); }
    }
    const next = p.getByLabel('Next category'), prev = p.getByLabel('Previous category');
    const moves = [[0, 1, next], [1, 2, next], [2, 0, next], [0, 2, prev], [2, 1, prev], [1, 0, prev], [0, 2, tab(2)], [2, 0, tab(0)]];
    for (const [from, to, button] of moves) for (const t of [FLOAT, FLOAT * 2]) {
      await tab(from).click(); await settle(); await setFloat(p, t); await button.click();
      for (let ms = 0; ms < 1050; ms += 48) { await p.clock.runFor(48); await look('wipe', `slide ${from + 1} to ${to + 1}, ${ms + 48} ms`); }
      await settle();
    }
    const list = m => [...m.values()].slice(0, 6).join('; ') + (m.size > 6 ? `; and ${m.size - 6} more` : '');
    ok(`floating parts, text and buttons stay clear ${at}`, !seen.float.size, list(seen.float));
    ok(`slide changes stay clear ${at}`, !seen.wipe.size, list(seen.wipe));
    ok(`slide changes were caught mid-wipe ${at}`, mid > moves.length * 2 * 12, `${mid} frames`);
    // Prove the detector still works: push one part, then one button, somewhere wrong and expect a report.
    if (w === 390) {
      await tab(0).click(); await settle();
      const broken = async css => { const s = await p.addStyleTag({ content: css }), r = await p.evaluate(probe, ROOM); await s.evaluate(e => e.remove()); return r.out.length > 0; };
      ok('detector reports a part moved onto the text', await broken('.item { top: 88% !important }'));
      ok('detector reports a button moved onto the controls', await broken('.slide-text .btn { margin-left: 60px }'));
      ok('detector is quiet again afterwards', !(await p.evaluate(probe, ROOM)).out.length || seen.float.size > 0);
    }
    await p.context().close();
  };
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await run(queue.shift()); }));
  console.log(`slider motion: ${frames} frames measured at ${MOTION_SIZES.length} screen sizes, ${wiping} of them mid-wipe`);
}

// Every page and every resting slide, from 320 px to desktop in small steps.
export async function widths({ open, go, ok }) {
  const all = []; for (let w = 320; w <= 1440; w += w < 480 ? 5 : 20) all.push(w); all.push(1600, 1920);
  await Promise.all(['/', '/repairs', '/build', '/components', '/on-the-bench'].map(async u => {
    const p = await open([320, 800], { reducedMotion: 'reduce' }), wide = [], bumps = []; await go(p, u);
    if (u === '/') await p.evaluate(async () => { const im = [...document.querySelectorAll('.slide img')]; im.forEach(i => { i.loading = 'eager'; }); await Promise.all(im.map(i => i.decode().catch(() => {}))); });
    for (const w of all) {
      await p.setViewportSize({ width: w, height: 800 });
      const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (over > 0) wide.push(`${w}: ${over}px`);
      if (u === '/') for (let i = 0; i < 3; i++) { await p.locator('.slider-tabs button').nth(i).click(); for (const x of (await p.evaluate(probe, ROOM)).out) bumps.push(`${w}: ${x}`); }
    }
    ok(`no sideways scroll at ${all.length} widths ${u}`, !wide.length, wide.join('; '));
    if (u === '/') ok(`resting slides clear at ${all.length} widths`, !bumps.length, `${bumps.length} found: ${bumps.slice(0, 8).join('; ')}`);
    await p.context().close();
  }));
}
