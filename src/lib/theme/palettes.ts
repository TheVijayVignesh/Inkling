// Color themes. Each sets only the page background, halftone dots, reward fill and secondary (info) fill.
// Ink, panels, boss red, muted and code colors are fixed in tokens.css. Contrast is checked in tests/unit/palettes.test.ts.

export interface Palette {
  id: string;
  name: string;
  bg: string;
  halftone: string;
  reward: string;
  info: string;
}

export const PALETTES: readonly Palette[] = [
  { id: 'sunday', name: 'Sunday Comics', bg: '#ffd84a', halftone: '#f2b705', reward: '#ffd84a', info: '#9cc5e8' },
  { id: 'green', name: 'Pastel Green', bg: '#cdebaf', halftone: '#afd98c', reward: '#ffd84a', info: '#b9c8f2' },
  { id: 'lavender', name: 'Lavender', bg: '#dccdf6', halftone: '#c3abef', reward: '#ffd166', info: '#a8d8f0' },
  { id: 'sky', name: 'Sky Blue', bg: '#acdcf5', halftone: '#86c9ee', reward: '#ffd84a', info: '#ffc2a1' },
  { id: 'peach', name: 'Peach', bg: '#ffd2b3', halftone: '#ffb68b', reward: '#ffe680', info: '#a9d6e5' },
  { id: 'pink', name: 'Pink', bg: '#ffc6d6', halftone: '#ffa3be', reward: '#ffe066', info: '#b7d8f2' },
  { id: 'mint', name: 'Mint', bg: '#b5ecd9', halftone: '#8fdec2', reward: '#ffd84a', info: '#f7b9cf' },
  { id: 'cream', name: 'Cream', bg: '#f5ecd7', halftone: '#e3d3ae', reward: '#f5b841', info: '#a9cfc0' },
];

export const DEFAULT_PALETTE_ID = 'sunday';

export function paletteById(id: string | null | undefined): Palette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}
