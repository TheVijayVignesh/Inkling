export const FREE_SHIPPING_FROM = 5000;
export const SHIPPING_FEE = 499;

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** 1250 -> "$12.50" */
export const formatMoney = (cents) => dollars.format(cents / 100);

export const lineTotal = (line) => line.price * line.qty;

export const itemCount = (lines) => lines.reduce((count, line) => count + line.qty, 0);

/** An empty cart ships nothing; a full-enough one ships free. */
export function shippingFor(subtotal) {
  if (subtotal === 0 || subtotal >= FREE_SHIPPING_FROM) return 0;
  return SHIPPING_FEE;
}

export function summarize(lines) {
  const subtotal = lines.reduce((sum, line) => sum + lineTotal(line), 0);
  const shipping = shippingFor(subtotal);
  return { subtotal, shipping, total: subtotal + shipping };
}
