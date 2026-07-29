import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Attempt, Pin } from '../types';

export const DB_NAME = 'learning';
// Bump when adding stores (mastery, XP, achievements, review state, boss state arrive in M5/M6).
export const DB_VERSION = 2; // v2: pins

export type StoredAttempt = Attempt & { id: number };
export type StoredPin = Pin & { id: number };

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
}

export function createProgressStore(dbPromise: Promise<ProgressDB> = openProgressDB()) {
  return {
    async recordAttempt(attempt: Attempt): Promise<StoredAttempt> {
      assertAttempt(attempt);
      const db = await dbPromise;
      // structuredClone strips Svelte proxies and catches non-cloneable answers early.
      const value = structuredClone(attempt) as StoredAttempt;
      const id = await db.add('attempts', value);
      return { ...value, id };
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
          out[id] = { last: rows[rows.length - 1], solved: rows.some((r) => r.score === 1), count: rows.length };
        }),
      );
      return out;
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
