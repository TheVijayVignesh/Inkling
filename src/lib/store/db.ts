import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { attemptCounts, type Attempt, type Pin, type ProgressEvent } from '../types';
import type { BossRun } from '../boss/engine';
import { afterProgressReset, clearedWardrobe, emptyWardrobe, type Purchase, type WardrobeState } from '../avatar/wardrobe';

export const DB_NAME = 'learning';
// Bump when adding stores. XP, mastery, streaks, achievements and review cards are derived from attempts + events
// (src/lib/progress), so they need no stores of their own.
export const DB_VERSION = 5; // v2: pins; v3: events; v4: bossRuns; v5: purchases + wardrobe (the Ink Drop shop)

export type StoredAttempt = Attempt & { id: number };
export type StoredPin = Pin & { id: number };
export type StoredEvent = ProgressEvent & { id: number };
export type StoredBossRun = BossRun & { id: number };
export type StoredPurchase = Purchase & { id: number };

// Any store instance that writes progress data notifies listeners (the progress state refreshes from it).
const changes = new EventTarget();
export function onProgressChange(fn: () => void): () => void {
  changes.addEventListener('change', fn);
  return () => changes.removeEventListener('change', fn);
}
const notify = () => changes.dispatchEvent(new Event('change'));

export interface QuestionStatus {
  last: StoredAttempt;
  solved: boolean;
  count: number;
}

interface LearningDB extends DBSchema {
  attempts: {
    key: number;
    value: StoredAttempt;
    indexes: { byQuestion: string; byTs: number };
  };
  pins: {
    key: number;
    value: StoredPin;
    indexes: { byRepo: string };
  };
  events: {
    key: number;
    value: StoredEvent;
    indexes: { byTs: number };
  };
  bossRuns: {
    key: number;
    value: StoredBossRun;
    indexes: { byIssue: string };
  };
  purchases: {
    key: number;
    value: StoredPurchase;
  };
  /** One row, key 'state': the WardrobeState (active character, earned items, outfits, last progress reset). */
  wardrobe: {
    key: string;
    value: WardrobeState;
  };
}

export type ProgressDB = IDBPDatabase<LearningDB>;

export function openProgressDB(name = DB_NAME): Promise<ProgressDB> {
  return openDB<LearningDB>(name, DB_VERSION, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        const attempts = db.createObjectStore('attempts', { keyPath: 'id', autoIncrement: true });
        attempts.createIndex('byQuestion', 'questionId');
        attempts.createIndex('byTs', 'ts');
      }
      if (oldVersion < 2) {
        const pins = db.createObjectStore('pins', { keyPath: 'id', autoIncrement: true });
        pins.createIndex('byRepo', 'repoId');
      }
      if (oldVersion < 3) {
        const events = db.createObjectStore('events', { keyPath: 'id', autoIncrement: true });
        events.createIndex('byTs', 'ts');
      }
      if (oldVersion < 4) {
        db.createObjectStore('bossRuns', { keyPath: 'id', autoIncrement: true }).createIndex('byIssue', 'issueId');
      }
      if (oldVersion < 5) {
        db.createObjectStore('purchases', { keyPath: 'id', autoIncrement: true });
        db.createObjectStore('wardrobe');
      }
    },
    // Another tab wants a newer schema: let it upgrade instead of being blocked by this connection.
    blocking(_current, _blocked, event) {
      (event.target as IDBDatabase).close();
    },
  });
}

export class DuplicatePinError extends Error {
  constructor(readonly existing: StoredPin) {
    super(`already pinned: ${existing.file}:${existing.range.join('-')}`);
    this.name = 'DuplicatePinError';
  }
}

function assertPin(p: Pin) {
  if (!p.repoId || !p.file) throw new Error('pin.repoId and pin.file required');
  const [a, b] = p.range ?? [];
  if (!(Number.isInteger(a) && Number.isInteger(b) && a >= 1 && b >= a)) throw new Error('pin.range must be [start, end], 1-based, start <= end');
  if (typeof p.note !== 'string' || p.note.includes('\n')) throw new Error('pin.note must be a single line');
}

function assertAttempt(a: Attempt) {
  if (!a.questionId) throw new Error('attempt.questionId required');
  if (!(a.score >= 0 && a.score <= 1)) throw new Error('attempt.score must be in [0, 1]');
  if (!(Number.isInteger(a.hintsUsed) && a.hintsUsed >= 0)) throw new Error('attempt.hintsUsed must be a non-negative integer');
  if (!(a.timeMs >= 0)) throw new Error('attempt.timeMs must be >= 0');
  if (a.gradedBy !== 'deterministic' && a.gradedBy !== 'llm') throw new Error('attempt.gradedBy invalid');
  if (a.review !== undefined && !a.review?.conceptId) throw new Error('attempt.review.conceptId required');
  if (a.llm !== undefined && !['final', 'held', 'unresolved', 'pending'].includes(a.llm?.status)) throw new Error('attempt.llm.status invalid');
  if (a.llm && a.gradedBy !== 'llm') throw new Error("attempt.llm needs gradedBy 'llm'");
  if (a.assist !== undefined && !(a.assist >= 0)) throw new Error('attempt.assist must be >= 0');
}

function assertEvent(e: ProgressEvent) {
  if (!['reveal', 'clarify', 'daily', 'checkpoint'].includes(e.kind)) throw new Error('event.kind invalid');
  if (e.kind === 'checkpoint' && !(Number.isInteger(e.stars) && e.stars >= 0 && e.stars <= 3)) throw new Error('checkpoint event needs stars 0-3');
  if (e.kind === 'daily' && !Number.isInteger(e.day)) throw new Error('daily event needs day');
  if (e.kind === 'clarify' && (!(e.units >= 0) || typeof e.text !== 'string' || typeof e.question !== 'string'))
    throw new Error('clarify event needs units, question and text');
  if (!e.questionId) throw new Error('event.questionId required');
  if (!(e.ts >= 0)) throw new Error('event.ts must be >= 0');
}

export function createProgressStore(dbPromise: Promise<ProgressDB> = openProgressDB()) {
  return {
    async recordAttempt(attempt: Attempt): Promise<StoredAttempt> {
      assertAttempt(attempt);
      const db = await dbPromise;
      // structuredClone strips Svelte proxies and catches non-cloneable answers early.
      const value = structuredClone(attempt) as StoredAttempt;
      const id = await db.add('attempts', value);
      notify();
      return { ...value, id };
    },
    /**
     * Changes a stored attempt's grade (a pending or held rubric grade being resolved). Only the score, feedback and
     * grading record change; the answer and time stay.
     */
    async updateAttempt(id: number, patch: Pick<Attempt, 'score' | 'feedback' | 'llm'>): Promise<StoredAttempt> {
      const db = await dbPromise;
      const tx = db.transaction('attempts', 'readwrite');
      const cur = await tx.store.get(id);
      if (!cur) throw new Error(`attempt ${id} not found`);
      const next = structuredClone({ ...cur, ...patch }) as StoredAttempt;
      assertAttempt(next);
      await tx.store.put(next);
      await tx.done;
      notify();
      return next;
    },
    /** Every attempt, oldest first (the progress engine replays them). */
    async allAttempts(): Promise<StoredAttempt[]> {
      return (await dbPromise).getAllFromIndex('attempts', 'byTs');
    },
    async recordEvent(event: ProgressEvent): Promise<StoredEvent> {
      assertEvent(event);
      const db = await dbPromise;
      const value = structuredClone(event) as StoredEvent;
      const id = await db.add('events', value);
      notify();
      return { ...value, id };
    },
    /** Delivered AI clarifications for one question, oldest first. */
    async clarificationsFor(questionId: string): Promise<(Extract<ProgressEvent, { kind: 'clarify' }> & { id: number })[]> {
      const all = await (await dbPromise).getAllFromIndex('events', 'byTs');
      return all.filter((e): e is Extract<StoredEvent, { kind: 'clarify' }> => e.kind === 'clarify' && e.questionId === questionId);
    },
    /** Every event, oldest first. */
    async allEvents(): Promise<StoredEvent[]> {
      return (await dbPromise).getAllFromIndex('events', 'byTs');
    },
    /** Attempts for one question, oldest first. */
    async attemptsFor(questionId: string): Promise<StoredAttempt[]> {
      const db = await dbPromise;
      const rows = await db.getAllFromIndex('attempts', 'byQuestion', questionId);
      return rows.sort((a, b) => a.ts - b.ts || a.id - b.id);
    },
    /** Most recent attempts first. */
    async recentAttempts(limit = 50): Promise<StoredAttempt[]> {
      const db = await dbPromise;
      const out: StoredAttempt[] = [];
      let cursor = await db.transaction('attempts').store.index('byTs').openCursor(null, 'prev');
      while (cursor && out.length < limit) {
        out.push(cursor.value);
        cursor = await cursor.continue();
      }
      return out;
    },
    /** Per question: the latest attempt, whether any attempt was fully correct, and how many there were. */
    async questionStatus(questionIds: string[]): Promise<Record<string, QuestionStatus>> {
      const db = await dbPromise;
      const tx = db.transaction('attempts');
      const out: Record<string, QuestionStatus> = {};
      await Promise.all(
        [...new Set(questionIds)].map(async (id) => {
          const rows = await tx.store.index('byQuestion').getAll(id);
          if (!rows.length) return;
          rows.sort((a, b) => a.ts - b.ts || a.id - b.id);
          out[id] = { last: rows[rows.length - 1], solved: rows.some((r) => r.score === 1 && attemptCounts(r)), count: rows.length };
        }),
      );
      return out;
    },
    /**
     * Deletes every attempt, event and boss run (XP, mastery, streaks, achievements, reviews, boss ranks). Pins stay, and
     * so do bought and earned items and outfits; only the Ink Drop balance restarts (the reset time is recorded).
     */
    async resetProgress(): Promise<void> {
      const db = await dbPromise;
      const tx = db.transaction(['attempts', 'events', 'bossRuns', 'wardrobe'], 'readwrite');
      const wardrobe = tx.objectStore('wardrobe');
      const state = (await wardrobe.get('state')) ?? emptyWardrobe();
      await Promise.all([
        tx.objectStore('attempts').clear(),
        tx.objectStore('events').clear(),
        tx.objectStore('bossRuns').clear(),
        wardrobe.put(afterProgressReset(state, Date.now()), 'state'),
        tx.done,
      ]);
      notify();
    },
    /** The shop's saved state and every purchase, oldest first. */
    async wardrobe(): Promise<{ state: WardrobeState; purchases: StoredPurchase[] }> {
      const db = await dbPromise;
      const [state, purchases] = await Promise.all([db.get('wardrobe', 'state'), db.getAll('purchases')]);
      return { state: { ...emptyWardrobe(), ...state }, purchases: purchases.sort((a, b) => a.ts - b.ts || a.id - b.id) };
    },
    async saveWardrobe(state: WardrobeState): Promise<void> {
      await (await dbPromise).put('wardrobe', structuredClone(state), 'state');
    },
    /** Records a purchase and the state change that goes with it (nothing is worn or owned by half). */
    async recordPurchase(purchase: Purchase, state: WardrobeState): Promise<StoredPurchase> {
      const db = await dbPromise;
      const tx = db.transaction(['purchases', 'wardrobe'], 'readwrite');
      const value = structuredClone(purchase) as StoredPurchase;
      const id = await tx.objectStore('purchases').add(value);
      await tx.objectStore('wardrobe').put(structuredClone(state), 'state');
      await tx.done;
      return { ...value, id };
    },
    /** Reset wardrobe: deletes every purchase and earned item and takes everything off, for both characters. */
    async resetWardrobe(): Promise<WardrobeState> {
      const db = await dbPromise;
      const tx = db.transaction(['purchases', 'wardrobe'], 'readwrite');
      const state = clearedWardrobe((await tx.objectStore('wardrobe').get('state')) ?? emptyWardrobe());
      await Promise.all([tx.objectStore('purchases').clear(), tx.objectStore('wardrobe').put(state, 'state'), tx.done]);
      return state;
    },
    /**
     * One-time reset when the curriculum changes underneath saved progress (M8 replaced the test-fixture lessons):
     * if any attempt, event or boss run belongs to the old content (`isLegacy`), everything is reset and pins on repos
     * that no longer exist go too. Content-based, so it can never run twice. Returns whether it reset.
     */
    async resetLegacy(isLegacy: (kind: 'question' | 'issue', id: string) => boolean, repoIds: readonly string[]): Promise<boolean> {
      const db = await dbPromise;
      const [attempts, events, runs] = await Promise.all([db.getAll('attempts'), db.getAll('events'), db.getAll('bossRuns')]);
      const legacy =
        attempts.some((a) => isLegacy('question', a.questionId)) ||
        events.some((e) => isLegacy('question', e.questionId)) ||
        runs.some((r) => isLegacy('issue', r.issueId));
      if (!legacy) return false;
      const tx = db.transaction(['attempts', 'events', 'bossRuns', 'pins'], 'readwrite');
      const pins = await tx.objectStore('pins').getAll();
      await Promise.all([
        tx.objectStore('attempts').clear(),
        tx.objectStore('events').clear(),
        tx.objectStore('bossRuns').clear(),
        ...pins.filter((p) => !repoIds.includes(p.repoId)).map((p) => tx.objectStore('pins').delete(p.id)),
        tx.done,
      ]);
      notify();
      return true;
    },
    /** Creates or updates a boss run (plain data only). */
    async saveBossRun(run: BossRun): Promise<StoredBossRun> {
      const db = await dbPromise;
      const value = structuredClone(run) as StoredBossRun;
      if (value.id === undefined) delete (value as Partial<StoredBossRun>).id;
      const id = await db.put('bossRuns', value);
      return { ...value, id };
    },
    /** Runs for one boss, oldest first. */
    async bossRuns(issueId: string): Promise<StoredBossRun[]> {
      const rows = await (await dbPromise).getAllFromIndex('bossRuns', 'byIssue', issueId);
      return rows.sort((a, b) => a.startedAt - b.startedAt || a.id - b.id);
    },
    /** Every boss run (any boss). */
    async allBossRuns(): Promise<StoredBossRun[]> {
      return (await dbPromise).getAll('bossRuns');
    },
    async bossRun(id: number): Promise<StoredBossRun | undefined> {
      return (await dbPromise).get('bossRuns', id);
    },
    /** Removes every pin in a repo (a new boss fight starts with no suspects). */
    async clearPins(repoId: string): Promise<void> {
      const db = await dbPromise;
      const tx = db.transaction('pins', 'readwrite');
      for (const p of await tx.store.index('byRepo').getAll(repoId)) await tx.store.delete(p.id);
      await tx.done;
    },
    async countAttempts(): Promise<number> {
      return (await dbPromise).count('attempts');
    },
    /** Rejects an exact duplicate (same repo, file and range); overlapping ranges are allowed. */
    async addPin(pin: Pin): Promise<StoredPin> {
      assertPin(pin);
      const db = await dbPromise;
      const tx = db.transaction('pins', 'readwrite');
      const same = (await tx.store.index('byRepo').getAll(pin.repoId)).find(
        (p) => p.file === pin.file && p.range[0] === pin.range[0] && p.range[1] === pin.range[1],
      );
      if (same) throw new DuplicatePinError(same);
      const value = structuredClone(pin) as StoredPin;
      const id = await tx.store.add(value);
      await tx.done;
      return { ...value, id };
    },
    async updatePinNote(id: number, note: string): Promise<StoredPin> {
      const db = await dbPromise;
      const tx = db.transaction('pins', 'readwrite');
      const pin = await tx.store.get(id);
      if (!pin) throw new Error(`pin ${id} not found`);
      const next = { ...pin, note };
      assertPin(next);
      await tx.store.put(next);
      await tx.done;
      return next;
    },
    async removePin(id: number): Promise<void> {
      await (await dbPromise).delete('pins', id);
    },
    /** Pins for one repo, oldest first. */
    async pinsFor(repoId: string): Promise<StoredPin[]> {
      const rows = await (await dbPromise).getAllFromIndex('pins', 'byRepo', repoId);
      return rows.sort((a, b) => a.ts - b.ts || a.id - b.id);
    },
    async close() {
      (await dbPromise).close();
    },
  };
}

export type ProgressStore = ReturnType<typeof createProgressStore>;
