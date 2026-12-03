// The content tools' track table (tracks.mjs) must agree with the app's (TRACK_META in src/lib/types.ts).
import { describe, expect, it } from 'vitest';
import { LANGUAGES, TRACK_META, codeLineLimit as appCap, hasRuntime as appHasRuntime } from '../../src/lib/types';
import { EXTENSIONS, FENCE, NATIVE_TRACKS, PY_TRACKS, RUST_TRACKS, STAGE1_TRACKS, TOOLED_TRACKS, TRACKS, codeLineLimit, hasRuntime, isNative, isPython, isRust, usageTracks } from './tracks.mjs';

describe('content tools track table', () => {
  it('lists the same tracks as the app, in the same order', () => {
    expect(TRACKS).toEqual([...LANGUAGES]);
  });
  it('agrees with TRACK_META on native, fence tag, extensions and the code cap', () => {
    for (const l of LANGUAGES) {
      expect(isNative(l), l).toBe(TRACK_META[l].kind === 'native');
      expect(FENCE[l as keyof typeof FENCE], l).toBe(TRACK_META[l].fence);
      expect(EXTENSIONS[l as keyof typeof EXTENSIONS], l).toEqual(TRACK_META[l].exts);
      expect(isPython(l), l).toBe(TRACK_META[l].kind === 'py');
      expect(isRust(l), l).toBe(TRACK_META[l].kind === 'rust');
      expect(hasRuntime(l), l).toBe(appHasRuntime(l));
      expect(codeLineLimit(l), l).toBe(appCap(l));
    }
    expect(NATIVE_TRACKS).toEqual(['c', 'cpp']);
    expect(PY_TRACKS).toEqual(['py']);
    expect(RUST_TRACKS).toEqual(['rust']);
    expect(FENCE.rust).toBe('rust');
    expect(FENCE.py).toBe('python');
  });
  it('every build script takes every track; TOOLED_TRACKS is the three interpreter-backed ones', () => {
    expect(STAGE1_TRACKS).toEqual([...LANGUAGES]);
    expect(TOOLED_TRACKS).toEqual(['js', 'svelte', 'sql']);
    expect(usageTracks()).toBe('js|svelte|sql');
    expect(usageTracks(STAGE1_TRACKS)).toBe('js|svelte|sql|c|cpp|py|rust');
  });
});
