import { describe, expect, it } from 'vitest';
import { DEFAULT_PALETTE_ID, PALETTES, paletteById } from '../../src/lib/theme/palettes';
import { loadModePref, loadPaletteId, resolveMode, saveModePref, savePaletteId } from '../../src/lib/theme/theme.svelte';
import { readFileSync } from 'node:fs';

const INK = '#111111';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

describe('palettes', () => {
  it('offers the eight agreed themes with Sunday Comics as default', () => {
    expect(PALETTES.map((p) => p.name)).toEqual([
      'Sunday Comics',
      'Pastel Green',
      'Lavender',
      'Sky Blue',
      'Peach',
      'Pink',
      'Mint',
      'Cream',
    ]);
    expect(DEFAULT_PALETTE_ID).toBe('sunday');
    expect(paletteById('sunday')).toMatchObject({ bg: '#ffd84a', halftone: '#f2b705', reward: '#ffd84a', info: '#9cc5e8' });
    expect(new Set(PALETTES.map((p) => p.id)).size).toBe(PALETTES.length);
  });

  // Ink text sits on every themed fill: page, dots, primary buttons/XP/active file, secondary buttons/gear.
  for (const p of PALETTES) {
    it(`${p.name}: ink text passes 4.5:1 on every themed fill`, () => {
      for (const fill of [p.bg, p.halftone, p.reward, p.info]) {
        expect(contrast(INK, fill)).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  it('unknown ids fall back to the default', () => {
    expect(paletteById('nope').id).toBe('sunday');
    expect(paletteById(null).id).toBe('sunday');
  });
});

describe('palette persistence', () => {
  const mem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  };
  it('round-trips and ignores unknown stored ids', () => {
    const s = mem();
    expect(loadPaletteId(s)).toBe('sunday');
    savePaletteId('mint', s);
    expect(loadPaletteId(s)).toBe('mint');
    s.setItem('inkling.palette.v1', 'deleted-theme');
    expect(loadPaletteId(s)).toBe('sunday');
  });
  it('survives storage that throws', () => {
    const bad = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(loadPaletteId(bad)).toBe('sunday');
    expect(() => savePaletteId('mint', bad)).not.toThrow();
  });
});

describe('editor colors', () => {
  it('every code color passes 4.5:1 on white, a pinned line, the selection and a find match', async () => {
    const { CODE_COLORS: C } = await import('../../src/lib/ide/codeColors');
    for (const fg of [C.text, C.keyword, C.string, C.number, C.comment, C.function])
      for (const bg of [C.background, C.pinned, C.selection, C.match]) expect(contrast(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
  });
});

// Dark tokens, read from tokens.css so the test checks what ships.
const css = readFileSync('src/styles/tokens.css', 'utf8');
const darkBlock = css.slice(css.indexOf(":root[data-mode='dark']"));
const tok = (name: string) => darkBlock.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`))![1];

describe('dark mode', () => {
  const D = { ink: tok('ink'), panel: tok('panel'), locked: tok('locked'), muted: tok('muted'), field: tok('field'), blank: tok('blank'), error: tok('error-fill') };

  it('text on dark panels, locked fills, inputs, blanks and error fills passes 4.5:1', () => {
    for (const bg of [D.panel, D.locked, D.field, D.blank, D.error]) expect(contrast(D.ink, bg), `ink on ${bg}`).toBeGreaterThanOrEqual(4.5);
    for (const bg of [D.panel, D.locked]) expect(contrast(D.muted, bg), `muted on ${bg}`).toBeGreaterThanOrEqual(4.5);
  });

  for (const p of PALETTES) {
    it(`${p.name} (dark): light text on the page and dots, dark text on reward/info/boss fills`, () => {
      for (const bg of [p.dark.bg, p.dark.halftone]) expect(contrast(D.ink, bg), `ink on ${bg}`).toBeGreaterThanOrEqual(4.5);
      for (const fill of [p.dark.reward, p.dark.info, '#e63946']) expect(contrast(INK, fill), `on-fill on ${fill}`).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('dark code colors pass 4.5:1 on the code background, a pinned line, the selection and a find match', async () => {
    const { CODE_COLORS_DARK: C } = await import('../../src/lib/ide/codeColors');
    for (const fg of [C.text, C.keyword, C.string, C.number, C.comment, C.function])
      for (const bg of [C.background, C.pinned, C.selection, C.match]) expect(contrast(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
  });

  it('every light code color has a dark counterpart', async () => {
    const { CODE_COLORS, CODE_COLORS_DARK } = await import('../../src/lib/ide/codeColors');
    expect(Object.keys(CODE_COLORS_DARK).sort()).toEqual(Object.keys(CODE_COLORS).sort());
  });
});

describe('mode preference', () => {
  const mem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  };
  it('defaults to System, round-trips, ignores junk and throwing storage', () => {
    const s = mem();
    expect(loadModePref(s)).toBe('system');
    saveModePref('dark', s);
    expect(loadModePref(s)).toBe('dark');
    s.setItem('inkling.mode.v1', 'sepia');
    expect(loadModePref(s)).toBe('system');
    const bad = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
    expect(loadModePref(bad)).toBe('system');
    expect(() => saveModePref('light', bad)).not.toThrow();
  });
  it('System follows the device', () => {
    expect(resolveMode('system', true)).toBe('dark');
    expect(resolveMode('system', false)).toBe('light');
    expect(resolveMode('light', true)).toBe('light');
    expect(resolveMode('dark', false)).toBe('dark');
  });
});
