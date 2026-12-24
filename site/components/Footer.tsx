import Link from 'next/link';
import { HANDLE, INSTAGRAM, NAV } from '@/lib/site';
export function Footer() {
  return (
    <footer className="footer">
      <p className="display">VarVarLinks Golf Co.</p>
      <nav aria-label="Footer">{NAV.map(n => <Link key={n.href} href={n.href}>{n.label}</Link>)}<a href={INSTAGRAM} target="_blank" rel="noreferrer">Instagram {HANDLE}<span className="sr"> (opens in a new tab)</span></a></nav>
      <p className="mono">Raeford, North Carolina. Serving Pinehurst, Southern Pines and the Sandhills.</p>
    </footer>
  );
}
