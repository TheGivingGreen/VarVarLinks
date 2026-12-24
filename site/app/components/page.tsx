import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Catalog } from '@/components/Catalog';
import { catalog } from '@/lib/catalog';
export const metadata: Metadata = { title: 'Components' };
export default function Components() {
  return (
    <>
      <section className="page-head"><h1 className="display">Components</h1><p>Every part is by inquiry. A listing here does not mean it is in stock or fits your club, so Kyle confirms both.</p></section>
      <Suspense fallback={<div className="form-wait" />}><Catalog items={catalog} /></Suspense>
    </>
  );
}
