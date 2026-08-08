// Calendar dates as 'YYYY-MM-DD' strings, computed in UTC so time zones never shift a day.
const DAY_MS = 24 * 60 * 60 * 1000;

const toTime = (iso) => Date.parse(`${iso}T00:00:00Z`);
const toIso = (time) => new Date(time).toISOString().slice(0, 10);

export function addDays(iso, days) {
  return toIso(toTime(iso) + days * DAY_MS);
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from, to) {
  return Math.round((toTime(to) - toTime(from)) / DAY_MS);
}
