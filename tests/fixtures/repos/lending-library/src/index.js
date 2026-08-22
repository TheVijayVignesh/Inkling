import { createCatalog } from './catalog.js';
import { findMember } from './members.js';
import { createLoans } from './loans.js';
import { formatReturnLine } from './report.js';
import { overdueNotices } from './notices.js';

export function main() {
  const catalog = createCatalog();
  const loans = createLoans();

  const okafor = findMember('m-102');
  const lina = findMember('m-201');

  const a = loans.checkout(okafor, catalog.find('b-7'), '2026-03-02');
  const b = loans.checkout(lina, catalog.find('b-3'), '2026-03-02');

  console.log(overdueNotices(loans.open(), '2026-03-18').join('\n'));

  const lines = [
    loans.returnBook(a.id, '2026-03-20'),
    loans.returnBook(b.id, '2026-03-20'),
  ].map((r) => formatReturnLine(findMember(r.loan.memberId), catalog.find(r.loan.bookId), r.fee));
  console.log(lines.join('\n'));
}
