const ITEMS = [
  { id: 'pen', name: 'Gel pen', priceCents: 199 },
  { id: 'notebook', name: 'Notebook', priceCents: 549 },
  { id: 'ink', name: 'Ink bottle', priceCents: 899 },
];

export function loadCatalog() {
  return new Map(ITEMS.map((item) => [item.id, item]));
}

export function findItem(catalog, id) {
  const item = catalog.get(id);
  if (!item) throw new Error(`Unknown item: ${id}`);
  return item;
}
