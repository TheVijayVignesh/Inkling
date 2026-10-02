#!/usr/bin/env node
// Builds Stage 2 and Stage 3 of a track from hand-written sources and verifies every key by execution.
//
//   node content/tools/build-stages.mjs <js|svelte|sql> [--only <repoId>] [--dry-run]
//
// Sources: content/<track>/src/stage<N>/<name>.mjs, each `export default { id, stage, sizeTier, symbols?, setup?,
// summaryRubric?, questions: [...] }`; the repo's files live in content/<track>/repos/<id>/files/. For each stage that
// has sources, the build replaces all of that stage's questions in pack.json, swaps the stage's repo ids, and writes
// each repo's repo.json (`symbols`: generated for .js files with the app's indexing rules, hand-listed for .svelte and
// .sql, checked against the file). Question fields: { key, type, concepts, prompt, file, range?, choices?, answerKey,
// hints, difficulty, task?, rubric?, graderContext?, verify }. Verification per type:
//   predict_output   the fenced driver runs against the repo (js) and must print verify.output
//   mcq / multi_select / short_answer   verify.checks: specs run against the repo files (see verify.mjs; sql: `run:
//                    '<file>'` runs a repo file as the query, the repo's `setup` files run first)
//   click_line / click_function   verify.fix { file?, line, text } + verify.check: the check fails on the original
//                    repo and passes with that one line replaced (symptom-driven locate); the line must lie in the
//                    answer's range or function. A non-bug locate: verify.mutation { file?, line, text } + verify.check:
//                    the check passes on the original and fails once the answer line is changed.
//   ordered_trace    js: verify.driver runs with the step functions instrumented; the steps must appear in that order
//                    among the real calls. svelte: verify.trace { entry, actions, probes: [{ file, from, to }] }: the
//                    probes log "@@trace <file>"; the step files must first run in the answer's order. sql: verify.flow
//                    { sql, output } runs the data path; each named step must exist (catalog object or CTE).
//   free_text        rubric of 3–6 points (weights 1–3); verify.evidence { <rubric id>: '<file>:<lines> why' } for each.
// Every source also needs `briefing: { about, files: [{ path, role }], lessons: [conceptId], lookFor: [string] }`,
// shown before the repo's first exercise; checked by briefing.mjs and written to pack.briefings[id].
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { check, codeOf, replaceLine } from './verify.mjs';
import { instrument, isSubsequence, jsSymbols, splitTrace } from './jsindex.mjs';
import { stopCluster } from './sqlrun.mjs';
import { briefingProblems } from './briefing.mjs';
import { TOOLED_TRACKS, usageTracks } from './tracks.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const track = args[0];
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const dryRun = args.includes('--dry-run') || only !== null;
if (!TOOLED_TRACKS.includes(track)) {
  console.error(`usage: build-stages.mjs <${usageTracks()}> [--only <repoId>] [--dry-run]`);
  process.exit(2);
}

const TYPES = ['mcq', 'multi_select', 'short_answer', 'predict_output', 'click_line', 'click_function', 'ordered_trace', 'free_text'];
const NAV = ['click_line', 'click_function', 'ordered_trace'];
const TASKS = { 2: ['explain-file', 'explain-function'], 3: ['codebase-summary', 'data-flow', 'explain-file'] };
const packPath = join(root, track, 'pack.json');
const pack = JSON.parse(readFileSync(packPath, 'utf8'));
const conceptIds = new Set(pack.concepts.map((c) => c.id));
const lessonConcepts = new Set(pack.lessons.map((l) => l.conceptId));
const problems = [];
const warnings = [];
const report = [];
const reasoning = [];
const problem = (at, msg) => problems.push(`${at}: ${msg}`);

function walk(dir) {
  return readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));
}
const filesOf = (id) => {
  const dir = join(root, track, 'repos', id, 'files');
  if (!existsSync(dir)) return null;
  return Object.fromEntries(walk(dir).sort().map((p) => [relative(dir, p).split('\\').join('/'), readFileSync(p, 'utf8')]));
};
const lines = (text) => text.replace(/\n$/, '').split('\n');
const stripCode = (s) => s.replace(/```[\s\S]*?```/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

// ---- load sources ----
const sources = [];
for (const stage of [2, 3]) {
  const dir = join(root, track, 'src', `stage${stage}`);
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.mjs')).sort()) {
    const mod = await import(pathToFileURL(join(dir, f)).href + `?t=${Date.now()}`);
    const src = mod.default;
    if (src.stage !== stage) problem(f, `stage must be ${stage} (it lives in src/stage${stage})`);
    if (!only || src.id === only) sources.push(src);
  }
}
if (only && !sources.length) (console.error(`no source with id ${only}`), process.exit(2));

// ---- per repo ----
const built = { 2: [], 3: [] };
const repoJson = [];
for (const src of sources) {
  const at0 = src.id;
  if (!new RegExp(`^${track}-s${src.stage}-[a-z0-9-]+$`).test(src.id ?? '')) problem(at0, `id must look like ${track}-s${src.stage}-<name>`);
  if (!['file', 'small', 'medium'].includes(src.sizeTier)) problem(at0, 'sizeTier file | small | medium');
  const files = filesOf(src.id);
  if (!files) {
    problem(at0, `no files in content/${track}/repos/${src.id}/files/`);
    continue;
  }
  for (const p of briefingProblems(src.briefing, files, lessonConcepts)) problem(at0, p);
  // Symbols: generated for JS files, hand-listed (and checked) for the rest.
  const symbols = [];
  for (const [f, text] of Object.entries(files)) if (f.endsWith('.js')) symbols.push(...jsSymbols(f, text));
  for (const s of src.symbols ?? []) {
    const text = files[s.file];
    if (s.file.endsWith('.js')) problem(at0, `symbol ${s.name}: .js symbols are generated, don't list them`);
    else if (!text) problem(at0, `symbol ${s.name}: no file ${s.file}`);
    else if (!(s.range?.[0] >= 1 && s.range[0] <= s.range[1] && s.range[1] <= lines(text).length)) problem(at0, `symbol ${s.name}: bad range`);
    else if (!lines(text)[s.range[0] - 1].includes(s.name.replace(/^<|>$/g, ''))) problem(at0, `symbol ${s.name}: line ${s.range[0]} of ${s.file} doesn't contain the name`);
    symbols.push(s);
  }
  const hasSym = (file, name) => symbols.find((s) => s.file === file && s.name === name);
  const setup = (src.setup ?? []).map((f) => files[f] ?? (problem(at0, `setup file ${f} missing`), '')).join('\n');

  /** A check spec against (possibly patched) repo files. */
  const specFor = (spec, repoFiles) => {
    if (track === 'js') return { files: repoFiles, ...spec };
    if (track === 'sql') {
      const setupText = (src.setup ?? []).map((f) => repoFiles[f] ?? '').join('\n');
      return { ...spec, setup: [setupText, spec.setup ?? ''].join('\n'), sql: spec.sql ?? repoFiles[spec.run] };
    }
    return { ...spec, files: { ...repoFiles, ...(spec.files ?? {}) } };
  };

  const prompts = new Set();
  for (const q of src.questions ?? []) {
    const id = `${src.id}-${q.key}`;
    const at = id;
    const v = q.verify ?? {};
    if (!/^q\d+$/.test(q.key ?? '')) problem(at, 'key must be q1, q2, …');
    if (!TYPES.includes(q.type)) problem(at, `type ${q.type} not allowed in Stages 2–3`);
    if (q.type === 'predict_output' && track !== 'js') problem(at, 'predict_output needs a runner (js only)');
    if (!Array.isArray(q.concepts) || !q.concepts.length || q.concepts.some((c) => !conceptIds.has(c))) problem(at, `concepts must be known concept ids`);
    if (!files[q.file]) problem(at, `file ${q.file} not in the repo`);
    if (q.range && !(q.range[0] >= 1 && q.range[1] <= lines(files[q.file] ?? '').length)) problem(at, 'range outside the file');
    if (!Number.isInteger(q.difficulty) || q.difficulty < 1 || q.difficulty > 5) problem(at, 'difficulty 1–5');
    if (!Array.isArray(q.hints) || q.hints.length > 3) problem(at, 'hints: [] or up to 3');
    const fenced = codeOf(q.prompt ?? '');
    if (fenced !== undefined && q.type !== 'predict_output') problem(at, 'no code in prompts: everything is about the repo files (only predict drivers are fenced)');
    const ps = stripCode(q.prompt ?? '');
    if (prompts.has(ps)) problem(at, 'prompt repeats another question of this repo');
    prompts.add(ps);
    const k = q.answerKey;
    // Locate prompts never name the answer (function names; the answer's file only in an explicit in-file variant).
    if (NAV.includes(q.type)) {
      const names = q.type === 'click_function' ? [k?.name] : q.type === 'ordered_trace' ? (k?.steps ?? []).map((s) => s.name) : symbols.filter((s) => s.file === k?.file && s.kind !== 'variable' && s.range[0] <= k.range[0] && k.range[1] <= s.range[1]).map((s) => s.name);
      for (const n of names.filter(Boolean)) if (new RegExp(`\\b${n.replace(/[^\w$]/g, '')}\\b`, 'i').test(ps)) problem(at, `locate prompt names the answer ${n}`);
      const ansFiles = q.type === 'ordered_trace' ? [] : [k?.file];
      for (const f of ansFiles) if (f && q.file === f && !ps.includes(f.split('/').pop().toLowerCase())) problem(at, "codeRef.file is the answer's file: point it at a context file, or name the file in the prompt");
    }
    if (q.type === 'click_function' && k && !hasSym(k.file, k.name)) problem(at, `click_function target ${k.file}:${k.name} is not an indexed symbol`);
    if (q.type === 'ordered_trace') for (const s of k?.steps ?? []) if (!files[s.file] || (s.name && !hasSym(s.file, s.name))) problem(at, `trace step ${s.file}:${s.name ?? ''} not an indexed symbol`);
    if (q.type === 'click_line' && k && !(files[k.file] && k.range[0] >= 1 && k.range[1] <= lines(files[k.file]).length)) problem(at, 'click_line answer outside its file');
    if (q.type === 'free_text') {
      if (!TASKS[src.stage].includes(q.task)) problem(at, `task must be one of ${TASKS[src.stage].join(', ')}`);
      if (!Array.isArray(q.rubric) || q.rubric.length < 3 || q.rubric.length > 6 || q.rubric.some((r) => !r.id || !r.point || ![1, 2, 3].includes(r.weight)))
        problem(at, 'rubric: 3–6 points { id, point, weight 1–3 }');
      for (const r of q.rubric ?? []) if (!v.evidence?.[r.id]) problem(at, `rubric point ${r.id} needs verify.evidence (file:lines and why it is true)`);
      if (q.task === 'data-flow' && !q.graderContext?.length) problem(at, 'data-flow needs graderContext');
      for (const g of q.graderContext ?? []) if (!files[g.file] || (g.name && !hasSym(g.file, g.name))) problem(at, `graderContext ${g.file}:${g.name ?? ''} unresolved`);
    }
    if (problems.some((p) => p.startsWith(at + ':'))) continue;

    // ---- verification ----
    let method = 'execution';
    let detail = '';
    const run = async (label, spec, want = true) => {
      const r = await check(track, spec);
      if (r.ok !== want) problem(at, want ? `${label}: ${r.why}` : `${label}: the original code already passes the check`);
      return r;
    };
    if (q.type === 'predict_output') {
      if (typeof v.output !== 'string') problem(at, 'verify.output required');
      else if (/Uncaught|Error:/.test(v.output)) problem(at, 'predicted output must not contain an uncaught error');
      else await run('driver output', specFor({ driver: fenced, output: v.output }, files));
      detail = 'driver output matches the run';
    } else if (['mcq', 'multi_select', 'short_answer'].includes(q.type)) {
      for (const [i, c] of (v.checks ?? []).entries()) await run(`check ${i + 1}`, specFor(c, files));
      if (!v.checks?.length && !v.reasoning) problem(at, 'verify.checks or verify.reasoning required');
      if (v.reasoning) reasoning.push({ id, text: v.reasoning });
      method = v.checks?.length ? (v.reasoning ? 'execution + reasoning' : 'execution') : 'reasoning';
      detail = v.checks?.length ? `${v.checks.length} check(s) pass` : 'see reasoning';
    } else if (q.type === 'click_line' || q.type === 'click_function') {
      if (v.fix) {
        const file = v.fix.file ?? k.file;
        const inAnswer =
          q.type === 'click_line' ? file === k.file && v.fix.line >= k.range[0] && v.fix.line <= k.range[1] : (() => {
            const s = hasSym(k.file, k.name);
            return file === k.file && s && v.fix.line >= s.range[0] && v.fix.line <= s.range[1];
          })();
        if (!inAnswer) problem(at, `fix line ${file}:${v.fix.line} is outside the answer`);
        await run('original repo', specFor(v.check, files), false);
        await run(`fixed ${file}:${v.fix.line}`, specFor(v.check, { ...files, [file]: replaceLine(files[file], v.fix.line, v.fix.text) }));
        detail = `symptom reproduced; fixing ${file}:${v.fix.line} removes it`;
      } else if (v.mutation) {
        // A non-bug locate: the check describes the real behaviour, and changing the answer line must change it.
        const file = v.mutation.file ?? k.file;
        const inAnswer =
          q.type === 'click_line' ? file === k.file && v.mutation.line >= k.range[0] && v.mutation.line <= k.range[1] : (() => {
            const s = hasSym(k.file, k.name);
            return file === k.file && s && v.mutation.line >= s.range[0] && v.mutation.line <= s.range[1];
          })();
        if (!inAnswer) problem(at, `mutation line ${file}:${v.mutation.line} is outside the answer`);
        await run('original repo', specFor(v.check, files));
        await run(`mutated ${file}:${v.mutation.line}`, specFor(v.check, { ...files, [file]: replaceLine(files[file], v.mutation.line, v.mutation.text) }), false);
        detail = `the behaviour holds; changing ${file}:${v.mutation.line} changes it`;
      } else if (v.reasoning) {
        method = 'reasoning';
        detail = 'see reasoning';
        reasoning.push({ id, text: v.reasoning });
      } else problem(at, 'verify.fix + verify.check, verify.mutation + verify.check, or verify.reasoning');
    } else if (q.type === 'ordered_trace') {
      if (track === 'js' && v.driver) {
        const patched = { ...files };
        for (const f of new Set(k.steps.map((s) => s.file))) patched[f] = instrument(f, files[f], k.steps.filter((s) => s.file === f && s.name).map((s) => s.name));
        const r = await check('js', { files: patched, driver: v.driver, output: '' });
        const { trace } = splitTrace(r.got.output ?? '');
        if (!isSubsequence(k.steps, trace)) problem(at, `steps are not in the real call order: ${trace.join(' > ')}`);
        detail = `steps follow the instrumented run (${trace.length} calls)`;
      } else if (track === 'svelte' && v.trace) {
        // Probes log "@@trace <file>" where each file's code runs; after the first step, the files must first run in
        // exactly the answer's order.
        const patched = { ...files };
        for (const pr of v.trace.probes) {
          const text = patched[pr.file];
          if (!text || text.split(pr.from).length !== 2) { problem(at, `probe anchor not found once in ${pr.file}`); continue; }
          patched[pr.file] = text.replace(pr.from, pr.to);
        }
        const marksOf = async (actions) => {
          const r = await check('svelte', { files: patched, entry: v.trace.entry, actions, logs: '' });
          if (r.got.error) problem(at, `trace run failed: ${r.got.error}`);
          return String(r.got.logs ?? '').split('\n').map((l) => /^@@trace (.+)$/.exec(l.trim())?.[1]).filter(Boolean);
        };
        // Only what the actions cause counts: drop the marks the mount alone produces.
        const mounted = await marksOf([]);
        const marks = (await marksOf(v.trace.actions ?? [])).slice(mounted.length);
        const order = [...new Set(marks.filter((f) => k.steps.some((s) => s.file === f)))];
        if (order.join(' > ') !== k.steps.map((s) => s.file).join(' > ')) problem(at, `steps differ from the run: ${order.join(' > ') || '(no marks)'} (all: ${marks.join(' > ')})`);
        detail = `steps follow the probed run (${marks.length} marks after the action)`;
      } else if (track === 'sql' && v.flow) {
        // The data path runs end to end, and every named step exists: tables/views/functions in the catalog after
        // setup, CTEs in their file.
        await run('flow', specFor({ sql: v.flow.sql, output: v.flow.output }, files));
        for (const st of k.steps.filter((x) => x.name)) {
          const cte = new RegExp(`\\b${st.name}\\s+AS\\s*\\(`, 'i').test(files[st.file] ?? '');
          if (!cte) await run(`step ${st.name} exists`, specFor({ sql: `SELECT coalesce(to_regclass('${st.name}')::text, (SELECT proname::text FROM pg_proc WHERE proname = '${st.name}' LIMIT 1));`, output: st.name }, files));
        }
        detail = 'data path executed; every step exists';
      } else if (v.reasoning) {
        method = 'reasoning';
        detail = 'see reasoning';
        reasoning.push({ id, text: v.reasoning });
      } else problem(at, track === 'js' ? 'verify.driver (instrumented run) required' : track === 'svelte' ? 'verify.trace (probed run) required' : 'verify.flow required');
    } else if (q.type === 'free_text') {
      method = 'rubric evidence';
      detail = `${q.rubric.length} points, each cited`;
      reasoning.push({ id, text: Object.entries(v.evidence).map(([r, e]) => `${r}: ${e}`).join(' · '), kind: 'rubric' });
    }
    report.push({ id, type: q.type, method, detail });
    built[src.stage].push({
      id,
      conceptIds: q.concepts,
      stage: src.stage,
      type: q.type,
      prompt: q.prompt,
      codeRef: { repoId: src.id, file: q.file, ...(q.range && { range: q.range }) },
      ...(q.choices && { choices: q.choices }),
      answerKey: ['predict_output', 'free_text'].includes(q.type) ? null : q.answerKey,
      ...(q.rubric && { rubric: q.rubric }),
      hints: q.hints ?? [],
      difficulty: q.difficulty,
      ...(q.task && { task: q.task }),
      ...(q.graderContext && { graderContext: q.graderContext }),
    });
  }
  repoJson.push({
    path: join(root, track, 'repos', src.id, 'repo.json'),
    data: { id: src.id, language: track, sizeTier: src.sizeTier, ...(src.summaryRubric && { summaryRubric: src.summaryRubric }), ...(src.origin && { origin: src.origin }), symbols },
  });
}

stopCluster();
for (const w of warnings) console.log(`warn  ${w}`);
for (const p of problems) console.log(`FAIL  ${p}`);
const n = built[2].length + built[3].length;
console.log(`\n${track}${only ? ` (${only})` : ''}: ${sources.length} repos, ${n} questions verified, ${problems.length} problem(s).`);
if (problems.length) process.exit(1);
if (dryRun) process.exit(0);

// ---- write ----
for (const r of repoJson) writeFileSync(r.path, JSON.stringify(r.data, null, 2) + '\n');
const bossRepos = new Set(pack.issues.map((i) => i.repoId));
for (const stage of [2, 3]) {
  if (!sources.some((s) => s.stage === stage)) continue;
  const old = new Set(pack.questions.filter((q) => q.stage === stage).map((q) => q.codeRef?.repoId).filter(Boolean));
  const fresh = sources.filter((s) => s.stage === stage).map((s) => s.id);
  pack.repoIds = pack.repoIds.filter((id) => !old.has(id) || bossRepos.has(id) || fresh.includes(id));
  for (const id of fresh) if (!pack.repoIds.includes(id)) pack.repoIds.push(id);
  pack.questions = [...pack.questions.filter((q) => q.stage !== stage), ...built[stage]];
}
pack.briefings = Object.fromEntries(sources.map((s) => [s.id, s.briefing]));
pack.questions.sort((a, b) => a.stage - b.stage);
writeFileSync(packPath, JSON.stringify(pack, null, 2) + '\n');
const md = [
  `# ${track}: Stage 2–3 verification`,
  '',
  `Generated by \`node content/tools/build-stages.mjs ${track}\` from \`content/${track}/src/stage2|stage3/*.mjs\`; the build fails on any mismatch.`,
  '',
  '| Question | Type | Verified by | Result |',
  '|---|---|---|---|',
  ...report.map((r) => `| \`${r.id}\` | ${r.type} | ${r.method} | ${r.detail} |`),
  '',
  '## Rubric evidence (free text)',
  '',
  ...(reasoning.filter((r) => r.kind === 'rubric').map((r) => `- \`${r.id}\`: ${r.text}`) || []),
  '',
  '## Verified by reasoning (not executable)',
  '',
  ...(reasoning.filter((r) => !r.kind).length ? reasoning.filter((r) => !r.kind).map((r) => `- \`${r.id}\`: ${r.text}`) : ['None.']),
  '',
];
writeFileSync(join(root, track, 'VERIFICATION.stages.md'), md.join('\n'));
const missing = pack.repoIds.filter((id) => !existsSync(join(root, track, 'repos', id)));
if (missing.length) console.log(`warn  repoIds without a folder: ${missing.join(', ')}`);
console.log(`wrote ${packPath}, ${repoJson.length} repo.json, VERIFICATION.stages.md`);
