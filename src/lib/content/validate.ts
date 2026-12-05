import {
  FREE_TEXT_TASKS,
  isLanguage,
  LANGUAGES,
  QUESTION_TYPES,
  STEP_KINDS,
  type Chapter,
  type Concept,
  type ContentPack,
  type Issue,
  type Lesson,
  type Primer,
  type Question,
  type Repo,
  type RepoBriefing,
} from '../types';
import { C_STDS, CPP_STDS, DEFINE, isCStd, langOfStd } from '../runner/cSupport';

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every(isStr);
const isRange = (v: unknown): boolean =>
  Array.isArray(v) && v.length === 2 && v.every((n) => Number.isInteger(n) && n >= 1) && v[0] <= v[1];
const isLang = isLanguage;
const LANGS = LANGUAGES.map((l) => `'${l}'`).join(' | ');
const isStage = (v: unknown) => v === 1 || v === 2 || v === 3 || v === 4;
const isSpans = (v: unknown) =>
  Array.isArray(v) && v.every((s) => isObj(s) && isStr(s.file) && (s.name === undefined || isStr(s.name)) && (s.range === undefined || isRange(s.range)));

export class ContentError extends Error {
  constructor(public readonly problems: string[]) {
    super(`Invalid content:\n- ${problems.join('\n- ')}`);
    this.name = 'ContentError';
  }
}

function checkRubric(v: unknown, at: string, out: string[]) {
  if (!Array.isArray(v)) return out.push(`${at}: rubric must be an array`);
  v.forEach((item, i) => {
    if (!isObj(item) || !isStr(item.id) || !isStr(item.point) || !isNum(item.weight))
      out.push(`${at}[${i}]: rubric item needs id, point, weight`);
  });
}

function checkConcept(c: unknown, at: string, out: string[]): c is Concept {
  const n = out.length;
  if (!isObj(c)) return out.push(`${at}: not an object`), false;
  if (!isStr(c.id)) out.push(`${at}.id: string required`);
  if (!isLang(c.language)) out.push(`${at}.language: ${LANGS}`);
  if (!isStr(c.title)) out.push(`${at}.title: string required`);
  if (!isStrArr(c.prerequisites)) out.push(`${at}.prerequisites: string[] required`);
  if (!isStage(c.stage)) out.push(`${at}.stage: 1-4`);
  if (c.chapter !== undefined && !(Number.isInteger(c.chapter) && (c.chapter as number) >= 0)) out.push(`${at}.chapter: integer ≥ 0`);
  if (c.buildsOn !== undefined && !isStrArr(c.buildsOn)) out.push(`${at}.buildsOn: string[]`);
  return out.length === n;
}

function checkChapter(c: unknown, at: string, out: string[]): c is Chapter {
  const n = out.length;
  if (!isObj(c)) return out.push(`${at}: not an object`), false;
  if (!isStage(c.stage)) out.push(`${at}.stage: 1-4`);
  if (!(Number.isInteger(c.n) && (c.n as number) >= 0)) out.push(`${at}.n: integer ≥ 0`);
  if (!isStr(c.title) || !isStr(c.blurb)) out.push(`${at}: title and blurb required`);
  if (c.needs !== undefined && !(isObj(c.needs) && isLang(c.needs.language) && Number.isInteger(c.needs.upTo) && (c.needs.upTo as number) >= 0))
    out.push(`${at}.needs: { language: ${LANGS}, upTo: integer ≥ 0 }`);
  return out.length === n;
}

/** A C / C++ / Python run (`BuildRun`): { std, exit: number | null, stdout?, stderr?, diagnostics?: { line, col, severity, message }[] }. */
function checkRun(r: unknown, at: string, out: string[]) {
  if (r === undefined) return;
  if (!isObj(r) || !isStr(r.std) || !(r.exit === null || Number.isInteger(r.exit)) || (r.stdout !== undefined && !isStr(r.stdout)) || (r.stderr !== undefined && !isStr(r.stderr))) return void out.push(`${at}: { std, exit (number | null), stdout?, stderr? }`);
  if (r.diagnostics !== undefined && !(Array.isArray(r.diagnostics) && r.diagnostics.every((d) => isObj(d) && Number.isInteger(d.line) && isStr(d.severity) && isStr(d.message))))
    out.push(`${at}.diagnostics: { line, col, severity, message }[]`);
  if (r.compiler !== undefined && !isStr(r.compiler)) out.push(`${at}.compiler: string`);
}

/** `repo.recorded` (Rust): the runs the content build made of the repo with cargo, at least one. */
function checkRecorded(r: unknown, language: unknown, out: string[]) {
  const at = 'repo.recorded';
  if (language !== 'rust') return void out.push(`${at}: only Rust repos have recorded runs`);
  if (!Array.isArray(r) || !r.length) return void out.push(`${at}: a non-empty array of runs`);
  r.forEach((x, i) => {
    const o = (k: string) => !isObj(x) || x[k] === undefined || isStr(x[k]);
    if (!isObj(x) || !isStr(x.command) || !isStr(x.toolchain) || !(x.exit === null || Number.isInteger(x.exit)) || !['stdin', 'stdout', 'stderr', 'compiler'].every(o))
      return void out.push(`${at}[${i}]: { command, toolchain, exit (number | null), stdin?, stdout?, stderr?, compiler? }`);
    if (x.diagnostics !== undefined && !(Array.isArray(x.diagnostics) && x.diagnostics.every((d) => isObj(d) && isStr(d.file) && Number.isInteger(d.line) && isStr(d.severity) && isStr(d.message))))
      out.push(`${at}[${i}].diagnostics: { file, line, col, severity, message, code? }[]`);
  });
}

/** `repo.build` (C and C++): entries that are source files of the repo, a standard of the repo's language, macros, data files. */
function checkBuild(b: unknown, language: unknown, files: unknown, out: string[]) {
  const at = 'repo.build';
  if (language !== 'c' && language !== 'cpp') return void out.push(`${at}: only C and C++ repos build`);
  if (!isObj(b) || !isStrArr(b.entries) || !b.entries.length) return void out.push(`${at}.entries: non-empty string[] of repo source files required`);
  const have = (f: string) => isObj(files) && f in files;
  const src = language === 'c' ? /\.c$/i : /\.(cpp|cc|cxx)$/i;
  for (const e of b.entries) {
    if (!have(e)) out.push(`${at}.entries: ${e} is not in repo.files`);
    else if (!src.test(e)) out.push(`${at}.entries: ${e} is not a ${language === 'c' ? '.c' : '.cpp/.cc/.cxx'} source file`);
  }
  if (b.std !== undefined && !(isStr(b.std) && isCStd(b.std) && langOfStd(b.std) === language)) out.push(`${at}.std: a ${language === 'c' ? 'C' : 'C++'} standard (${(language === 'c' ? C_STDS : CPP_STDS).join(', ')})`);
  if (b.defines !== undefined && !(isStrArr(b.defines) && b.defines.every((d) => DEFINE.test(d)))) out.push(`${at}.defines: NAME or NAME=value strings`);
  if (b.library !== undefined && !(isStrArr(b.library) && b.library.every(have))) out.push(`${at}.library: paths of repo files`);
}

/** `repo.run` (Python): an entry that is a `.py` file of the repo, and optional `sys.argv[1:]`. */
function checkRepoRun(r: unknown, language: unknown, files: unknown, out: string[]) {
  const at = 'repo.run';
  if (language !== 'py') return void out.push(`${at}: only Python repos have a run entry`);
  if (!isObj(r) || !isStr(r.entry)) return void out.push(`${at}.entry: a .py file of the repo required`);
  if (!(isObj(files) && r.entry in files)) out.push(`${at}.entry: ${r.entry} is not in repo.files`);
  else if (!/\.py$/i.test(r.entry)) out.push(`${at}.entry: ${r.entry} is not a .py file`);
  if (r.args !== undefined && !isStrArr(r.args)) out.push(`${at}.args: string[]`);
}

function checkStep(st: unknown, at: string, out: string[]) {
  if (!isObj(st) || !STEP_KINDS.includes(st.kind as never)) return out.push(`${at}.kind: ${STEP_KINDS.join(' | ')}`);
  const opt = (k: string) => st[k] === undefined || isStr(st[k]);
  if (!opt('code')) out.push(`${at}.code: string`);
  checkRun(st.run, `${at}.run`, out);
  if (!opt('stdin')) out.push(`${at}.stdin: string`);
  switch (st.kind) {
    case 'guess':
    case 'selfcheck':
      if (!isStr(st.prompt) || !isStr(st.reveal) || !isStrArr(st.choices) || st.choices.length < 2) out.push(`${at}: guess needs prompt, 2+ choices, reveal`);
      else if (!Number.isInteger(st.correct) || (st.correct as number) < 0 || (st.correct as number) >= st.choices.length) out.push(`${at}.correct: index into choices`);
      break;
    case 'explain':
      if (!isStr(st.title) || !isStr(st.text)) out.push(`${at}: explain needs title and text`);
      if (st.files !== undefined && !(isObj(st.files) && Object.values(st.files).every(isStr))) out.push(`${at}.files: { [path]: source }`);
      break;
    case 'watch':
      if (!isStr(st.text)) out.push(`${at}.text: string required`);
      if (st.trace !== undefined) {
        const t = st.trace as Obj;
        if (!isObj(t) || !Array.isArray(t.steps) || !isStrArr(t.output)) out.push(`${at}.trace: { steps, output }`);
        else if (!t.steps.every((x) => isObj(x) && Number.isInteger(x.line) && (x.line as number) >= 0 && Number.isInteger(x.out) && Array.isArray(x.vars)))
          out.push(`${at}.trace.steps: { line (0 = finished), vars, out }`);
      }
      break;
    case 'gotcha':
      if (!isStr(st.text)) out.push(`${at}.text: string required`);
      break;
    case 'recap':
      if (!isStrArr(st.points) || !st.points.length) out.push(`${at}.points: string[] required`);
      break;
  }
}

const isSources = (v: unknown) => Array.isArray(v) && v.every((x) => isObj(x) && isStr(x.title) && isStr(x.url) && /^https:\/\//.test(x.url));

function checkPrimer(p: unknown, out: string[]): p is Primer {
  const n = out.length;
  if (!isObj(p)) return out.push('pack.primer: not an object'), false;
  for (const k of ['id', 'title', 'blurb']) if (!isStr(p[k])) out.push(`pack.primer.${k}: string required`);
  if (!isNum(p.minutes)) out.push('pack.primer.minutes: number required');
  if (!Array.isArray(p.steps) || !p.steps.length) out.push('pack.primer.steps: non-empty array required');
  else p.steps.forEach((st, i) => checkStep(st, `pack.primer.steps[${i}]`, out));
  if (p.sources !== undefined && !isSources(p.sources)) out.push('pack.primer.sources: { title, url (https) }[]');
  return out.length === n;
}

function checkBriefing(b: unknown, at: string, out: string[]): b is RepoBriefing {
  const n = out.length;
  if (!isObj(b)) return out.push(`${at}: not an object`), false;
  if (!isStr(b.about) || !b.about.trim()) out.push(`${at}.about: string required`);
  if (!Array.isArray(b.files) || !b.files.length || !b.files.every((f) => isObj(f) && isStr(f.path) && isStr(f.role)))
    out.push(`${at}.files: { path, role }[] required`);
  if (!isStrArr(b.lessons) || !b.lessons.length) out.push(`${at}.lessons: concept id[] required`);
  if (!isStrArr(b.lookFor) || !b.lookFor.length) out.push(`${at}.lookFor: string[] required`);
  return out.length === n;
}

function checkLesson(l: unknown, at: string, out: string[]): l is Lesson {
  const n = out.length;
  if (!isObj(l)) return out.push(`${at}: not an object`), false;
  for (const k of ['id', 'conceptId', 'mentalModel', 'snippet', 'gotcha'])
    if (!isStr(l[k])) out.push(`${at}.${k}: string required`);
  if (!isStrArr(l.questionIds)) out.push(`${at}.questionIds: string[] required`);
  checkRun(l.run, `${at}.run`, out);
  if (l.stdin !== undefined && !isStr(l.stdin)) out.push(`${at}.stdin: string`);
  if (l.steps !== undefined) {
    if (!Array.isArray(l.steps)) out.push(`${at}.steps: array`);
    else l.steps.forEach((st, i) => checkStep(st, `${at}.steps[${i}]`, out));
  }
  if (l.sources !== undefined && (!Array.isArray(l.sources) || !l.sources.every((x) => isObj(x) && isStr(x.title) && isStr(x.url) && /^https:\/\//.test(x.url))))
    out.push(`${at}.sources: { title, url (https) }[]`);
  return out.length === n;
}

const isLine = (v: unknown) => Number.isInteger(v) && (v as number) >= 1;
export const BLANK = /_{3,}/g;
const codeOf = (prompt: string) => /```[a-z]*\n([\s\S]*?)```/.exec(prompt)?.[1];

/** Per-type answerKey shape (docs/DECISIONS.md, M4). */
function checkAnswerKey(q: Obj, at: string, out: string[]) {
  const k = q.answerKey;
  const bad = (shape: string) => out.push(`${at}.answerKey: ${q.type} needs ${shape}`);
  switch (q.type) {
    case 'mcq':
      if (!isObj(k) || !Number.isInteger(k.correct) || (k.correct as number) < 0) bad('{ correct: index }');
      else if (isStrArr(q.choices) && (k.correct as number) >= q.choices.length) out.push(`${at}.answerKey.correct: out of range of choices`);
      break;
    case 'multi_select': {
      const c = isObj(k) ? k.correct : undefined;
      if (!Array.isArray(c) || c.length === 0 || !c.every((n) => Number.isInteger(n) && n >= 0) || new Set(c).size !== c.length)
        bad('{ correct: distinct indexes[] }');
      else if (isStrArr(q.choices) && c.some((n) => (n as number) >= (q.choices as string[]).length))
        out.push(`${at}.answerKey.correct: out of range of choices`);
      break;
    }
    case 'short_answer':
      if (!isObj(k) || !isStrArr(k.accept) || k.accept.length === 0 || !['exact', 'text', 'number'].includes(k.match as string))
        bad("{ accept: string[], match: 'exact' | 'text' | 'number' }");
      else if (k.match === 'number' && k.accept.some((x) => Number.isNaN(Number(x))))
        out.push(`${at}.answerKey.accept: every answer must be a number when match is 'number'`);
      break;
    case 'fill_blank':
      if (!isObj(k) || !Array.isArray(k.blanks) || k.blanks.length === 0 || !k.blanks.every((b) => isStrArr(b) && b.length > 0))
        bad('{ blanks: string[][] } with at least one accepted string per blank');
      else if (isStr(q.prompt) && (q.prompt.match(BLANK)?.length ?? 0) !== k.blanks.length)
        out.push(`${at}: prompt has ${q.prompt.match(BLANK)?.length ?? 0} blank(s) (___) but answerKey has ${k.blanks.length}`);
      break;
    case 'spot_error':
      if (!isObj(k) || !Array.isArray(k.lines) || k.lines.length === 0 || !k.lines.every(isLine)) bad('{ lines: number[] }');
      break;
    case 'predict_output':
    case 'free_text':
      if (k !== null) bad('null');
      break;
    case 'click_line':
      if (!isObj(k) || !isStr(k.file) || !isRange(k.range)) bad('{ file, range: [start, end] }');
      break;
    case 'click_function':
      if (!isObj(k) || !isStr(k.file) || !isStr(k.name)) bad('{ file, name }');
      break;
    case 'ordered_trace':
      if (!isObj(k) || !Array.isArray(k.steps) || k.steps.length === 0 || !k.steps.every((s) => isObj(s) && isStr(s.file) && (s.name === undefined || isStr(s.name))))
        bad('{ steps: { file, name? }[] }');
      break;
  }
}

function checkQuestion(q: unknown, at: string, out: string[]): q is Question {
  const n = out.length;
  if (!isObj(q)) return out.push(`${at}: not an object`), false;
  if (!isStr(q.id)) out.push(`${at}.id: string required`);
  if (!isStrArr(q.conceptIds) || q.conceptIds.length === 0)
    out.push(`${at}.conceptIds: non-empty string[] required`);
  if (!isStage(q.stage)) out.push(`${at}.stage: 1-4`);
  if (!QUESTION_TYPES.includes(q.type as never)) out.push(`${at}.type: unknown question type`);
  if (!isStr(q.prompt)) out.push(`${at}.prompt: string required`);
  if (q.codeRef !== undefined) {
    const r = q.codeRef;
    if (!isObj(r) || !isStr(r.repoId) || !isStr(r.file) || (r.range !== undefined && !isRange(r.range)))
      out.push(`${at}.codeRef: { repoId, file, range? } required`);
  }
  if (q.choices !== undefined && !isStrArr(q.choices)) out.push(`${at}.choices: string[]`);
  if (!('answerKey' in q)) out.push(`${at}.answerKey: required`);
  else checkAnswerKey(q, at, out);
  if (q.rubric !== undefined) checkRubric(q.rubric, `${at}.rubric`, out);
  if (q.expectedOutput !== undefined && !(isStr(q.expectedOutput) && q.type === 'predict_output')) out.push(`${at}.expectedOutput: string, on a predict_output question`);
  if (!isStrArr(q.hints)) out.push(`${at}.hints: string[] required`);
  if (!(Number.isInteger(q.difficulty) && (q.difficulty as number) >= 1 && (q.difficulty as number) <= 5))
    out.push(`${at}.difficulty: 1-5`);
  if (q.task !== undefined && !FREE_TEXT_TASKS.includes(q.task as never)) out.push(`${at}.task: one of ${FREE_TEXT_TASKS.join(', ')}`);
  if (q.graderContext !== undefined && !isSpans(q.graderContext)) out.push(`${at}.graderContext: { file, name?, range? }[]`);
  return out.length === n;
}

function checkIssue(i: unknown, at: string, out: string[]): i is Issue {
  const n = out.length;
  if (!isObj(i)) return out.push(`${at}: not an object`), false;
  for (const k of ['id', 'repoId', 'text', 'referenceDiff', 'title', 'tracePrompt'])
    if (!isStr(i[k])) out.push(`${at}.${k}: string required`);
  if (!isStrArr(i.hints)) out.push(`${at}.hints: string[] required`);
  if (!Array.isArray(i.goldTrace) || !i.goldTrace.length || !i.goldTrace.every((s) => isObj(s) && isStr(s.file) && (s.name === undefined || isStr(s.name))))
    out.push(`${at}.goldTrace: non-empty { file, name? }[] required`);
  checkRubric(i.regressionRubric, `${at}.regressionRubric`, out);
  if (i.art !== undefined && !isStr(i.art)) out.push(`${at}.art: string expected`);
  if (!isStrArr(i.goldFiles)) out.push(`${at}.goldFiles: string[] required`);
  if (!Array.isArray(i.goldFunctions) || !i.goldFunctions.every((g) => isObj(g) && isStr(g.file) && isStr(g.name)))
    out.push(`${at}.goldFunctions: { file, name }[] required`);
  if (!Array.isArray(i.goldRanges) || !i.goldRanges.every((g) => isObj(g) && isStr(g.file) && isRange(g.range)))
    out.push(`${at}.goldRanges: { file, range }[] required`);
  checkRubric(i.rootCauseRubric, `${at}.rootCauseRubric`, out);
  checkRubric(i.fixRubric, `${at}.fixRubric`, out);
  if (i.graderContext !== undefined) {
    if (!isObj(i.graderContext)) out.push(`${at}.graderContext: object expected`);
    else
      for (const [k, v] of Object.entries(i.graderContext))
        if (!['rootCause', 'fix', 'regressionTest'].includes(k) || !isSpans(v)) out.push(`${at}.graderContext.${k}: { file, name?, range? }[]`);
  }
  return out.length === n;
}

function dupes(ids: string[], what: string, out: string[]) {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) out.push(`duplicate ${what} id: ${id}`);
    seen.add(id);
  }
}

/** Validates shape and cross-references of a content pack. Throws ContentError listing every problem. */
export function validatePack(raw: unknown): ContentPack {
  const out: string[] = [];
  if (!isObj(raw)) throw new ContentError(['pack: not an object']);
  if (!isLang(raw.language)) out.push(`pack.language: ${LANGS}`);
  for (const k of ['concepts', 'lessons', 'questions', 'issues', 'repoIds'])
    if (!Array.isArray(raw[k])) out.push(`pack.${k}: array required`);
  if (out.length) throw new ContentError(out);

  const concepts = (raw.concepts as unknown[]).filter((c, i) => checkConcept(c, `concepts[${i}]`, out));
  const lessons = (raw.lessons as unknown[]).filter((l, i) => checkLesson(l, `lessons[${i}]`, out));
  const questions = (raw.questions as unknown[]).filter((q, i) => checkQuestion(q, `questions[${i}]`, out));
  const issues = (raw.issues as unknown[]).filter((x, i) => checkIssue(x, `issues[${i}]`, out));
  if (raw.chapters !== undefined && !Array.isArray(raw.chapters)) out.push('pack.chapters: array');
  const chapters = Array.isArray(raw.chapters) ? raw.chapters.filter((c, i) => checkChapter(c, `chapters[${i}]`, out)) : undefined;
  const primer = raw.primer !== undefined && checkPrimer(raw.primer, out) ? (raw.primer as Primer) : undefined;
  if (raw.briefings !== undefined && !isObj(raw.briefings)) out.push('pack.briefings: object by repo id');
  const briefings = isObj(raw.briefings)
    ? Object.fromEntries(Object.entries(raw.briefings).filter(([id, b]) => checkBriefing(b, `briefings.${id}`, out)) as [string, RepoBriefing][])
    : undefined;
  if (!isStrArr(raw.repoIds)) out.push('pack.repoIds: string[] required');
  const repoIds = isStrArr(raw.repoIds) ? raw.repoIds : [];

  dupes(concepts.map((c) => c.id), 'concept', out);
  dupes(lessons.map((l) => l.id), 'lesson', out);
  dupes(questions.map((q) => q.id), 'question', out);
  dupes(issues.map((x) => x.id), 'issue', out);
  dupes(repoIds, 'repo', out);

  const conceptIds = new Set(concepts.map((c) => c.id));
  const questionIds = new Set(questions.map((q) => q.id));
  const repoSet = new Set(repoIds);

  for (const c of concepts) {
    if (c.language !== raw.language) out.push(`concept ${c.id}: language differs from pack`);
    for (const p of c.prerequisites) if (!conceptIds.has(p)) out.push(`concept ${c.id}: unknown prerequisite ${p}`);
    for (const p of c.buildsOn ?? []) if (!conceptIds.has(p)) out.push(`concept ${c.id}: unknown buildsOn ${p}`);
    if (c.chapter !== undefined && !chapters?.some((h) => h.stage === c.stage && h.n === c.chapter))
      out.push(`concept ${c.id}: unknown chapter ${c.chapter} of stage ${c.stage}`);
  }
  dupes((chapters ?? []).map((h) => `${h.stage}.${h.n}`), 'chapter', out);
  for (const l of lessons) {
    if (!conceptIds.has(l.conceptId)) out.push(`lesson ${l.id}: unknown concept ${l.conceptId}`);
    for (const q of l.questionIds) if (!questionIds.has(q)) out.push(`lesson ${l.id}: unknown question ${q}`);
  }
  for (const q of questions) {
    for (const c of q.conceptIds) if (!conceptIds.has(c)) out.push(`question ${q.id}: unknown concept ${c}`);
    if (q.codeRef && !repoSet.has(q.codeRef.repoId)) out.push(`question ${q.id}: unknown repo ${q.codeRef.repoId}`);
    if ((q.type === 'mcq' || q.type === 'multi_select') && !(q.choices && q.choices.length >= 2))
      out.push(`question ${q.id}: ${q.type} needs 2+ choices`);
    if (['click_line', 'click_function', 'ordered_trace'].includes(q.type) && !q.codeRef)
      out.push(`question ${q.id}: ${q.type} needs a codeRef (the repo it is answered in)`);
    if (q.type === 'predict_output' && q.codeRef && codeOf(q.prompt) === undefined)
      out.push(`question ${q.id}: predict_output over a repo needs a driver in a fenced code block`);
    if (q.type === 'predict_output' || q.type === 'spot_error') {
      const lesson = lessons.find((l) => l.questionIds.includes(q.id));
      const code = codeOf(q.prompt) ?? lesson?.snippet;
      if (code === undefined) out.push(`question ${q.id}: ${q.type} needs a fenced code block in the prompt or a lesson snippet`);
      else if (q.type === 'spot_error') {
        const n = code.replace(/\n$/, '').split('\n').length;
        const key = q.answerKey as { lines?: number[] };
        if (key.lines?.some((l) => l > n)) out.push(`question ${q.id}: spot_error line beyond the code (${n} lines)`);
      }
    }
    if (q.type === 'free_text' && !q.rubric) out.push(`question ${q.id}: free_text needs a rubric`);
    if (q.type === 'free_text' && !q.task) out.push(`question ${q.id}: free_text needs a grading task`);
    if (q.type === 'free_text' && (q.task === 'explain-file' || q.task === 'codebase-summary' || q.task === 'data-flow') && !q.codeRef)
      out.push(`question ${q.id}: ${q.task} needs a codeRef (the repo it is about)`);
    if (q.type === 'free_text' && q.task === 'explain-function' && !q.codeRef && codeOf(q.prompt) === undefined)
      out.push(`question ${q.id}: explain-function needs a fenced code block or a codeRef`);
    if (q.type === 'free_text' && q.task === 'data-flow' && !q.graderContext?.length)
      out.push(`question ${q.id}: data-flow needs graderContext (the functions on the path)`);
  }
  for (const i of issues) if (!repoSet.has(i.repoId)) out.push(`issue ${i.id}: unknown repo ${i.repoId}`);
  for (const [id, b] of Object.entries(briefings ?? {})) {
    if (!repoSet.has(id)) out.push(`briefing ${id}: unknown repo`);
    for (const c of b.lessons) if (!lessons.some((l) => l.conceptId === c)) out.push(`briefing ${id}: no lesson for concept ${c}`);
  }

  if (out.length) throw new ContentError(out);
  return { language: raw.language as ContentPack['language'], concepts, lessons, questions, issues, repoIds, ...(chapters ? { chapters } : {}), ...(primer ? { primer } : {}), ...(briefings ? { briefings } : {}) };
}

/** Validates a repo bundle, including that every symbol-index file exists in `files`. */
export function validateRepo(raw: unknown, expectedId?: string): Repo {
  const out: string[] = [];
  if (!isObj(raw)) throw new ContentError(['repo: not an object']);
  if (!isStr(raw.id)) out.push('repo.id: string required');
  else if (expectedId && raw.id !== expectedId) out.push(`repo.id: expected ${expectedId}, got ${raw.id}`);
  if (!isLang(raw.language)) out.push(`repo.language: ${LANGS}`);
  if (!['file', 'small', 'medium'].includes(raw.sizeTier as string)) out.push('repo.sizeTier: file | small | medium');
  const files = raw.files;
  if (!isObj(files) || !Object.values(files).every(isStr)) out.push('repo.files: Record<path, string> required');
  const idx = raw.symbolIndex;
  if (!isObj(idx) || !isObj(idx.files) || !isObj(idx.defs)) out.push('repo.symbolIndex: { files, defs } required');
  else if (isObj(files)) {
    for (const f of Object.keys(idx.files)) if (!(f in files)) out.push(`repo.symbolIndex.files: ${f} not in repo.files`);
    for (const [name, locs] of Object.entries(idx.defs)) {
      if (!Array.isArray(locs)) {
        out.push(`repo.symbolIndex.defs.${name}: array required`);
        continue;
      }
      for (const l of locs)
        if (!isObj(l) || !isStr(l.file) || !(l.file in files) || !isRange(l.range))
          out.push(`repo.symbolIndex.defs.${name}: bad location`);
    }
  }
  if (raw.summaryRubric !== undefined) checkRubric(raw.summaryRubric, 'repo.summaryRubric', out);
  if (raw.setup !== undefined && (!isStrArr(raw.setup) || (isObj(files) && raw.setup.some((f) => !(f in files)))))
    out.push('repo.setup: paths of repo files');
  if (raw.packages !== undefined && !isStrArr(raw.packages)) out.push('repo.packages: string[]');
  if (raw.transpiled !== undefined && !(isObj(raw.transpiled) && Object.values(raw.transpiled).every(isStr)))
    out.push('repo.transpiled: Record<path, string>');
  if (raw.build !== undefined) checkBuild(raw.build, raw.language, files, out);
  if (raw.run !== undefined) checkRepoRun(raw.run, raw.language, files, out);
  if (raw.recorded !== undefined) checkRecorded(raw.recorded, raw.language, out);
  if (out.length) throw new ContentError(out);
  return raw as unknown as Repo;
}
