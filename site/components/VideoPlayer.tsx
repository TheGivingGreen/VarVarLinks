'use client';
import { useRef, useState } from 'react';
import type { Episode } from '@/lib/media';
import { Play } from './Arrow';

export function VideoPlayer({ ep }: { ep: Episode }) {
  const v = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!ep.src) return <div className="video video-missing"><p>{ep.title} is not in this copy of the site yet.</p></div>;
  const start = () => { setStarted(true); v.current?.play().catch(() => setFailed(true)); v.current?.focus(); };
  return (
    <div className="video">
      <video ref={v} controls={started} playsInline preload="none" poster={ep.poster ?? undefined} aria-label={ep.title} onPlay={() => setStarted(true)} onError={() => setFailed(true)}>
        <source src={ep.src} type="video/mp4" />
        {ep.captions && <track kind="captions" src={ep.captions} srcLang="en" label="English" default />}
      </video>
      {!started && <button className="video-start" onClick={start}><Play /><span>Play <span className="sr">{ep.title}, </span>{ep.length}</span></button>}
      {failed && <p role="alert" className="video-error">This video did not load. Try again, or watch on Instagram.</p>}
    </div>
  );
}
