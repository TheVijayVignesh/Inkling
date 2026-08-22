// Lending rules agreed with the library committee.
export const LOAN_DAYS = { student: 14, staff: 28 };
export const FEE_PER_DAY_CENTS = 25;
export const MAX_FEE_CENTS = 1000;

/** How many days a member may keep a book. */
export function loanDays(member) {
  return member.role === 'staff' ? LOAN_DAYS.staff : LOAN_DAYS.student;
}
