export function createLedger() {
  let balance = 0;
  const history = [];

  function record(entry) {
    balance += entry.amount;
    history.push({ label: entry.label, balance });
    return balance;
  }

  function current() {
    return balance;
  }

  function snapshot() {
    return history.map((item) => ({ ...item }));
  }

  return { record, current, snapshot };
}

export function lastBalance(ledger) {
  return ledger.current();
}

export function hasHistory(ledger) {
  return ledger.snapshot().length > 0;
}
