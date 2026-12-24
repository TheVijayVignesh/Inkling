// Inkling's looks, drawn by Character.svelte itself (not slot items): ink colours, body patterns and eye styles.
// Data only (ids → paint), so tests can check that every catalogue item of these slots is drawn.

export interface BodyColour {
  /** Main fill (or the darker gradient stop). */
  fill: string;
  /** Lighter gradient stop for metallic inks. */
  light?: string;
  /** Light bodies outline the eye whites so they stay readable. */
  pale?: boolean;
  /** Precious metals (gold, silver): a polished sheen, a travelling glint, sparkles and an edge glow (Character.svelte). */
  metal?: Metal;
}

/** A metal's paint: gradient stops from the lit top to the shaded bottom (with a bright band across the middle). */
export interface Metal {
  /** [offset, colour] stops of the body's diagonal sheen. */
  sheen: readonly (readonly [number, string])[];
  /** The travelling glint and the sparkles' fill. */
  shine: string;
  /** Sparkle outline (reads on light backgrounds). */
  edge: string;
  /** Soft glow behind the body. */
  glow: string;
}

/** Gold: warm, deep amber shadows, a buttery highlight band. */
const GOLD: Metal = {
  sheen: [[0, '#fff1b8'], [0.16, '#f2c552'], [0.36, '#b67d12'], [0.5, '#fbe08c'], [0.6, '#e3aa32'], [0.84, '#9c660a'], [1, '#6a4104']],
  shine: '#fff8df',
  edge: '#8a5a06',
  glow: '#ffcf4a',
};
/** Silver: cool blue-grey shadows and a brighter, near-white highlight band. */
const SILVER: Metal = {
  sheen: [[0, '#ffffff'], [0.16, '#dfe6ef'], [0.36, '#8f9bab'], [0.5, '#fbfdff'], [0.6, '#c4cedb'], [0.84, '#7b8797'], [1, '#535d6b']],
  shine: '#ffffff',
  edge: '#5b6676',
  glow: '#cfe3ff',
};

export const BODY_COLOURS: Record<string, BodyColour> = {
  'body-indigo': { fill: '#2b3a8f' },
  'body-crimson': { fill: '#9b1c31' },
  'body-forest': { fill: '#1d6a45' },
  'body-plum': { fill: '#5d2a85' },
  'body-teal': { fill: '#0d6570' },
  'body-cocoa': { fill: '#5a381c' },
  'body-silver': { fill: '#8f9bab', light: '#dfe6ef', pale: true, metal: SILVER },
  'body-gold': { fill: '#b67d12', light: '#f2c552', pale: true, metal: GOLD },
};

/** Patterns over the body (clipped to it, under the face). */
export const PATTERNS = ['pattern-freckles', 'pattern-spots', 'pattern-stripes', 'pattern-halftone', 'pattern-stars', 'pattern-lightning', 'pattern-galaxy'] as const;

/** Eye styles: pupils (open-eyed poses) and face marks (every pose). */
export const FACES = ['face-blush', 'face-lashes', 'face-button', 'face-hearts', 'face-stars', 'face-sparkle'] as const;
