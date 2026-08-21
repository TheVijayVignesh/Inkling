// Pricing and inventory rules used by a small checkout flow.
const catalog = new Map([
  ["tea", { price: 450, stock: 4, tags: ["drink", "hot"] }],
  ["mug", { price: 900, stock: 2, tags: ["gift"] }],
  ["cake", { price: 700, stock: 0, tags: ["food"] }],
]);

export function createCart() {
  const lines = [];
  return {
    add(sku, quantity = 1) {
      const item = catalog.get(sku);
      if (!item || quantity <= 0) return false;
      const prior = lines.find((line) => line.sku === sku);
      if (prior) prior.quantity += quantity;
      else lines.push({ sku, quantity, item: { ...item } });
      return true;
    },
    snapshot() {
      return lines.map((line) => ({ ...line }));
    },
  };
}

export function subtotal(lines) {
  return lines.reduce((sum, line) => sum + line.item.price * line.quantity, 0);
}

export function applyDiscount(lines, percent) {
  const discounted = lines.map((line) => ({ ...line, item: line.item }));
  for (const line of discounted) line.item.price = Math.round(line.item.price * (100 - percent) / 100);
  return discounted;
}

export function stockWarnings(lines) {
  return lines.filter((line) => line.quantity > line.item.stock).map((line) => line.sku);
}

export function groupByTag(lines) {
  const groups = new Map();
  for (const line of lines) {
    for (const tag of line.item.tags) {
      const bucket = groups.get(tag) ?? [];
      bucket.push(line.sku);
      groups.set(tag, bucket);
    }
  }
  return groups;
}

export function cartSummary(lines) {
  return { count: lines.length, units: lines.reduce((n, line) => n + line.quantity, 0), total: subtotal(lines) };
}

export function setPrice(sku, price) {
  const item = catalog.get(sku);
  if (!item) return false;
  item.price = price;
  return true;
}

export function itemInfo(sku) {
  const item = catalog.get(sku);
  return item ? { ...item, tags: [...item.tags] } : null;
}

export function knownSkus() {
  return [...catalog.keys()];
}
