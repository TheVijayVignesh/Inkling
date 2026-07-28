import { describe, expect, it } from 'vitest';
import { DEFAULT_SIZES, LIMITS, clampSize, loadSizes, saveSizes } from '../../src/lib/ide/layout';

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
