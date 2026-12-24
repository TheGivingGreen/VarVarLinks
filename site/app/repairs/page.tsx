import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Inquiry } from '@/components/Inquiry';
import { SERVICES } from '@/lib/site';
export const metadata: Metadata = { title: 'Club repairs' };
export default function Repairs() {
  return (
    <>
      <section className="page-head dark"><h1 className="display">Before you replace it, send me a picture.</h1><p>Tell Kyle what the club is doing. He will tell you what it needs.</p></section>
      <div className="split"><aside><h2>What Kyle works on</h2><ul className="svc">{SERVICES.map(s => <li key={s.name}><strong>{s.name}</strong>{s.note}</li>)}</ul></aside>
        <Suspense fallback={<div className="form-wait" />}><Inquiry kind="repair" /></Suspense></div>
    </>
  );
}
