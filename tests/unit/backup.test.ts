// The browser side of the progress backup: snapshot export and import, restore on an empty start, and the automatic
// backup (debounce, retry, never an empty snapshot). IndexedDB is fake-indexeddb; the backup server is a fake fetch.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createProgressStore, markChanged, openProgressDB } from '../../src/lib/store/db';
import { exportSnapshot, importSnapshot, isEmptySnapshot, localIsEmpty, restoreOnStart, takeRestoreMessage, rememberRestore } from '../../src/lib/store/backup';
import { BackupState, DEBOUNCE_MS, STARTUP_MS } from '../../src/lib/store/backup.svelte';
import { LOCAL_KEYS, snapshotCounts, type Snapshot } from '../../src/lib/store/snapshot';
import { emptyWardrobe } from '../../src/lib/avatar/wardrobe';
import type { Attempt } from '../../src/lib/types';

let n = 0;
const freshDb = () => openProgressDB(`backup-db-${++n}-${Math.random()}`);
const attempt = (over: Partial<Attempt> = {}): Attempt => ({ questionId: 'js-s1-a', answer: 1, score: 1, hintsUsed: 0, timeMs: 5, gradedBy: 'deterministic', ts: 1000, ...over });

// localStorage and sessionStorage for the node environment.
function fakeStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
  };
}
beforeEach(() => {
  vi.stubGlobal('localStorage', fakeStorage());
  vi.stubGlobal('sessionStorage', fakeStorage());
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** A database holding some of everything. */
async function populated() {
  const db = freshDb();
  const store = createProgressStore(db);
  await store.recordAttempt(attempt({ ts: 1 }));
  const gone = await store.recordAttempt(attempt({ ts: 2 }));
  await store.recordAttempt(attempt({ ts: 3, answer: { pins: [[1, 2]] } }));
  await (await db).delete('attempts', gone.id); // ids 1 and 3 are left
  await store.recordEvent({ kind: 'reveal', questionId: 'js-s1-a', ts: 4 });
  await store.addPin({ repoId: 'r', file: 'a.js', range: [1, 2], note: 'n', ts: 5 });
  await store.saveBossRun({ issueId: 'b1', startedAt: 6, endedAt: null, endReason: null, hintsUsed: 0, submissions: [], telemetry: [] });
  await store.recordPurchase({ itemId: 'hat-newsboy', price: 35, ts: 7 } as never, { ...emptyWardrobe(), active: 'shadow', earned: ['x'] });
  localStorage.setItem('inkling-track', 'sql');
  localStorage.setItem('inkling.palette.v1', 'ember');
  localStorage.setItem('inkling.layout.v1', 'not backed up');
  return { db, store };
}

describe('snapshot export and import', () => {
  it('round-trips every store with its ids, and the whitelisted localStorage keys only', async () => {
    const { db } = await populated();
    const snap = await exportSnapshot(db, 42);
    expect(snap).toMatchObject({ schema: 1, createdAt: 42 });
    expect(Object.keys(snap.local).sort()).toEqual(['inkling-track', 'inkling.palette.v1']);
    expect(snap.stores.attempts.map((r) => (r as { id: number }).id)).toEqual([1, 3]);
    expect(snapshotCounts(snap)).toEqual({ answers: 2, events: 1, bossRuns: 1, purchases: 1 });

    const target = createProgressStore(freshDb());
    await target.recordAttempt(attempt({ questionId: 'will-be-replaced' })); // replaced, not merged
    localStorage.clear();
    localStorage.setItem('inkling.sound.v1', 'on'); // a whitelisted key the snapshot lacks goes away
    localStorage.setItem('inkling.layout.v1', 'stays');
    const targetDb = freshDb();
    const t2 = createProgressStore(targetDb);
    await t2.recordAttempt(attempt({ questionId: 'will-be-replaced' }));
    await importSnapshot(JSON.parse(JSON.stringify(snap)), targetDb);

    expect((await t2.allAttempts()).map((a) => [a.id, a.questionId, a.answer])).toEqual([[1, 'js-s1-a', 1], [3, 'js-s1-a', { pins: [[1, 2]] }]]);
    expect(await t2.allEvents()).toHaveLength(1);
    expect(await t2.pinsFor('r')).toHaveLength(1);
    expect(await t2.allBossRuns()).toHaveLength(1);
    const w = await t2.wardrobe();
    expect(w.state).toMatchObject({ active: 'shadow', earned: ['x'] });
    expect(w.purchases.map((p) => [p.id, p.itemId])).toEqual([[1, 'hat-newsboy']]);
    expect(localStorage.getItem('inkling-track')).toBe('sql');
    expect(localStorage.getItem('inkling.sound.v1')).toBeNull();
    expect(localStorage.getItem('inkling.layout.v1')).toBe('stays');
    // New rows continue after the restored ids.
    expect((await t2.recordAttempt(attempt())).id).toBeGreaterThan(3);
    // And a second export is the same content.
    const again = await exportSnapshot(targetDb, 42);
    expect(again.stores.attempts.slice(0, 2)).toEqual(snap.stores.attempts);
  });

  it('lets the app start when the browser refuses storage', async () => {
    vi.stubGlobal('indexedDB', { open: () => { throw new Error('Storage denied'); } });
    await expect(restoreOnStart()).resolves.toBeNull();
  });

  it('rejects duplicate keys before replacing any store', async () => {
    const { db } = await populated();
    const before = await exportSnapshot(db, 1);
    for (const name of ['attempts', 'wardrobe'] as const) {
      const bad = structuredClone(before);
      const rows: object[] = bad.stores[name];
      rows.push({ ...rows[0] });
      await expect(importSnapshot(bad, db)).rejects.toThrow(/duplicate key/);
      expect(await exportSnapshot(db, 1)).toEqual(before);
    }
  });

  it('is one transaction: a snapshot that fails halfway leaves the old data', async () => {
    const db = freshDb();
    const store = createProgressStore(db);
    await store.recordAttempt(attempt());
    const snap = await exportSnapshot(freshDb(), 1);
    snap.stores.attempts = [{ id: 1, ok: true }, { id: 2, answer: () => 0 }]; // valid key, uncloneable value
    await expect(importSnapshot(snap, db)).rejects.toThrow();
    expect(await store.allAttempts()).toEqual([{ ...attempt(), id: 1 }]);
  });

  it('knows an empty snapshot: nothing stored and a default wardrobe', async () => {
    const empty = await exportSnapshot(freshDb(), 1);
    expect(isEmptySnapshot(empty)).toBe(true);
    expect(await localIsEmpty(freshDb())).toBe(true);
    const db = freshDb();
    const store = createProgressStore(db);
    await store.saveWardrobe({ ...emptyWardrobe(), active: 'shadow' });
    expect(await localIsEmpty(db)).toBe(false);
    expect(isEmptySnapshot(await exportSnapshot(db, 1))).toBe(false);
    // A progress reset records its time in the wardrobe, so a browser reset on purpose does not look new.
    const reset = freshDb();
    await createProgressStore(reset).resetProgress();
    expect(await localIsEmpty(reset)).toBe(false);
    for (const key of ['attempts', 'pins'] as const) {
      const s = structuredClone(empty);
      s.stores[key] = [{ id: 1 }];
      expect(isEmptySnapshot(s)).toBe(false);
    }
  });
});

describe('restore on an empty start', () => {
  const server = async (snap: Snapshot | null, status = 200) =>
    vi.fn(async () => (snap && status === 200 ? new Response(JSON.stringify(snap), { status }) : new Response(null, { status: snap ? status : 204 })));

  it('restores the latest backup into an empty browser, and only then', async () => {
    const source = (await populated()).db;
    const snap = await exportSnapshot(source, 77);
    const fetchFn = await server(snap);

    const empty = freshDb();
    expect(await restoreOnStart({ fetch: fetchFn, db: empty })).toMatchObject({ createdAt: 77 });
    expect(await createProgressStore(empty).countAttempts()).toBe(2);
    expect(fetchFn).toHaveBeenCalledWith('/api/progress/latest', expect.anything());

    // A browser that has progress is not touched, and the server is not even asked.
    const busy = freshDb();
    const store = createProgressStore(busy);
    await store.recordAttempt(attempt({ questionId: 'mine' }));
    const asked = await server(snap);
    expect(await restoreOnStart({ fetch: asked, db: busy })).toBeNull();
    expect(asked).not.toHaveBeenCalled();
    expect((await store.allAttempts()).map((a) => a.questionId)).toEqual(['mine']);
  });

  it('starts normally when there is no backup, an empty one, an unusable answer, or the server is down or slow', async () => {
    const db = freshDb();
    const empty = await exportSnapshot(freshDb(), 1);
    const cases: typeof fetch[] = [
      await server(null),
      await server(empty),
      vi.fn(async () => new Response('<html>the app</html>', { status: 200 })), // no proxy: the page answers
      vi.fn(async () => new Response('{"schema":9}', { status: 200 })),
      vi.fn(async () => Promise.reject(new TypeError('fetch failed'))),
      vi.fn(async () => new Response(null, { status: 502 })),
      // Never answers; gives up when the timeout aborts it.
      vi.fn((_u: unknown, init?: RequestInit) => new Promise<Response>((_ok, fail) => init?.signal?.addEventListener('abort', () => fail(new DOMException('timeout', 'TimeoutError'))))),
    ];
    const t0 = Date.now();
    for (const fetchFn of cases) expect(await restoreOnStart({ fetch: fetchFn, db, timeoutMs: 30 })).toBeNull();
    expect(Date.now() - t0).toBeLessThan(1000);
    expect(await localIsEmpty(db)).toBe(true);
  });

  it('does nothing in an automated browser unless the test opts in', async () => {
    const snap = await exportSnapshot((await populated()).db, 1);
    vi.stubGlobal('navigator', { webdriver: true });
    localStorage.clear();
    const fetchFn = await server(snap);
    expect(await restoreOnStart({ fetch: fetchFn, db: freshDb() })).toBeNull();
    expect(fetchFn).not.toHaveBeenCalled();
    localStorage.setItem('inkling.backup.e2e', '1');
    expect(await restoreOnStart({ fetch: fetchFn, db: freshDb() })).not.toBeNull();
  });

  it('gives the toast text once, with how old the backup is and how many answers', async () => {
    const snap = await exportSnapshot((await populated()).db, 1_000_000);
    rememberRestore(snap);
    expect(takeRestoreMessage(1_000_000 + 3 * 60_000)).toBe('Restored 2 answers from your backup of 3 minutes ago.');
    expect(takeRestoreMessage()).toBeNull();
  });

  it('gives no toast when the restored backup held no answers', async () => {
    const snap = await exportSnapshot(freshDb(), 1_000_000);
    rememberRestore(snap);
    expect(takeRestoreMessage(1_000_000 + 3 * 60_000)).toBeNull();
  });
});

describe('automatic backup', () => {
  const snapshot = (answers: number): Snapshot => {
    const s = {
      schema: 1 as const,
      createdAt: 1,
      origin: 'http://localhost',
      stores: { attempts: [], events: [], pins: [], bossRuns: [], purchases: [], wardrobe: [] },
      local: {},
    } as Snapshot;
    s.stores.attempts = Array.from({ length: answers }, (_, i) => ({ id: i + 1 }));
    return s;
  };
  const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

  function setup(answers = 1) {
    vi.useFakeTimers();
    let current = snapshot(answers);
    const puts: Snapshot[] = [];
    let down = false;
    const fetchFn = vi.fn(async (_url: string, init?: RequestInit) => {
      if (down) throw new TypeError('fetch failed');
      puts.push(JSON.parse(String(init?.body)));
      return json({ id: puts.length, createdAt: 1, deduped: false });
    }) as unknown as typeof fetch;
    const state = new BackupState({ fetch: fetchFn, snapshot: async () => current, now: Date.now, replace: async () => {} });
    const stop = state.start();
    return { state, puts, stop, setDown: (v: boolean) => (down = v), setAnswers: (k: number) => (current = snapshot(k)) };
  }

  it('backs up once shortly after start, then debounces changes into one send', async () => {
    const { state, puts, stop } = setup();
    await vi.advanceTimersByTimeAsync(STARTUP_MS - 1);
    expect(puts).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(puts).toHaveLength(1);
    expect(state.state).toBe('ok');
    expect(state.lastBackupAt).not.toBeNull();
    markChanged();
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS - 500);
    markChanged();
    markChanged();
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS - 1);
    expect(puts).toHaveLength(1); // the debounce restarted
    await vi.advanceTimersByTimeAsync(1);
    expect(puts).toHaveLength(2);
    stop();
  });

  it('never sends an empty snapshot by itself, but the button can', async () => {
    const { state, puts, stop } = setup(0);
    await vi.advanceTimersByTimeAsync(STARTUP_MS);
    markChanged();
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(puts).toHaveLength(0);
    expect(state.state).toBe('idle');
    expect(await state.run(true)).toBe(true);
    expect(puts).toHaveLength(1);
    stop();
  });

  it('is offline while the server is down, retries with growing pauses, and catches up when it is back', async () => {
    const { state, puts, stop, setDown, setAnswers } = setup();
    setDown(true);
    await vi.advanceTimersByTimeAsync(STARTUP_MS);
    expect(state.state).toBe('offline');
    expect(state.line).toBe('Backup server not reachable: start it with pnpm dev');
    const fetchFn = (state as unknown as { deps: { fetch: ReturnType<typeof vi.fn> } }).deps.fetch;
    const calls = () => fetchFn.mock.calls.length;
    expect(calls()).toBe(1);
    await vi.advanceTimersByTimeAsync(4999);
    expect(calls()).toBe(1);
    await vi.advanceTimersByTimeAsync(1); // first retry after 5 s
    expect(calls()).toBe(2);
    await vi.advanceTimersByTimeAsync(9999); // then 10 s
    expect(calls()).toBe(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls()).toBe(3);
    setDown(false);
    setAnswers(4); // changed while it was down
    await vi.advanceTimersByTimeAsync(20_000);
    expect(state.state).toBe('ok');
    expect(puts.at(-1)!.stores.attempts).toHaveLength(4);
    const sent = puts.length;
    await vi.advanceTimersByTimeAsync(120_000);
    expect(puts).toHaveLength(sent); // clean again: no more sends
    stop();
  });

  it('treats a server error as an error, and a page answering instead of the server as offline', async () => {
    vi.useFakeTimers();
    let reply: () => Response = () => new Response('{"error":"boom"}', { status: 500, headers: { 'Content-Type': 'application/json' } });
    const state = new BackupState({ fetch: (async () => reply()) as typeof fetch, snapshot: async () => snapshot(1), now: Date.now, replace: async () => {} });
    expect(await state.run()).toBe(false);
    expect(state.state).toBe('error');
    expect(state.line).toBe('Backup failed: Backup failed (500)');
    reply = () => new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } });
    await state.run();
    expect(state.state).toBe('offline');
    reply = () => json({ id: 1 });
    expect(await state.run()).toBe(true);
    expect(state.state).toBe('ok');
    vi.clearAllTimers();
  });

  it('restore backs up the current progress first, then replaces it; with the server down it changes nothing', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }); // the fake IndexedDB needs the other timers
    const db = freshDb();
    const store = createProgressStore(db);
    await store.recordAttempt(attempt({ questionId: 'mine' }));
    const sent: Snapshot[] = [];
    let down = false;
    const fetchFn = (async (_u: string, init?: RequestInit) => {
      if (down) throw new TypeError('x');
      sent.push(JSON.parse(String(init?.body)));
      return json({ id: 1 });
    }) as typeof fetch;
    const state = new BackupState({ fetch: fetchFn, snapshot: () => exportSnapshot(db), now: Date.now, replace: (s) => importSnapshot(s, db) });
    const old = snapshot(2);
    old.stores.attempts = [{ id: 7, questionId: 'old', answer: 0, score: 1, hintsUsed: 0, timeMs: 1, gradedBy: 'deterministic', ts: 1 }];
    down = true;
    await expect(state.restore(old)).rejects.toThrow(/Nothing was changed/);
    expect((await store.allAttempts()).map((a) => a.questionId)).toEqual(['mine']);
    down = false;
    await state.restore(old);
    expect(sent[0].stores.attempts.map((a) => (a as { questionId: string }).questionId)).toEqual(['mine']);
    expect((await store.allAttempts()).map((a) => [a.id, a.questionId])).toEqual([[7, 'old']]);
    vi.clearAllTimers();
  });
});

describe('whitelist', () => {
  it('lists the learning state and preferences, not layout, sessions or the dev unlock', () => {
    expect([...LOCAL_KEYS]).toEqual(['inkling-track', 'inkling.palette.v1', 'inkling.mode.v1', 'inkling.sound.v1', 'inkling.lessonSteps.v1', 'inkling.briefings.seen.v1']);
  });
});
