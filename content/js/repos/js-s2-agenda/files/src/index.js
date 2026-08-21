// Appointment helpers preserve source records and provide date-based scheduling operations.
export function parseSlot(slot) {
  const start = new Date(slot.start);
  const end = new Date(slot.end);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) throw new RangeError("invalid slot");
  return { start, end };
}

export function durationMinutes(slot) {
  const { start, end } = parseSlot(slot);
  return (end.getTime() - start.getTime()) / 60000;
}

export function isAvailable(slot, now) {
  const { start, end } = parseSlot(slot);
  const instant = new Date(now).getTime();
  return instant < start.getTime() && end.getTime() > start.getTime();
}

export function sortSlots(slots) {
  return [...slots].sort((left, right) => left.start.localeCompare(right.start));
}

export function dayGroups(slots) {
  const groups = new Map();
  for (const slot of slots) {
    const day = new Date(slot.start).toISOString().slice(0, 10);
    const rows = groups.get(day) ?? [];
    rows.push(slot);
    groups.set(day, rows);
  }
  return groups;
}

export function agendaSummary(slots) {
  const days = dayGroups(slots);
  return [...days].map(([day, rows]) => ({ day, count: rows.length }));
}

export function earliestAvailable(slots, now) {
  return sortSlots(slots.filter((slot) => isAvailable(slot, now)))[0] ?? null;
}

export function overlaps(left, right) {
  const a = parseSlot(left);
  const b = parseSlot(right);
  return a.start < b.end && b.start < a.end;
}

export function sameDay(left, right) {
  return new Date(left).toISOString().slice(0, 10) === new Date(right).toISOString().slice(0, 10);
}

export function slotLabels(slots) {
  return slots.map((slot) => `${slot.id}@${new Date(slot.start).toISOString()}`);
}

export function overlapsAny(candidate, busySlots) {
  return busySlots.some((busy) => overlaps(candidate, busy));
}

export function totalScheduledMinutes(slots) {
  return slots.reduce((sum, slot) => sum + durationMinutes(slot), 0);
}

export function slotsForUtcDay(slots, day) {
  return dayGroups(slots).get(day) ?? [];
}

export function firstOpenAfter(slots, now) {
  const next = earliestAvailable(slots, now);
  return next ? { ...next } : null;
}

export function agendaCounts(slots) {
  return agendaSummary(slots).reduce((counts, row) => counts.set(row.day, row.count), new Map());
}
