import { FEE_PER_DAY_CENTS, MAX_FEE_CENTS } from './policy.js';
import { daysBetween } from './dates.js';

/** Late fee in cents for returning a loan on `returnedOn`. */
export function lateFee(loan, returnedOn) {
  const lateDays = daysBetween(loan.due, returnedOn);
  if (lateDays <= 0) return 0;
  return Math.min(lateDays * FEE_PER_DAY_CENTS, MAX_FEE_CENTS);
}
