// Editor colors (docs/DECISIONS.md, M3), one set per light/dark mode; never follow the color theme.
// The editor reads them as CSS variables (--code-*) so switching modes restyles open editors live.
// Contrast is checked in tests/unit/palettes.test.ts.
export const CODE_COLORS = {
  text: '#111111',
  background: '#ffffff',
  keyword: '#1d4e89',
  string: '#2c6a2f',
  number: '#8a3a12',
  comment: '#665e53',
  function: '#5a2a82',
  /** Opaque, so it never stacks on the pin tint. */
  selection: '#d6e8f7',
  /** Find-in-file match background. */
  match: '#fff1a8',
  /** Pinned line: 20% boss red composited on the code background. */
  pinned: '#fad7da',
} as const;

export type CodeColors = { [K in keyof typeof CODE_COLORS]: string };

/** Night editor: warm off-white text on a near-black panel, the same hues lifted for dark backgrounds. */
export const CODE_COLORS_DARK: CodeColors = {
  text: '#ece6d6',
  background: '#17161c',
  keyword: '#8fb8f0',
  string: '#a3d68f',
  number: '#f2a879',
  comment: '#b5ae9f',
  function: '#d4a8f5',
  selection: '#26405c',
  match: '#403a1a',
  pinned: '#55222a',
};

/** CSS variable for each code color, for CodeMirror themes and code-like surfaces. */
export const CODE_VARS = Object.fromEntries(Object.keys(CODE_COLORS).map((k) => [k, `var(--code-${k})`])) as CodeColors;

export function applyCodeColors(c: CodeColors, root: HTMLElement) {
  for (const [k, v] of Object.entries(c)) root.style.setProperty(`--code-${k}`, v);
}
