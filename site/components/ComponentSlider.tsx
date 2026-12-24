'use client';
import Link from 'next/link';
import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { SLIDES, type Piece } from '@/lib/slides';
import { Arrow } from './Arrow';

// Wipe coverage over time: slow, fast, soft landing. New layers travel at different depths.
const COVER = [[0, 0], [.134, .012], [.278, .047], [.412, .105], [.485, .158], [.546, .246], [.583, .55], [.62, .825], [.69, .9], [.79, .94], [.93, .975], [1, 1]];
const DURATION = 970, HOLD = 5000;
const DEPTH = { word: .4, main: .15, piece: .55, far: .75, text: .1 } as Record<string, number>;
const cover = (t: number) => {
  for (let i = 1; i < COVER.length; i++) if (t <= COVER[i][0]) { const [a, b] = COVER[i - 1], [c, d] = COVER[i]; return b + (d - b) * (t - a) / (c - a); }
  return 1;
};
// How far each moving layer may travel before it would touch the text or the controls. Measured from the live layout.
const CLEAR = 8, FLOAT = 12;
function limits(slide: HTMLElement, controls: DOMRect[]) {
  const box = (e: Element) => e.getBoundingClientRect(), text = [...slide.querySelectorAll('.slide-text > *')];
  return new Map([...slide.querySelectorAll<HTMLElement>('[data-depth]')].map(layer => {
    const own = layer.matches('.slide-text'), parts = own ? text : [...layer.querySelectorAll('.item')];
    let lo = -Infinity, hi = Infinity;
    for (const a of parts.map(box)) for (const b of own ? controls : [...controls, ...text.map(box)]) {
      if (a.top - FLOAT >= b.bottom || a.bottom + FLOAT <= b.top) continue;
      if (b.left >= a.right) hi = Math.min(hi, Math.max(0, b.left - a.right - CLEAR));
      if (b.right <= a.left) lo = Math.max(lo, Math.min(0, b.right - a.left + CLEAR));
    }
    return [layer, { lo, hi }];
  }));
}
const slot = (p: Piece) => ({ '--dx': p.d.x + '%', '--dy': p.d.y + '%', '--dw': `min(${p.d.w}cqw, ${(p.d.w * 15.77).toFixed(1)}px)`, '--mx': p.m.x + '%', '--my': p.m.y + '%', '--mw': p.m.w + 'cqw', aspectRatio: p.ratio, filter: p.blur ? `blur(${p.blur}px)` : undefined }) as CSSProperties;

export function ComponentSlider() {
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hold, setHold] = useState(false);
  const [visible, setVisible] = useState(false);
  const [say, setSay] = useState('');
  const stage = useRef<HTMLDivElement>(null);
  const els = useRef<(HTMLElement | null)[]>([]);
  const now = useRef(0), busy = useRef(false), raf = useRef(0);

  const go = useCallback((to: number, dir: number, user: boolean) => {
    if (user) setPlaying(false);
    const n = SLIDES.length; to = (to + n) % n;
    if (busy.current || to === now.current) return;
    const A = els.current[now.current]!, B = els.current[to]!;
    now.current = to; setCurrent(to);
    if (user) setSay(`${SLIDES[to].category}, slide ${to + 1} of ${n}`);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    busy.current = true;
    const W = stage.current!.offsetWidth, t0 = performance.now();
    const controls = [...stage.current!.querySelectorAll('.slider-controls button')].map(e => e.getBoundingClientRect());
    const room = new Map([A, B].map(e => [e, limits(e, controls)]));
    const shift = (el: HTMLElement, f: (d: number) => number) => room.get(el)!.forEach(({ lo, hi }, l) => { l.style.translate = `${Math.min(hi, Math.max(lo, f(DEPTH[l.dataset.depth!])))}px 0`; });
    A.style.zIndex = '2'; A.style.visibility = 'visible'; B.style.visibility = 'visible'; B.style.zIndex = '1';
    const step = (time: number) => {
      const t = Math.max(0, (time - t0) / DURATION), c = cover(t), k = 1 - (1 - Math.min(1, Math.max(0, (t - .5) / .42))) ** 2;
      A.style.clipPath = dir > 0 ? `inset(0 ${c * 100}% 0 0)` : `inset(0 0 0 ${c * 100}%)`;
      shift(A, () => -dir * c * .14 * W); shift(B, d => dir * (1 - k) * d * W);
      if (t < 1) { raf.current = requestAnimationFrame(step); return; }
      for (const e of [A, B]) { e.style.zIndex = e.style.visibility = e.style.clipPath = ''; shift(e, () => 0); }
      busy.current = false;
    };
    raf.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    setPlaying(!matchMedia('(prefers-reduced-motion: reduce)').matches);
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: .5 });
    io.observe(stage.current!);
    return () => { io.disconnect(); cancelAnimationFrame(raf.current); busy.current = false; };
  }, []);
  useEffect(() => {
    if (!playing || hold || !visible) return;
    const id = setInterval(() => go(now.current + 1, 1, false), HOLD);
    return () => clearInterval(id);
  }, [playing, hold, visible, go]);

  const drag = useRef<{ x: number; y: number } | null>(null);
  const s = SLIDES[current];
  return (
    <section className="slider" aria-roledescription="carousel" aria-labelledby="shop-title"
      onFocus={() => setHold(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setHold(false); }}
      onKeyDown={e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); go(now.current + d, d, true); } }}>
      <div className="slider-head">
        <h2 id="shop-title">Shop components</h2>
        <div className="slider-tabs" role="group" aria-label="Choose a category">
          {SLIDES.map((x, i) => <button key={x.word} aria-current={i === current ? 'true' : undefined} onClick={() => go(i, i > now.current ? 1 : -1, true)}>{x.category}</button>)}
        </div>
      </div>
      <div className="stage" ref={stage} style={{ color: s.ink }}
        onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}
        onPointerDown={e => { drag.current = { x: e.clientX, y: e.clientY }; }}
        onPointerCancel={() => { drag.current = null; }}
        onPointerUp={e => { const d = drag.current; drag.current = null; if (!d) return; const x = e.clientX - d.x; if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(e.clientY - d.y)) go(now.current + (x < 0 ? 1 : -1), x < 0 ? 1 : -1, true); }}>
        {SLIDES.map((x, i) => (
          <div key={x.word} ref={el => { els.current[i] = el; }} className={i === current ? 'slide is-current' : 'slide'} inert={i !== current}
            role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${SLIDES.length}: ${x.category}`}
            style={{ background: x.bg, color: x.ink, '--wd': x.size.d + 'cqw', '--wm': x.size.m + 'cqw' } as CSSProperties}>
            <div className="layer" data-depth="word"><span className="word" aria-hidden="true">{x.category === 'Grips' ? <>GR<i className="gap-i" />PS</> : x.gap ? <>{x.word.slice(0, x.gap)}<i className="gap" />{x.word.slice(x.gap)}</> : x.word}</span></div>
            <div className="layer" data-depth="main"><img className="item" style={slot(x.main)} src={x.main.src} alt="" draggable={false} loading="lazy" /></div>
            {x.pieces.map((p, j) => (
              <div key={p.src} className="layer" data-depth={p.blur ? 'far' : 'piece'}><img className="item bob" style={{ ...slot(p), animationDelay: `${-j * 1.7}s` }} src={p.src} alt="" draggable={false} loading="lazy" /></div>
            ))}
            <div className="layer slide-text" data-depth="text">
              <p>{x.blurb}</p>
              <Link draggable={false} className="btn" style={{ background: x.ink, color: x.bg }} href={`/components?category=${x.category}`}>{x.cta} <Arrow /></Link>
            </div>
          </div>
        ))}
        <div className="slider-controls">
          <button onClick={() => { setPlaying(!playing); setHold(false); }} aria-label={playing ? 'Pause slides' : 'Play slides'}>
            <svg viewBox="0 0 20 20" aria-hidden="true">{playing ? <path d="M6 4h3v12H6zM11 4h3v12h-3z" fill="currentColor" /> : <path d="M6 3.500 16 10 6 16.500z" fill="currentColor" />}</svg></button>
          <button aria-label="Previous category" onClick={() => go(now.current - 1, -1, true)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M17 10H4M9 4l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" /></svg></button>
          <button aria-label="Next category" onClick={() => go(now.current + 1, 1, true)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13M11 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" /></svg></button>
        </div>
      </div>
      <p className="sr" aria-live="polite">{say}</p>
    </section>
  );
}
