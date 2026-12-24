'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import type { Episode } from '@/lib/media';
import { Play } from './Arrow';
import { VideoPlayer } from './VideoPlayer';

export function HeroVideo({ ep }: { ep: Episode }) {
  const d = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const label = <><Play /><span>On the Bench <span aria-hidden="true">&nbsp;/&nbsp;</span> Ep. 01</span></>;
  if (!ep.src) return <Link href="/on-the-bench" className="hero-play">{label}</Link>;
  return (
    <>
      <button className="hero-play" aria-haspopup="dialog" onClick={() => { setOpen(true); d.current?.showModal(); }}>{label}</button>
      {/* Unmounting the player on close stops playback */}
      <dialog ref={d} className="modal" aria-label={ep.title} onClose={() => setOpen(false)} onClick={e => { if (e.target === d.current) d.current?.close(); }}>
        <div className="modal-in">
          <button className="modal-close" onClick={() => d.current?.close()}>Close</button>
          {open && <VideoPlayer ep={ep} />}
          <Link href="/on-the-bench">All videos</Link>
        </div>
      </dialog>
    </>
  );
}
