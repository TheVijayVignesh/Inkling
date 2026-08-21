import { readEvents, totalAmount } from "./events.js";
import { monthlyReport, formatMonthly, reportTotal } from "./report.js";

export function main() {
  const events = readEvents();
  const rows = monthlyReport(events);
  const output = formatMonthly(rows);
  console.log(output);
  return { output, monthTotal: reportTotal(rows), allEvents: totalAmount(events) };
}

export function reportFor(events) {
  return formatMonthly(monthlyReport(events));
}

export function eventCount() {
  return readEvents().length;
}
