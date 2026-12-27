// The app's icon set: hand-inked 24x24 SVG bodies (no emoji or glyph icons). Filled shapes take their fill from the
// theme tokens and an outline in var(--line); glyph-only marks (check, cross, chevron) draw in currentColor. In dark mode
// --line is black on a dark panel, so each filled shape has to read by its fill alone.

export const FLAME_ORANGE = '#ff8a3d';

/** An eight-tooth gear outline, generated once at load. */
function gearPath(): string {
  const teeth = 8;
  const outer = 9.3;
  const inner = 7;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = (i * 2 * Math.PI) / teeth;
    for (const [r, da] of [[inner, -0.27], [outer, -0.17], [outer, 0.17], [inner, 0.27]] as const) {
      const t = a + da;
      pts.push(`${(12 + r * Math.sin(t)).toFixed(2)} ${(12 - r * Math.cos(t)).toFixed(2)}`);
    }
  }
  return `M${pts.join('L')}Z`;
}

const FILLED = 'stroke="var(--line)"';

export const ICONS = {
  flame:
    `<path d="M12 2.2C12.6 5.8 15 7 16.2 9.2C16.9 8.9 17.4 8.3 17.6 7.5C18.9 9.4 19.4 11.4 19.4 13.8A7.4 7.4 0 0 1 4.6 13.8C4.6 11.6 5.5 10 6.6 8.8C6.9 10.2 7.4 11 8.2 11.4C7.9 7.6 9.4 4.4 12 2.2Z" fill="${FLAME_ORANGE}" ${FILLED} stroke-width="2"/>` +
    `<path d="M12.2 11.2C13.8 12.6 15 14 15 15.8A3 3 0 0 1 9 15.8C9 14.2 10.4 12.8 12.2 11.2Z" fill="var(--reward)" ${FILLED} stroke-width="1.5"/>`,
  drop:
    `<path d="M12 2C12 2 5 10 5 15a7 7 0 0 0 14 0C19 10 12 2 12 2Z" fill="var(--info)" ${FILLED} stroke-width="2"/>` +
    `<path d="M8.4 15.2a3.6 3.6 0 0 0 2.4 3.3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>` +
    `<circle cx="9.9" cy="12" r="1" fill="#fff" stroke="none"/>`,
  gear: `<path d="${gearPath()}M15 12a3 3 0 1 0-6 0a3 3 0 1 0 6 0Z" fill="var(--reward)" fill-rule="evenodd" ${FILLED} stroke-width="2"/>`,
  check: `<path d="M4.5 12.8l4.8 4.8L19.5 6.5" fill="none" stroke="currentColor" stroke-width="3.2"/>`,
  cross: `<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3.2"/>`,
  chevron: `<path d="M9 5.5l6.5 6.5L9 18.5" fill="none" stroke="currentColor" stroke-width="3"/>`,
  next: `<path d="M7 4l13 8-13 8z" fill="var(--reward)" ${FILLED} stroke-width="2.4"/>`,
  mastered:
    `<circle cx="12" cy="12" r="9.2" fill="var(--read)" ${FILLED} stroke-width="2.2"/>` +
    `<path d="M7.6 12.4l3.2 3.2 5.8-6.4" fill="none" stroke="#111" stroke-width="2.6"/>`,
  progress:
    `<circle cx="12" cy="12" r="9.2" fill="var(--locked)"/>` +
    `<path d="M12 2.8a9.2 9.2 0 0 0 0 18.4z" fill="var(--read)"/>` +
    `<circle cx="12" cy="12" r="9.2" fill="none" ${FILLED} stroke-width="2.2"/>` +
    `<path d="M12 2.8v18.4" fill="none" ${FILLED} stroke-width="2.2"/>`,
  todo: `<circle cx="12" cy="12" r="9.2" fill="var(--locked)" ${FILLED} stroke-width="2.2"/>`,
  help:
    `<circle cx="12" cy="12" r="9.6" fill="var(--info)" ${FILLED} stroke-width="2.2"/>` +
    `<path d="M8.9 9.6a3.2 3.2 0 1 1 4.6 2.8c-1 .5-1.5 1.1-1.5 2.2" fill="none" stroke="#111" stroke-width="2.4"/>` +
    `<circle cx="12" cy="17.6" r="1.2" fill="#111" stroke="none"/>`,
  file:
    `<path d="M6 2.8h8.4L19 7.4V20a1.2 1.2 0 0 1-1.2 1.2H6A1.2 1.2 0 0 1 4.8 20V4A1.2 1.2 0 0 1 6 2.8z" fill="var(--info)" ${FILLED} stroke-width="2.2"/>` +
    `<path d="M14 3v5h5M8.5 13h7M8.5 16.8h5" fill="none" ${FILLED} stroke-width="2"/>`,
  folder:
    `<path d="M2.8 6.5A1.7 1.7 0 0 1 4.5 4.8h4.8l2.2 2.5h8A1.7 1.7 0 0 1 21.2 9v9.2a1.7 1.7 0 0 1-1.7 1.7h-15a1.7 1.7 0 0 1-1.7-1.7z" fill="var(--read)" ${FILLED} stroke-width="2.2"/>`,
  repo:
    `<path d="M2.8 6.5A1.7 1.7 0 0 1 4.5 4.8h4.8l2.2 2.5h8A1.7 1.7 0 0 1 21.2 9v9.2a1.7 1.7 0 0 1-1.7 1.7h-15a1.7 1.7 0 0 1-1.7-1.7z" fill="var(--info)" ${FILLED} stroke-width="2.2"/>` +
    `<path d="M2.8 10.5h18.4" fill="none" ${FILLED} stroke-width="2"/>`,
  boss:
    `<path d="M12 2.5l2.4 5 5.4-1.3-1.6 5.3 4 3.7-5.4.8-.9 5.5L12 18.6l-4.9 2.9-.9-5.5-5.4-.8 4-3.7-1.6-5.3 5.4 1.3z" fill="var(--boss)" ${FILLED} stroke-width="2"/>` +
    `<circle cx="9.4" cy="11" r="1.3" fill="#fff" ${FILLED} stroke-width="1.2"/>` +
    `<circle cx="14.6" cy="11" r="1.3" fill="#fff" ${FILLED} stroke-width="1.2"/>` +
    `<path d="M9.5 15c1.6-1.1 3.4-1.1 5 0" fill="none" ${FILLED} stroke-width="1.8"/>`,
  burst:
    `<path d="M12 1.8l2.6 5.2 5.7-1.3-1.9 5.5 4.6 3.6-5.8.7-.9 5.8L12 17.9l-4.3 3.4-.9-5.8-5.8-.7 4.6-3.6-1.9-5.5L9.4 7z" fill="var(--boss)" ${FILLED} stroke-width="2"/>`,
  star: `<path d="M12 2.8l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.6l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" fill="var(--reward)" ${FILLED} stroke-width="2"/>`,
  lock: `<circle cx="12" cy="12" r="9.2" fill="var(--locked)" ${FILLED} stroke-width="2.2" stroke-dasharray="2.6 3.4"/>`,
} as const;

export type IconName = keyof typeof ICONS;
export const ICON_NAMES = Object.keys(ICONS) as IconName[];
