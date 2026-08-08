// Color themes. Each sets only the page background, halftone dots, reward fill and secondary (info) fill, with a
// designed dark variant per theme (deep tinted page, brighter dots, accents kept vivid for ink-on-fill text).
// Ink, panels, boss red, muted and code colors come from the light/dark mode (tokens.css, codeColors.ts).
// Contrast is checked in tests/unit/palettes.test.ts.

export interface Fills {
  bg: string;
  halftone: string;
  reward: string;
  info: string;
}

export interface Palette extends Fills {
  id: string;
  name: string;
  dark: Fills;
}

export const PALETTES: readonly Palette[] = [
  { id: 'sunday', name: 'Sunday Comics', bg: '#ffd84a', halftone: '#f2b705', reward: '#ffd84a', info: '#9cc5e8', dark: { bg: '#3d3209', halftone: '#6b5714', reward: '#ffd84a', info: '#8fbce3' } },
  { id: 'green', name: 'Pastel Green', bg: '#cdebaf', halftone: '#afd98c', reward: '#ffd84a', info: '#b9c8f2', dark: { bg: '#213819', halftone: '#3c6131', reward: '#ffd84a', info: '#a9bbef' } },
  { id: 'lavender', name: 'Lavender', bg: '#dccdf6', halftone: '#c3abef', reward: '#ffd166', info: '#a8d8f0', dark: { bg: '#2e2446', halftone: '#514080', reward: '#ffd166', info: '#9fd0ea' } },
  { id: 'sky', name: 'Sky Blue', bg: '#acdcf5', halftone: '#86c9ee', reward: '#ffd84a', info: '#ffc2a1', dark: { bg: '#13314a', halftone: '#255a80', reward: '#ffd84a', info: '#ffb892' } },
  { id: 'peach', name: 'Peach', bg: '#ffd2b3', halftone: '#ffb68b', reward: '#ffe680', info: '#a9d6e5', dark: { bg: '#45271a', halftone: '#744530', reward: '#ffe680', info: '#9fd0e0' } },
  { id: 'pink', name: 'Pink', bg: '#ffc6d6', halftone: '#ffa3be', reward: '#ffe066', info: '#b7d8f2', dark: { bg: '#451f2e', halftone: '#773854', reward: '#ffe066', info: '#a9cfee' } },
  { id: 'mint', name: 'Mint', bg: '#b5ecd9', halftone: '#8fdec2', reward: '#ffd84a', info: '#f7b9cf', dark: { bg: '#123a32', halftone: '#246659', reward: '#ffd84a', info: '#f3abc4' } },
  { id: 'cream', name: 'Cream', bg: '#f5ecd7', halftone: '#e3d3ae', reward: '#f5b841', info: '#a9cfc0', dark: { bg: '#33302a', halftone: '#57514a', reward: '#f5b841', info: '#9fcab9' } },
];

export const DEFAULT_PALETTE_ID = 'sunday';

export function paletteById(id: string | null | undefined): Palette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}
