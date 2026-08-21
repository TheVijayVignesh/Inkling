import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import ts from 'typescript';

const id = 'js-s3-dispatch';
const conceptId = 'js-promises';
const entry = 'src/index.js';
const files = {
  'src/store.js': `const jobs = new Map([
  [1, { id: 1, payload: "cocoa" }],
  [2, { id: 2, payload: "silver" }],
]);

export function fetchJob(id) {
  return Promise.resolve(jobs.get(id));
}

export function saveResult(id, result) {
  jobs.set(id, { ...jobs.get(id), result });
  return jobs.get(id);
}

export function jobIds() {
  return [...jobs.keys()];
}

export function hasJob(id) {
  return jobs.has(id);
}

export function jobCount() {
  return jobs.size;
}
`,
  'src/jobs.js': `export async function loadJob(id, repository) {
  const job = await repository.fetchJob(id);
  if (!job) throw new RangeError("Unknown job");
  return job;
}

export function executeJob(job) {
  const outcome = job.payload.length >= 6 ? "review" : "ready";
  return { ...job, outcome };
}

export function jobLabel(job) {
  return job.id + ":" + job.outcome;
}

export function isReview(job) {
  return job.outcome === "review";
}

export function payloadSize(job) {
  return job.payload.length;
}

export function copyJob(job) {
  return { ...job };
}
`,
  'src/report.js': `export function formatReport(job) {
  return job.id + "=" + job.outcome;
}

export function formatMany(jobs) {
  return jobs.map((job) => formatReport(job));
}

export function countReviews(jobs) {
  return jobs.filter((job) => job.outcome === "review").length;
}

export function summary(jobs) {
  return { count: jobs.length, reviews: countReviews(jobs) };
}

export function hasReports(value) {
  return Array.isArray(value) && value.length > 0;
}
`,
  'src/queue.js': `import { executeJob, loadJob } from "./jobs.js";
import { formatReport } from "./report.js";

export function createQueue(repository) {
  async function run(ids) {
    const reports = await Promise.all(ids.map(async (id) => {
      const job = await loadJob(id, repository);
      const completed = executeJob(job);
      return formatReport(completed);
    }));
    return reports;
  }

  function size(ids) {
    return ids.length;
  }

  return { run, size };
}

export function isEmpty(ids) {
  return ids.length === 0;
}
`,
  'src/index.js': `import { fetchJob } from "./store.js";
import { createQueue } from "./queue.js";
import { formatMany } from "./report.js";

export async function main() {
  const queue = createQueue({ fetchJob });
  const reports = await queue.run([1, 2]);
  console.log(reports.join("|"));
  return reports;
}

export async function preview(ids) {
  const queue = createQueue({ fetchJob });
  const jobs = await Promise.all(ids.map((id) => fetchJob(id)));
  return formatMany(jobs.filter(Boolean));
}

export function runMain() {
  return main();
}
`,
};

const rubrics = {
  summary: [
    { id: 'entry', point: 'Explains that `main` wires `fetchJob` into a queue and requests IDs 1 and 2.', weight: 2 },
    { id: 'flow', point: 'Explains that the queue loads each job, transforms it with `executeJob`, then formats the transformed result.', weight: 3 },
    { id: 'async', point: 'Explains that `Promise.all` returns one report per input while preserving input order, and `main` waits before printing.', weight: 3 },
    { id: 'boundary', point: 'Identifies that unknown IDs reject from `loadJob` with a `RangeError` rather than becoming a report.', weight: 2 },
  ],
  flow: [
    { id: 'source', point: 'States that each requested ID is looked up by `fetchJob`, which fulfills with the stored job or undefined.', weight: 2 },
    { id: 'validation', point: 'Explains that `loadJob` awaits the lookup and rejects for an absent job before any transformation.', weight: 3 },
    { id: 'transform', point: 'Explains that `executeJob` derives `outcome` from payload length and returns a new job object.', weight: 3 },
    { id: 'format', point: 'Explains that `formatReport` converts the transformed job into the `id=outcome` string consumed by the queue.', weight: 2 },
  ],
};

const questions = [
  { type: 'predict_output', prompt: 'What line is printed by this driver?\n\n```js\nimport { main } from "./src/index.js";\nawait main();\n```', answerKey: null },
  { type: 'ordered_trace', prompt: 'Trace one requested job from the entry point through lookup, transformation, and formatting. Include the functions in the order they run.', answerKey: { steps: [
    { file: entry, name: 'main' }, { file: 'src/queue.js', name: 'createQueue' }, { file: 'src/queue.js', name: 'run' },
    { file: 'src/jobs.js', name: 'loadJob' }, { file: 'src/store.js', name: 'fetchJob' },
    { file: 'src/jobs.js', name: 'executeJob' }, { file: 'src/report.js', name: 'formatReport' },
  ] } },
  { type: 'click_function', prompt: 'Which function turns a loaded job into a copy that includes its derived outcome?', answerKey: { file: 'src/jobs.js', name: 'executeJob' } },
  { type: 'click_line', prompt: 'Click the condition that determines which outcome label a job receives.', answerKey: { file: 'src/jobs.js', range: [9, 9] } },
  { type: 'mcq', prompt: 'What are the two strings printed by `main`, in order?', choices: ['`1=ready|2=review`', '`1=review|2=ready`', '`2=review|1=ready`', '`1=copper|2=silver`'], answerKey: { correct: 0 } },
  { type: 'multi_select', prompt: 'Which statements about `main()` are true?', choices: ['It calls `queue.run` with IDs 1 and 2.', 'It waits for the run promise before printing.', 'It prints in whichever request finishes first, regardless of input order.', 'It returns the reports array after logging.'], answerKey: { correct: [0, 1, 3] } },
  { type: 'short_answer', prompt: 'What error class does the lookup path throw for a missing job?', answerKey: { accept: ['RangeError'], match: 'exact' } },
  { type: 'ordered_trace', prompt: 'Trace the work that produces the printed report for the first requested ID. Include the functions in execution order.', answerKey: { steps: [
    { file: entry, name: 'main' }, { file: 'src/queue.js', name: 'createQueue' }, { file: 'src/queue.js', name: 'run' }, { file: 'src/jobs.js', name: 'loadJob' },
    { file: 'src/store.js', name: 'fetchJob' }, { file: 'src/jobs.js', name: 'executeJob' }, { file: 'src/report.js', name: 'formatReport' },
  ] } },
  { type: 'free_text', prompt: 'Summarize the responsibilities of the modules and explain what happens from `main()` to the printed line. Identify one failure path.', answerKey: null, task: 'codebase-summary', rubric: rubrics.summary },
  { type: 'free_text', prompt: 'Trace the data for job ID 2 from storage through the promise chain to the final report string. Explain how its outcome is chosen.', answerKey: null, task: 'data-flow', rubric: rubrics.flow, graderContext: [
    { file: 'src/store.js', name: 'fetchJob' }, { file: 'src/jobs.js', name: 'loadJob' },
    { file: 'src/jobs.js', name: 'executeJob' }, { file: 'src/report.js', name: 'formatReport' },
    { file: 'src/queue.js', name: 'run' },
  ] },
];

const root = new URL(`../js/repos/${id}/`, import.meta.url);
rmSync(root, { recursive: true, force: true });
const symbols = [];
const lineRange = (sourceFile, node) => [sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1, sourceFile.getLineAndCharacterOfPosition(node.end).line + 1];
for (const [file, source] of Object.entries(files)) {
  const target = new URL(`files/${file}`, root);
  mkdirSync(dirname(target.pathname), { recursive: true });
  writeFileSync(target, source);
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const collect = (node) => {
    if (ts.isFunctionDeclaration(node) && node.name) symbols.push({ file, name: node.name.text, kind: 'function', range: lineRange(sf, node) });
    if (ts.isReturnStatement(node) && node.expression && ts.isObjectLiteralExpression(node.expression)) {
      for (const method of node.expression.properties)
        if (ts.isMethodDeclaration(method) && ts.isIdentifier(method.name)) symbols.push({ file, name: method.name.text, kind: 'method', range: lineRange(sf, method) });
    }
    ts.forEachChild(node, collect);
  };
  collect(sf);
}
const summaryRubric = rubrics.summary;
writeFileSync(new URL('repo.json', root), `${JSON.stringify({ id, language: 'js', sizeTier: 'small', symbols, summaryRubric }, null, 2)}\n`);

const packPath = new URL('../js/pack.json', import.meta.url);
const pack = JSON.parse((await import('node:fs')).readFileSync(packPath, 'utf8'));
pack.questions = pack.questions.filter((question) => question.stage !== 3 || question.codeRef?.repoId !== id);
pack.repoIds = pack.repoIds.filter((repoId) => repoId !== id);
pack.repoIds.push(id);
questions.forEach((item, index) => {
  const qid = `${id}-q${String(index + 1).padStart(2, '0')}`;
  const base = { id: qid, conceptIds: [conceptId], stage: 3, prompt: item.prompt, codeRef: { repoId: id, file: entry }, answerKey: item.answerKey, hints: ['Follow the values and calls across the repository.', 'Use the imports and return values to resolve the next step.'], difficulty: index < 3 ? 2 : index < 7 ? 3 : 4 };
  if (item.type === 'mcq' || item.type === 'multi_select') {
    pack.questions.push({ ...base, type: item.type, choices: item.choices });
  } else if (item.type === 'free_text') {
    pack.questions.push({ ...base, type: item.type, rubric: item.rubric, task: item.task, graderContext: item.graderContext?.length ? item.graderContext : Object.keys(files).map((file) => ({ file })) });
  } else {
    pack.questions.push({ ...base, type: item.type });
  }
});
writeFileSync(packPath, `${JSON.stringify(pack, null, 2)}\n`);
