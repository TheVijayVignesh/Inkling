import { daysBetween } from './dates.js';

/** Reminder lines for loans past their due date on `today`. */
export function overdueNotices(openLoans, today) {
  return openLoans
    .filter((loan) => daysBetween(loan.due, today) > 0)
    .map((loan) => `Loan ${loan.id} is ${daysBetween(loan.due, today)} day(s) overdue (due ${loan.due})`);
}
