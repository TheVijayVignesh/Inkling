import { loanDays } from './policy.js';
import { addDays } from './dates.js';
import { lateFee } from './fees.js';

export function createLoans() {
  const loans = new Map();
  let next = 1;

  return {
    checkout(member, book, today) {
      const loan = { id: next++, memberId: member.id, bookId: book.id, out: today, due: addDays(today, loanDays(member)) };
      loans.set(loan.id, loan);
      return loan;
    },
    returnBook(loanId, today) {
      const loan = loans.get(loanId);
      if (!loan) throw new Error(`No open loan ${loanId}`);
      loans.delete(loanId);
      return { loan, fee: lateFee(loan, today) };
    },
    open: () => [...loans.values()],
  };
}
