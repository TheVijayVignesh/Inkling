export function parseInstant(value) {
  const result = new Date(value);
  if (Number.isNaN(result.getTime())) throw new RangeError("Bad timestamp");
  return result;
}

export function utcDay(value) {
  return parseInstant(value).toISOString().slice(0, 10);
}

export function instantKey(value) {
  return parseInstant(value).getTime();
}

export function sameInstant(left, right) {
  return instantKey(left) === instantKey(right);
}
