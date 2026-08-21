const entries = [
  { name: "Ivo", points: 12, active: true },
  { name: "Mina", points: 4, active: false },
  { name: "Tariq", points: 9, active: true },
];

export function rankEntries(input) {
  return [...input].sort((left, right) => right.points - left.points);
}

export function activeEntries(input) {
  return input.filter((entry) => entry.active);
}

export function totalPoints(input) {
  return input.reduce((sum, entry) => sum + entry.points, 0);
}

export function podium(input) {
  return rankEntries(input).slice(0, 2).map((entry) => entry.name);
}

export function sourceNames() {
  return entries.map((entry) => entry.name);
}

export function sortedNames() {
  return rankEntries(entries).map((entry) => entry.name);
}

export function firstActive(input) {
  return input.find((entry) => entry.active);
}

export function pointsAbove(input, threshold) {
  return input.filter((entry) => entry.points > threshold).length;
}

export function summarize(input) {
  return { count: input.length, total: totalPoints(input) };
}

export function examplePodium() {
  return podium(entries);
}
