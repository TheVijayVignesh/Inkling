export const BULK_THRESHOLD = 3;
export const BULK_RATE = 0.1;

export function applyDiscount(cents, lineCount) {
  if (lineCount > BULK_THRESHOLD) {
    return Math.round(cents * (1 - BULK_RATE));
  }
  return cents;
}
