export const CATEGORIES = ['Shafts', 'Grips', 'Ferrules'] as const;
export type Category = (typeof CATEGORIES)[number];
export type CatalogItem = { id: string; category: Category; brand: string; name: string };
export const itemLabel = (i: CatalogItem) => i.brand === 'Brand not listed' ? i.name : `${i.brand} ${i.name}`;
