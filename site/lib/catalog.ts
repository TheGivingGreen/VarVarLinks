import 'server-only';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { CatalogItem, Category } from './catalog-types';
import { CATEGORIES } from './catalog-types';

// The only file that knows where listings come from. Swap load() for a supplier feed later.
type Row = { id: string; category: string; brand: string; name: string };
function load(): Row[] {
  const file = path.join(process.cwd(), 'data/catalog-preview.json');
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
}
// Shop supplies are internal, so only the public categories pass. Fields are copied by name on purpose.
export const catalog: CatalogItem[] = load()
  .filter(r => (CATEGORIES as readonly string[]).includes(r.category))
  .map(r => ({ id: r.id, category: r.category as Category, brand: r.brand === 'Unspecified' ? 'Brand not listed' : r.brand, name: r.name.replace(/\s*\(Copy\)$/i, '') }))
  .sort((a, b) => a.brand.localeCompare(b.brand) || a.name.localeCompare(b.name, 'en', { numeric: true }));
export const findItem = (id?: string) => catalog.find(i => i.id === id) ?? null;
