export function loadReceipt(id, store) {
  return Promise.resolve().then(() => {
    const receipt = store.get(id);
    if (!receipt) throw new Error("Missing receipt");
    return receipt;
  });
}

export function totalFor(id, store) {
  return loadReceipt(id, store).then((receipt) => receipt.lines
    .reduce((sum, line) => sum + line.amount, 0));
}

export function loadMany(ids, store) {
  return Promise.all(ids.map((id) => loadReceipt(id, store)));
}

export function settledMany(ids, store) {
  return Promise.allSettled(ids.map((id) => loadReceipt(id, store)));
}

export function firstAvailable(ids, store) {
  return Promise.race(ids.map((id) => loadReceipt(id, store)));
}

export function summary(id, store) {
  return totalFor(id, store).then((amount) => ({ id, amount }));
}

export function recover(id, store) {
  return totalFor(id, store).catch(() => 0);
}

export function isReceipt(value) {
  return value && Array.isArray(value.lines);
}

export function lineCount(receipt) {
  return receipt.lines.length;
}

export function identity(value) {
  return Promise.resolve(value);
}
