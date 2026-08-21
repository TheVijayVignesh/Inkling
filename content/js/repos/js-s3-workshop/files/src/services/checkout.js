import { getMember } from "../repositories/members.js";
import { getBook, markUnavailable } from "../repositories/books.js";
import { createLoan } from "../repositories/loans.js";
import { loanDaysFor } from "../config.js";
import { dueDate } from "../policy/dates.js";
import { checkoutReceipt } from "../format/receipt.js";
import { MissingMemberError, UnavailableBookError } from "../errors.js";
import { readMemberReport } from "./members.js";

export function checkout(input, context) {
  const member = getMember(input.memberId);
  if (!member) throw new MissingMemberError(input.memberId);
  const book = getBook(input.bookId);
  if (!book || !book.available) throw new UnavailableBookError(input.bookId);
  const loan = createLoan({ memberId: member.id, bookId: book.id, dueOn: dueDate(context.clock, loanDaysFor(member)) });
  markUnavailable(book.id);
  context.cache.invalidate(member.id);
  const receipt = checkoutReceipt(loan, book);
  const report = readMemberReport(member.id, context.cache);
  return { receipt, report, loan };
}
