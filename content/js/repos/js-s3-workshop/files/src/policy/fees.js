export function lateFeeCents(daysLate, centsPerDay = 25) {
  return Math.max(0, daysLate) * centsPerDay;
}

export function dollars(cents) {
  return (cents / 100).toFixed(2);
}

export function feeLabel(cents) {
  return "$" + dollars(cents);
}
