// Sample learners for the map's preview page and tests: the board's four strip states plus its mixed learner.
import type { LearnerSummary, MapTrack } from './model';

export const TRACK_NAMES: Record<string, string> = { js: 'JavaScript', svelte: 'Svelte', react: 'React', sql: 'SQL', c: 'C', cpp: 'C++', rust: 'Rust', py: 'Python' };
export const CONCEPTS: Record<string, number> = { js: 40, svelte: 34, react: 44, sql: 32, c: 40, cpp: 39, rust: 53, py: 44 };

const blank = (id: string): MapTrack => ({
  id,
  name: TRACK_NAMES[id],
  available: true,
  started: false,
  stagesCleared: 0,
  mastered: 0,
  concepts: CONCEPTS[id],
  level: 1,
  reviewsDue: 0,
  bossOpen: false,
  rank: null,
});
const done = (id: string, rank: string, due = 0): MapTrack => ({ ...blank(id), started: true, stagesCleared: 4, mastered: CONCEPTS[id], level: 9, reviewsDue: due, rank });
const all = (patch: Record<string, Partial<MapTrack>> = {}) => Object.keys(TRACK_NAMES).map((id) => ({ ...blank(id), ...patch[id] }));

export interface Sample {
  label: string;
  tracks: MapTrack[];
  currentId: string | null;
  summary: LearnerSummary;
}

const daily = { href: '#/daily', bonus: 25, done: false };

export const SAMPLES: Record<string, Sample> = {
  fresh: {
    label: 'Fresh learner',
    tracks: all(),
    currentId: null,
    summary: { level: 1, streak: 0, continueTo: null, daily: null, bossesBeaten: 0, rankS: 0, rematchable: 0 },
  },
  mid: {
    label: 'Mid-track (JavaScript)',
    tracks: all({ js: { started: true, stagesCleared: 1, mastered: 15, level: 4 } }),
    currentId: 'js',
    summary: { level: 4, streak: 4, continueTo: { trackId: 'js', title: 'Read a file', stage: 2, href: '#/track?track=js' }, daily, bossesBeaten: 0, rankS: 0, rematchable: 0 },
  },
  cdone: {
    label: 'Finished C, reviews due',
    tracks: all({ c: done('c', 'B', 6) }),
    currentId: 'c',
    summary: { level: 9, streak: 12, continueTo: null, daily, bossesBeaten: 3, rankS: 0, rematchable: 3 },
  },
  all: {
    label: 'Everything finished',
    tracks: Object.keys(TRACK_NAMES).map((id, i) => done(id, ['S', 'A', 'S', 'A', 'S', 'B', 'A', 'S'][i], id === 'js' || id === 'cpp' ? 2 : 0)),
    currentId: 'svelte',
    summary: { level: 31, streak: 63, continueTo: null, daily, bossesBeaten: 24, rankS: 7, rematchable: 17 },
  },
  mixed: {
    label: 'Mixed (the board)',
    tracks: all({
      js: { started: true, stagesCleared: 1, mastered: 15, level: 4 },
      py: { started: true, stagesCleared: 0, mastered: 4, level: 2 },
      c: done('c', 'A', 3),
      cpp: { started: true, stagesCleared: 3, mastered: 29, level: 7, bossOpen: true },
    }),
    currentId: 'js',
    summary: { level: 9, streak: 4, continueTo: { trackId: 'js', title: 'Read a file', stage: 2, href: '#/track?track=js' }, daily, bossesBeaten: 3, rankS: 1, rematchable: 2 },
  },
};
