'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CATEGORIES, type CatalogItem, itemLabel } from '@/lib/catalog-types';

const PAGE = 40;
const plain = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9.]+/g, ' ').trim();
export function Catalog({ items }: { items: CatalogItem[] }) {
  const sp = useSearchParams();
  const category = CATEGORIES.find(c => c.toLowerCase() === sp.get('category')?.toLowerCase()) ?? '';
  const brand = sp.get('brand') ?? '', query = sp.get('q') ?? '';
  const [q, setQ] = useState(query);
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => { setQ(query); }, [query]);
  const update = (next: Record<string, string>, replace = false) => {
    const u = new URL(location.href);
    for (const [k, x] of Object.entries(next)) x ? u.searchParams.set(k, x) : u.searchParams.delete(k);
    setLimit(PAGE); history[replace ? 'replaceState' : 'pushState'](null, '', u);
  };
  const inCat = items.filter(i => !category || i.category === category);
  const brands = [...new Set(inCat.map(i => i.brand))].sort();
  if (brand && !brands.includes(brand)) brands.push(brand);
  const words = plain(q).split(' ').filter(Boolean);
  const found = inCat.filter(i => (!brand || i.brand === brand) && words.every(w => plain(`${i.brand} ${i.name} ${i.category}`).includes(w)));
  const active = !!(category || brand || q);
  const reset = () => { setQ(''); update({ category: '', brand: '', q: '' }); };
  if (!items.length) return <div className="empty"><h2>The catalog is not loaded in this copy</h2><p>Message Kyle with what you are looking for, or start a build.</p><Link className="btn btn-dark" href="/build">Start a build</Link></div>;
  return (
    <div className="catalog">
      <form role="search" className="filters" onSubmit={e => e.preventDefault()}>
        <div className="field"><label htmlFor="q">Search</label><input id="q" type="search" value={q} placeholder="Brand, model or flex" onChange={e => { setQ(e.target.value); update({ q: e.target.value }, true); }} /></div>
        <fieldset className="field"><legend>Category</legend><div className="chips">{['', ...CATEGORIES].map(c => <label key={c} className="chip"><input type="radio" name="category" checked={category === c} onChange={() => update({ category: c, brand: '' })} /><span>{c || 'All'}</span></label>)}</div></fieldset>
        <div className="field"><label htmlFor="brand">Brand</label><select id="brand" value={brand} onChange={e => update({ brand: e.target.value })}><option value="">All brands</option>{brands.map(b => <option key={b}>{b}</option>)}</select></div>
        <button type="button" className="link" onClick={reset} disabled={!active}>Reset filters</button>
      </form>
      <div className="results">
        <p role="status" className="mono count">{found.length} {found.length === 1 ? 'listing' : 'listings'}</p>
        {found.length === 0 ? <div className="empty"><h2>Nothing matches that</h2><p>Try fewer words or clear the filters. You can also ask Kyle about it.</p><button className="btn btn-dark" onClick={reset}>Reset filters</button></div> : <>
          <ul>{found.slice(0, limit).map(i => (
            <li key={i.id}><div><p className="mono">{i.brand} / {i.category}</p><h2>{i.name}</h2></div><p className="avail">Confirm with Kyle</p><Link href={`/build?item=${i.id}`} prefetch={false} className="btn btn-line">Add to a build<span className="sr">: {itemLabel(i)}</span></Link></li>
          ))}</ul>
          {found.length > limit && <button className="btn btn-dark more" onClick={() => setLimit(limit + PAGE)}>Show {Math.min(PAGE, found.length - limit)} more</button>}
        </>}
      </div>
    </div>
  );
}
