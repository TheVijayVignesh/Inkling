import { utcDay } from "./clock.js";

export function byUtcDay(events) {
  const groups = new Map();
  for (const event of events) {
    const day = utcDay(event.at);
    const rows = groups.get(day) ?? [];
    rows.push(event);
    groups.set(day, rows);
  }
  return groups;
}

export function totalsByDay(events) {
  return [...byUtcDay(events)].map(([day, rows]) => ({
    day,
    amount: rows.reduce((sum, row) => sum + row.amount, 0),
  }));
}

export function groupCount(events) {
  return byUtcDay(events).size;
}
