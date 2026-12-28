#!/usr/bin/env node
// Dumps a unit "the way the learner sees it", from the built packs (content/<track>/pack.json, before publishing to
// public/content/<track>/pack.json). Read-only; answer keys are NOT printed unless --keys is given.
//
//   node content/tools/inspect.mjs <track> <concept-id | lesson-id>     a Stage 1 lesson: parts in order, then checks
//   node content/tools/inspect.mjs <track> <repo-id>                    a Stage 2/3 repo: briefing, then its questions
//   node content/tools/inspect.mjs <track> <boss-issue-id>              a boss: what the fight shows (issue, objectives, hints)
//   node content/tools/inspect.mjs <track> --list                       every concept / repo / boss id
//   node content/tools/inspect.mjs <track> --primer                     the track primer
//   add --keys to also print guess answers, answer keys, verify-free gold data (boss gold files/functions/rubrics).
import { TRACKS, hasRuntime } from './tracks.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const [track, id] = process.argv.slice(2);
const keys = process.argv.includes('--keys');
if (!TRACKS.includes(track)) {
  console.error('usage: inspect.mjs <js|svelte|sql|c|cpp|py|react|rust> <concept|lesson|repo|boss id | --list | --primer> [--keys]');
  process.exit(2);
}
const pack = JSON.parse(readFileSync(join(root, 'content', track, 'pack.json'), 'utf8'));
const native = hasRuntime(track);
// c / cpp: build-time outputs (the predict keys in src/keys.json, each example's recorded run) are answers, so --keys shows them.
const filled = native && existsSync(join(root, 'content', track, 'src', 'keys.json')) ? JSON.parse(readFileSync(join(root, 'content', track, 'src', 'keys.json'), 'utf8')).keys ?? {} : {};
const runLine = (r) => (r ? `    (recorded run, ${r.std}: exit ${r.exit}${r.stdout !== undefined ? `, stdout ${JSON.stringify(r.stdout)}` : ''}${r.diagnostics?.length ? `, ${r.diagnostics.length} diagnostic(s): ${r.diagnostics[0].message}` : ''})` : '');
const out = [];
const p = (...s) => out.push(s.join('\n'));
const code = (c, label) => { if (c) p(`    [${label ?? 'code'}]`, c.split('\n').map((l) => '    | ' + l).join('\n')); };

function renderQuestion(q, heading) {
  p('', `--- ${heading}  [${q.id}] type=${q.type} difficulty=${q.difficulty}/5${q.stage > 1 ? ` stage=${q.stage}` : ''}${q.task ? ` task=${q.task}` : ''}`);
  if (q.codeRef) p(`    codeRef: ${q.codeRef.repoId}:${q.codeRef.file}${q.codeRef.range ? ':' + q.codeRef.range.join('-') : ''}${q.codeRef.name ? ' ' + q.codeRef.name : ''}`);
  p(q.prompt);
  (q.choices ?? []).forEach((c, i) => p(`    ${q.type === 'multi_select' ? '[ ]' : '( )'} ${i}. ${c}`));
  if (q.type === 'free_text' && q.rubric) p(keys ? `    rubric: ${JSON.stringify(q.rubric)}` : `    (rubric hidden: ${q.rubric.length} points)`);
  p(`    hints (revealed one click at a time, ${q.hints.length}):`);
  q.hints.forEach((h, i) => p(`      ${i + 1}. ${h}`));
  if (keys) p(`    ANSWER KEY: ${JSON.stringify(q.answerKey)}${q.type === 'predict_output' && native ? ` expected output (src/keys.json): ${JSON.stringify(filled[q.id]?.output ?? null)}` : ''}`);
}

function renderLesson(lesson) {
  const concept = pack.concepts.find((c) => c.id === lesson.conceptId);
  const ch = pack.chapters.find((h) => h.stage === concept.stage && h.n === concept.chapter);
  p(`# ${concept.title}   (${lesson.id}, concept ${concept.id}, Chapter ${ch?.n}: ${ch?.title})`);
  const qs = lesson.questionIds.map((qid) => pack.questions.find((q) => q.id === qid));
  // As LessonPage does: JS only, the predict-then-run question (predict_output on the lesson snippet) shows just before "Watch it run".
  const predict = track === 'js' ? qs.find((q) => q.type === 'predict_output' && !q.codeRef && !/```/.test(q.prompt)) : undefined;
  const checks = qs.filter((q) => q !== predict).sort((a, b) => a.stage - b.stage || a.difficulty - b.difficulty);
  const caption = { guess: 'Warm-up guess (not scored)', explain: 'How it works', watch: 'Watch it run', gotcha: 'Watch out', recap: 'Recap' };
  lesson.steps.forEach((s, i) => {
    if (s.kind === 'watch' && predict) {
      p('', `=== CHECK 1 of ${qs.length}: predict, then watch (shown before "Watch it run"; the lesson snippet is the code)`);
      code(lesson.snippet, 'lesson snippet');
      renderQuestion(predict, 'predict-then-run');
    }
    p('', `=== PART ${i + 1}: ${s.kind === 'explain' ? s.title : caption[s.kind]}`);
    if (s.kind === 'guess') {
      p(s.prompt);
      code(s.code);
      s.choices.forEach((c, k) => p(`    ( ) ${k}. ${c}`));
      p(keys ? `    correct: ${s.correct}; shown after the pick: ${s.reveal}` : '    (correct choice and reveal text hidden; the reveal appears after the learner picks)');
    } else if (s.kind === 'explain' || s.kind === 'gotcha' || s.kind === 'watch') {
      if (s.text) p(s.text);
      code(s.code ?? (s.kind === 'watch' ? lesson.snippet : undefined), s.kind === 'watch' ? 'snippet, run in the app' : 'example');
      if (native && s.stdin) p(`    (the Run box starts with this input: ${JSON.stringify(s.stdin)})`);
      if (native && keys) p(runLine(s.run) || '    (no recorded run)');
      if (s.kind === 'watch' && s.trace) p(`    (JS: step-through trace of ${s.trace.steps.length} steps is animated; printed output: ${JSON.stringify(s.trace.output)})`);
    } else if (s.kind === 'recap') {
      s.points.forEach((x) => p('  - ' + x));
      if (lesson.sources?.length) { p('  Learn more:'); lesson.sources.forEach((x) => p(`    ${x.title} <${x.url}>`)); }
    }
  });
  p('', '=== (Experiment console, never counts) ===', '', `=== CHECKS: open after the last part is reached (or "Show the checks now"); sorted by stage, then difficulty`);
  checks.forEach((q, j) => renderQuestion(q, `CHECK ${j + (predict ? 2 : 1)} of ${qs.length}`));
}

function renderRepo(repoId) {
  const b = pack.briefings?.[repoId];
  p(`# Repo ${repoId}  (The Study)`);
  if (b) {
    p('', '=== BRIEFING (dialog on first visit; "Briefing" button reopens it)', '', 'What the code does:', b.about, '', 'Files:');
    b.files.forEach((f) => p(`  ${f.path}: ${f.role}`));
    p('', 'Lessons it builds on: ' + b.lessons.join(', '), '', 'What to look for:');
    b.lookFor.forEach((x) => p('  - ' + x));
  } else p('(no briefing)');
  const repoMeta = native && existsSync(join(root, 'content', track, 'repos', repoId, 'repo.json')) ? JSON.parse(readFileSync(join(root, 'content', track, 'repos', repoId, 'repo.json'), 'utf8')) : null;
  if (repoMeta?.build) p('', `(Study console builds: ${JSON.stringify(repoMeta.build)})`);
  const qs = pack.questions.filter((q) => q.codeRef?.repoId === repoId || q.id.startsWith(repoId + '-q'));
  p('', `=== QUESTIONS (${qs.length}; answered in The Study with the repo's files open)`);
  qs.forEach((q) => renderQuestion(q, q.id.split('-').pop()));
}

function renderBoss(i) {
  p(`# Boss "${i.title}"  (${i.id}; repo ${i.repoId}; art ${i.art})`, '', '=== THE ISSUE (shown in the fight panel)', i.text);
  p('', '=== OBJECTIVES', '1. Locate the cause: learner pins lines (max pins) in the repo', `2. Trace the data flow: ${i.tracePrompt}`, '3. Explain the root cause (written, rubric-graded)', '4. Plan the fix (written)', '5. Describe a regression test (written)');
  p('', `=== HINTS (3, each costs rank points)`);
  i.hints.forEach((h, k) => p(`  ${k + 1}. ${h}`));
  if (keys) {
    p('', '=== GOLD (hidden from the learner)', `goldFiles: ${i.goldFiles.join(', ')}`, `goldFunctions: ${JSON.stringify(i.goldFunctions)}`, `goldTrace: ${JSON.stringify(i.goldTrace)}`, `goldRanges: ${i.goldRanges.length} spans (first: ${JSON.stringify(i.goldRanges[0])})`);
    for (const f of ['rootCauseRubric', 'fixRubric', 'regressionRubric']) p(`${f}: ${JSON.stringify(i[f])}`);
    p('', 'referenceDiff:', i.referenceDiff);
  }
}

if (id === '--list') {
  p('concepts: ' + pack.concepts.map((c) => `${c.id}(ch${c.chapter ?? '-'},s${c.stage})`).join(' '));
  p('lessons: ' + pack.lessons.map((l) => l.id).join(' '));
  p('repos: ' + pack.repoIds.join(' '));
  p('bosses: ' + pack.issues.map((i) => i.id).join(' '));
} else if (id === '--primer') {
  p(`# ${pack.primer.title} (${pack.primer.id}, ~${pack.primer.minutes} min)`);
  pack.primer.steps.forEach((s, k) => {
    p('', `=== PAGE ${k + 1}: ${s.kind === 'explain' ? s.title : s.kind}`);
    if (s.kind === 'recap') s.points.forEach((x) => p('  - ' + x));
    else {
      p(s.text ?? s.prompt); code(s.code);
      (s.choices ?? []).forEach((c, j) => p(`    ( ) ${j}. ${c}`));
      if (s.kind === 'selfcheck') p(keys ? `    correct: ${s.correct}; reveal: ${s.reveal}` : '    (answer hidden)');
    }
  });
} else {
  const lesson = pack.lessons.find((l) => l.id === id || l.conceptId === id);
  const issue = pack.issues.find((x) => x.id === id);
  if (lesson) renderLesson(lesson);
  else if (issue) renderBoss(issue);
  else if (pack.repoIds.includes(id)) renderRepo(id);
  else { console.error(`no lesson, repo or boss "${id}" in ${track}; try --list`); process.exit(1); }
}
console.log(out.join('\n'));
