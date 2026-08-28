// How far a learner got in each step lesson (M10), per browser: the furthest part shown, the parts actually finished
// (answered or marked "got it"; revealing parts does not finish them) and the warm-up guess. Read by the lesson itself
// (to resume at the first unfinished part) and by the stage page (to show "n of m parts done").
const KEY = 'inkling.lessonSteps.v1';

export type StepProgress = { reached: number; guess: number | null; done: number[] };

function all(): Record<string, StepProgress> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

export function loadStepProgress(lessonId: string): StepProgress {
  const s = all()[lessonId];
  if (!s || !Number.isInteger(s.reached)) return { reached: 0, guess: null, done: [] };
  // Saved before "done" existed: nothing counts as finished (the furthest part may only have been revealed).
  const done = Array.isArray(s.done) ? s.done.filter((n) => Number.isInteger(n)) : [];
  return { reached: s.reached, guess: Number.isInteger(s.guess) ? s.guess : null, done };
}

export function saveStepProgress(lessonId: string, p: StepProgress) {
  try {
    const a = all();
    a[lessonId] = p;
    localStorage.setItem(KEY, JSON.stringify(a));
  } catch {
    /* not remembered: fine */
  }
}

/** Parts finished so far per lesson (0 when none). */
export function partsDone(lessonIds: string[]): Record<string, number> {
  const a = all();
  return Object.fromEntries(lessonIds.map((id) => [id, Array.isArray(a[id]?.done) ? new Set(a[id].done).size : 0]));
}
