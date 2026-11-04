// Checks a Stage 2–3 repo's briefing (scope C): { about, files: [{ path, role }], lessons: [conceptId], lookFor }.
// The file map must list every code file of the repo and nothing that isn't there; lessons are concept ids with a
// Stage 1 lesson in the track; lengths stay short enough to read before the first exercise.
// JS/Svelte/SQL, plus C and C++ (.c .h .cc .cpp .cxx .hpp .hh .ipp, E9: a briefing must list every one of them) and Python (.py).
export const CODE_FILE = /\.(m?js|cjs|jsx|tsx|ts|svelte|sql|c|h|cc|cpp|cxx|hpp|hh|ipp|py)$/;
export const LIMITS = { about: 700, role: 120, point: 220, lookFor: [2, 5] };
const BANNED = /\b(simply|just)\b|\p{Extended_Pictographic}/iu;

/** Problems with one briefing; `files` is the repo's { path: text }, `lessonConcepts` the concept ids with a lesson. */
export function briefingProblems(b, files, lessonConcepts) {
  if (!b || typeof b !== 'object') return ['briefing required (about, files, lessons, lookFor)'];
  const out = [];
  const text = (s) => typeof s === 'string' && s.trim().length > 0;
  if (!text(b.about)) out.push('briefing.about required');
  else if (b.about.length > LIMITS.about) out.push(`briefing.about is ${b.about.length} characters (max ${LIMITS.about})`);
  const listed = new Set();
  for (const f of Array.isArray(b.files) ? b.files : (out.push('briefing.files: [{ path, role }] required'), [])) {
    if (!text(f?.path) || !text(f?.role)) out.push('briefing.files: each needs path and role');
    else if (!(f.path in files)) out.push(`briefing file ${f.path} is not in the repo`);
    else if (listed.has(f.path)) out.push(`briefing file ${f.path} listed twice`);
    else if (f.role.length > LIMITS.role) out.push(`briefing role of ${f.path} is ${f.role.length} characters (max ${LIMITS.role})`);
    if (text(f?.path)) listed.add(f.path);
  }
  for (const p of Object.keys(files)) if (CODE_FILE.test(p) && !listed.has(p)) out.push(`briefing.files misses ${p}`);
  if (!Array.isArray(b.lessons) || !b.lessons.length) out.push('briefing.lessons: concept ids required');
  for (const c of b.lessons ?? []) if (!lessonConcepts.has(c)) out.push(`briefing lesson ${c}: no lesson for that concept`);
  const [lo, hi] = LIMITS.lookFor;
  if (!Array.isArray(b.lookFor) || b.lookFor.length < lo || b.lookFor.length > hi) out.push(`briefing.lookFor: ${lo}–${hi} points`);
  for (const p of b.lookFor ?? []) if (!text(p) || p.length > LIMITS.point) out.push(`briefing.lookFor point too long or empty (max ${LIMITS.point}): ${String(p).slice(0, 40)}…`);
  for (const s of [b.about, ...(b.files ?? []).map((f) => f?.role), ...(b.lookFor ?? [])])
    if (typeof s === 'string' && BANNED.test(s)) out.push(`briefing voice: no "simply", "just" or emoji: ${s.slice(0, 40)}…`);
  return out;
}
