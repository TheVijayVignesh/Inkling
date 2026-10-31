// Inkling's looks, drawn by Character.svelte itself (not slot items): ink colours, body patterns and eye styles.
// Data only (ids → paint), so tests can check that every catalogue item of these slots is drawn.

export interface BodyColour {
  /** Main fill (or the darker gradient stop). */
  fill: string;
  /** Lighter gradient stop for metallic inks. */
  light?: string;
  /** Light bodies outline the eye whites so they stay readable. */
  pale?: boolean;
}

export const BODY_COLOURS: Record<string, BodyColour> = {
  'body-indigo': { fill: '#2b3a8f' },
  'body-crimson': { fill: '#9b1c31' },
  'body-forest': { fill: '#1d6a45' },
  'body-plum': { fill: '#5d2a85' },
  'body-teal': { fill: '#0d6570' },
  'body-cocoa': { fill: '#5a381c' },
  'body-silver': { fill: '#7c8794', light: '#d9dfe6', pale: true },
  'body-gold': { fill: '#a8740a', light: '#f6d36b', pale: true },
};

/** Patterns over the body (clipped to it, under the face). */
export const PATTERNS = ['pattern-freckles', 'pattern-spots', 'pattern-stripes', 'pattern-halftone', 'pattern-stars', 'pattern-lightning', 'pattern-galaxy'] as const;

/** Eye styles: pupils (open-eyed poses) and face marks (every pose). */
export const FACES = ['face-blush', 'face-lashes', 'face-button', 'face-hearts', 'face-stars', 'face-sparkle'] as const;
