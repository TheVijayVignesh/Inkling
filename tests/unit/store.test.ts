import { describe, expect, it } from 'vitest';
import { createProgressStore, onProgressChange, openProgressDB } from '../../src/lib/store/db';
import { isCurriculumId, type Attempt } from '../../src/lib/types';

let n = 0;
const freshName = () => `test-db-${++n}-${Math.random()}`;

const attempt = (over: Partial<Attempt> = {}): Attempt => ({
  questionId: 'q1',
  answer: 0,
  score: 1,
  hintsUsed: 0,
  timeMs: 1200,
  gradedBy: 'deterministic',
  ts: 1000,
  ...over,
});

describe('progress store', () => {
  it('assigns ids and returns attempts per question in time order', async () => {
    const store = createProgressStore(openProgressDB(freshName()));
    await store.recordAttempt(attempt({ ts: 3000 }));
    await store.recordAttempt(attempt({ ts: 1000, answer: { pins: [[1, 2]] } }));
    await store.recordAttempt(attempt({ questionId: 'q2', ts: 2000 }));
    const q1 = await store.attemptsFor('q1');
    expect(q1.map((a) => a.ts)).toEqual([1000, 3000]);
    expect(q1[0].answer).toEqual({ pins: [[1, 2]] });
    expect(new Set(q1.map((a) => a.id)).size).toBe(2);
    expect((await store.recentAttempts(2)).map((a) => a.ts)).toEqual([3000, 2000]);
    expect(await store.countAttempts()).toBe(3);
  });

  it('persists across connections (closing and reopening the database)', async () => {
    const name = freshName();
    const first = createProgressStore(openProgressDB(name));
    await first.recordAttempt(attempt({ feedback: 'nice' }));
    await first.close();
    const second = createProgressStore(openProgressDB(name));
    const rows = await second.attemptsFor('q1');
    expect(rows).toHaveLength(1);
    expect(rows[0].feedback).toBe('nice');
  });

  it('rejects invalid attempts', async () => {
    const store = createProgressStore(openProgressDB(freshName()));
    await expect(store.recordAttempt(attempt({ score: 1.5 }))).rejects.toThrow('score');
    await expect(store.recordAttempt(attempt({ hintsUsed: -1 }))).rejects.toThrow('hintsUsed');
    await expect(store.recordAttempt(attempt({ answer: () => 1 }))).rejects.toThrow();
    expect(await store.countAttempts()).toBe(0);
  });
});

describe('pins', () => {
  const pin = (over: Partial<import('../../src/lib/types').Pin> = {}) => ({
    repoId: 'r1',
    file: 'src/a.js',
    range: [3, 5] as [number, number],
    note: 'looks off',
    ts: 1000,
    ...over,
  });

  it('adds, lists per repo in order, edits notes and removes', async () => {
    const store = createProgressStore(openProgressDB(freshName()));
    const b = await store.addPin(pin({ ts: 2000, file: 'src/b.js' }));
    const a = await store.addPin(pin({ ts: 1000 }));
    await store.addPin(pin({ repoId: 'other' }));
    expect((await store.pinsFor('r1')).map((p) => p.id)).toEqual([a.id, b.id]);
    await store.updatePinNote(a.id, 'off by one');
    expect((await store.pinsFor('r1'))[0].note).toBe('off by one');
    await store.removePin(b.id);
    expect(await store.pinsFor('r1')).toHaveLength(1);
    expect(await store.pinsFor('other')).toHaveLength(1);
  });

  it('rejects an exact duplicate but allows overlapping ranges and other files', async () => {
    const store = createProgressStore(openProgressDB(freshName()));
    const first = await store.addPin(pin());
    await expect(store.addPin(pin({ note: 'again' }))).rejects.toMatchObject({ name: 'DuplicatePinError', existing: { id: first.id } });
    await store.addPin(pin({ range: [3, 6] }));
    await store.addPin(pin({ range: [4, 5] }));
    await store.addPin(pin({ file: 'src/b.js' }));
    await store.addPin(pin({ repoId: 'r2' }));
    expect(await store.pinsFor('r1')).toHaveLength(4);
  });

  it('rejects bad ranges and multi-line notes', async () => {
    const store = createProgressStore(openProgressDB(freshName()));
    await expect(store.addPin(pin({ range: [5, 3] }))).rejects.toThrow(/range/);
    await expect(store.addPin(pin({ range: [0, 1] }))).rejects.toThrow(/range/);
    await expect(store.addPin(pin({ note: 'a\nb' }))).rejects.toThrow(/single line/);
    const ok = await store.addPin(pin());
    await expect(store.updatePinNote(ok.id, 'x\ny')).rejects.toThrow(/single line/);
  });

  it('upgrading a v1 database keeps attempts and adds pins', async () => {
    const { openDB } = await import('idb');
    const name = freshName();
    const v1 = await openDB(name, 1, {
      upgrade(db) {
        const s = db.createObjectStore('attempts', { keyPath: 'id', autoIncrement: true });
        s.createIndex('byQuestion', 'questionId');
        s.createIndex('byTs', 'ts');
      },
    });
    await v1.add('attempts', attempt());
    v1.close();
    const store = createProgressStore(openProgressDB(name));
    expect(await store.countAttempts()).toBe(1);
    await store.addPin(pin());
    expect(await store.pinsFor('r1')).toHaveLength(1);
  });
});

describe('question status', () => {
  it('reports the latest attempt, whether it was ever solved, and the count, per question', async () => {
    const store = createProgressStore(openProgressDB(freshName()));
    await store.recordAttempt(attempt({ questionId: 'q1', score: 1, ts: 1000, answer: 0 }));
    await store.recordAttempt(attempt({ questionId: 'q1', score: 0, ts: 2000, answer: 3 }));
    await store.recordAttempt(attempt({ questionId: 'q2', score: 0.5, ts: 1500 }));
    const st = await store.questionStatus(['q1', 'q2', 'q3', 'q1']);
    expect(Object.keys(st).sort()).toEqual(['q1', 'q2']);
    expect(st.q1).toMatchObject({ solved: true, count: 2, last: { answer: 3, score: 0 } });
    expect(st.q2).toMatchObject({ solved: false, count: 1 });
  });
});

describe('v3: events and review attempts', () => {
  it('upgrading a v2 database keeps attempts and pins and adds events', async () => {
    const { openDB } = await import('idb');
    const name = freshName();
    const v2 = await openDB(name, 2, {
      upgrade(db) {
        const s = db.createObjectStore('attempts', { keyPath: 'id', autoIncrement: true });
        s.createIndex('byQuestion', 'questionId');
        s.createIndex('byTs', 'ts');
        db.createObjectStore('pins', { keyPath: 'id', autoIncrement: true }).createIndex('byRepo', 'repoId');
      },
    });
    await v2.add('attempts', attempt());
    await v2.add('pins', { repoId: 'r1', file: 'a.js', range: [1, 2], note: '', ts: 1 });
    v2.close();
    const store = createProgressStore(openProgressDB(name));
    expect(await store.countAttempts()).toBe(1);
    expect(await store.pinsFor('r1')).toHaveLength(1);
    await store.recordEvent({ kind: 'reveal', questionId: 'q1', ts: 5 });
    expect(await store.allEvents()).toMatchObject([{ kind: 'reveal', questionId: 'q1', ts: 5 }]);
  });

  it('stores review attempts, lists everything oldest first, validates, and notifies listeners', async () => {
    const store = createProgressStore(openProgressDB(freshName()));
    let changes = 0;
    const off = onProgressChange(() => changes++);
    await store.recordAttempt(attempt({ ts: 30, review: { conceptId: 'c1' } }));
    await store.recordAttempt(attempt({ ts: 10 }));
    await store.recordEvent({ kind: 'reveal', questionId: 'q1', ts: 20 });
    off();
    await store.recordAttempt(attempt({ ts: 40 }));
    expect(changes).toBe(3);
    expect((await store.allAttempts()).map((a) => a.ts)).toEqual([10, 30, 40]);
    expect((await store.allAttempts())[1].review).toEqual({ conceptId: 'c1' });
    await expect(store.recordAttempt(attempt({ review: { conceptId: '' } }))).rejects.toThrow(/review/);
    await expect(store.recordEvent({ kind: 'nope' as 'reveal', questionId: 'q1', ts: 1 })).rejects.toThrow(/kind/);
  });
});

describe('reset progress', () => {
  it('deletes attempts and events but keeps pins, and notifies', async () => {
    const store = createProgressStore(openProgressDB(freshName()));
    await store.recordAttempt(attempt());
    await store.recordEvent({ kind: 'reveal', questionId: 'q1', ts: 2 });
    await store.addPin({ repoId: 'r1', file: 'a.js', range: [1, 1], note: 'keep', ts: 1 });
    let changes = 0;
    const off = onProgressChange(() => changes++);
    await store.resetProgress();
    off();
    expect(changes).toBe(1);
    expect(await store.countAttempts()).toBe(0);
    expect(await store.allEvents()).toEqual([]);
    expect(await store.pinsFor('r1')).toHaveLength(1);
  });
});

describe('v4: boss runs', () => {
  it('upgrading a v3 database keeps everything and adds bossRuns; runs save, update, list, and reset with progress', async () => {
    const { openDB } = await import('idb');
    const name = freshName();
    const v3 = await openDB(name, 3, {
      upgrade(db) {
        const s = db.createObjectStore('attempts', { keyPath: 'id', autoIncrement: true });
        s.createIndex('byQuestion', 'questionId');
        s.createIndex('byTs', 'ts');
        db.createObjectStore('pins', { keyPath: 'id', autoIncrement: true }).createIndex('byRepo', 'repoId');
        db.createObjectStore('events', { keyPath: 'id', autoIncrement: true }).createIndex('byTs', 'ts');
      },
    });
    await v3.add('attempts', attempt());
    v3.close();
    const store = createProgressStore(openProgressDB(name));
    expect(await store.countAttempts()).toBe(1);
    const run = await store.saveBossRun({ issueId: 'b1', startedAt: 5, endedAt: null, endReason: null, hintsUsed: 0, submissions: [], telemetry: [] });
    await store.saveBossRun({ ...run, hintsUsed: 1 });
    await store.saveBossRun({ issueId: 'b1', startedAt: 9, endedAt: null, endReason: null, hintsUsed: 0, submissions: [], telemetry: [] });
    expect((await store.bossRuns('b1')).map((r) => [r.startedAt, r.hintsUsed])).toEqual([[5, 1], [9, 0]]);
    expect((await store.bossRun(run.id))!.hintsUsed).toBe(1);
    await store.addPin({ repoId: 'r9', file: 'a.js', range: [1, 1], note: '', ts: 1 });
    await store.clearPins('r9');
    expect(await store.pinsFor('r9')).toEqual([]);
    await store.resetProgress();
    expect(await store.bossRuns('b1')).toEqual([]);
  });
});

describe('legacy reset (M8 replaced the test-fixture curriculum)', () => {
  const legacy = (_kind: string, id: string) => !id.startsWith('js-');
  it('resets everything once when fixture-era records exist, keeps pins on repos that still exist', async () => {
    const store = createProgressStore(openProgressDB(freshName()));
    await store.recordAttempt(attempt({ questionId: 'q-closures-mcq' }));
    await store.recordAttempt(attempt({ questionId: 'js-s1-closures-a' }));
    await store.addPin({ repoId: 'sample-shop', file: 'src/cart.js', range: [1, 2], note: '', ts: 1 });
    await store.addPin({ repoId: 'js-s2-agenda', file: 'src/index.js', range: [3, 3], note: '', ts: 2 });
    expect(await store.resetLegacy(legacy, ['js-s2-agenda'])).toBe(true);
    expect(await store.countAttempts()).toBe(0);
    expect(await store.pinsFor('sample-shop')).toHaveLength(0);
    expect(await store.pinsFor('js-s2-agenda')).toHaveLength(1);
    // Content-based: nothing legacy is left, so it never runs again.
    await store.recordAttempt(attempt({ questionId: 'js-s1-closures-a' }));
    expect(await store.resetLegacy(legacy, ['js-s2-agenda'])).toBe(false);
    expect(await store.countAttempts()).toBe(1);
  });
  it('keeps c- and cpp- progress when their pack is not loaded (the rule the app uses)', async () => {
    const store = createProgressStore(openProgressDB(freshName()));
    const known = (_kind: string, id: string) => !isCurriculumId(id); // no pack knows these ids: only the prefix keeps them
    await store.recordAttempt(attempt({ questionId: 'c-s1-pointers-a' }));
    await store.recordAttempt(attempt({ questionId: 'cpp-s1-raii-a' }));
    await store.recordAttempt(attempt({ questionId: 'sql-s1-joins-a' }));
    expect(await store.resetLegacy(known, [])).toBe(false);
    expect(await store.countAttempts()).toBe(3);
    await store.recordAttempt(attempt({ questionId: 'q-closures-mcq' }));
    expect(await store.resetLegacy(known, [])).toBe(true);
  });
  it('finds legacy boss runs and events too, and leaves current progress alone', async () => {
    const store = createProgressStore(openProgressDB(freshName()));
    await store.recordAttempt(attempt({ questionId: 'js-s1-closures-a' }));
    expect(await store.resetLegacy(legacy, [])).toBe(false);
    await store.recordEvent({ kind: 'reveal', questionId: 'q-shop-current', ts: 5 });
    expect(await store.resetLegacy(legacy, [])).toBe(true);
    expect(await store.allEvents()).toHaveLength(0);
  });
});
