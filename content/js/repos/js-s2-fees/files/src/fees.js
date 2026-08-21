const rates = { standard: 0.08, reduced: 0.03 };

function rateFor(kind = "standard") {
  return rates[kind] ?? rates.standard;
}

export function lineFee(amount, kind, ...adjustments) {
  const adjusted = adjustments.reduce((sum, value) => sum + value, amount);
  return Math.round(adjusted * rateFor(kind) * 100) / 100;
}

export function invoiceFee(lines = []) {
  return lines.reduce((sum, line) => {
    return sum + lineFee(line.amount, line.kind, ...(line.adjustments ?? []));
  }, 0);
}

export function withMinimum(fee, minimum = 1) {
  return Math.max(fee, minimum);
}

export function describeFee(fee, label = "fee") {
  return label + ": " + fee.toFixed(2);
}

export function feeForExample() {
  return lineFee(10, undefined, 2);
}

export function feeForZero() {
  return withMinimum(0, 0);
}

export function emptyInvoice() {
  return invoiceFee();
}

export function rateKinds() {
  return Object.keys(rates);
}

export function hasRate(kind) {
  return Object.hasOwn(rates, kind);
}
