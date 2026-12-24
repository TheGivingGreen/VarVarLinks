'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { NAV } from '@/lib/site';
import { Arrow } from './Arrow';
import { Logo } from './Logo';

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
    const wide = matchMedia('(min-width: 1000px)');
    const close = () => setOpen(false);
    addEventListener('keydown', key); wide.addEventListener('change', close);
    return () => { removeEventListener('keydown', key); wide.removeEventListener('change', close); };
  }, [open]);
  return (
    <header className="header">
      <Link href="/" className="header-logo"><Logo /></Link>
      <button ref={toggle} className="menu-toggle" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>
        <span className={open ? 'bars is-open' : 'bars'} aria-hidden="true" />{open ? 'Close' : 'Menu'}
      </button>
      <nav id="site-nav" aria-label="Main" className={open ? 'nav is-open' : 'nav'} onClick={e => { if ((e.target as HTMLElement).closest('a')) setOpen(false); }}>
        {NAV.map(n => <Link key={n.href} href={n.href} aria-current={path === n.href ? 'page' : undefined}>{n.label}</Link>)}
        <Link href="/build" className="btn btn-dark nav-cta">Start a build <Arrow /></Link>
      </nav>
    </header>
  );
}
