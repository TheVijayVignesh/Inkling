export function formatHistory(history) {
  return history.map((item) => item.label + "=" + item.balance).join("|");
}

export function formatBalance(balance) {
  return "balance:" + balance;
}

export function summarize(history) {
  return { steps: history.length, final: history.at(-1)?.balance ?? 0 };
}

export function hasSteps(history) {
  return history.length > 0;
}
