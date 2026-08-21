const loans = new Map();
let nextId = 1;

export function createLoan(data) {
  const loan = { id: "L" + nextId++, returnedAt: null, ...data };
  loans.set(loan.id, loan);
  return loan;
}

export function getLoan(id) {
  return loans.get(id);
}

export function openForMember(memberId) {
  return [...loans.values()].filter((loan) => loan.memberId === memberId && !loan.returnedAt);
}

export function markReturned(id, at) {
  const loan = loans.get(id);
  if (!loan) return undefined;
  loan.returnedAt = at;
  return loan;
}

export function allLoans() {
  return [...loans.values()];
}
