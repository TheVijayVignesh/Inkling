// Merges Chapter 0 theory (content/<track>/src/ch0-theory.mjs) into the Chapter 0 entries (M10 follow-up).
/** Puts each lesson's intro before its warm-up guess, the extra parts before "Watch it run", and the sources on it. */
export function withTheory(entries, theory) {
  return entries.map((e) => {
    const t = theory[e.concept];
    if (!t || !e.lesson?.steps) return e;
    const steps = [...e.lesson.steps];
    const watch = steps.findIndex((s) => s.kind === 'watch');
    const more = t.more.map((m) => ({ kind: 'explain', ...m }));
    steps.splice(watch < 0 ? steps.findIndex((s) => s.kind === 'gotcha') : watch, 0, ...more);
    return { ...e, lesson: { ...e.lesson, steps: [{ kind: 'explain', ...t.intro }, ...steps], sources: t.sources } };
  });
}
