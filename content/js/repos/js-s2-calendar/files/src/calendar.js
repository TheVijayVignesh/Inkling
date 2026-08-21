const opening = new Date("2024-01-01T00:00:00Z");
const closing = new Date("2024-02-01T00:00:00Z");

export function parseInstant(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new RangeError("Invalid instant");
  return date;
}

export function isOpen(value) {
  const instant = parseInstant(value);
  return instant >= opening && instant < closing;
}

export function utcLabel(value) {
  return parseInstant(value).toISOString();
}

export function millisecondsBetween(start, end) {
  return parseInstant(end).getTime() - parseInstant(start).getTime();
}

export function dayOfMonth(value) {
  return parseInstant(value).getUTCDate();
}

export function month(value) {
  return parseInstant(value).getUTCMonth() + 1;
}

export function sameInstant(left, right) {
  return parseInstant(left).getTime() === parseInstant(right).getTime();
}

export function monthStart(year, monthNumber) {
  return new Date(Date.UTC(year, monthNumber - 1, 1));
}

export function isOpeningDay(value) {
  return dayOfMonth(value) === 1;
}

export function windowLength() {
  return millisecondsBetween(opening.toISOString(), closing.toISOString());
}
