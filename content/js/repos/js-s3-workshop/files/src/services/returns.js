import { markReturned, getLoan } from "../repositories/loans.js";
import { markAvailable } from "../repositories/books.js";
import { returnReceipt } from "../format/receipt.js";

export function returnBook(loanId, context) {
  const existing = getLoan(loanId);
  if (!existing || existing.returnedAt) return undefined;
  const loan = markReturned(loanId, context.clock.now().toISOString());
  markAvailable(loan.bookId);
  context.cache.invalidate(loan.memberId);
  return { loan, receipt: returnReceipt(loan) };
}

export function canReturn(loanId) {
  const loan = getLoan(loanId);
  return !!loan && !loan.returnedAt;
}
