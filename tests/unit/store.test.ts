import { describe, expect, it } from 'vitest';
import { createProgressStore, openProgressDB } from '../../src/lib/store/db';
import type { Attempt } from '../../src/lib/types';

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
