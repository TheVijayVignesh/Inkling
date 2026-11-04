export const ARTICLES = [
  { id: 1, title: 'Local-first software', minutes: 12, tags: ['sync', 'storage'] },
  { id: 2, title: 'Notes on state machines', minutes: 8, tags: ['design'] },
  { id: 3, title: 'Why lists need keys', minutes: 5, tags: ['react', 'lists'] },
];

/** 12 -> "12 minute read" (comfortable) or "12 min" (compact). */
export function readTime(minutes, density) {
  return density === 'compact' ? `${minutes} min` : `${minutes} minute read`;
}
