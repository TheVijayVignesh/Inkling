export const UNITS = ['C', 'F'];

export const toFahrenheit = (celsius) => (celsius * 9) / 5 + 32;

/** 22 -> "22°C" or "72°F", rounded to a whole degree. */
export function formatTemp(celsius, unit) {
  const value = unit === 'F' ? toFahrenheit(celsius) : celsius;
  return `${Math.round(value)}°${unit}`;
}

/** A one-word feel for a temperature in Celsius. */
export function comfortLabel(celsius) {
  if (celsius < 10) return 'Cold';
  if (celsius < 20) return 'Mild';
  if (celsius < 28) return 'Warm';
  return 'Hot';
}
