// The real curriculum of every track as the app serves it (public/content/<track>, published from content/<track> by
// scripts/publish-content.mjs): it validates, every reference resolves in the app's own symbol index (and named
// answers can be picked in The Study), and the progress engine opens the stages in order as it is mastered. Engine
// mechanics are tested on tests/fixtures.
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validatePack, validateRepo } from '../../src/lib/content/validate';
import { computeProgress, stageOverview, type AttemptInput } from '../../src/lib/progress/engine';
import { gradeAnswer } from '../../src/lib/grading/graders';
import { BOSS_ART } from '../../src/lib/boss/art';
import { enclosingSymbols } from '../../src/lib/ide/symbols';
import { bossEntry } from '../../src/lib/ide/entry';
import { LANGUAGES, hasRuntime, isListed, isNative, type ContentPack, type Language, type Question, type Repo } from '../../src/lib/types';

const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const T0 = Date.UTC(2026, 9, 1, 9);
const att = (q: Question, i: number): AttemptInput => ({ id: i + 1, questionId: q.id, score: 1, hintsUsed: 0, ts: T0 + i * 60_000 });

// [concepts, lessons, bosses, repos], questions per stage 1-3 (Stage 1: the minimum, 4 per concept), Stage 3 repos.
// A pack that is published but has no row would be checked for the generic rules only (validation, references, grading,
// stage order); counts are pinned only for rows. A track is checked when public/content/<track>/pack.json exists.
const SHAPE: Partial<Record<Language, { counts: number[]; stages: number[]; s3: string[] }>> = {
  js: { counts: [40, 40, 3, 13], stages: [144, 25, 30], s3: ['js-s3-dispatch', 'js-s3-monthly', 'js-s3-packets', 'js-s3-shift', 'js-s3-workshop'] },
  svelte: { counts: [34, 34, 3, 12], stages: [128, 31, 24], s3: ['svelte-s3-intake', 'svelte-s3-schedule', 'svelte-s3-studio', 'svelte-s3-workspace'] },
  sql: { counts: [32, 32, 3, 12], stages: [120, 25, 24], s3: ['sql-s3-enrollment', 'sql-s3-events', 'sql-s3-stock', 'sql-s3-subscriptions'] },
  c: { counts: [40, 40, 3, 13], stages: [299, 25, 30], s3: ['c-s3-arenalog', 'c-s3-argparse', 'c-s3-hashmap', 'c-s3-jsonlite', 'c-s3-minivm'] },
  cpp: { counts: [39, 39, 3, 13], stages: [273, 25, 30], s3: ['cpp-s3-exprcalc', 'cpp-s3-ini', 'cpp-s3-jsonlite', 'cpp-s3-lrucache', 'cpp-s3-smallvec'] },
  py: { counts: [44, 44, 3, 13], stages: [340, 25, 30], s3: ['py-s3-jinjalite', 'py-s3-lispy', 'py-s3-mdlite', 'py-s3-miniargs', 'py-s3-validate'] },
  // React and Rust (listed 2026-11-10). End state: both tracks have 3 bosses like the other six (Rust's are built; the React
  // row below still says 0 until the React branch with its three bosses is merged, then it becomes 3).
  react: { counts: [44, 44, 0, 10], stages: [280, 25, 30], s3: ['react-s3-kanban', 'react-s3-router', 'react-s3-search', 'react-s3-signup', 'react-s3-ui'] },
  rust: { counts: [53, 53, 3, 14], stages: [383, 25, 36], s3: ['rust-s3-calc', 'rust-s3-ledger', 'rust-s3-lru', 'rust-s3-mdlite', 'rust-s3-taskloop', 'rust-s3-workers'] },
};

const PUBLISHED = LANGUAGES.filter((l) => existsSync(`public/content/${l}/pack.json`));
/** A published track that is not listed is still being written: it may have no primer, stages or bosses yet (none today). */
const inProgress = (l: Language) => !isListed(l);

it('all eight listed tracks are published, each from its staging pack', () => {
  expect(PUBLISHED.filter(isListed)).toEqual(['js', 'svelte', 'sql', 'c', 'cpp', 'py', 'react', 'rust']);
  expect(PUBLISHED.filter(inProgress)).toEqual([]);
  expect(PUBLISHED.every((l) => existsSync(`content/${l}/pack.json`))).toBe(true);
});

describe.each(PUBLISHED)('published %s curriculum', (track) => {
  const pack = validatePack(read(`public/content/${track}/pack.json`)) as ContentPack;
  const repos = Object.fromEntries(pack.repoIds.map((id) => [id, validateRepo(read(`public/content/${track}/repos/${id}.json`), id) as Repo]));
  const shape = SHAPE[track];

  it('matches the audited staging pack (C and C++: plus the recorded predict outputs) and has the agreed shape', () => {
    const staged = read(`content/${track}/pack.json`);
    // Publishing a C, C++ or Python pack adds each predict question's recorded output (src/keys.json) as expectedOutput.
    const published = JSON.parse(JSON.stringify(read(`public/content/${track}/pack.json`)));
    if (hasRuntime(track)) for (const q of published.questions) if (q.type === 'predict_output') delete q.expectedOutput;
    expect(staged).toEqual(published);
    if (hasRuntime(track)) for (const q of pack.questions.filter((x) => x.type === 'predict_output')) expect(q.expectedOutput, q.id).toBeTypeOf('string');
    expect(pack.language).toBe(track);
    expect(pack.lessons.length).toBe(pack.concepts.length);
    if (shape) {
      expect([pack.concepts.length, pack.lessons.length, pack.issues.length, pack.repoIds.length]).toEqual(shape.counts);
      const byStage = [1, 2, 3].map((s) => pack.questions.filter((q) => q.stage === s).length);
      // Stage 1 carries 4 to 8 checks per concept (the content build enforces it); Stages 2 and 3 are exact.
      expect(byStage[0]).toBeGreaterThanOrEqual(shape.stages[0]);
      expect(byStage[0]).toBeLessThanOrEqual(2 * shape.stages[0]);
      expect(byStage.slice(1)).toEqual(shape.stages.slice(1));
    }
    for (const l of pack.lessons) expect(l.questionIds.length, l.id).toBeGreaterThanOrEqual(4);
    for (const l of pack.lessons) expect(l.questionIds.length, l.id).toBeLessThanOrEqual(8);
    // Every id names its track (the legacy reset and the track routing rely on the prefix).
    expect(pack.questions.every((q) => q.id.startsWith(`${track}-`))).toBe(true);
    expect(pack.issues.every((i) => i.id.startsWith(`${track}-`))).toBe(true);
    expect(pack.repoIds.every((r) => r.startsWith(`${track}-`))).toBe(true);
  });

  it.skipIf(inProgress(track))('has a primer (reading pages, then unscored self-checks, then a recap) and, for Svelte, JavaScript chapters to do first', () => {
    // C and C++ may lack a primer (Chapter 0 carries the beginner); Python has one like js, svelte and sql.
    if (!pack.primer) return void expect(isNative(track), 'only a native pack may lack a primer').toBe(true);
    if (track === 'py') expect(pack.primer.id).toBe('py-primer');
    const pr = pack.primer;
    expect(pr.id).toBe(`${track}-primer`);
    const kinds = pr.steps.map((s) => s.kind);
    expect(kinds.at(-1)).toBe('recap');
    expect(kinds.filter((k) => k === 'explain').length).toBeGreaterThanOrEqual(3);
    expect(kinds.filter((k) => k === 'selfcheck').length).toBeGreaterThanOrEqual(3);
    expect(kinds.lastIndexOf('explain')).toBeLessThan(kinds.indexOf('selfcheck'));
    const needs = (pack.chapters ?? []).map((h) => h.needs);
    if (track === 'svelte') expect(needs.every((x) => x?.language === 'js')).toBe(true);
    else if (track === 'react') expect(needs.every((x) => x?.language === 'js')).toBe(true);
    else if (track === 'cpp') expect(needs.every((x) => x === undefined || x.language === 'c') && needs.some((x) => x?.language === 'c')).toBe(true);
    else expect(needs.every((x) => x === undefined)).toBe(true);
  });

  it('no file lists the same symbol twice (the Outline keys symbols by name and line)', () => {
    for (const r of Object.values(repos))
      for (const [file, f] of Object.entries(r.symbolIndex.files)) {
        const keys = f.symbols.map((s) => `${s.name}${s.range[0]}`);
        expect(new Set(keys).size, `${r.id} ${file}`).toBe(keys.length);
      }
  });

  it('a boss fight opens on a source file (the Inkling driver where there is one), never on its licence, readme or manifest', () => {
    for (const i of pack.issues) {
      const r = repos[i.repoId];
      const entry = bossEntry(Object.keys(r.files), r.build)!;
      expect(entry, i.id).toBeTruthy();
      expect(entry in r.files, i.id).toBe(true);
      expect(entry, i.id).not.toMatch(/(^|\/)(LICEN[CS]E|COPYING|README|CHANGELOG|Cargo\.toml|package\.json)[^/]*$/i);
      if (['c', 'cpp', 'py', 'rust'].includes(track)) expect(entry, i.id).toMatch(/(^|\/)driver\.(c|cpp|py|rs)$/);
    }
  });

  it('named answers, trace steps and boss gold steps can be picked in The Study (innermost symbol at some line)', () => {
    const pickable = (repo: string, file: string, name: string) => {
      const lines = repos[repo].files[file].split('\n').length;
      return Array.from({ length: lines }, (_, i) => enclosingSymbols(repos[repo], file, i + 1).at(-1)?.name).includes(name);
    };
    for (const q of pack.questions.filter((x) => x.codeRef)) {
      const k = q.answerKey as never as { file: string; name?: string; steps?: { file: string; name?: string }[] };
      if (q.type === 'click_function') expect(pickable(q.codeRef!.repoId, k.file, k.name!), q.id).toBe(true);
      if (q.type === 'ordered_trace') for (const st of k.steps!) if (st.name) expect(pickable(q.codeRef!.repoId, st.file, st.name), `${q.id} ${st.name}`).toBe(true);
    }
    for (const i of pack.issues) for (const g of [...i.goldFunctions, ...i.goldTrace.filter((x) => x.name)]) expect(pickable(i.repoId, g.file, g.name!), `${i.id} ${g.name}`).toBe(true);
  });

  it('console metadata: SQL repos carry their setup files; bundled packages have a vendor module map', () => {
    for (const r of Object.values(repos)) {
      if (track === 'sql' && !r.id.includes('-boss-')) expect(r.setup?.length, r.id).toBeGreaterThan(0);
      // C and C++: every repo says how the console builds it (entries are source files of the repo); other tracks have no build.
      if (isNative(track)) {
        expect(r.build?.entries.length, `${r.id} build`).toBeGreaterThan(0);
        for (const e of r.build!.entries) expect(r.files[e], `${r.id} ${e}`).toBeTypeOf('string');
        expect(r.run, r.id).toBeUndefined();
      } else if (track === 'py') {
        // Python: every repo says what the console runs (entry is a .py file of the repo); no `build`.
        expect(r.run?.entry, `${r.id} run`).toMatch(/\.py$/);
        expect(r.files[r.run!.entry], `${r.id} ${r.run!.entry}`).toBeTypeOf('string');
        expect(r.build, r.id).toBeUndefined();
      } else {
        expect(r.build, r.id).toBeUndefined();
        expect(r.run, r.id).toBeUndefined();
      }
      for (const f of r.setup ?? []) expect(r.files[f], `${r.id} ${f}`).toBeTypeOf('string');
      if (r.packages) {
        const modules = read(`public/content/${track}/vendor/${r.id}.json`).modules as Record<string, string>;
        for (const p of r.packages) expect(modules[p], `${r.id} ${p}`).toBeTypeOf('string');
        // Every bare import inside the bundle names another module of the map (or the Svelte runtime).
        for (const code of Object.values(modules))
          for (const m of code.matchAll(/(?:from|import)\s*\(?\s*["']([^"'./][^"']*)["']/g)) expect(m[1] in modules || /^svelte($|\/)/.test(m[1]), m[1]).toBe(true);
      }
      for (const f of Object.keys(r.transpiled ?? {})) expect(f.endsWith('.ts') && r.files[f] !== undefined, f).toBe(true);
    }
  });

  it('every locate, trace and boss reference resolves in the app’s symbol index', () => {
    const sym = (repo: string, file: string, name: string) => repos[repo].symbolIndex.files[file]?.symbols.some((s) => s.name === name);
    for (const q of pack.questions.filter((x) => x.codeRef)) {
      const repo = q.codeRef!.repoId;
      expect(repos[repo].files[q.codeRef!.file], q.id).toBeTypeOf('string');
      const k = q.answerKey as never as { file: string; name?: string; steps?: { file: string; name?: string }[] };
      if (q.type === 'click_function') expect(sym(repo, k.file, k.name!), q.id).toBe(true);
      if (q.type === 'ordered_trace') for (const s of k.steps!) expect(!s.name || sym(repo, s.file, s.name), `${q.id} ${s.name}`).toBe(true);
    }
    for (const i of pack.issues) {
      for (const g of [...i.goldFunctions, ...i.goldTrace.filter((s) => s.name)]) expect(sym(i.repoId, g.file, g.name!), `${i.id} ${g.name}`).toBe(true);
      expect(BOSS_ART[i.art!], `${i.id} art`).toBeDefined();
    }
  });

  it('each deterministic key grades its own answer as correct', () => {
    for (const q of pack.questions) {
      const k = q.answerKey as never as Record<string, unknown>;
      const answer = (
        {
          mcq: () => k.correct,
          multi_select: () => k.correct,
          short_answer: () => (k.accept as string[])[0],
          fill_blank: () => (k.blanks as string[][]).map((b) => b[0]),
          spot_error: () => (k.lines as number[])[0],
          click_line: () => ({ file: k.file, line: (k.range as number[])[0] }),
          click_function: () => ({ file: k.file, name: k.name }),
          ordered_trace: () => k.steps,
        } as Record<string, () => unknown>
      )[q.type];
      if (!answer) continue; // predict_output (graded against the real run) and free_text (rubric)
      const g = gradeAnswer(q as never, answer() as never, { repo: q.codeRef ? repos[q.codeRef.repoId] : undefined });
      expect(g.score, q.id).toBe(1);
    }
  });

  it.skipIf(inProgress(track))('opens the stages in order as each one is mastered, and the bosses after Stage 3', () => {
    const atts: AttemptInput[] = [];
    const upTo = (stage: number) => pack.questions.filter((q) => q.stage <= stage && q.type !== 'free_text').forEach((q) => atts.push(att(q, atts.length)));
    const unlocked = () => computeProgress(pack, atts, [], T0 + 86_400_000).stages.map((s) => s.unlocked);
    expect(unlocked()).toEqual([true, false, false, false]);
    upTo(1);
    expect(unlocked()).toEqual([true, true, false, false]);
    upTo(2);
    expect(unlocked()).toEqual([true, true, true, false]);
    upTo(3);
    expect(unlocked()).toEqual([true, true, true, true]);
    const s = computeProgress(pack, atts, [], T0 + 86_400_000);
    expect(s.xp.total).toBeGreaterThan(0);
    expect(Object.values(s.concepts).every((c) => c.mastered)).toBe(true);
  });

  it('stage overviews list the lessons, the per-repo exercises and the bosses’ stage', () => {
    const s = computeProgress(pack, [], [], T0);
    expect(stageOverview(pack, s, 1).lessons).toHaveLength(pack.lessons.length);
    expect(stageOverview(pack, s, 2).exercises.every((e) => e.questions.length >= 5)).toBe(true);
    expect(stageOverview(pack, s, 2).view).toBe('readonly');
    if (!shape) return;
    expect(stageOverview(pack, s, 1).lessons).toHaveLength(shape.counts[1]);
    expect(stageOverview(pack, s, 2).exercises).toHaveLength(5);
    expect(stageOverview(pack, s, 3).exercises.map((e) => [e.repoId, e.questions.length])).toEqual(shape.s3.map((r) => [r, 6]));
  });
});
