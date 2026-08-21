export function memberReport(member, loans) {
  return member.name + ":" + loans.length;
}

export function formatLoans(loans) {
  return loans.map((loan) => loan.id + "/" + loan.bookId).join(",");
}

export function formatFee(cents) {
  return "$" + (cents / 100).toFixed(2);
}
