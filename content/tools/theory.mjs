// Merges Chapter 0 theory (content/<track>/src/ch0-theory.mjs) into the Chapter 0 entries (M10 follow-up).
/**
 * Puts each lesson's intro before its warm-up guess, the extra parts before "Watch it run", and the sources on it;
 * then replaces explanation texts listed in `rewrites[conceptId][partTitle]` (fuller explanations, same code samples).
 * A rewrite whose title matches no part is an error, so a renamed part can't silently keep its old text.
 */
export function withTheory(entries, theory, rewrites = {}) {
  return entries.map((e) => {
    const t = theory[e.concept];
    if (!t || !e.lesson?.steps) return e;
    const steps = [...e.lesson.steps];
    const watch = steps.findIndex((s) => s.kind === 'watch');
    const more = t.more.map((m) => ({ kind: 'explain', ...m }));
    steps.splice(watch < 0 ? steps.findIndex((s) => s.kind === 'gotcha') : watch, 0, ...more);
    const all = [{ kind: 'explain', ...t.intro }, ...steps];
    const r = rewrites[e.concept] ?? {};
    for (const title of Object.keys(r))
      if (!all.some((s) => s.kind === 'explain' && s.title === title)) throw new Error(`${e.concept}: no explain part titled ${JSON.stringify(title)}`);
    const out = all.map((s) => (s.kind === 'explain' && r[s.title] ? { ...s, text: r[s.title] } : s));
    return { ...e, lesson: { ...e.lesson, steps: out, sources: t.sources } };
  });
}
