export function normalizeEntries(entries) {
  return entries.map((entry) => ({ ...entry, amount: Number(entry.amount) }));
}

export function isUsable(entry) {
  return Number.isFinite(entry.amount) && entry.amount !== 0;
}

export function describeEntry(entry) {
  return entry.label + ":" + entry.amount;
}

export function totalEntries(entries) {
  return entries.reduce((sum, entry) => sum + entry.amount, 0);
}

export function positiveEntries(entries) {
  return entries.filter((entry) => entry.amount > 0);
}
