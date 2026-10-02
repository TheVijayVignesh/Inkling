// The content tools' track table (tracks.mjs) must agree with the app's (TRACK_META in src/lib/types.ts).
import { describe, expect, it } from 'vitest';
import { LANGUAGES, TRACK_META, codeLineLimit as appCap } from '../../src/lib/types';
import { EXTENSIONS, FENCE, NATIVE_TRACKS, TOOLED_TRACKS, TRACKS, codeLineLimit, isNative, usageTracks } from './tracks.mjs';

describe('content tools track table', () => {
  it('lists the same tracks as the app, in the same order', () => {
    expect(TRACKS).toEqual([...LANGUAGES]);
  });
  it('agrees with TRACK_META on native, fence tag, extensions and the code cap', () => {
    for (const l of LANGUAGES) {
      expect(isNative(l), l).toBe(TRACK_META[l].kind === 'native');
      expect(FENCE[l as keyof typeof FENCE], l).toBe(TRACK_META[l].fence);
      expect(EXTENSIONS[l as keyof typeof EXTENSIONS], l).toEqual(TRACK_META[l].exts);
      expect(codeLineLimit(l), l).toBe(appCap(l));
    }
    expect(NATIVE_TRACKS).toEqual(['c', 'cpp']);
  });
  it('the build scripts accept only js, svelte and sql until the native tooling lands (steps E8 and E9)', () => {
    expect(TOOLED_TRACKS).toEqual(['js', 'svelte', 'sql']);
    expect(usageTracks()).toBe('js|svelte|sql');
  });
});
