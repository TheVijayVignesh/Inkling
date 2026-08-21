import { totalsByDay } from "./group.js";

export function monthlyReport(events) {
  return totalsByDay(events)
    .filter((row) => row.day.startsWith("2024-02"))
    .sort((left, right) => left.day.localeCompare(right.day));
}

export function formatMonthly(rows) {
  return rows.map((row) => row.day + "=" + row.amount).join("|");
}

export function reportTotal(rows) {
  return rows.reduce((sum, row) => sum + row.amount, 0);
}
