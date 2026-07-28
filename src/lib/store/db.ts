import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Attempt } from '../types';

export const DB_NAME = 'learning';
// Bump when adding stores (mastery, XP, achievements, review state, boss state arrive in M5/M6).
export const DB_VERSION = 1;

export type StoredAttempt = Attempt & { id: number };

interface LearningDB extends DBSchema {
  attempts: {
    key: number;
    value: StoredAttempt;
    indexes: { byQuestion: string; byTs: number };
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
    },
  });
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
    async countAttempts(): Promise<number> {
      return (await dbPromise).count('attempts');
    },
    async close() {
      (await dbPromise).close();
    },
  };
}

export type ProgressStore = ReturnType<typeof createProgressStore>;
