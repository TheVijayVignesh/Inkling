import { normalizeEntries, isUsable } from "./policy.js";
import { createLedger } from "./ledger.js";

export function createShift(entries) {
  const queue = normalizeEntries(entries).filter(isUsable);
  const ledger = createLedger();
  let cursor = 0;

  function advance() {
    if (cursor >= queue.length) return undefined;
    const entry = queue[cursor];
    cursor += 1;
    return ledger.record(entry);
  }

  function run() {
    while (cursor < queue.length) advance();
    return ledger.snapshot();
  }

  function remaining() {
    return queue.length - cursor;
  }

  return { advance, run, remaining, ledger };
}

export function makeShift(entries) {
  return createShift(entries);
}
