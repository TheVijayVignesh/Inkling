const catalog = [
  { id: "tea", price: 5, details: { origin: "Assam" } },
  { id: "rice", price: 8, details: { origin: "Basmati" } },
];

function findProduct(id) {
  return catalog.find((product) => product.id === id);
}

export function copyLine(line) {
  return { ...line };
}

export function createBasket() {
  const lines = new Map();

  function add(id, quantity = 1) {
    const product = findProduct(id);
    if (!product) throw new Error("Unknown product");
    const existing = lines.get(id);
    const next = existing
      ? { ...existing, quantity: existing.quantity + quantity }
      : { product, quantity };
    lines.set(id, next);
    return next;
  }

  function get(id) {
    return lines.get(id);
  }

  function snapshot() {
    return [...lines.values()].map((line) => copyLine(line));
  }

  function countUnits() {
    return [...lines.values()].reduce((sum, line) => sum + line.quantity, 0);
  }

  function total() {
    return [...lines.values()].reduce(
      (sum, line) => sum + line.product.price * line.quantity,
      0,
    );
  }

  return { add, get, snapshot, countUnits, total };
}

export function describeLine(line) {
  return line.product.id + ":" + line.quantity;
}

export function catalogSize() {
  return catalog.length;
}
