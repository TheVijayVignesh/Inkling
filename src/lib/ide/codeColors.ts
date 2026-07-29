// Editor colors (docs/DECISIONS.md, M3). Fixed across color themes; contrast checked in tests/unit/palettes.test.ts.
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
  /** --highlight (20% boss red) composited on white. */
  pinned: '#fad7da',
} as const;
