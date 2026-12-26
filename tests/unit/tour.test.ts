import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { countAt, enter, inked, parseInk, traceStep, typed, wordInk } from '../../src/lib/home/about/reveal';
import { nextStep, type LearnerSummary, type MapTrack } from '../../src/lib/home/world/model';
import { chapterForPath, CHAPTERS, fill, stepsFor, type TourContext } from '../../src/lib/tour/chapters';
import { place } from '../../src/lib/tour/place';
import { loadWatched, Tour } from '../../src/lib/tour/tour.svelte';

const CTX: TourContext = { track: 'py', lesson: 'py-lesson-run', boss: 'py-boss-1' };
const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};
const broken = {
  getItem: () => {
    throw new Error('no storage');
  },
  setItem: () => {
    throw new Error('no storage');
  },
};

describe('tour: the chapters', () => {
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.svelte$/.test(e.name) ? [join(dir, e.name)] : []));
  const src = files('src').map((f) => readFileSync(f, 'utf8')).join('\n');

  it('has seven chapters with their own ids, each of three to six stops that say something somewhere', () => {
    expect(CHAPTERS).toHaveLength(7);
    expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(7);
    expect(CHAPTERS.at(-1)!.id).toBe('housekeeping');
    for (const c of CHAPTERS) {
      expect(c.steps.length, c.id).toBeGreaterThanOrEqual(3);
      expect(c.steps.length, c.id).toBeLessThanOrEqual(6);
      for (const s of c.steps) {
        expect(s.route.startsWith('/'), `${c.id}: ${s.route}`).toBe(true);
        expect(s.say.length, `${c.id}: ${s.say}`).toBeGreaterThan(20);
      }
    }
  });

  it('stands beside things that exist: every anchor is a data-tour attribute somewhere in src', () => {
    for (const c of CHAPTERS) {
      for (const s of c.steps) {
        if (!s.anchor) continue;
        const fixed = s.anchor.split('{')[0];
        const found = s.anchor.startsWith('testid:') ? src.includes(`data-testid="${s.anchor.slice(7)}"`) : s.anchor.includes('{') ? src.includes(`data-tour="${fixed}{`) : src.includes(`data-tour="${s.anchor}"`) || new RegExp(`data-tour=\\{[^}]*'${s.anchor}'`).test(src);
        expect(found, `${c.id}: ${s.anchor}`).toBe(true);
      }
    }
  });

  it('never opens the daily challenge or a primer (opening those records something)', () => {
    for (const c of CHAPTERS) for (const s of c.steps) expect(s.route).not.toMatch(/^\/(daily|primer|checkpoint|ide)/);
  });

  it('opens Settings only for the housekeeping chapter, on the home page, after pointing at the cog', () => {
    for (const c of CHAPTERS) for (const s of c.steps) expect(!!s.settings, `${c.id}: ${s.anchor}`).toBe(c.id === 'housekeeping' && s.anchor !== 'settings');
    const last = CHAPTERS.at(-1)!;
    expect(last.steps[0]).toMatchObject({ route: '/', anchor: 'settings' });
    expect(last.steps.filter((s) => s.settings).map((s) => s.anchor)).toEqual(['clear-cache', 'testid:clear-cache']);
  });

  it('fills routes in for the learner, and leaves out stops whose page they do not have', () => {
    expect(fill('/lesson?id={lesson}', CTX)).toBe('/lesson?id=py-lesson-run');
    expect(fill('/boss?id={boss}', { ...CTX, boss: null })).toBeNull();
    const bosses = CHAPTERS.find((c) => c.id === 'bosses')!;
    expect(stepsFor(bosses, CTX)).toHaveLength(bosses.steps.length);
    expect(stepsFor(bosses, { ...CTX, boss: null }).every((s) => !s.route.startsWith('/boss'))).toBe(true);
    expect(stepsFor(CHAPTERS[0], CTX)[1].anchor).toBe('plate-py');
  });

  it('knows which chapter a page belongs to', () => {
    expect(chapterForPath('/track')).toBe('island');
    expect(chapterForPath('/stage', { n: '4' })).toBe('bosses');
    expect(chapterForPath('/stage', { n: '1' })).toBe('island');
    expect(chapterForPath('/lesson')).toBe('lesson');
    expect(chapterForPath('/daily')).toBe('back');
    expect(chapterForPath('/boss')).toBe('bosses');
    expect(chapterForPath('/market')).toBe('wardrobe');
    expect(chapterForPath('/')).toBeNull();
    for (const id of ['island', 'lesson', 'back', 'bosses', 'wardrobe']) expect(CHAPTERS.some((c) => c.id === id)).toBe(true);
  });
});

describe('tour: keeping the place', () => {
  it('walks every stop of every chapter in order, ticks each chapter as it ends, and stops after the last', () => {
    const store = memory();
    const t = new Tour(store);
    expect(t.active).toBe(false);
    t.start(undefined, CTX, '#/');
    expect([t.chapter?.id, t.stepIndex, t.origin]).toEqual(['map', 0, '#/']);
    let stops = 1;
    let offers = 0;
    // The offer of the extras, after the tour proper, is a pause on the same stop, not a stop of its own.
    while (t.next()) t.offering ? offers++ : stops++;
    expect(offers).toBe(1);
    expect(stops).toBe(CHAPTERS.reduce((n, c) => n + c.steps.length, 0));
    expect(t.active).toBe(false);
    expect(t.watched).toEqual(CHAPTERS.map((c) => c.id));
    expect(loadWatched(store)).toEqual(CHAPTERS.map((c) => c.id));
    expect(new Tour(store).isWatched('lesson')).toBe(true);
  });

  it('starts at a named chapter, steps back across a chapter boundary, and keeps where the learner came from', () => {
    const t = new Tour(memory());
    t.start('lesson', CTX, '#/lesson?id=py-lesson-run');
    expect(t.chapter?.id).toBe('lesson');
    t.back();
    expect([t.chapter?.id, t.stepIndex]).toEqual(['island', CHAPTERS[1].steps.length - 1]);
    t.start('bosses', CTX, '#/somewhere-else');
    expect(t.origin).toBe('#/lesson?id=py-lesson-run');
    expect(t.isWatched('lesson')).toBe(false);
    t.stop();
    expect([t.active, t.step]).toEqual([false, null]);
  });

  it('a chapter counts as watched once its last stop is reached, not before', () => {
    const t = new Tour(memory());
    t.start('wardrobe', CTX, '#/');
    for (let i = 1; i < CHAPTERS[5].steps.length - 1; i++) t.next();
    expect(t.isWatched('wardrobe')).toBe(false);
    t.next();
    expect([t.atChapterEnd, t.isWatched('wardrobe')]).toEqual([true, true]);
    expect(t.next()).toBe(true);
    expect(t.chapter?.id).toBe('housekeeping');
    while (t.next());
    expect(t.active).toBe(false);
  });

  it('works without storage, and with storage that throws or holds rubbish', () => {
    for (const s of [undefined, broken]) {
      const t = new Tour(s);
      t.start('map', CTX, '#/');
      while (t.chapter?.id === 'map') t.next();
      expect(t.isWatched('map')).toBe(true);
    }
    const junk = memory();
    junk.setItem('inkling.tour.v1', '{"not":"a list"}');
    expect(loadWatched(junk)).toEqual([]);
    junk.setItem('inkling.tour.v1', '["map","nonsense"]');
    expect(loadWatched(junk)).toEqual(['map']);
  });
});

describe('tour: where Inky stands', () => {
  const hit = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const g = { w: 117, h: 132 };
  const b = { w: 340, h: 190 };

  it('never stands or speaks on top of the thing it shows, wherever that is on the screen', () => {
    for (const [vw, vh] of [[1280, 800], [1440, 900], [1920, 1080], [2560, 1080]]) {
      for (const x of [20, vw / 2 - 150, vw - 320]) {
        for (const y of [20, vh / 2 - 60, vh - 140]) {
          const p = place({ x, y, w: 300, h: 120 }, vw, vh, g, b);
          const where = `${vw}x${vh} at ${x},${y}`;
          expect(hit(p.guide, p.spot!), where).toBe(false);
          expect(hit(p.bubble, p.spot!), where).toBe(false);
          expect(hit(p.guide, p.bubble), where).toBe(false);
          for (const box of [p.guide, p.bubble]) {
            expect(box.x >= 0 && box.y >= 0 && box.x + box.w <= vw && box.y + box.h <= vh, where).toBe(true);
          }
        }
      }
    }
  });

  it('faces the thing, stands in the corner of one too big to stand beside, and takes centre stage with nothing to show', () => {
    expect(place({ x: 900, y: 300, w: 200, h: 100 }, 1440, 900, g, b).facing).toBe('left');
    const big = place({ x: 12, y: 150, w: 1400, h: 730 }, 1440, 900, g, b);
    expect(hit(big.guide, big.spot!)).toBe(true);
    expect(hit(big.guide, big.bubble)).toBe(false);
    const none = place(null, 1440, 900, g, b);
    expect(none.spot).toBeNull();
    expect(none.guide.x + none.guide.w).toBeLessThan(none.bubble.x);
  });

  it('on a phone the bubble docks to the foot of the screen and Inky stands on it, away from the thing', () => {
    const p = place({ x: 200, y: 80, w: 170, h: 90 }, 390, 844, { w: 75, h: 84 }, { w: 370, h: 210 }, true);
    expect(p.bubble.y + p.bubble.h).toBe(834);
    expect(p.guide.x).toBeLessThan(100);
    expect(p.guide.y + p.guide.h).toBeLessThanOrEqual(p.bubble.y + 6);
    expect(hit(p.bubble, p.spot!)).toBe(false);
  });
});

describe('under the map: the text that moves as it is read', () => {
  it('inks no word below the reading line and every word once the paragraph has passed it', () => {
    const [vh, n, edge] = [900, 40, 4];
    expect(inked(vh, 200, vh, n, edge)).toBe(0);
    const all = inked(-200 - vh * 0.34 + vh * 0.86 - 1, 200, vh, n, edge);
    for (let i = 0; i < n; i++) expect(wordInk(all, i, edge)).toBe(1);
    const half = inked(vh * 0.5, 200, vh, n, edge);
    const ps = Array.from({ length: n }, (_, i) => wordInk(half, i, edge));
    expect(ps[0]).toBe(1);
    expect(ps[n - 1]).toBe(0);
    for (let i = 1; i < n; i++) expect(ps[i]).toBeLessThanOrEqual(ps[i - 1]);
    for (const p of ps) expect(Math.round(p * 50)).toBeCloseTo(p * 50, 9);
  });

  it('types, steps and counts by how far the block has come up the window', () => {
    expect(enter(900, 900, 0.8, 0.5)).toBe(0);
    expect(enter(450, 900, 0.8, 0.5)).toBeCloseTo(1, 9);
    expect(typed('small, stubborn', 0)).toBe('');
    expect(typed('small, stubborn', 0.5)).toBe('small, s');
    expect(typed('small, stubborn', 2)).toBe('small, stubborn');
    expect([0, 0.1, 0.5, 0.99, 1].map((p) => traceStep(p, 5))).toEqual([0, 0, 2, 5, 5]);
    expect([countAt(0, 2795, 0), countAt(0, 2795, 1), countAt(3, 0, 1), countAt(3, 0, 0)]).toEqual([0, 2795, 0, 3]);
  });

  it('splits copy into whole words, with marked phrases kept together', () => {
    expect(parseInk('run [[hl:inside this tab.]] Nothing. [[ring:Rust has standards.]]')).toEqual([
      { mark: null, words: ['run'] },
      { mark: 'hl', words: ['inside', 'this', 'tab.'] },
      { mark: null, words: ['Nothing.'] },
      { mark: 'ring', words: ['Rust', 'has', 'standards.'] },
    ]);
    expect(parseInk('plain words')).toEqual([{ mark: null, words: ['plain', 'words'] }]);
  });
});

describe('under the map: Get started or Get back into it', () => {
  const tr = (id: string, over: Partial<MapTrack> = {}): MapTrack => ({ id, name: id.toUpperCase(), available: true, started: false, stagesCleared: 0, concepts: 10, mastered: 0, reviewsDue: 0, ...over }) as MapTrack;
  const sum = (over: Partial<LearnerSummary> = {}): LearnerSummary => ({ level: 1, streak: 0, continueTo: null, daily: null, bossesBeaten: 0, rankS: 0, rematchable: 0, ...over });

  it('sends a newcomer to the first suggested island in this build, as the strip does', () => {
    expect(nextStep([tr('js'), tr('py')], null, sum())).toMatchObject({ fresh: true, href: '#/track?track=py' });
    expect(nextStep([tr('js'), tr('py', { available: false })], null, sum())).toMatchObject({ fresh: true, href: '#/track?track=js' });
    expect(nextStep([tr('c')], null, sum())).toMatchObject({ fresh: true, href: '#/track?track=c' });
  });

  it('sends a learner mid-track to Continue, and one who has cleared a track to its reviews or the next island', () => {
    const to = { trackId: 'js', title: 'Closures', stage: 1, href: '#/lesson?id=x' };
    expect(nextStep([tr('js', { started: true }), tr('py')], 'js', sum({ continueTo: to }))).toMatchObject({ fresh: false, href: '#/lesson?id=x' });
    const done = tr('js', { started: true, stagesCleared: 4, reviewsDue: 3 });
    expect(nextStep([done, tr('svelte')], 'js', sum())).toMatchObject({ fresh: false, href: '#/review?track=js' });
    expect(nextStep([{ ...done, reviewsDue: 0 }, tr('svelte')], 'js', sum())).toMatchObject({ fresh: false, href: '#/track?track=svelte' });
  });
});

describe('tour: the optional chapters', async () => {
  const { CORE } = await import('../../src/lib/tour/chapters');

  it('the tour proper is the first five chapters; the Wardrobe and housekeeping are optional extras after it', () => {
    expect(CORE.map((c) => c.id)).toEqual(['map', 'island', 'lesson', 'back', 'bosses']);
    expect(CHAPTERS.filter((c) => c.optional).map((c) => c.id)).toEqual(['wardrobe', 'housekeeping']);
    expect(CHAPTERS.findIndex((c) => c.optional)).toBe(CORE.length);
  });

  it('stops after the bosses to offer the extras: on from there, back to the last stop, or an end', () => {
    const t = new Tour(memory());
    t.start('bosses', CTX, '#/');
    while (!t.atChapterEnd) t.next();
    expect(t.next()).toBe(true);
    expect([t.offering, t.chapter?.id, t.atChapterEnd]).toEqual([true, 'bosses', true]);
    t.back();
    expect([t.offering, t.chapter?.id, t.atChapterEnd]).toEqual([false, 'bosses', true]);
    t.next();
    expect(t.offering).toBe(true);
    expect(t.next()).toBe(true);
    expect([t.offering, t.chapter?.id, t.stepIndex]).toEqual([false, 'wardrobe', 0]);
    t.stop();
    expect(t.offering).toBe(false);
  });

  it('an extra started on its own runs on into the next without an offer', () => {
    const t = new Tour(memory());
    t.start('wardrobe', CTX, '#/');
    while (t.chapter?.id === 'wardrobe') {
      expect(t.offering).toBe(false);
      t.next();
    }
    expect(t.chapter?.id).toBe('housekeeping');
  });
});

describe('tour: how Inky gets to the next stop on a page', async () => {
  const { chooseMove } = await import('../../src/lib/tour/moves');
  // The moves measured on the real tour at 1440 x 900 (dx, dy in window pixels, y down), by stop number.
  const cases: [string, [number, number][]][] = [
    ['walk', [[80, 0], [272, 0]]], // stops 5, 15
    ['dash', [[470, 14], [-510, 82]]], // 7, 14
    ['leap', [[874, -260], [-412, -128], [689, -224], [339, -507], [177, -132], [482, -214], [0, -344], [-389, -101]]], // 2, 3, 4, 9, 16, 19, 25, 32
    ['hop', [[0, -53], [26, -117], [16, -93], [-125, 117]]], // 24, 27, 29, and the short step down and across of 28
    ['drip', [[0, 417], [61, 328], [0, 399]]], // 10, 13, 23
    ['ledge', [[-470, 507], [-257, 708]]], // 8, 31
  ];
  for (const [move, moves] of cases) {
    it(`${move}: ${moves.length} of the measured moves`, () => {
      for (const [dx, dy] of moves) expect(chooseMove(dx, dy), `${dx}, ${dy}`).toBe(move);
    });
  }
  it('stays put for no distance, and mirrors left and right', () => {
    expect(chooseMove(1, -2)).toBe('none');
    for (const [, moves] of cases) for (const [dx, dy] of moves) expect(chooseMove(-dx, dy)).toBe(chooseMove(dx, dy));
  });
});
