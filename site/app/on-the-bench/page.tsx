import type { Metadata } from 'next';
import Link from 'next/link';
import { Arrow } from '@/components/Arrow';
import { VideoPlayer } from '@/components/VideoPlayer';
import { episodes } from '@/lib/media';
import { HANDLE, INSTAGRAM } from '@/lib/site';
export const metadata: Metadata = { title: 'On the Bench' };
export default function Bench() {
  return (
    <div className="bench">
      <section className="page-head dark"><h1 className="display">On the Bench</h1><p>What came in, what is going in it and what happens next.</p></section>
      <div className="episodes">{episodes().map(e => <article key={e.id} id={e.id}><VideoPlayer ep={e} /><div><h2 className="display">{e.title}</h2><p>{e.summary}</p><p className="mono">{e.length} / {e.note}</p></div></article>)}</div>
      <section className="contact"><h2 className="display">Yours could be next</h2><p>Send Kyle the club and the problem.</p><div className="actions"><Link href="/repairs" className="btn btn-dark">Request a repair <Arrow /></Link><a href={INSTAGRAM} target="_blank" rel="noreferrer" className="text-link">Follow {HANDLE} <Arrow /></a></div></section>
    </div>
  );
}
