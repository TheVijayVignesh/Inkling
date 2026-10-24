// The track table (TRACK_META) and the id routing that depends on it (step E1 of the C and C++ engine plan).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { codeLineLimit, isCurriculumId, isLanguage, hasRuntime, isListed, isNative, isPython, LANGUAGES, LISTED_LANGUAGES, TRACK_META, type Language } from '../../src/lib/types';
import { TRACK_BLURBS, TRACK_LABELS, trackOf } from '../../src/lib/track.svelte';

describe('TRACK_META', () => {
  it('has one row per language with unique ids, names and fence tags, and no hyphen in an id', () => {
    expect(LANGUAGES).toEqual(['js', 'svelte', 'sql', 'c', 'cpp', 'py']);
    expect(Object.keys(TRACK_META).sort()).toEqual([...LANGUAGES].sort());
    expect(new Set(LANGUAGES).size).toBe(LANGUAGES.length);
    expect(new Set(LANGUAGES.map((l) => TRACK_META[l].fence)).size).toBe(LANGUAGES.length);
    expect(new Set(LANGUAGES.map((l) => TRACK_META[l].name)).size).toBe(LANGUAGES.length);
    // Ids are split on the first "-" (trackOf), so no language id may contain one.
    expect(LANGUAGES.every((l) => !l.includes('-'))).toBe(true);
  });

  it('labels and blurbs cover every language and the labels match the table', () => {
    for (const l of LANGUAGES) {
      expect(TRACK_LABELS[l]).toBe(TRACK_META[l].name);
      expect(TRACK_BLURBS[l].length).toBeGreaterThan(20);
    }
  });

  it('C and C++ are native, use the c and cpp fence tags (never c++), and have a 20-line code cap; the others keep 14', () => {
    expect([TRACK_META.c.kind, TRACK_META.cpp.kind]).toEqual(['native', 'native']);
    expect(TRACK_META.c).toMatchObject({ name: 'C', fence: 'c', ext: '.c', entry: 'main.c', std: 'c17' });
    expect(TRACK_META.cpp).toMatchObject({ name: 'C++', fence: 'cpp', ext: '.cpp', entry: 'main.cpp', std: 'c++23' });
    for (const l of LANGUAGES) expect(TRACK_META[l].fence, l).toMatch(/^[a-z]+$/);
    expect(TRACK_META.c.exts).toEqual(['.c', '.h']);
    expect(TRACK_META.cpp.exts).toEqual(expect.arrayContaining(['.cpp', '.hpp']));
    for (const l of LANGUAGES) expect(TRACK_META[l].exts).toContain(TRACK_META[l].ext);
    expect(LANGUAGES.map(codeLineLimit)).toEqual([14, 14, 14, 20, 20, 14]);
    expect(LANGUAGES.filter(isNative)).toEqual(['c', 'cpp']);
    expect(LANGUAGES.filter((l) => !isNative(l)).every((l) => TRACK_META[l].std === undefined)).toBe(true);
  });

  it('Python is its own kind: python fence, .py, main.py, 14-line cap, a downloadable runtime but not native, no std', () => {
    expect(TRACK_META.py).toEqual({ name: 'Python', kind: 'py', fence: 'python', ext: '.py', exts: ['.py'], entry: 'main.py', codeCap: 14, listed: false });
    expect(LANGUAGES.filter(isPython)).toEqual(['py']);
    expect(isNative('py')).toBe(false);
    expect(LANGUAGES.filter(hasRuntime)).toEqual(['c', 'cpp', 'py']);
  });

  it('the five tracks are listed in display order; Python stays unlisted until it is verified', () => {
    expect(LANGUAGES.filter(isListed)).toEqual(['js', 'svelte', 'sql', 'c', 'cpp']);
    expect(LISTED_LANGUAGES).toEqual(['js', 'svelte', 'sql', 'c', 'cpp']);
    expect(isListed('c') && isListed('cpp')).toBe(true);
    expect(isListed('py')).toBe(false);
  });

  it('isLanguage and isCurriculumId follow LANGUAGES', () => {
    expect(['js', 'svelte', 'sql', 'c', 'cpp', 'py'].every(isLanguage)).toBe(true);
    expect([undefined, null, 'c++', 'rust', 'C', 3].some(isLanguage)).toBe(false);
    for (const id of ['js-s1-a', 'svelte-boss-x', 'sql-s2-y', 'c-s1-pointers-a', 'cpp-s1-raii-a', 'py-s1-values-a', 'py-boss-x-01']) expect(isCurriculumId(id), id).toBe(true);
    for (const id of ['q-closures-predict', 'lesson-js-closures', 'cpu-x', 'rust-s1-a']) expect(isCurriculumId(id), id).toBe(false);
  });

  it('every language round-trips through its own id prefix', () => {
    for (const l of LANGUAGES as readonly Language[]) expect(trackOf(`${l}-s1-thing-a`)).toBe(l);
  });
});

describe('legacy fixture ids that look like C ids', () => {
  // Unit fixtures use concept ids `c-scope` and `c-clos`. They route to C, which is harmless only while the pure
  // modules they feed never ask for a track. This pins that.
  it('trackOf treats c-scope as C', () => {
    expect(trackOf('c-scope')).toBe('c');
    expect(trackOf('c-clos')).toBe('c');
  });
  it('the progress engine and home model never call trackOf', () => {
    for (const f of ['src/lib/progress/engine.ts', 'src/lib/home/model.ts', 'src/lib/progress/daily.ts', 'src/lib/progress/checkpoint.ts'])
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/trackOf/);
  });
});
