import { findItem } from './catalog.js';
import { applyDiscount } from './pricing.js';

export function createCart(catalog) {
  const lines = new Map();

  function add(id, quantity = 1) {
    const item = findItem(catalog, id);
    const current = lines.get(id)?.quantity ?? 0;
    lines.set(id, { item, quantity: current + quantity });
  }

  function remove(id) {
    lines.delete(id);
  }

  function subtotal() {
    let sum = 0;
    for (const { item, quantity } of lines.values()) {
      sum += item.priceCents * quantity;
    }
    return sum;
  }

  function total() {
    return applyDiscount(subtotal(), lines.size);
  }

  return { add, remove, subtotal, total };
}
