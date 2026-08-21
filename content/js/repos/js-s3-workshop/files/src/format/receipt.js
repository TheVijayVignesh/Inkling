export function checkoutReceipt(loan, book) {
  return "Loan " + loan.id + " for " + book.title + " is due " + loan.dueOn;
}

export function returnReceipt(loan) {
  return "Returned " + loan.id + " at " + loan.returnedAt;
}

export function memberLabel(member) {
  return member.name + " (" + member.kind + ")";
}
