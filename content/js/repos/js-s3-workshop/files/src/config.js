export const settings = {
  loanDays: 7,
  studentLoanDays: 14,
  currencyScale: 100,
};

export function loanDaysFor(member) {
  return member.kind === "student" ? settings.studentLoanDays : settings.loanDays;
}

export function currencyScale() {
  return settings.currencyScale;
}
