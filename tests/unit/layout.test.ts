import { describe, expect, it } from 'vitest';
import { DEFAULT_SIZES, LIMITS, clampSize, fitSizes, loadSizes, saveSizes } from '../../src/lib/ide/layout';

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
