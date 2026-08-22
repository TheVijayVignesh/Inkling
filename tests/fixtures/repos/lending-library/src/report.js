import { formatCents } from './money.js';

export function formatReturnLine(member, book, fee) {
  const charge = fee > 0 ? `late fee ${formatCents(fee)}` : 'no fee';
  return `${member.name} returned "${book.title}": ${charge}`;
}
