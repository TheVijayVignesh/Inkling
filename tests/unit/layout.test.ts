import { describe, expect, it } from 'vitest';
import { DEFAULT_SIZES, LIMITS, autoBottom, clampSize, fitSizes, loadLayout, loadSizes, saveSizes } from '../../src/lib/ide/layout';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

describe('IDE pane sizes', () => {
  it('round-trips saved sizes', () => {
    const s = memoryStorage();
    saveSizes({ left: 300, right: 400, bottom: 200 }, s);
    expect(loadSizes(s)).toEqual({ left: 300, right: 400, bottom: 200 });
  });

  it('falls back to defaults when nothing is stored or storage is missing', () => {
    expect(loadSizes(memoryStorage())).toEqual(DEFAULT_SIZES);
    expect(loadSizes(undefined)).toEqual(DEFAULT_SIZES);
  });

  it('ignores corrupt JSON and bad values, clamps out-of-range ones', () => {
    const s = memoryStorage();
    s.setItem('learning.ide.panes.v1', '{not json');
    expect(loadSizes(s)).toEqual(DEFAULT_SIZES);
    s.setItem('learning.ide.panes.v1', JSON.stringify({ left: 'wide', right: 99999, bottom: -5 }));
    expect(loadSizes(s)).toEqual({ left: DEFAULT_SIZES.left, right: LIMITS.right.max, bottom: LIMITS.bottom.min });
  });

  it('survives storage that throws', () => {
    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(loadSizes(throwing)).toEqual(DEFAULT_SIZES);
    expect(() => saveSizes(DEFAULT_SIZES, throwing)).not.toThrow();
  });

  it('clamps to the pane limits', () => {
    expect(clampSize('left', 10)).toBe(LIMITS.left.min);
    expect(clampSize('left', 10_000)).toBe(LIMITS.left.max);
    expect(clampSize('bottom', 150.6)).toBe(151);
  });
});

describe('fitting pane sizes to the window', () => {
  const wanted = { left: 400, right: 500, bottom: 400 };

  it('leaves sizes alone in a big window, and when the shell is not measured yet', () => {
    expect(fitSizes(wanted, { width: 1920, height: 1080 }).sizes).toEqual(wanted);
    expect(fitSizes(wanted, { width: 0, height: 0 }).sizes).toEqual(wanted);
  });

  it('shrinks only the result in a small window, and keeps the editor usable', () => {
    const input = { ...wanted };
    const { sizes, max } = fitSizes(input, { width: 900, height: 500 });
    expect(input).toEqual(wanted); // the wanted sizes are untouched
    expect(sizes.left + sizes.right + 2 * 14 + 280 + 30).toBeLessThanOrEqual(900);
    expect(sizes.left).toBeGreaterThanOrEqual(LIMITS.left.min);
    expect(sizes.right).toBeGreaterThanOrEqual(LIMITS.right.min);
    expect(sizes.bottom).toBeLessThanOrEqual(500 - 30 - 14 - 160);
    expect(sizes.left).toBeLessThanOrEqual(max.left);
  });

  it('restores the wanted sizes when the window grows back', () => {
    const small = fitSizes(wanted, { width: 800, height: 400 }).sizes;
    expect(small).not.toEqual(wanted);
    expect(fitSizes(wanted, { width: 1600, height: 900 }).sizes).toEqual(wanted);
  });

  it('never goes below the pane minimums, even in a tiny window', () => {
    const { sizes } = fitSizes(wanted, { width: 300, height: 200 });
    expect(sizes).toEqual({ left: LIMITS.left.min, right: LIMITS.right.min, bottom: LIMITS.bottom.min });
  });
});

describe('the automatic bottom height', () => {
  it('grows with the window, within a range per kind of content', () => {
    expect(autoBottom(0, 'normal')).toBe(DEFAULT_SIZES.bottom); // not measured yet
    expect(autoBottom(0, 'tall')).toBeGreaterThan(DEFAULT_SIZES.bottom);
    for (const h of [500, 740, 840, 1020, 1600]) {
      const normal = autoBottom(h, 'normal');
      const tall = autoBottom(h, 'tall');
      expect(normal).toBeGreaterThanOrEqual(DEFAULT_SIZES.bottom);
      expect(tall).toBeGreaterThanOrEqual(normal);
      expect(tall).toBeLessThanOrEqual(LIMITS.bottom.max);
    }
    expect(autoBottom(1600, 'tall')).toBeGreaterThan(autoBottom(740, 'tall') - 1);
  });

  it('opens a console tall enough for its output in the smallest supported window (1280×800: a 740 px shell)', () => {
    // A console needs its input row and a few lines of output; the old 180 px left the output no room at all.
    expect(autoBottom(740, 'tall')).toBeGreaterThanOrEqual(310);
    // ...while the editor above keeps room for several lines of code.
    const { sizes } = fitSizes({ ...DEFAULT_SIZES, bottom: autoBottom(740, 'tall') }, { width: 1280, height: 740 });
    expect(740 - 30 - 14 - sizes.bottom).toBeGreaterThanOrEqual(320);
  });

  it('keeps the editor column its toolbar, tabs and a few lines of code, even when the shell is short (a boss arena is open)', () => {
    // A boss fight at 1280×800 with the arena open: a 524 px shell. The console is shorter than it would like, never the editor.
    const bottom = autoBottom(524, 'tall');
    expect(524 - 30 - 14 - bottom).toBeGreaterThanOrEqual(260);
    expect(bottom).toBeGreaterThanOrEqual(DEFAULT_SIZES.bottom);
    expect(autoBottom(200, 'tall')).toBe(LIMITS.bottom.min); // a tiny shell: the pane minimum, fitSizes does the rest
  });

  it('never leaves the editor less room than fitSizes allows', () => {
    const { sizes } = fitSizes({ ...DEFAULT_SIZES, bottom: autoBottom(420, 'tall') }, { width: 1280, height: 420 });
    expect(420 - 30 - 14 - sizes.bottom).toBeGreaterThanOrEqual(160);
  });
});

describe('remembering whether the bottom height was chosen', () => {
  it('is automatic with nothing stored, and for sizes saved while it was automatic', () => {
    const s = memoryStorage();
    expect(loadLayout(s).bottomAuto).toBe(true);
    saveSizes({ left: 300, right: 400, bottom: 180 }, s, true);
    expect(loadLayout(s)).toEqual({ sizes: { left: 300, right: 400, bottom: DEFAULT_SIZES.bottom }, bottomAuto: true });
    expect(s.getItem('learning.ide.panes.v1')).not.toContain('"bottom"'); // an automatic height is never saved as a number
  });

  it('is the user\'s own once dragged, and saved', () => {
    const s = memoryStorage();
    saveSizes({ left: 240, right: 320, bottom: 250 }, s, false);
    expect(loadLayout(s)).toEqual({ sizes: { left: 240, right: 320, bottom: 250 }, bottomAuto: false });
  });

  it('treats sizes saved before the flag existed as chosen, except the old default that every first visit wrote', () => {
    const s = memoryStorage();
    s.setItem('learning.ide.panes.v1', JSON.stringify({ left: 240, right: 320, bottom: 180 }));
    expect(loadLayout(s).bottomAuto).toBe(true);
    s.setItem('learning.ide.panes.v1', JSON.stringify({ left: 240, right: 320, bottom: 260 }));
    expect(loadLayout(s)).toEqual({ sizes: { left: 240, right: 320, bottom: 260 }, bottomAuto: false });
    expect(loadSizes(s).bottom).toBe(260);
  });

  it('falls back to automatic when storage is unreadable', () => {
    const s = memoryStorage();
    s.setItem('learning.ide.panes.v1', '{not json');
    expect(loadLayout(s).bottomAuto).toBe(true);
    expect(loadLayout(undefined).bottomAuto).toBe(true);
  });
});
