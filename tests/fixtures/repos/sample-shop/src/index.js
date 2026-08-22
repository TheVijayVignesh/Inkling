import { createCart } from './cart.js';
import { formatPrice } from './format.js';
import { loadCatalog } from './catalog.js';

export function main() {
  const catalog = loadCatalog();
  const cart = createCart(catalog);
  cart.add('pen', 3);
  cart.add('notebook', 1);
  console.log(`Total: ${formatPrice(cart.total())}`);
  return cart;
}
