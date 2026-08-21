import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import ts from 'typescript';

const codebases = [
  {
    id: 'js-s3-shift', conceptId: 'js-closures', entry: 'src/index.js', sizeTier: 'small',
    files: {
      'src/policy.js': `export function normalizeEntries(entries) {
  return entries.map((entry) => ({ ...entry, amount: Number(entry.amount) }));
}

export function isUsable(entry) {
  return Number.isFinite(entry.amount) && entry.amount !== 0;
}

export function describeEntry(entry) {
  return entry.label + ":" + entry.amount;
}

export function totalEntries(entries) {
  return entries.reduce((sum, entry) => sum + entry.amount, 0);
}

export function positiveEntries(entries) {
  return entries.filter((entry) => entry.amount > 0);
}
`,
      'src/ledger.js': `export function createLedger() {
  let balance = 0;
  const history = [];

  function record(entry) {
    balance += entry.amount;
    history.push({ label: entry.label, balance });
    return balance;
  }

  function current() {
    return balance;
  }

  function snapshot() {
    return history.map((item) => ({ ...item }));
  }

  return { record, current, snapshot };
}

export function lastBalance(ledger) {
  return ledger.current();
}

export function hasHistory(ledger) {
  return ledger.snapshot().length > 0;
}
`,
      'src/shift.js': `import { normalizeEntries, isUsable } from "./policy.js";
import { createLedger } from "./ledger.js";

export function createShift(entries) {
  const queue = normalizeEntries(entries).filter(isUsable);
  const ledger = createLedger();
  let cursor = 0;

  function advance() {
    if (cursor >= queue.length) return undefined;
    const entry = queue[cursor];
    cursor += 1;
    return ledger.record(entry);
  }

  function run() {
    while (cursor < queue.length) advance();
    return ledger.snapshot();
  }

  function remaining() {
    return queue.length - cursor;
  }

  return { advance, run, remaining, ledger };
}

export function makeShift(entries) {
  return createShift(entries);
}
`,
      'src/format.js': `export function formatHistory(history) {
  return history.map((item) => item.label + "=" + item.balance).join("|");
}

export function formatBalance(balance) {
  return "balance:" + balance;
}

export function summarize(history) {
  return { steps: history.length, final: history.at(-1)?.balance ?? 0 };
}

export function hasSteps(history) {
  return history.length > 0;
}
`,
      'src/index.js': `import { createShift } from "./shift.js";
import { formatHistory } from "./format.js";

const entries = [
  { label: "opening", amount: 5 },
  { label: "adjustment", amount: -2 },
  { label: "closing", amount: 4 },
];

export function main() {
  const shift = createShift(entries);
  const history = shift.run();
  const output = formatHistory(history);
  console.log(output);
  return output;
}

export function preview(entriesToUse) {
  const shift = createShift(entriesToUse);
  return shift.advance();
}

export function entryCount() {
  return entries.length;
}
`,
    },
    trace: [
      { file: 'src/index.js', name: 'main' }, { file: 'src/shift.js', name: 'createShift' },
      { file: 'src/policy.js', name: 'normalizeEntries' }, { file: 'src/shift.js', name: 'run' },
      { file: 'src/shift.js', name: 'advance' }, { file: 'src/ledger.js', name: 'createLedger' }, { file: 'src/ledger.js', name: 'record' },
    ],
    driver: `import { main } from "./src/index.js";\nmain();`,
    output: 'opening=5|adjustment=3|closing=7',
    questions: [
      { type: 'predict_output', prompt: 'What line is printed by this driver?', code: true, answerKey: null },
      { type: 'ordered_trace', prompt: 'Trace the first entry from the entry point into the stateful sequence and record operation.', answerKey: { steps: null } },
      { type: 'click_function', prompt: 'Click the function that owns the cursor and returns operations sharing its state.', answerKey: { file: 'src/shift.js', name: 'createShift' } },
      { type: 'click_line', prompt: 'Click the line that advances the shared cursor before recording the entry.', answerKey: { file: 'src/shift.js', range: [13, 13] } },
      { type: 'mcq', prompt: 'Why does the second call to `advance()` continue from the next entry?', choices: ['The returned functions close over one cursor binding.', 'The ledger stores the cursor on the global object.', 'Each call sorts the queue again.', 'The entry array shifts itself during iteration.'], correct: 0 },
      { type: 'multi_select', prompt: 'Which statements about this flow are true?', choices: ['`normalizeEntries` creates new entry objects.', '`advance` increments the cursor before recording.', '`run` returns a snapshot of the recorded history.', '`record` replaces the factory\'s balance binding.'], correct: [0, 1, 2] },
      { type: 'short_answer', prompt: 'What is the final balance after all three entries are recorded?', accept: ['7'], match: 'number' },
      { type: 'ordered_trace', prompt: 'Trace how the last balance becomes part of the printed history.', answerKey: { steps: [
        { file: 'src/index.js', name: 'main' }, { file: 'src/shift.js', name: 'run' }, { file: 'src/shift.js', name: 'advance' },
        { file: 'src/ledger.js', name: 'record' }, { file: 'src/ledger.js', name: 'snapshot' }, { file: 'src/format.js', name: 'formatHistory' },
      ] } },
      { type: 'free_text', task: 'codebase-summary', prompt: 'Explain how this small program turns the entries into the final line. Describe each module’s responsibility and one way the state persists during the run.', answerKey: null, rubric: [
        { id: 'entry', point: '`main` creates a shift from the local entries, runs it, formats the returned history, and logs the output.', weight: 2 },
        { id: 'policy', point: '`normalizeEntries` copies entries and converts amounts to numbers; `isUsable` filters non-finite and zero amounts.', weight: 2 },
        { id: 'state', point: '`createShift` keeps a cursor and queue in its closure and uses one ledger for the sequence.', weight: 3 },
        { id: 'ledger', point: '`record` updates the captured balance and appends a history item; `snapshot` returns copied history records.', weight: 3 },
      ] },
      { type: 'free_text', task: 'data-flow', prompt: 'Trace the amount `-2` from the input array until it changes the running balance. Explain how the shared state lets the next entry continue from that result.', answerKey: null, rubric: [
        { id: 'copy', point: '`normalizeEntries` makes a new entry object and converts the amount to the number -2.', weight: 2 },
        { id: 'filter', point: '`isUsable` keeps -2 because it is finite and nonzero.', weight: 2 },
        { id: 'advance', point: '`advance` reads the next queued entry, increments the closed-over cursor, and passes the entry to `ledger.record`.', weight: 3 },
        { id: 'balance', point: '`record` adds -2 to the prior balance of 5, producing 3, and stores that balance in history.', weight: 3 },
      ], graderContext: [
        { file: 'src/policy.js', name: 'normalizeEntries' }, { file: 'src/policy.js', name: 'isUsable' },
        { file: 'src/shift.js', name: 'advance' }, { file: 'src/ledger.js', name: 'record' },
      ] },
    ],
  },
  {
    id: 'js-s3-packets', conceptId: 'js-arrays', entry: 'src/index.js', sizeTier: 'small',
    files: {
      'src/source.js': `export function readPackets() {
  return [
    { code: "A4", weight: 7, ready: true },
    { code: "B2", weight: 3, ready: false },
    { code: "C9", weight: 5, ready: true },
  ];
}

export function countPackets(packets) {
  return packets.length;
}

export function findPacket(packets, code) {
  return packets.find((packet) => packet.code === code);
}

export function copyPackets(packets) {
  return packets.map((packet) => ({ ...packet }));
}
`,
      'src/select.js': `export function readyPackets(packets) {
  return packets.filter((packet) => packet.ready);
}

export function heavyPackets(packets, minimum) {
  return packets.filter((packet) => packet.weight >= minimum);
}

export function totalWeight(packets) {
  return packets.reduce((sum, packet) => sum + packet.weight, 0);
}

export function packetCodes(packets) {
  return packets.map((packet) => packet.code);
}
`,
      'src/rank.js': `export function rankPackets(packets) {
  return [...packets].sort((left, right) => right.weight - left.weight);
}

export function topPacket(packets) {
  return rankPackets(packets)[0];
}

export function rankCodes(packets) {
  return rankPackets(packets).map((packet) => packet.code);
}

export function weakestPacket(packets) {
  return rankPackets(packets).at(-1);
}
`,
      'src/report.js': `import { readyPackets, totalWeight } from "./select.js";
import { rankCodes } from "./rank.js";

export function buildReport(packets) {
  const ready = readyPackets(packets);
  return {
    readyCodes: rankCodes(ready),
    readyWeight: totalWeight(ready),
    count: ready.length,
  };
}

export function formatReport(report) {
  return report.readyCodes.join(",") + ":" + report.readyWeight;
}

export function summary(report) {
  return report.count + " ready";
}
`,
      'src/index.js': `import { readPackets, copyPackets } from "./source.js";
import { buildReport, formatReport } from "./report.js";

export function main() {
  const original = readPackets();
  const working = copyPackets(original);
  const report = buildReport(working);
  const line = formatReport(report);
  console.log(line);
  return line;
}

export function sourceCodes() {
  return readPackets().map((packet) => packet.code);
}

export function packetCount() {
  return readPackets().length;
}
`,
    },
    trace: [
      { file: 'src/index.js', name: 'main' }, { file: 'src/source.js', name: 'readPackets' },
      { file: 'src/source.js', name: 'copyPackets' }, { file: 'src/report.js', name: 'buildReport' },
      { file: 'src/select.js', name: 'readyPackets' }, { file: 'src/rank.js', name: 'rankCodes' },
    ],
    driver: `import { main } from "./src/index.js";\nmain();`, output: 'A4,C9:12',
    questions: [
      { type: 'predict_output', prompt: 'What line is printed by this driver?', code: true, answerKey: null },
      { type: 'ordered_trace', prompt: 'Trace how the input records become the ready report, listing the cross-file calls in execution order.', answerKey: { steps: null } },
      { type: 'click_function', prompt: 'Click the function that sorts a copied array by numeric weight.', answerKey: { file: 'src/rank.js', name: 'rankPackets' } },
      { type: 'click_line', prompt: 'Click the filter condition that decides whether a packet enters the report.', answerKey: { file: 'src/select.js', range: [2, 2] } },
      { type: 'mcq', prompt: 'Why does `original` retain its original order after `main()` builds the report?', choices: ['`rankPackets` sorts a spread-created copy.', '`filter` reverses its input before returning.', '`copyPackets` stores records in a Set.', '`formatReport` sorts the source array.'], correct: 0 },
      { type: 'multi_select', prompt: 'Which statements about this pipeline are true?', choices: ['The B2 packet is filtered out because it is not ready.', 'The ready weights sum to 12.', 'The output code order is based on descending weight.', 'The source array is sorted in place.'], correct: [0, 1, 2] },
      { type: 'short_answer', prompt: 'What is the combined weight of the ready packets?', accept: ['12'], match: 'number' },
      { type: 'ordered_trace', prompt: 'Trace the selected records to the string that joins their codes.', answerKey: { steps: [
        { file: 'src/index.js', name: 'main' }, { file: 'src/report.js', name: 'buildReport' },
        { file: 'src/select.js', name: 'readyPackets' }, { file: 'src/rank.js', name: 'rankCodes' },
        { file: 'src/rank.js', name: 'rankPackets' }, { file: 'src/report.js', name: 'formatReport' },
      ] } },
      { type: 'free_text', task: 'codebase-summary', prompt: 'Explain what each module contributes to the packet report and how `main()` builds the final line. Include why the ranking does not mutate the initial source order.', answerKey: null, rubric: [
        { id: 'source', point: '`readPackets` provides the source records and `copyPackets` creates new outer records for the working collection.', weight: 2 },
        { id: 'selection', point: '`buildReport` selects only ready packets before calculating codes and total weight.', weight: 3 },
        { id: 'ranking', point: '`rankPackets` sorts a spread copy with a numeric comparator, preserving the passed array order.', weight: 3 },
        { id: 'format', point: '`formatReport` joins ranked ready codes and appends the ready weight; `main` logs and returns that string.', weight: 2 },
      ] },
      { type: 'free_text', task: 'data-flow', prompt: 'Trace packet A4 from the source through selection and ranking into the final report. Explain why its position in the result is determined by its weight.', answerKey: null, rubric: [
        { id: 'input', point: '`readPackets` supplies A4 with weight 7 and `ready: true`.', weight: 2 },
        { id: 'copy', point: '`copyPackets` creates a new outer record for the working array while preserving its values.', weight: 2 },
        { id: 'filter', point: '`readyPackets` keeps A4 because its ready flag is true.', weight: 2 },
        { id: 'rank', point: '`rankPackets` orders the selected records by descending numeric weight, so A4 precedes C9.', weight: 3 },
      ], graderContext: [
        { file: 'src/source.js', name: 'readPackets' }, { file: 'src/source.js', name: 'copyPackets' },
        { file: 'src/select.js', name: 'readyPackets' }, { file: 'src/rank.js', name: 'rankPackets' },
        { file: 'src/report.js', name: 'formatReport' },
      ] },
    ],
  },
  {
    id: 'js-s3-monthly', conceptId: 'js-dates', entry: 'src/index.js', sizeTier: 'small',
    files: {
      'src/clock.js': `export function parseInstant(value) {
  const result = new Date(value);
  if (Number.isNaN(result.getTime())) throw new RangeError("Bad timestamp");
  return result;
}

export function utcDay(value) {
  return parseInstant(value).toISOString().slice(0, 10);
}

export function instantKey(value) {
  return parseInstant(value).getTime();
}

export function sameInstant(left, right) {
  return instantKey(left) === instantKey(right);
}
`,
      'src/events.js': `export function readEvents() {
  return [
    { id: 1, at: "2024-01-31T20:00:00-04:00", amount: 5 },
    { id: 2, at: "2024-02-01T09:00:00Z", amount: 7 },
    { id: 3, at: "2024-02-29T12:00:00Z", amount: 3 },
  ];
}

export function countEvents(events) {
  return events.length;
}

export function totalAmount(events) {
  return events.reduce((sum, event) => sum + event.amount, 0);
}
`,
      'src/group.js': `import { utcDay } from "./clock.js";

export function byUtcDay(events) {
  const groups = new Map();
  for (const event of events) {
    const day = utcDay(event.at);
    const rows = groups.get(day) ?? [];
    rows.push(event);
    groups.set(day, rows);
  }
  return groups;
}

export function totalsByDay(events) {
  return [...byUtcDay(events)].map(([day, rows]) => ({
    day,
    amount: rows.reduce((sum, row) => sum + row.amount, 0),
  }));
}

export function groupCount(events) {
  return byUtcDay(events).size;
}
`,
      'src/report.js': `import { totalsByDay } from "./group.js";

export function monthlyReport(events) {
  return totalsByDay(events)
    .filter((row) => row.day.startsWith("2024-02"))
    .sort((left, right) => left.day.localeCompare(right.day));
}

export function formatMonthly(rows) {
  return rows.map((row) => row.day + "=" + row.amount).join("|");
}

export function reportTotal(rows) {
  return rows.reduce((sum, row) => sum + row.amount, 0);
}
`,
      'src/index.js': `import { readEvents, totalAmount } from "./events.js";
import { monthlyReport, formatMonthly, reportTotal } from "./report.js";

export function main() {
  const events = readEvents();
  const rows = monthlyReport(events);
  const output = formatMonthly(rows);
  console.log(output);
  return { output, monthTotal: reportTotal(rows), allEvents: totalAmount(events) };
}

export function reportFor(events) {
  return formatMonthly(monthlyReport(events));
}

export function eventCount() {
  return readEvents().length;
}
`,
    },
    trace: [
      { file: 'src/index.js', name: 'main' }, { file: 'src/events.js', name: 'readEvents' },
      { file: 'src/report.js', name: 'monthlyReport' }, { file: 'src/group.js', name: 'totalsByDay' },
      { file: 'src/group.js', name: 'byUtcDay' }, { file: 'src/clock.js', name: 'utcDay' }, { file: 'src/clock.js', name: 'parseInstant' },
    ],
    driver: `import { main } from "./src/index.js";\nconst result = main();\nconsole.log(result.monthTotal, result.allEvents);`, output: '2024-02-01=12|2024-02-29=3\n15 15',
    questions: [
      { type: 'predict_output', prompt: 'What two lines are printed by this driver?', code: true, answerKey: null },
      { type: 'ordered_trace', prompt: 'Trace one timestamp from the source data through grouping and into the monthly report.', answerKey: { steps: null } },
      { type: 'click_function', prompt: 'Click the function that converts an input timestamp into a stable UTC calendar date.', answerKey: { file: 'src/clock.js', name: 'utcDay' } },
      { type: 'click_line', prompt: 'Click the filter that excludes rows outside the requested month.', answerKey: { file: 'src/report.js', range: [5, 5] } },
      { type: 'mcq', prompt: 'Why does the first event belong to February in the report?', choices: ['Its explicit -04:00 offset makes the instant February 1 in UTC.', 'The day grouping ignores offsets and adds one day.', 'The date parser uses the local time zone of the reader.', 'The event is moved because its ID is 1.'], correct: 0 },
      { type: 'multi_select', prompt: 'Which statements about the pipeline are true?', choices: ['Events are grouped using a UTC date string.', 'Amounts from events grouped on one UTC day are summed.', 'The final report includes only February 2024 rows.', 'The grouping uses the machine’s local date getters.'], correct: [0, 1, 2] },
      { type: 'short_answer', prompt: 'What is the sum of all event amounts before filtering to the month?', accept: ['15'], match: 'number' },
      { type: 'ordered_trace', prompt: 'Trace how the first timestamp is turned into a grouping key.', answerKey: { steps: [
        { file: 'src/index.js', name: 'main' }, { file: 'src/report.js', name: 'monthlyReport' }, { file: 'src/group.js', name: 'totalsByDay' },
        { file: 'src/group.js', name: 'byUtcDay' }, { file: 'src/clock.js', name: 'utcDay' }, { file: 'src/clock.js', name: 'parseInstant' },
      ] } },
      { type: 'free_text', task: 'codebase-summary', prompt: 'Summarize how the modules turn timestamped events into the monthly output. Explain why the first event is grouped on February 1 and how filtering occurs.', answerKey: null, rubric: [
        { id: 'clock', point: '`parseInstant` validates timestamps, and `utcDay` derives a UTC date string from the instant.', weight: 3 },
        { id: 'group', point: '`byUtcDay` groups events by that UTC date and `totalsByDay` sums each group.', weight: 3 },
        { id: 'report', point: '`monthlyReport` keeps rows whose UTC day starts with `2024-02` and sorts them by day.', weight: 2 },
        { id: 'entry', point: '`main` obtains events, formats the monthly rows, logs the output, and returns totals.', weight: 2 },
      ] },
      { type: 'free_text', task: 'data-flow', prompt: 'Trace the first event’s timestamp to its bucket and explain how its amount affects the final month total.', answerKey: null, rubric: [
        { id: 'instant', point: 'The timestamp `2024-01-31T20:00:00-04:00` resolves to `2024-02-01T00:00:00.000Z`.', weight: 3 },
        { id: 'key', point: '`utcDay` uses the ISO UTC date portion, so the event is grouped under `2024-02-01`.', weight: 3 },
        { id: 'sum', point: '`totalsByDay` adds the event amount 5 to the amount 7 in its UTC-day group, producing 12.', weight: 2 },
        { id: 'filter', point: 'The February row remains in `monthlyReport` and contributes to the report total.', weight: 2 },
      ], graderContext: [
        { file: 'src/events.js', name: 'readEvents' }, { file: 'src/clock.js', name: 'parseInstant' },
        { file: 'src/clock.js', name: 'utcDay' }, { file: 'src/group.js', name: 'byUtcDay' },
        { file: 'src/group.js', name: 'totalsByDay' }, { file: 'src/report.js', name: 'monthlyReport' },
      ] },
    ],
  },
];

const packPath = new URL('../js/pack.json', import.meta.url);
const pack = JSON.parse((await import('node:fs')).readFileSync(packPath, 'utf8'));
const ids = new Set(codebases.map((repo) => repo.id));
pack.questions = pack.questions.filter((question) => question.stage !== 3 || !ids.has(question.codeRef?.repoId));
pack.repoIds = pack.repoIds.filter((repoId) => !ids.has(repoId));

for (const codebase of codebases) {
  const root = new URL(`../js/repos/${codebase.id}/`, import.meta.url);
  rmSync(root, { recursive: true, force: true });
  const symbols = [];
  for (const [file, source] of Object.entries(codebase.files)) {
    const target = new URL(`files/${file}`, root);
    mkdirSync(dirname(target.pathname), { recursive: true });
    writeFileSync(target, source);
    const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
    const line = (pos) => sf.getLineAndCharacterOfPosition(pos).line + 1;
    const collect = (node) => {
      if (ts.isFunctionDeclaration(node) && node.name) symbols.push({ file, name: node.name.text, kind: 'function', range: [line(node.getStart(sf)), line(node.end)] });
      if (ts.isReturnStatement(node) && node.expression && ts.isObjectLiteralExpression(node.expression))
        for (const method of node.expression.properties)
          if (ts.isMethodDeclaration(method) && ts.isIdentifier(method.name)) symbols.push({ file, name: method.name.text, kind: 'method', range: [line(method.getStart(sf)), line(method.end)] });
      ts.forEachChild(node, collect);
    };
    collect(sf);
  }
  const summaryRubric = codebase.questions.find((question) => question.task === 'codebase-summary').rubric;
  writeFileSync(new URL('repo.json', root), `${JSON.stringify({ id: codebase.id, language: 'js', sizeTier: 'small', symbols, summaryRubric }, null, 2)}\n`);
  pack.repoIds.push(codebase.id);
  codebase.questions.forEach((item, index) => {
    const qid = `${codebase.id}-q${String(index + 1).padStart(2, '0')}`;
    const prompt = item.code ? `${item.prompt}\n\n\`\`\`js\n${codebase.driver}\n\`\`\`` : item.prompt;
    const key = Object.hasOwn(item, 'answerKey') ? item.answerKey : (Object.hasOwn(item, 'correct') ? { correct: item.correct } : Object.hasOwn(item, 'accept') ? { accept: item.accept, match: item.match } : undefined);
    const answerKey = key?.steps === null ? { steps: codebase.trace } : key;
    const base = { id: qid, conceptIds: [codebase.conceptId], stage: 3, type: item.type, prompt, codeRef: { repoId: codebase.id, file: codebase.entry }, answerKey, hints: ['Follow the values and calls across the repository.', 'Use the imports and return values to resolve the next step.'], difficulty: index < 3 ? 2 : index < 7 ? 3 : 4 };
    if (item.type === 'mcq' || item.type === 'multi_select') pack.questions.push({ ...base, choices: item.choices });
    else if (item.type === 'free_text') pack.questions.push({ ...base, rubric: item.rubric, task: item.task, graderContext: item.graderContext ?? Object.keys(codebase.files).map((file) => ({ file })) });
    else pack.questions.push(base);
  });
}

writeFileSync(packPath, `${JSON.stringify(pack, null, 2)}\n`);
