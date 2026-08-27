// How far a learner got in each step lesson (M10), per browser: the furthest part reached and the warm-up guess.
// Read by the lesson itself (to resume) and by the stage page (to show "part n of m").
const KEY = 'inkling.lessonSteps.v1';

export type StepProgress = { reached: number; guess: number | null };

function all(): Record<string, StepProgress> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

export function loadStepProgress(lessonId: string): StepProgress {
  const s = all()[lessonId];
  return s && Number.isInteger(s.reached) ? { reached: s.reached, guess: Number.isInteger(s.guess) ? s.guess : null } : { reached: 0, guess: null };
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

/** Parts opened so far per lesson (0 when never opened). */
export function partsReached(lessonIds: string[]): Record<string, number> {
  const a = all();
  return Object.fromEntries(lessonIds.map((id) => [id, Number.isInteger(a[id]?.reached) ? a[id].reached + 1 : 0]));
}
