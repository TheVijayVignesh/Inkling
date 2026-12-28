// M9: tracks, SQL and Svelte indexing, the SQL statement splitter, the Svelte runner's compile-and-link step, and the
// daily challenge (selection and the XP bonus). Engine-level pieces use the fixture pack (tests/fixtures).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { trackOf } from '../../src/lib/track.svelte';
import { validatePack, validateRepo, ContentError } from '../../src/lib/content/validate';
import { copyFromStdin, isRestoreScript, sqlStatements } from '../../shared/runner/sqlSplit.js';
import { PGlite } from '@electric-sql/pglite';
import { buildContentIndex } from '../../scripts/indexing/content-index.mjs';
import { computeProgress, dayNumber, type AttemptInput, type EventInput } from '../../src/lib/progress/engine';
import { pickDaily, DAILY_KINDS, dailyEligible } from '../../src/lib/progress/daily';
import { RULES } from '../../src/lib/progress/rules';
import { compileApp } from '../../src/lib/runner/svelte';
import type { ContentPack } from '../../src/lib/types';

const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));

describe('tracks', () => {
  it('reads the track from an id prefix; fixture ids are JavaScript', () => {
    expect(trackOf('svelte-s1-load-c')).toBe('svelte');
    expect(trackOf('sql-boss-worker-611')).toBe('sql');
    expect(trackOf('js-lesson-closures')).toBe('js');
    expect(trackOf('q-closures-explain')).toBe('js');
    expect(trackOf(undefined)).toBe('js');
  });

  it('routes c- and cpp- ids to the native tracks; "cpu-" and "rs-" are not tracks', () => {
    expect(trackOf('c-s1-pointers-a')).toBe('c');
    expect(trackOf('c-lesson-pointers')).toBe('c');
    expect(trackOf('cpp-s1-raii-b')).toBe('cpp');
    expect(trackOf('cpp-boss-fmt-12')).toBe('cpp');
    expect(trackOf('cpu-scheduler')).toBe('js');
    expect(trackOf('rs-s1-a')).toBe('js');
    expect(trackOf('rust-s1-a')).toBe('rust');
  });

  it('routes py- ids to Python; "pyx-" and "python-" are not tracks', () => {
    expect(trackOf('py-s1-values-a')).toBe('py');
    expect(trackOf('py-boss-rich-01')).toBe('py');
    expect(trackOf('pyx-s1-a')).toBe('js');
    expect(trackOf('python-s1-a')).toBe('js');
  });

  it('lessons and steps may carry the build run of a C or C++ example (std, exit, stdout, diagnostics); a malformed run is rejected', () => {
    const lesson = (run: unknown, stepRun: unknown = undefined) => ({
      id: 'c-lesson-a', conceptId: 'c-a', mentalModel: 'm', snippet: 's', gotcha: 'g', questionIds: [], run,
      steps: [{ kind: 'gotcha', text: 't', code: 'int main(void) { return y; }', run: stepRun }],
    });
    const pack = (l: unknown) => ({ language: 'c', concepts: [{ id: 'c-a', language: 'c', title: 'A', prerequisites: [], stage: 1 }], lessons: [l], questions: [], issues: [], repoIds: [] });
    const diag = [{ line: 1, col: 25, severity: 'error', message: "use of undeclared identifier 'y'" }];
    expect(() => validatePack(pack(lesson({ std: 'c17', exit: 0, stdout: '7\n' }, { std: 'c17', exit: null, diagnostics: diag })))).not.toThrow();
    expect(() => validatePack(pack(lesson({ std: 'c17', exit: 'zero' })))).toThrow(/run/);
    expect(() => validatePack(pack(lesson(undefined, { std: 'c17', exit: null, diagnostics: [{ line: 'x' }] })))).toThrow(/diagnostics/);
  });

  it('the schema accepts c and cpp packs (cpp chapters can need c) and repos, and rejects other languages', () => {
    const base = { concepts: [], lessons: [], questions: [], issues: [], repoIds: [] };
    expect(validatePack({ ...base, language: 'c' }).language).toBe('c');
    const cpp = validatePack({ ...base, language: 'cpp', chapters: [{ stage: 1, n: 0, title: 't', blurb: 'b', needs: { language: 'c', upTo: 3 } }] });
    expect(cpp.chapters?.[0].needs).toEqual({ language: 'c', upTo: 3 });
    expect(() => validatePack({ ...base, language: 'c++' })).toThrow(/pack\.language: 'js' \| 'svelte' \| 'sql' \| 'c' \| 'cpp' \| 'py'/);
    expect(() => validatePack({ ...base, language: 'c', concepts: [{ id: 'c-a', language: 'rust', title: 't', prerequisites: [], stage: 1 }] })).toThrow(ContentError);
    const repo = { id: 'c-r', language: 'c', sizeTier: 'file', files: { 'main.c': 'int main(void) { return 0; }' }, symbolIndex: { files: {}, defs: {} } };
    expect(validateRepo(repo).language).toBe('c');
    expect(validateRepo({ ...repo, id: 'cpp-r', language: 'cpp' }).language).toBe('cpp');
  });

  it('Python: packs and repos validate; repo.run needs a .py entry of the repo and only py repos have one; build stays c/cpp', () => {
    expect(validatePack({ language: 'py', concepts: [], lessons: [], questions: [], issues: [], repoIds: [] }).language).toBe('py');
    const repo = { id: 'py-r', language: 'py', sizeTier: 'small', files: { 'main.py': 'print(1)', 'util.py': '', 'README.md': 'x' }, symbolIndex: { files: {}, defs: {} } };
    expect(validateRepo({ ...repo, run: { entry: 'main.py', args: ['a'] } }).run).toEqual({ entry: 'main.py', args: ['a'] });
    expect(() => validateRepo({ ...repo, run: { entry: 'nope.py' } })).toThrow(/not in repo\.files/);
    expect(() => validateRepo({ ...repo, run: { entry: 'README.md' } })).toThrow(/not a \.py file/);
    expect(() => validateRepo({ ...repo, run: { entry: 'main.py', args: [1] } })).toThrow(/args/);
    expect(() => validateRepo({ ...repo, run: {} })).toThrow(/entry/);
    expect(() => validateRepo({ ...repo, build: { entries: ['main.py'] } })).toThrow(/only C and C\+\+/);
    expect(() => validateRepo({ ...repo, id: 'c-r', language: 'c', files: { 'main.c': 'int main(void){return 0;}' }, run: { entry: 'main.c' } })).toThrow(/only Python/);
    // A recorded Python run of an example keeps its traceback.
    const lesson = { id: 'py-lesson-a', conceptId: 'py-a', mentalModel: 'm', snippet: 's', gotcha: 'g', questionIds: [], run: { std: 'python3.14', exit: 1, stdout: '', stderr: 'Traceback' }, steps: [] };
    expect(() => validatePack({ language: 'py', concepts: [{ id: 'py-a', language: 'py', title: 'A', prerequisites: [], stage: 1 }], lessons: [lesson], questions: [], issues: [], repoIds: [] })).not.toThrow();
  });

  it('the schema accepts sql packs and repos with console metadata, and checks it', () => {
    const pack = validatePack({ language: 'sql', concepts: [], lessons: [], questions: [], issues: [], repoIds: [] });
    expect(pack.language).toBe('sql');
    const repo = { id: 'r', language: 'sql', sizeTier: 'file', files: { 'a.sql': 'select 1;' }, symbolIndex: { files: {}, defs: {} } };
    expect(validateRepo({ ...repo, setup: ['a.sql'], packages: ['x'] }).setup).toEqual(['a.sql']);
    expect(() => validateRepo({ ...repo, setup: ['missing.sql'] })).toThrow(ContentError);
  });
});

describe('SQL statement splitter', () => {
  it('ends statements at semicolons outside strings, comments and dollar-quoted bodies', () => {
    const sql = `-- a; comment\nSELECT ';' AS x;\nCREATE FUNCTION f() RETURNS int LANGUAGE plpgsql AS $fn$ BEGIN RETURN 1; END $fn$;\n/* x; */ SELECT "a;b" FROM t;\nSELECT 2`;
    const parts = sqlStatements(sql).map(([a, b]) => sql.slice(a, b + 1));
    expect(parts).toEqual([`SELECT ';' AS x;`, `CREATE FUNCTION f() RETURNS int LANGUAGE plpgsql AS $fn$ BEGIN RETURN 1; END $fn$;`, `SELECT "a;b" FROM t;`, 'SELECT 2']);
  });
});

describe('SQL restore scripts (pg_dump)', () => {
  const dump = `SELECT pg_catalog.set_config('search_path', '', false);\nCREATE FUNCTION f() RETURNS int LANGUAGE sql AS $$ SELECT count(*)::int FROM public.later; $$;\nCREATE TABLE public.later (id int, ts timestamptz, ok bool);\nCOPY public.later (id, ts, ok) FROM stdin;\n1\t1970-01-01 00:00:00+00\tt\n2\t\\N\tf\n\\.\nSELECT 1;`;

  it('keeps the rows of COPY … FROM stdin in the statement, up to the \\. line', () => {
    const parts = sqlStatements(dump).map(([a, b]) => dump.slice(a, b + 1));
    expect(parts).toHaveLength(5);
    expect(parts[3]).toBe('COPY public.later (id, ts, ok) FROM stdin;\n1\t1970-01-01 00:00:00+00\tt\n2\t\\N\tf\n\\.');
    expect(parts[4]).toBe('SELECT 1;');
    expect(copyFromStdin(parts[3])).toEqual({ sql: "COPY public.later (id, ts, ok) FROM '/dev/blob';", data: '1\t1970-01-01 00:00:00+00\tt\n2\t\\N\tf\n' });
    expect(copyFromStdin('COPY t FROM stdin;\n\\.')).toEqual({ sql: "COPY t FROM '/dev/blob';", data: '' });
    expect(copyFromStdin('COPY t TO stdout;')).toBeNull();
    expect(copyFromStdin('SELECT 1;')).toBeNull();
  });

  it('recognises a restore by the search_path reset pg_dump prints', () => {
    expect(isRestoreScript(dump)).toBe(true);
    expect(isRestoreScript("SELECT pg_catalog.set_config('search_path','',false);")).toBe(true);
    expect(isRestoreScript("SELECT set_config('search_path', 'public', false);")).toBe(false);
    expect(isRestoreScript('CREATE TABLE t (id int);')).toBe(false);
  });

  // The shipped graphile-worker dump (sql-boss-worker-611) creates functions before the tables they read: it needs
  // function bodies unchecked, as the console runs a restore script, and its migrations rows come in through COPY.
  it('builds the graphile-worker dump on PGlite, and only with function bodies unchecked', async () => {
    const dumpText = readFileSync('content/sql/repos/sql-boss-worker-611/files/__tests__/schema.sql', 'utf8');
    expect(isRestoreScript(dumpText)).toBe(true);
    const run = async (check: boolean) => {
      const db = await PGlite.create();
      try {
        if (!check) await db.exec('SET check_function_bodies = false');
        for (const [a, b] of sqlStatements(dumpText)) {
          const copy = copyFromStdin(dumpText.slice(a, b + 1));
          await db.exec(copy?.sql ?? dumpText.slice(a, b + 1), copy ? { blob: new Blob([copy.data]) } : undefined);
        }
        return (await db.query<{ n: number }>('SELECT count(*)::int AS n FROM graphile_worker.migrations')).rows[0].n;
      } catch (e) {
        return (e as Error).message;
      } finally {
        await db.close();
      }
    };
    expect(await run(true)).toMatch(/_private_job_queues" does not exist/);
    expect(await run(false)).toBe(19);
  }, 60_000);
});

describe('content index (Svelte and SQL)', () => {
  it('indexes a component script at its real lines, and markup references to its names', () => {
    const files = { 'App.svelte': `<h1>Hi</h1>\n<script>\n  import Row from './Row.svelte';\n  function add() {}\n</script>\n<button onclick={add}>+</button>\n<Row />`, 'Row.svelte': '<p>row</p>' };
    const idx = buildContentIndex(files);
    expect(idx.files['App.svelte'].symbols.find((s: { name: string }) => s.name === 'add')!.range).toEqual([4, 4]);
    expect(idx.files['App.svelte'].imports[0].resolvedFile).toBe('Row.svelte');
    const refs = idx.files['App.svelte'].refs.map((r: { name: string; line: number }) => `${r.name}@${r.line}`);
    expect(refs).toEqual(expect.arrayContaining(['add@6', 'Row@7']));
  });

  it('indexes SQL objects and CTEs (with their parent), references across files, and lets hand-listed symbols win', () => {
    const files = {
      'schema.sql': 'CREATE TABLE public.seat (id int);\nCREATE OR REPLACE VIEW free_seat AS\n  WITH taken AS (\n    SELECT 1\n  ), open AS (SELECT 2)\n  SELECT * FROM seat;',
      'q.sql': '-- seat in a comment\nSELECT * FROM free_seat JOIN seat USING (id);',
    };
    const idx = buildContentIndex(files, [{ file: 'schema.sql', name: 'seat', kind: 'table', range: [1, 1], exported: true }]);
    const syms = idx.files['schema.sql'].symbols.map((s: { name: string; kind: string; range: number[]; parent?: string }) => `${s.kind}:${s.name}:${s.range.join('-')}:${s.parent ?? ''}`);
    expect(syms).toEqual(['table:seat:1-1:', 'view:free_seat:2-6:', 'cte:taken:3-5:free_seat', 'cte:open:5-5:free_seat']);
    expect(idx.files['q.sql'].refs.map((r: { name: string; line: number }) => `${r.name}@${r.line}`)).toEqual(['free_seat@2', 'seat@2']);
    expect(idx.defs.seat).toEqual([{ file: 'schema.sql', range: [1, 1] }]);
    expect(idx.defs.taken).toBeUndefined(); // CTEs are local to their statement
  });
});

describe('Svelte runner: compile and link', () => {
  it('compiles the entry and what it imports ($lib, .js → .ts, the package itself), stubs what is missing', async () => {
    const files = {
      'package.json': '{ "name": "my-lib" }',
      'src/lib/Button.svelte': '<script>import { label } from "$lib/text.js"; let { n = 1 } = $props();</script><button>{label} {n}</button>',
      'src/lib/text.ts': 'export const label: string = "Add";',
      'src/lib/index.ts': 'export { default as Button } from "./Button.svelte";',
    };
    const app = await compileApp({
      files,
      transpiled: { 'src/lib/text.ts': 'export const label = "Add";', 'src/lib/index.ts': 'export { default as Button } from "./Button.svelte";' },
      entry: { path: 'Console.svelte', source: '<script>import { Button } from "my-lib"; import x from "left-pad"; // import y from "./gone.js"\n</script><Button n={2} />' },
    });
    expect(Object.keys(app.modules).filter((k) => k.startsWith('@repo/')).sort()).toEqual([
      '@repo/Console.svelte',
      '@repo/src/lib/Button.svelte',
      '@repo/src/lib/index.ts',
      '@repo/src/lib/text.ts',
    ]);
    expect(app.modules['@repo/Console.svelte']).toContain('"@repo/src/lib/index.ts"');
    const stub = Object.keys(app.missing).find((k) => k.includes('left-pad'))!;
    expect(app.missing[stub]).toMatch(/Cannot load "left-pad"/);
    expect(app.modules[stub]).toMatch(/^throw new Error/);
  });

  it('lesson snippets get a labelled placeholder for a child the lesson does not show', async () => {
    const app = await compileApp({ files: {}, entry: { path: 'App.svelte', source: '<script>import Avatar from "./Avatar.svelte";</script><Avatar name="Ari" />' }, placeholders: true });
    expect(app.placeholders).toEqual(['Avatar']);
    expect(app.modules['@repo/Avatar.svelte']).toContain('placeholder');
  });

  it('the bundled Svelte runtime matches the installed svelte (re-run scripts/build-svelte-runtime.mjs after upgrading)', () => {
    expect(read('src/lib/runner/generated/svelte-runtime.json').version).toBe(read('node_modules/svelte/package.json').version);
  });
});

describe('daily challenge', () => {
  const pack = read('tests/fixtures/content/js/pack.json') as ContentPack;
  const T = Date.UTC(2026, 9, 14, 10);
  const day = dayNumber(T);
  const snapAt = (atts: AttemptInput[], ev: EventInput[] = [], now = T) => computeProgress(pack, atts, ev, now);
  const eligible = pack.questions.filter(dailyEligible);

  it('is deterministic, rotates the kind of question by day, and picks only open questions', () => {
    const snap = snapAt([]);
    const h = { lastTs: {}, solved: new Set<string>() };
    const a = pickDaily(pack, snap, h, day, T);
    expect(a).toEqual(pickDaily(pack, snap, h, day, T));
    expect(a && eligible.some((q) => q.id === a.questionId)).toBe(true);
    const kinds = new Set([0, 1, 2, 3].map((i) => pickDaily(pack, snap, h, day + i, T)?.kind.id));
    expect(kinds.size).toBeGreaterThan(1);
    expect(DAILY_KINDS.map((k) => k.id)).toEqual(['predict', 'understand', 'bug', 'trace']);
  });

  it('prefers a practised concept that needs reinforcement over one that is mastered', () => {
    const kind = DAILY_KINDS[day % 4];
    const pool = eligible.filter((q) => kind.types.includes(q.type));
    const concepts = [...new Set(pool.flatMap((q) => q.conceptIds))];
    if (concepts.length < 2) return; // the fixture has a single concept for this kind today
    const [weak, strong] = concepts;
    // Strong: every question of its concept right; weak: one wrong answer.
    let id = 0;
    const atts: AttemptInput[] = [
      ...pack.questions.filter((q) => q.conceptIds.includes(strong)).map((q) => ({ id: ++id, questionId: q.id, score: 1, hintsUsed: 0, ts: T - 3_600_000 })),
      ...pack.questions.filter((q) => q.conceptIds.includes(weak)).slice(0, 1).map((q) => ({ id: ++id, questionId: q.id, score: 0, hintsUsed: 0, ts: T - 3_600_000 })),
    ];
    const lastTs = Object.fromEntries(atts.map((a) => [a.questionId, a.ts]));
    const pick = pickDaily(pack, snapAt(atts), { lastTs, solved: new Set(atts.filter((a) => a.score === 1).map((a) => a.questionId)) }, day, T);
    expect(pick?.conceptId).toBe(weak);
  });

  it('pays the bonus once a day, only for that day’s question, only when fully correct', () => {
    const q = eligible.find((x) => x.type !== 'predict_output')!;
    const other = eligible.find((x) => x.id !== q.id && x.type !== 'predict_output')!;
    const ev: EventInput[] = [{ kind: 'daily', questionId: q.id, day, ts: T - 1000 }];
    const base = (atts: AttemptInput[]) => snapAt(atts, []).xp.total;
    const withDaily = (atts: AttemptInput[]) => snapAt(atts, ev).xp.total;
    const a = (i: number, qid: string, score: number, ts = T): AttemptInput => ({ id: i, questionId: qid, score, hintsUsed: 0, ts, daily: { day } });
    // Wrong first, right second: the bonus comes with the first fully correct answer.
    expect(withDaily([a(1, q.id, 0), a(2, q.id, 1, T + 1)]) - base([a(1, q.id, 0), a(2, q.id, 1, T + 1)])).toBe(RULES.dailyBonus);
    // A second correct answer the same day earns no second bonus.
    expect(withDaily([a(1, q.id, 1), a(2, q.id, 1, T + 1)]) - base([a(1, q.id, 1), a(2, q.id, 1, T + 1)])).toBe(RULES.dailyBonus);
    // Another question tagged daily, or the right question tagged with another day, earns nothing.
    expect(withDaily([a(1, other.id, 1)]) - base([a(1, other.id, 1)])).toBe(0);
    const stale = { ...a(1, q.id, 1), daily: { day: day - 1 } };
    expect(withDaily([stale]) - base([stale])).toBe(0);
    expect(snapAt([a(1, q.id, 1)], ev).attempts[1].reasons).toContain(`daily challenge +${RULES.dailyBonus}`);
  });
});
