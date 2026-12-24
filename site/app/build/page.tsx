import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Inquiry } from '@/components/Inquiry';
import { findItem } from '@/lib/catalog';
export const metadata: Metadata = { title: 'Custom builds' };
export default async function Build({ searchParams }: { searchParams: Promise<{ item?: string | string[] }> }) {
  const { item } = await searchParams;
  return (
    <>
      <section className="page-head dark"><h1 className="display">Start a build</h1><p>Three short steps, then a request you can send to Kyle for review.</p></section>
      <div className="split"><aside><h2>Not sure on a spec?</h2><p>Choose Ask Kyle and keep moving. Length, lie and flex are his to sort out with you.</p><p><Link href="/components" className="text-link">Browse shafts, grips and ferrules</Link></p></aside>
        <Suspense fallback={<div className="form-wait" />}><Inquiry kind="build" item={typeof item === 'string' ? findItem(item) : null} /></Suspense></div>
    </>
  );
}
