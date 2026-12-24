import Link from 'next/link';
import { Arrow } from '@/components/Arrow';
import { ComponentSlider } from '@/components/ComponentSlider';
import { HeroVideo } from '@/components/HeroVideo';
import { episodes, media } from '@/lib/media';
import { HANDLE, INSTAGRAM, SERVICES } from '@/lib/site';

const WORK = [
  { file: 'build-fairway.webp', title: 'Titleist GTS2 fairway', spec: ['Graphite Design Tour AD DI', '8 / Stiff', 'New grip to follow'], alt: 'Sole of a Titleist GTS2 fairway wood held over the bench' },
  { file: 'build-driver.webp', title: 'Titleist GTS3 driver', spec: ['Fujikura Ventus Blue', 'VeloCore+ / 6S', 'Next: length and swing weight'], alt: 'Titleist GTS3 driver head turned to show the sole' },
];
const RECORD = ['Playing length (in)', 'Loft (deg)', 'Lie (deg)', 'Swing weight (14 in)', 'Total assembled mass (g)', 'Grip diameter at 2 in (in)'];
export default function Home() {
  const portrait = media('bench-portrait.webp');
  return (
    <>
      <section className="hero">
        <picture><source media="(max-width: 699px)" srcSet="/images/hero-workshop-mobile.webp" /><img src="/images/hero-workshop.webp" alt="A forged iron held in a padded bench vise while a hand sets the shaft" fetchPriority="high" /></picture>
        <div className="hero-copy">
          <p className="mono place">Raeford, North Carolina</p>
          <h1 className="display">Custom clubs.<br />Local hands.</h1>
          <div className="hero-actions"><Link href="/build" className="btn btn-pink">Start a custom build <Arrow /></Link><Link href="/repairs" className="hero-link">Request a repair</Link></div>
        </div>
        <HeroVideo ep={episodes()[0]} />
      </section>
      <ComponentSlider />
      <section className="band work">
        <div className="band-head"><h2 className="display">From the bench</h2><Link href="/on-the-bench" className="text-link">Watch Ep. 01 <Arrow /></Link></div>
        <div className="work-grid">{WORK.map(w => { const src = media(w.file); return (
          <article key={w.title}>{src ? <img src={src} alt={w.alt} loading="lazy" width="1080" height="810" /> : <div className="img-missing" />}<h3>{w.title}</h3><ul className="mono">{w.spec.map(s => <li key={s}>{s}</li>)}</ul></article>
        ); })}</div>
      </section>
      <section className="kyle">
        {portrait ? <img src={portrait} alt="Kyle at the bench, from On the Bench episode 01" loading="lazy" width="1080" height="1220" /> : <div className="img-missing" />}
        <div><h2 className="display">Meet Kyle</h2>
          <p>Kyle repairs and builds golf clubs in his own workshop in Raeford. You send the club and the problem straight to the person who works on it.</p>
          <p>He takes work from golfers in Pinehurst, Southern Pines and across the Sandhills.</p>
          <a className="text-link" href={INSTAGRAM} target="_blank" rel="noreferrer">See more at {HANDLE} <Arrow /></a></div>
      </section>
      <section className="band record">
        <div><h2 className="display">What a club record looks like</h2><p>Intake, target and final measurement on one sheet, so you can see what changed.</p><p>This is a blank sample. Kyle sets the targets and tolerances.</p></div>
        <div className="sheet" tabIndex={0} role="region" aria-label="Sample inspection record, scrolls sideways on small screens">
          <table><caption><span>Club inspection record</span><span className="mono">Sample</span></caption>
            <thead><tr>{['Measurement', 'Intake', 'Target', 'Tolerance', 'Measured', 'Result'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>{RECORD.map(r => <tr key={r}><th scope="row">{r}</th><td /><td /><td /><td /><td className="mono">Pass / Rework / N/A</td></tr>)}</tbody></table>
        </div>
      </section>
      <section className="band services">
        <h2 className="display">Bench services</h2>
        <ul>{SERVICES.map(s => <li key={s.name}><h3>{s.name}</h3><p>{s.note}</p></li>)}</ul>
        <Link href="/repairs" className="btn btn-dark">Request a repair <Arrow /></Link>
      </section>
      <section className="contact">
        <h2 className="display">Got a club in mind?</h2><p>Write it up here, then send it to Kyle on Instagram.</p>
        <div className="actions"><Link href="/build" className="btn btn-dark">Start a build <Arrow /></Link><a href={INSTAGRAM} target="_blank" rel="noreferrer" className="text-link">Message {HANDLE} <Arrow /></a></div>
      </section>
    </>
  );
}
