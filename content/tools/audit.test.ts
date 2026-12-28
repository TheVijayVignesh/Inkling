// Audit checks for the content packs in content/<track>/ (quality, gating and references). Run with
//   pnpm exec vitest run --config content/tools/vitest.config.ts
// Parts are switched on in AUDITED as they are rebuilt; unaudited parts are only schema-validated.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validatePack } from '../../src/lib/content/validate';
import { hasRuntime, isListed, isNative } from '../../src/lib/types';
import { buildContentIndex } from '../../scripts/indexing/content-index.mjs';
import { briefingProblems } from './briefing.mjs';
import { CHECK_KEYS, MAX_CHECKS, MIN_CHECKS } from './checkcap.mjs';

const ALL_TRACKS = ['js', 'svelte', 'sql', 'c', 'cpp', 'py'] as const;
type Track = (typeof ALL_TRACKS)[number];
const ROOT = resolve(process.cwd(), 'content');
// A track is audited once its pack exists (content/c, content/cpp and content/py are written after the engine); parts are switched on below.
const TRACKS = ALL_TRACKS.filter((t) => existsSync(join(ROOT, t, 'pack.json')));
const AUDITED: Record<Track, { stage1: boolean; stage2: boolean; stage3: boolean; bosses: boolean }> = {
  js: { stage1: true, stage2: true, stage3: true, bosses: true },
  svelte: { stage1: true, stage2: true, stage3: true, bosses: true },
  sql: { stage1: true, stage2: true, stage3: true, bosses: true },
  c: { stage1: true, stage2: true, stage3: true, bosses: true },
  cpp: { stage1: true, stage2: true, stage3: true, bosses: true },
  py: { stage1: true, stage2: true, stage3: true, bosses: true },
};

const NAV = new Set(['click_line', 'click_function', 'ordered_trace']);
const EDITOR_FREE = (q: Q) => !NAV.has(q.type) && q.type !== 'free_text';
const BOILERPLATE = [
  /follow each statement/i,
  /which statements about the code are true/i,
  /check each statement independently/i,
  /evaluate the expression before answering/i,
  /name the sql term or keyword/i,
  /state the specific caveat/i,
  /all of the above/i,
  /none of the above/i,
];

type Q = {
  id: string;
  conceptIds: string[];
  stage: number;
  type: string;
  prompt: string;
  codeRef?: { repoId: string; file: string; range?: [number, number] };
  choices?: string[];
  answerKey: any;
  hints: string[];
  difficulty: number;
  graderContext?: { file: string; name?: string; range?: [number, number] }[];
};
type Pack = { language: string; concepts: { id: string }[]; lessons: any[]; questions: Q[]; issues: any[]; repoIds: string[]; briefings?: Record<string, unknown> };
type Sym = { file: string; name: string; kind: string; range: [number, number]; parent?: string };

const packOf = (t: Track): Pack => JSON.parse(readFileSync(join(ROOT, t, 'pack.json'), 'utf8'));
const repoDir = (t: Track, id: string) => join(ROOT, t, 'repos', id);
// C, C++ and Python repos keep only hand-listed symbols in repo.json: the rest comes from the indexer at publish time, so the audit
// resolves references against the same merged index (generated symbols + hand-listed ones, which win).
const repoCache = new Map<string, { symbols: Sym[] }>();
const repoOf = (t: Track, id: string): { symbols: Sym[] } => {
  const key = `${t}/${id}`;
  const hit = repoCache.get(key);
  if (hit) return hit;
  const meta = JSON.parse(readFileSync(join(repoDir(t, id), 'repo.json'), 'utf8')) as { symbols?: Sym[] };
  const out = { symbols: meta.symbols ?? [] };
  if (isNative(t) || t === 'py') {
    const index = buildContentIndex(repoFiles(t, id), meta.symbols ?? []);
    out.symbols = Object.entries(index.files).flatMap(([file, f]: [string, any]) => f.symbols.map((s: any) => ({ file, ...s })));
  }
  repoCache.set(key, out);
  return out;
};
const fileText = (t: Track, id: string, file: string) => {
  const p = join(repoDir(t, id), 'files', file);
  return existsSync(p) ? readFileSync(p, 'utf8') : undefined;
};
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const repoFiles = (t: Track, id: string) => {
  const d = join(repoDir(t, id), 'files');
  return Object.fromEntries(walk(d).map((p) => [relative(d, p).split('\\').join('/'), readFileSync(p, 'utf8')]));
};
const lineCount = (text: string) => text.replace(/\n$/, '').split('\n').length;
const stripCode = (s: string) => s.replace(/```[\s\S]*?```/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const audited = (t: Track, stage: number) => (stage === 1 ? AUDITED[t].stage1 : stage === 2 ? AUDITED[t].stage2 : stage === 3 ? AUDITED[t].stage3 : false);
const auditedQuestions = (t: Track, p: Pack) => p.questions.filter((q) => audited(t, q.stage));

describe.each(TRACKS)('%s pack', (t) => {
  const pack = packOf(t);
  const byId = new Map(pack.questions.map((q) => [q.id, q]));

  it('passes the app validator', () => {
    expect(() => validatePack(pack)).not.toThrow();
  });

  it(`links every lesson to its ${MIN_CHECKS}–${MAX_CHECKS} Stage 1 questions`, () => {
    expect(pack.lessons.map((l) => l.conceptId).sort()).toEqual(pack.concepts.map((c) => c.id).sort());
    for (const l of pack.lessons) {
      expect(l.questionIds.length, l.id).toBeGreaterThanOrEqual(MIN_CHECKS);
      expect(l.questionIds.length, l.id).toBeLessThanOrEqual(MAX_CHECKS);
      expect(new Set(l.questionIds).size).toBe(l.questionIds.length);
      for (const id of l.questionIds) {
        expect(byId.get(id)?.stage, `${l.id} → ${id}`).toBe(1);
        expect(byId.get(id)?.conceptIds).toContain(l.conceptId);
      }
    }
  });

  describe.runIf(AUDITED[t].stage1)('Stage 1', () => {
    const s1 = pack.questions.filter((q) => q.stage === 1);

    it(`has ${MIN_CHECKS}–${MAX_CHECKS} editor-free questions of ≥ 2 types per concept`, () => {
      for (const c of pack.concepts) {
        const qs = s1.filter((q) => q.conceptIds.includes(c.id));
        expect(qs.length, c.id).toBeGreaterThanOrEqual(MIN_CHECKS);
        expect(qs.length, c.id).toBeLessThanOrEqual(MAX_CHECKS);
        expect(new Set(qs.map((q) => q.type)).size, c.id).toBeGreaterThanOrEqual(2);
        for (const q of qs) {
          expect(EDITOR_FREE(q), q.id).toBe(true);
          expect(q.codeRef, q.id).toBeUndefined();
        }
      }
    });

    it('uses neutral ids', () => {
      for (const q of s1) expect(q.id).toMatch(new RegExp(`^${t}-s1-[a-z0-9-]+-[${CHECK_KEYS[0]}-${CHECK_KEYS.at(-1)}]$`));
    });

    it("gives JS lessons a Predict-then-run question on the snippet (except the modules listing)", () => {
      if (t !== 'js') return;
      for (const l of pack.lessons) {
        const predict = l.questionIds.map((id: string) => byId.get(id)!).find((q: Q) => q.type === 'predict_output' && !/```/.test(q.prompt));
        if (l.conceptId === 'js-modules') expect(predict, l.id).toBeUndefined();
        else expect(predict, l.id).toBeDefined();
      }
    });

    // C and C++ lessons run real programs (predict_output is optional per concept, since some topics are prose or docs-verified),
    // but every predict_output carries a program: either fenced code in the prompt or the lesson snippet.
    it('keeps every C, C++ and Python predict_output on a program (its fenced code, or the lesson snippet)', () => {
      if (!hasRuntime(t)) return;
      for (const q of s1.filter((x) => x.type === 'predict_output')) {
        const lesson = pack.lessons.find((l) => l.conceptId === q.conceptIds[0]);
        expect(/```/.test(q.prompt) || !!lesson?.snippet, q.id).toBe(true);
      }
    });

    it('spreads mcq correct answers over positions', () => {
      const pos = s1.filter((q) => q.type === 'mcq').map((q) => q.answerKey.correct as number);
      if (pos.length < 6) return;
      const counts = [0, 1, 2, 3].map((i) => pos.filter((p) => p === i).length);
      expect(Math.max(...counts) / pos.length, JSON.stringify(counts)).toBeLessThanOrEqual(0.45);
      expect(counts.slice(0, 3).every((n) => n > 0), JSON.stringify(counts)).toBe(true);
    });

    it('has lessons without filler', () => {
      for (const l of pack.lessons) {
        expect(l.mentalModel, l.id).not.toMatch(/This model helps distinguish/);
        expect(l.snippet, l.id).not.toMatch(/Treat this as an isolated example|Result details depend on/);
      }
    });
  });

  it('has no boilerplate, repeated hints or repeated prompts in audited questions', () => {
    const qs = auditedQuestions(t, pack);
    const hints = new Map<string, string>();
    const prompts = new Map<string, string>();
    for (const q of qs) {
      for (const re of BOILERPLATE) {
        expect(q.prompt, q.id).not.toMatch(re);
        for (const h of q.hints) expect(h, q.id).not.toMatch(re);
        for (const c of q.choices ?? []) expect(c, q.id).not.toMatch(re);
      }
      for (const h of q.hints) {
        const k = h.trim().toLowerCase();
        expect(hints.get(k), `hint of ${q.id} repeats`).toBeUndefined();
        hints.set(k, q.id);
      }
      // The same sentence over two different repos ("list every function that runs, in order") is two questions: key by repo too.
      const p = `${q.codeRef?.repoId ?? ''}|${stripCode(q.prompt)}`;
      expect(prompts.get(p), `prompt of ${q.id} repeats`).toBeUndefined();
      prompts.set(p, q.id);
    }
  });

  it('never puts accepted answers or target names in ids', () => {
    for (const q of auditedQuestions(t, pack)) {
      const tail = q.id.split('-').slice(q.stage === 1 ? -1 : 3); // the part after "<t>-sN-<repo or concept>"
      const words = new Set<string>();
      const k = q.answerKey ?? {};
      for (const a of k.accept ?? []) words.add(String(a).toLowerCase());
      for (const b of k.blanks ?? []) for (const a of b) words.add(String(a).toLowerCase());
      if (k.name) words.add(String(k.name).toLowerCase());
      for (const s of k.steps ?? []) if (s.name) words.add(String(s.name).toLowerCase());
      for (const w of words) if (w.length >= 3) expect(tail.join('-').toLowerCase().includes(w), `${q.id} contains ${w}`).toBe(false);
    }
  });

  describe.each([2, 3])('Stage %i', (stage) => {
    const on = audited(t, stage);
    const qs = pack.questions.filter((q) => q.stage === stage);

    it.runIf(on)('gives every repo a briefing that maps its code files', () => {
      for (const id of new Set(qs.map((q) => q.codeRef!.repoId))) {
        const b = pack.briefings?.[id];
        expect(b, `${id} briefing`).toBeDefined();
        expect(briefingProblems(b, repoFiles(t, id), new Set(pack.lessons.map((l) => l.conceptId))), id).toEqual([]);
      }
    });

    it.runIf(on)('keeps code in the repo files (fenced code only in predict drivers)', () => {
      for (const q of qs) {
        expect(q.codeRef, q.id).toBeDefined();
        if (/```/.test(q.prompt)) expect(q.type === 'predict_output' && !!q.codeRef, `${q.id} pastes code into its prompt`).toBe(true);
      }
    });

    it.runIf(on)('meets the mastery gate for every tagged concept', () => {
      for (const c of pack.concepts) {
        const tagged = qs.filter((q) => q.conceptIds.includes(c.id));
        if (!tagged.length) continue;
        const det = tagged.filter((q) => q.type !== 'free_text');
        expect(det.length, `${c.id} S${stage} deterministic questions`).toBeGreaterThanOrEqual(3);
        expect(new Set(det.map((q) => q.type)).size, `${c.id} S${stage} deterministic types`).toBeGreaterThanOrEqual(2);
      }
    });

    it.runIf(on)('resolves every repo reference', () => {
      for (const q of qs) {
        const r = q.codeRef!;
        expect(pack.repoIds, q.id).toContain(r.repoId);
        const src = fileText(t, r.repoId, r.file);
        expect(src, `${q.id} codeRef.file ${r.file}`).toBeDefined();
        if (r.range) expect(r.range[1], q.id).toBeLessThanOrEqual(lineCount(src!));
        const symbols = repoOf(t, r.repoId).symbols;
        const hasSym = (file: string, name: string) => symbols.some((s) => s.file === file && s.name === name);
        const k = q.answerKey;
        if (q.type === 'click_line') {
          const text = fileText(t, r.repoId, k.file);
          expect(text, `${q.id} answer file`).toBeDefined();
          expect(k.range[1], q.id).toBeLessThanOrEqual(lineCount(text!));
        }
        if (q.type === 'click_function') expect(hasSym(k.file, k.name), `${q.id} symbol ${k.file}:${k.name}`).toBe(true);
        if (q.type === 'ordered_trace')
          for (const s of k.steps) {
            expect(fileText(t, r.repoId, s.file), `${q.id} step file ${s.file}`).toBeDefined();
            if (s.name) expect(hasSym(s.file, s.name), `${q.id} step ${s.file}:${s.name}`).toBe(true);
          }
        for (const span of q.graderContext ?? []) {
          const text = fileText(t, r.repoId, span.file);
          expect(text, `${q.id} graderContext ${span.file}`).toBeDefined();
          if (span.name) expect(hasSym(span.file, span.name), `${q.id} graderContext ${span.file}:${span.name}`).toBe(true);
          if (span.range) expect(span.range[1]).toBeLessThanOrEqual(lineCount(text!));
        }
      }
    }, 30_000); // the first call reads and parses every repo of the stage (2 s for Python alone, 7 s on a loaded machine)

    it.runIf(on)('keeps every symbol range inside its file', () => {
      for (const id of new Set(qs.map((q) => q.codeRef!.repoId))) {
        for (const s of repoOf(t, id).symbols) {
          const text = fileText(t, id, s.file);
          expect(text, `${id} ${s.file}`).toBeDefined();
          expect(s.range[0] >= 1 && s.range[0] <= s.range[1] && s.range[1] <= lineCount(text!), `${id} ${s.file}:${s.name}`).toBe(true);
        }
      }
    });

    it.runIf(on)("doesn't name the answer in locate prompts", () => {
      for (const q of qs.filter((x) => NAV.has(x.type))) {
        const k = q.answerKey;
        const symbols = repoOf(t, q.codeRef!.repoId).symbols;
        const names: string[] = [];
        const files: string[] = [];
        if (q.type === 'click_function') (names.push(k.name), files.push(k.file));
        if (q.type === 'click_line') {
          files.push(k.file);
          const inside = symbols.filter((s) => s.file === k.file && s.range[0] <= k.range[0] && k.range[1] <= s.range[1] && s.kind !== 'variable');
          names.push(...inside.map((s) => s.name));
        }
        if (q.type === 'ordered_trace') for (const s of k.steps) if (s.name) names.push(s.name);
        const text = stripCode(q.prompt);
        for (const n of names) expect(new RegExp(`\\b${n.toLowerCase()}\\b`).test(text), `${q.id} names ${n}`).toBe(false);
        // The context file is not the answer's file unless the prompt itself says where to look (an in-file variant).
        for (const f of files)
          if (q.codeRef!.file === f) expect(text.includes(f.split('/').pop()!.toLowerCase()), `${q.id}: codeRef.file is the answer's file`).toBe(true);
      }
    });
  });

  it('has ≥ 3 editor-free questions per concept (reviews)', () => {
    for (const c of pack.concepts) {
      const n = pack.questions.filter((q) => q.conceptIds.includes(c.id) && EDITOR_FREE(q)).length;
      expect(n, c.id).toBeGreaterThanOrEqual(3);
    }
  });

  describe.runIf(AUDITED[t].bosses)('bosses', () => {
    it('has 3 bosses with resolvable ground truth', () => {
      expect(pack.issues).toHaveLength(3);
      for (const i of pack.issues) {
        const symbols = repoOf(t, i.repoId).symbols;
        for (const f of i.goldFiles) expect(fileText(t, i.repoId, f), `${i.id} goldFile ${f}`).toBeDefined();
        for (const g of i.goldRanges) expect(g.range[1]).toBeLessThanOrEqual(lineCount(fileText(t, i.repoId, g.file)!));
        for (const g of i.goldFunctions) expect(symbols.some((s) => s.file === g.file && s.name === g.name), `${i.id} ${g.name}`).toBe(true);
        for (const s of i.goldTrace) {
          expect(fileText(t, i.repoId, s.file), `${i.id} trace ${s.file}`).toBeDefined();
          if (s.name) expect(symbols.some((x) => x.file === s.file && x.name === s.name), `${i.id} trace ${s.name}`).toBe(true);
        }
        expect(i.hints).toHaveLength(3);
        for (const f of ['SOURCE.md', 'art-brief.md']) expect(existsSync(join(ROOT, t, 'bosses', i.id, f)), `${i.id} ${f}`).toBe(true);
        const told = [i.text, i.tracePrompt, ...i.hints].join(' ').toLowerCase();
        for (const g of i.goldFunctions) expect(new RegExp(`\\b${g.name.toLowerCase()}\\b`).test(told), `${i.id} names ${g.name}`).toBe(false);
        for (const f of i.goldFiles) expect(told.includes(f.split('/').pop()!.toLowerCase()), `${i.id} names ${f}`).toBe(false);
      }
    });
  });
});

// The listing gate. A track may be `listed` only when no check is left unverified: every check is run-verified (execution on the
// wasm toolchain), reasoning-verified (an UB or platform note beside an executed part) or docs-verified (`verify: {docs, claim}`
// with a link and the documented sentence; nothing the runner cannot execute is silently trusted). content/<t>/UNVERIFIED.json
// stays as the transparency list of the docs-verified items, so a listed track's file must be complete and well-formed.
describe.each(TRACKS.filter((t) => hasRuntime(t)))('%s listing gate', (t) => {
  const pack = packOf(t);
  const unverifiedPath = join(ROOT, t, 'UNVERIFIED.json');
  const entries: { id: string; docs: string; claim: string }[] = existsSync(unverifiedPath) ? JSON.parse(readFileSync(unverifiedPath, 'utf8')) : [];
  // A freshly scaffolded track has no Stage 1 report yet.
  const reportPath = join(ROOT, t, 'VERIFICATION.stage1.md');
  const rows = (existsSync(reportPath) ? readFileSync(reportPath, 'utf8') : '')
    .split('\n')
    .filter((l) => l.startsWith('| `'))
    .map((l) => l.split('|').map((x) => x.trim()))
    .map(([, id, type, method]) => ({ id: id.replace(/`/g, ''), type, method }));

  it('verifies every Stage 1 check by execution, reasoning or docs (nothing unverified)', () => {
    const ids = new Set(rows.map((r) => r.id));
    for (const q of pack.questions.filter((x) => x.stage === 1)) expect(ids.has(q.id), `${q.id} has no verification row`).toBe(true);
    for (const r of rows) expect(r.method, r.id).toMatch(/^(execution \((wasm32|Pyodide)\)( \+ reasoning)?|reasoning|docs-verified \(not run\))$/);
  });

  it('lists every docs-verified check in UNVERIFIED.json with an https link and the documented claim', () => {
    const docsRows = rows.filter((r) => r.method.startsWith('docs-verified')).map((r) => r.id);
    const listed = new Set(entries.map((e) => e.id));
    expect(listed.size, 'unique ids').toBe(entries.length);
    for (const id of docsRows) expect(listed.has(id), `${id} is docs-verified but not in UNVERIFIED.json`).toBe(true);
    const questionIds = new Set(pack.questions.map((q) => q.id));
    for (const e of entries) {
      expect(e.docs, e.id).toMatch(/^https:\/\//);
      expect(e.claim.trim().length, e.id).toBeGreaterThanOrEqual(10);
      // An entry names a check (a question of the pack) or a lesson step ("<concept> steps[<n>] <kind>").
      if (!questionIds.has(e.id)) expect(e.id, e.id).toMatch(new RegExp(`^${t}-[a-z0-9-]+ (steps|primer)\\[\\d+\\]`));
    }
  });

  it('is only listed when the gate above holds (an unlisted track may carry unverified work)', () => {
    if (isListed(t)) expect(entries.every((e) => !!e.docs && !!e.claim)).toBe(true);
  });
});
