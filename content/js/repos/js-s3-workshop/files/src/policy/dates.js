export function addUtcDays(instant, days) {
  const result = new Date(instant.getTime());
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

export function dueDate(clock, days) {
  return addUtcDays(clock.now(), days).toISOString().slice(0, 10);
}

export function isLate(due, returned) {
  return returned.getTime() > new Date(due + "T23:59:59.999Z").getTime();
}
