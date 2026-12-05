import { describe, expect, it } from 'vitest';
import {
  AUTO_SLOTS,
  ISLAND_LAYOUT,
  MAP_HEIGHT,
  MAP_WIDTH,
  MIN_GAP,
  buildWorldMap,
  islandProgress,
  mascotIsland,
  pathCurve,
  trailOrder,
} from '../../src/lib/home/worldMap';
import { LISTED_LANGUAGES, TRACK_META } from '../../src/lib/types';
import type { ProgressSnapshot } from '../../src/lib/progress/engine';

const T = (...ids: string[]) => ids.map((id) => ({ id, name: id.toUpperCase() }));
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

describe('world map layout', () => {
  it('has an island for every listed track, named from TRACK_META, in trail order', () => {
    const map = buildWorldMap(LISTED_LANGUAGES.map((l) => ({ id: l, name: TRACK_META[l].name })));
    expect(map.islands.map((i) => i.id).sort()).toEqual([...LISTED_LANGUAGES].sort());
    expect(map.islands.find((i) => i.id === 'cpp')?.name).toBe('C++');
    expect(map.islands.every((i) => !i.auto)).toBe(true); // every listed track today has a layout entry
    expect(map.islands.map((i) => i.id)).toEqual(['js', 'svelte', 'react', 'sql', 'c', 'cpp', 'rust', 'py']);
  });

  it('draws the suggested-order paths only between islands that exist', () => {
    const map = buildWorldMap(T('js', 'svelte', 'sql', 'c', 'cpp', 'py'));
    expect(map.paths).toEqual([
      { from: 'js', to: 'svelte' },
      { from: 'c', to: 'cpp' },
    ]);
    const all = buildWorldMap(T('js', 'svelte', 'sql', 'c', 'cpp', 'py', 'react', 'rust'));
    expect(all.paths).toContainEqual({ from: 'js', to: 'react' });
    expect(all.paths).toContainEqual({ from: 'cpp', to: 'rust' });
    expect(all.paths).toHaveLength(4);
  });

  it('pre-declares react and rust, which appear once they are tracks', () => {
    expect(ISLAND_LAYOUT.react?.after).toEqual(['js']);
    expect(ISLAND_LAYOUT.rust?.after).toEqual(['cpp']);
    const map = buildWorldMap(T('js', 'svelte', 'react', 'sql', 'c', 'cpp', 'rust', 'py'));
    expect(map.islands.map((i) => i.id)).toEqual(['js', 'svelte', 'react', 'sql', 'c', 'cpp', 'rust', 'py']);
    expect(map.islands.find((i) => i.id === 'rust')).toMatchObject({ art: 'volcano', auto: false });
  });

  it('keeps every declared island and auto slot apart and inside the map', () => {
    const all = [...Object.values(ISLAND_LAYOUT), ...AUTO_SLOTS];
    for (const [i, a] of all.entries()) {
      expect(a.x).toBeGreaterThanOrEqual(90);
      expect(a.x).toBeLessThanOrEqual(MAP_WIDTH - 90);
      expect(a.y).toBeGreaterThanOrEqual(60);
      expect(a.y).toBeLessThanOrEqual(MAP_HEIGHT - 110);
      for (const b of all.slice(i + 1)) expect(dist(a, b)).toBeGreaterThanOrEqual(MIN_GAP);
    }
  });

  it('places a listed track without a layout entry automatically, never dropping it', () => {
    const map = buildWorldMap(T('js', 'go', 'c'));
    const go = map.islands.find((i) => i.id === 'go')!;
    expect(go).toMatchObject({ auto: true, art: 'hut', after: [], ...AUTO_SLOTS[0] });
    expect(map.height).toBe(MAP_HEIGHT);
  });

  it('adds rows under the map when the free slots run out', () => {
    const extra = Array.from({ length: 8 }, (_, k) => `x${k}`);
    const map = buildWorldMap(T('js', 'svelte', 'react', 'sql', 'c', 'cpp', 'rust', 'py', ...extra));
    expect(map.islands).toHaveLength(16);
    expect(map.height).toBeGreaterThan(MAP_HEIGHT);
    for (const [i, a] of map.islands.entries()) {
      expect(a.y + 110).toBeLessThanOrEqual(map.height);
      for (const b of map.islands.slice(i + 1)) expect(dist(a, b)).toBeGreaterThanOrEqual(MIN_GAP);
    }
  });

  it('works with a custom layout table (one entry adds a language)', () => {
    const map = buildWorldMap(T('a', 'b'), { a: { x: 200, y: 200, art: 'palms' }, b: { x: 500, y: 200, art: 'castle', after: ['a', 'missing'] } });
    expect(map.paths).toEqual([{ from: 'a', to: 'b' }]);
    expect(map.islands.map((i) => i.art)).toEqual(['palms', 'castle']);
  });

  it('trail order keeps chains together and survives a cycle', () => {
    const isl = (id: string, after: string[] = []) => ({ id, name: id, x: 0, y: 0, art: 'hut' as const, after, auto: false });
    expect(trailOrder([isl('b', ['a']), isl('c'), isl('a')]).map((i) => i.id)).toEqual(['c', 'a', 'b']);
    expect(trailOrder([isl('a', ['b']), isl('b', ['a'])]).map((i) => i.id)).toEqual(['a', 'b']);
  });

  it('a path starts and ends at the shores, not the centres', () => {
    const d = pathCurve({ x: 0, y: 0 }, { x: 400, y: 0 });
    expect(d).toMatch(/^M95 0 Q200 66\.7 305 0$/);
  });
});

describe('island progress', () => {
  const stage = (n: number, o: { unlocked?: boolean; cleared?: boolean; has?: boolean } = {}) => ({
    stage: n as 1,
    unlocked: o.unlocked ?? n === 1,
    mastery: null,
    clearedAt: o.cleared ? 1 : null,
    requirement: null,
    hasQuestions: o.has ?? true,
    concepts: [],
  });
  const concept = (mastered: boolean, answered: number) => ({ mastered, answered }) as ProgressSnapshot['concepts'][string];
  const snap = (xp: number, level: number, concepts: ReturnType<typeof concept>[], stages = [stage(1), stage(2), stage(3), stage(4)]) =>
    ({ xp: { total: xp, level, intoLevel: 0, forLevel: 100 }, concepts: Object.fromEntries(concepts.map((c, i) => [`c${i}`, c])), stages }) as Pick<
      ProgressSnapshot,
      'xp' | 'concepts' | 'stages'
    >;

  it('not started: no XP and no answers', () => {
    expect(islandProgress(snap(0, 1, [concept(false, 0), concept(false, 0)]))).toEqual({
      state: 'not-started',
      level: 1,
      percent: 0,
      stage: 1,
      mastered: 0,
      concepts: 2,
    });
  });

  it('in progress: percent of concepts mastered, furthest open stage', () => {
    const p = islandProgress(snap(340, 3, [concept(true, 5), concept(false, 2), concept(false, 0)], [stage(1), stage(2, { unlocked: true }), stage(3), stage(4)]));
    expect(p).toMatchObject({ state: 'in-progress', level: 3, percent: 33, stage: 2, mastered: 1 });
  });

  it('complete: every stage with questions cleared', () => {
    const stages = [stage(1, { cleared: true }), stage(2, { unlocked: true, cleared: true }), stage(3, { unlocked: true, cleared: true }), stage(4, { unlocked: true, has: false })];
    expect(islandProgress(snap(5000, 9, [concept(true, 9)], stages))).toMatchObject({ state: 'complete', percent: 100, stage: 3 });
  });

  it('a track without concepts is 0%, not NaN', () => {
    expect(islandProgress(snap(0, 1, [], [])).percent).toBe(0);
  });
});

describe('mascot island', () => {
  const islands = T('js', 'svelte', 'c');
  it('stands on the current track', () => expect(mascotIsland(islands, 'c', () => true)).toBe('c'));
  it('falls back to the first available island', () => {
    expect(mascotIsland(islands, 'py', () => true)).toBe('js');
    expect(mascotIsland(islands, 'svelte', (id) => id === 'c')).toBe('c');
    expect(mascotIsland(islands, 'js', () => false)).toBeNull();
  });
});
