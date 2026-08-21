import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import ts from 'typescript';

const exercises = [
  {
    id: 'js-s2-basket', conceptId: 'js-values-copy', path: 'src/basket.js',
    source: `const catalog = [
  { id: "tea", price: 5, details: { origin: "Assam" } },
  { id: "rice", price: 8, details: { origin: "Basmati" } },
];

function findProduct(id) {
  return catalog.find((product) => product.id === id);
}

export function copyLine(line) {
  return { ...line };
}

export function createBasket() {
  const lines = new Map();

  function add(id, quantity = 1) {
    const product = findProduct(id);
    if (!product) throw new Error("Unknown product");
    const existing = lines.get(id);
    const next = existing
      ? { ...existing, quantity: existing.quantity + quantity }
      : { product, quantity };
    lines.set(id, next);
    return next;
  }

  function get(id) {
    return lines.get(id);
  }

  function snapshot() {
    return [...lines.values()].map((line) => copyLine(line));
  }

  function countUnits() {
    return [...lines.values()].reduce((sum, line) => sum + line.quantity, 0);
  }

  function total() {
    return [...lines.values()].reduce(
      (sum, line) => sum + line.product.price * line.quantity,
      0,
    );
  }

  return { add, get, snapshot, countUnits, total };
}

export function describeLine(line) {
  return line.product.id + ":" + line.quantity;
}

export function catalogSize() {
  return catalog.length;
}
`,
    questions: [
      { type: 'click_function', prompt: 'In `src/basket.js`, click the function that creates a new outer object while retaining unchanged nested references.', key: { file: 'src/basket.js', name: 'copyLine' } },
      { type: 'click_line', prompt: 'In `src/basket.js`, click the line that creates a fresh object when an item is first added.', key: { file: 'src/basket.js', range: [23, 23] } },
      { type: 'mcq', prompt: 'After `const line = basket.add("tea", 1)`, which identity statement is true for the saved line?', choices: ['The line and catalog product are different outer objects.', 'The line is the catalog product itself.', 'The line is a string key in the Map.', 'The catalog entry is recreated on every read.'], correct: 0 },
      { type: 'multi_select', prompt: 'Which statements about `snapshot()` are true?', choices: ['It returns a new array.', 'Each line gets a new outer object.', 'Nested `product` objects are deep-cloned.', 'The saved basket lines are not replaced by the snapshots.'], correct: [0, 1, 3] },
      { type: 'short_answer', prompt: 'If one tea is added and then two more are added, how many units does `countUnits()` return?', accept: ['3'], match: 'number' },
      { type: 'spot_error', prompt: 'A caller expects a copied line to have independent product details. Click the line that makes only a shallow copy.\n\n```js\nexport function copyLine(line) {\n  return { ...line };\n}\n```', lines: [2] },
    ],
  },
  {
    id: 'js-s2-scope', conceptId: 'js-scope', path: 'src/roster.js',
    source: `const members = ["Asha", "Bo", "Chen"];

export function makeRoster() {
  let cursor = 0;
  const audit = [];

  function next() {
    if (cursor >= members.length) return undefined;
    const member = members[cursor];
    cursor += 1;
    audit.push(member);
    return member;
  }

  function remaining() {
    return members.length - cursor;
  }

  function history() {
    return audit.slice();
  }

  return { next, remaining, history };
}

export function preview() {
  var label = "preview";
  if (members.length > 0) {
    let current = members[0];
    label = current;
  }
  return label;
}

export function firstMember() {
  return members[0];
}

export function memberCount() {
  return members.length;
}

export function formatRemaining(roster) {
  return String(roster.remaining()) + " left";
}

export function isComplete(roster) {
  return roster.remaining() === 0;
}
`,
    questions: [
      { type: 'click_function', prompt: 'In `src/roster.js`, click the function whose local cursor survives between calls through a returned function.', key: { file: 'src/roster.js', name: 'makeRoster' } },
      { type: 'click_line', prompt: 'In `src/roster.js`, click the declaration that limits `current` to the conditional block.', key: { file: 'src/roster.js', range: [29, 29] } },
      { type: 'mcq', prompt: 'Why can `next()` read and update `cursor` after `makeRoster()` returns?', choices: ['The returned function closes over the factory call\'s lexical bindings.', '`cursor` is copied onto the global object.', 'The array index is stored in the function name.', 'Calling a nested function restarts its parent.'], correct: 0 },
      { type: 'multi_select', prompt: 'Which statements about the scopes in `preview()` are true?', choices: ['`label` is scoped to the function.', '`current` is available after the `if` block.', '`var label` is visible throughout the function body.', '`members` is a local variable of `preview()`.'], correct: [0, 2] },
      { type: 'short_answer', prompt: 'What string does `preview()` return?', accept: ['Asha'], match: 'exact' },
      { type: 'spot_error', prompt: 'This code must return the block value after the conditional. Click the declaration that cannot be read from the return statement.\n\n```js\nfunction choose(flag) {\n  if (flag) {\n    let current = "ready";\n  }\n  return current;\n}\n```', lines: [3] },
    ],
  },
  {
    id: 'js-s2-fees', conceptId: 'js-functions', path: 'src/fees.js',
    source: `const rates = { standard: 0.08, reduced: 0.03 };

function rateFor(kind = "standard") {
  return rates[kind] ?? rates.standard;
}

export function lineFee(amount, kind, ...adjustments) {
  const adjusted = adjustments.reduce((sum, value) => sum + value, amount);
  return Math.round(adjusted * rateFor(kind) * 100) / 100;
}

export function invoiceFee(lines = []) {
  return lines.reduce((sum, line) => {
    return sum + lineFee(line.amount, line.kind, ...(line.adjustments ?? []));
  }, 0);
}

export function withMinimum(fee, minimum = 1) {
  return Math.max(fee, minimum);
}

export function describeFee(fee, label = "fee") {
  return label + ": " + fee.toFixed(2);
}

export function feeForExample() {
  return lineFee(10, undefined, 2);
}

export function feeForZero() {
  return withMinimum(0, 0);
}

export function emptyInvoice() {
  return invoiceFee();
}

export function rateKinds() {
  return Object.keys(rates);
}

export function hasRate(kind) {
  return Object.hasOwn(rates, kind);
}
`,
    questions: [
      { type: 'click_function', prompt: 'In `src/fees.js`, click the function that gathers optional trailing adjustments.', key: { file: 'src/fees.js', name: 'lineFee' } },
      { type: 'click_line', prompt: 'In `src/fees.js`, click the expression that supplies the default rate when the kind is omitted.', key: { file: 'src/fees.js', range: [4, 4] } },
      { type: 'mcq', prompt: 'What does `lineFee(10, undefined, 2)` use for its rate?', choices: ['The standard rate, because undefined activates the default.', 'The reduced rate, because 2 is the first adjustment.', 'A zero rate, because the kind is missing.', 'It throws before calling `rateFor`.'], correct: 0 },
      { type: 'multi_select', prompt: 'Which statements about the function parameters are true?', choices: ['`adjustments` is an array.', 'The default `kind` is used when it is undefined.', 'The default `minimum` is used when it is 0.', 'The rest parameter must follow other parameters.'], correct: [0, 1, 3] },
      { type: 'short_answer', prompt: 'What number does `feeForExample()` return?', accept: ['0.96'], match: 'number' },
      { type: 'spot_error', prompt: 'The caller expects a zero minimum to be preserved. Click the expression that replaces zero with the fallback.\n\n```js\nfunction withMinimum(fee, minimum = 1) {\n  return Math.max(fee, minimum || 1);\n}\n```', lines: [2] },
    ],
  },
  {
    id: 'js-s2-session', conceptId: 'js-this', path: 'src/session.js',
    source: `export function createSession(name) {
  return {
    name,
    events: [],
    record(event) {
      this.events.push(event);
      return this.events.length;
    },
    label() {
      return this.name + " (" + this.events.length + ")";
    },
    makeLabelReader() {
      const read = () => this.label();
      return read;
    },
  };
}

export function recordWith(session, event) {
  return session.record.call(session, event);
}

export function recordMany(session, events) {
  return events.map((event) => session.record.call(session, event));
}

export function labelFrom(session) {
  return session.label.call(session);
}

export function bindLabel(session) {
  return session.label.bind(session);
}

export function eventCount(session) {
  return session.events.length;
}

export function emptySession(name) {
  return createSession(name);
}

export function describe(session) {
  return session.makeLabelReader()();
}

export function sessionName(session) {
  return session.name;
}

export function isSession(value) {
  return value && Array.isArray(value.events);
}
`,
    questions: [
      { type: 'click_function', prompt: 'In `src/session.js`, click the method that returns a function using the surrounding method receiver later.', key: { file: 'src/session.js', name: 'makeLabelReader' } },
      { type: 'click_line', prompt: 'In `src/session.js`, click the line where the event method reads the current receiver\'s event list.', key: { file: 'src/session.js', range: [6, 6] } },
      { type: 'mcq', prompt: 'Why does the returned `read` arrow continue to call `label()` on the created session?', choices: ['The arrow captures the surrounding method\'s `this`.', 'Every arrow receives the global object as `this`.', '`bindLabel` changes all methods on the prototype.', 'The returned function stores a copy of the label string.'], correct: 0 },
      { type: 'multi_select', prompt: 'Which statements about the calls in this file are true?', choices: ['`session.record.call(session, event)` supplies `session` as the receiver.', '`bindLabel` returns a function bound to `session`.', 'Extracting `session.label` automatically keeps `session` as its receiver.', 'Calling `session.label()` supplies `session` as its receiver.'], correct: [0, 1, 3] },
      { type: 'short_answer', prompt: 'For a session with name `Ari` and no events, what string does `labelFrom(session)` return?', accept: ['Ari (0)'], match: 'exact' },
      { type: 'spot_error', prompt: 'The callback should record events on the provided session. Click the line where the method is passed without preserving its receiver.\n\n```js\nexport function recordMany(session, events) {\n  return events.map(session.record);\n}\n```', lines: [2] },
    ],
  },
  {
    id: 'js-s2-rankings', conceptId: 'js-arrays', path: 'src/rankings.js',
    source: `const entries = [
  { name: "Ivo", points: 12, active: true },
  { name: "Mina", points: 4, active: false },
  { name: "Tariq", points: 9, active: true },
];

export function rankEntries(input) {
  return [...input].sort((left, right) => right.points - left.points);
}

export function activeEntries(input) {
  return input.filter((entry) => entry.active);
}

export function totalPoints(input) {
  return input.reduce((sum, entry) => sum + entry.points, 0);
}

export function podium(input) {
  return rankEntries(input).slice(0, 2).map((entry) => entry.name);
}

export function sourceNames() {
  return entries.map((entry) => entry.name);
}

export function sortedNames() {
  return rankEntries(entries).map((entry) => entry.name);
}

export function firstActive(input) {
  return input.find((entry) => entry.active);
}

export function pointsAbove(input, threshold) {
  return input.filter((entry) => entry.points > threshold).length;
}

export function summarize(input) {
  return { count: input.length, total: totalPoints(input) };
}

export function examplePodium() {
  return podium(entries);
}
`,
    questions: [
      { type: 'click_function', prompt: 'In `src/rankings.js`, click the function that creates a reordered copy before sorting.', key: { file: 'src/rankings.js', name: 'rankEntries' } },
      { type: 'click_line', prompt: 'In `src/rankings.js`, click the comparison that orders higher point totals first.', key: { file: 'src/rankings.js', range: [8, 8] } },
      { type: 'mcq', prompt: 'What order does `examplePodium()` return?', choices: ['Ivo, Tariq', 'Tariq, Ivo', 'Mina, Tariq', 'Mina, Ivo'], correct: 1 },
      { type: 'multi_select', prompt: 'Which statements about these helpers are true?', choices: ['`rankEntries` does not sort the input array itself.', '`activeEntries` creates an array of matching entries.', '`totalPoints` sums each entry once.', '`podium` returns every entry name.'], correct: [0, 1, 2] },
      { type: 'short_answer', prompt: 'What is the total point count across all three entries?', accept: ['25'], match: 'number' },
      { type: 'spot_error', prompt: 'The numeric entries should sort from largest to smallest. Click the line that uses the default string comparison.\n\n```js\nexport function rankEntries(input) {\n  return [...input].sort();\n}\n```', lines: [2] },
    ],
  },
  {
    id: 'js-s2-registry', conceptId: 'js-collections', path: 'src/registry.js',
    source: `export function createRegistry() {
  const records = new Map();
  const labels = new Set();
  const metadata = new WeakMap();

  function add(record, label) {
    records.set(record.id, record);
    labels.add(label);
    metadata.set(record, { created: true });
    return records.size;
  }

  function find(id) {
    return records.get(id);
  }

  function hasLabel(label) {
    return labels.has(label);
  }

  function describe(record) {
    return metadata.get(record)?.created === true;
  }

  function counts() {
    return { records: records.size, labels: labels.size };
  }

  function remove(id, label) {
    labels.delete(label);
    return records.delete(id);
  }

  return { add, find, hasLabel, describe, counts, remove };
}

export function sampleRecord(id) {
  return { id, name: "sample" };
}

export function labelKey(record) {
  return String(record.id);
}

export function isRecord(value) {
  return value !== null && typeof value === "object";
}

export function emptyCounts(registry) {
  return registry.counts();
}

export function recordName(registry, id) {
  return registry.find(id)?.name;
}
`,
    questions: [
      { type: 'click_function', prompt: 'In `src/registry.js`, click the function that creates the registry and its three collections.', key: { file: 'src/registry.js', name: 'createRegistry' } },
      { type: 'click_line', prompt: 'In `src/registry.js`, click the line that uses the record object as a weak key.', key: { file: 'src/registry.js', range: [9, 9] } },
      { type: 'mcq', prompt: 'If two distinct record objects both have `id: 3`, which value is used as the `Map` key?', choices: ['The `id` number 3.', 'Each record object itself.', 'The name `sample`.', 'The index of the record in a Set.'], correct: 0 },
      { type: 'multi_select', prompt: 'Which statements about the collections are true?', choices: ['`records` is keyed by record ID.', '`labels` stores each label once.', '`metadata` accepts primitive keys.', '`records.get(id)` returns the stored record.'], correct: [0, 1, 3] },
      { type: 'short_answer', prompt: 'How many unique labels remain after adding two records with the same label?', accept: ['1'], match: 'number' },
      { type: 'spot_error', prompt: 'The registry should retrieve metadata for the original object key. Click the lookup that substitutes a different object.\n\n```js\nconst record = { id: 3 };\nmetadata.set(record, { created: true });\nmetadata.get({ id: 3 });\n```', lines: [3] },
    ],
  },
  {
    id: 'js-s2-receipts', conceptId: 'js-promises', path: 'src/receipts.js',
    source: `export function loadReceipt(id, store) {
  return Promise.resolve().then(() => {
    const receipt = store.get(id);
    if (!receipt) throw new Error("Missing receipt");
    return receipt;
  });
}

export function totalFor(id, store) {
  return loadReceipt(id, store).then((receipt) => receipt.lines
    .reduce((sum, line) => sum + line.amount, 0));
}

export function loadMany(ids, store) {
  return Promise.all(ids.map((id) => loadReceipt(id, store)));
}

export function settledMany(ids, store) {
  return Promise.allSettled(ids.map((id) => loadReceipt(id, store)));
}

export function firstAvailable(ids, store) {
  return Promise.race(ids.map((id) => loadReceipt(id, store)));
}

export function summary(id, store) {
  return totalFor(id, store).then((amount) => ({ id, amount }));
}

export function recover(id, store) {
  return totalFor(id, store).catch(() => 0);
}

export function isReceipt(value) {
  return value && Array.isArray(value.lines);
}

export function lineCount(receipt) {
  return receipt.lines.length;
}

export function identity(value) {
  return Promise.resolve(value);
}
`,
    questions: [
      { type: 'click_function', prompt: 'In `src/receipts.js`, click the function that combines all inputs while rejecting if any one rejects.', key: { file: 'src/receipts.js', name: 'loadMany' } },
      { type: 'click_line', prompt: 'In `src/receipts.js`, click the line that converts a missing store entry into a rejected promise.', key: { file: 'src/receipts.js', range: [5, 5] } },
      { type: 'mcq', prompt: 'If one ID is missing, what does `settledMany` return after all requests settle?', choices: ['A fulfilled array with one result object per input.', 'A rejected promise with no information about other inputs.', 'The missing receipt as `undefined` only.', 'Whichever request finishes first.'], correct: 0 },
      { type: 'multi_select', prompt: 'Which statements about these helpers are true?', choices: ['`Promise.all` preserves input order in its fulfillment array.', '`Promise.allSettled` reports each input outcome.', '`Promise.race` waits for every input before settling.', '`recover` turns a rejection into a fulfillment with 0.'], correct: [0, 1, 3] },
      { type: 'short_answer', prompt: 'What number does `recover` fulfill with when `totalFor` rejects?', accept: ['0'], match: 'number' },
      { type: 'spot_error', prompt: 'The caller expects errors from the receipt lookup to remain rejected. Click the handler that converts them into a successful value.\n\n```js\nexport function recover(id, store) {\n  return totalFor(id, store).catch(() => 0);\n}\n```', lines: [2] },
    ],
  },
  {
    id: 'js-s2-calendar', conceptId: 'js-dates', path: 'src/calendar.js',
    source: `const opening = new Date("2024-01-01T00:00:00Z");
const closing = new Date("2024-02-01T00:00:00Z");

export function parseInstant(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new RangeError("Invalid instant");
  return date;
}

export function isOpen(value) {
  const instant = parseInstant(value);
  return instant >= opening && instant < closing;
}

export function utcLabel(value) {
  return parseInstant(value).toISOString();
}

export function millisecondsBetween(start, end) {
  return parseInstant(end).getTime() - parseInstant(start).getTime();
}

export function dayOfMonth(value) {
  return parseInstant(value).getUTCDate();
}

export function month(value) {
  return parseInstant(value).getUTCMonth() + 1;
}

export function sameInstant(left, right) {
  return parseInstant(left).getTime() === parseInstant(right).getTime();
}

export function monthStart(year, monthNumber) {
  return new Date(Date.UTC(year, monthNumber - 1, 1));
}

export function isOpeningDay(value) {
  return dayOfMonth(value) === 1;
}

export function windowLength() {
  return millisecondsBetween(opening.toISOString(), closing.toISOString());
}
`,
    questions: [
      { type: 'click_function', prompt: 'In `src/calendar.js`, click the function that validates and constructs a timestamp from input.', key: { file: 'src/calendar.js', name: 'parseInstant' } },
      { type: 'click_line', prompt: 'In `src/calendar.js`, click the upper-bound comparison that excludes the closing instant.', key: { file: 'src/calendar.js', range: [13, 13] } },
      { type: 'mcq', prompt: 'Is the exact timestamp `2024-02-01T00:00:00Z` inside the open window?', choices: ['Yes, both boundaries are inclusive.', 'No, the closing boundary is exclusive.', 'Yes, only the date portion is compared.', 'No, because UTC timestamps are invalid.'], correct: 1 },
      { type: 'multi_select', prompt: 'Which statements about this file are true?', choices: ['`toISOString()` formats in UTC.', '`getUTCDate()` is independent of the machine’s local zone.', 'The window includes its opening instant.', 'The window includes its closing instant.'], correct: [0, 1, 2] },
      { type: 'short_answer', prompt: 'What UTC day-of-month does `dayOfMonth("2024-01-31T20:00:00-04:00")` return?', accept: ['1'], match: 'number' },
      { type: 'spot_error', prompt: 'The boundary should represent the first instant of the next month in UTC. Click the line using a local-time constructor.\n\n```js\nfunction monthStart(year, monthNumber) {\n  return new Date(year, monthNumber - 1, 1);\n}\n```', lines: [2] },
    ],
  },
];

const repoRoot = new URL('../js/repos/', import.meta.url);
const packPath = new URL('../js/pack.json', import.meta.url);
const pack = JSON.parse((await import('node:fs')).readFileSync(packPath, 'utf8'));
const ids = new Set(exercises.map((exercise) => exercise.id));
pack.questions = pack.questions.filter((question) => question.stage !== 2);
pack.repoIds = pack.repoIds.filter((id) => !ids.has(id));
for (const exercise of exercises) {
  const root = new URL(`${exercise.id}/`, repoRoot);
  rmSync(root, { recursive: true, force: true });
  const sourcePath = new URL(`files/${exercise.path}`, root);
  mkdirSync(dirname(sourcePath.pathname), { recursive: true });
  writeFileSync(sourcePath, exercise.source);
  const sf = ts.createSourceFile(exercise.path, exercise.source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const symbols = [];
  const line = (position) => sf.getLineAndCharacterOfPosition(position).line + 1;
  const collect = (node) => {
    if (ts.isFunctionDeclaration(node) && node.name) symbols.push({ file: exercise.path, name: node.name.text, kind: 'function', range: [line(node.getStart(sf)), line(node.end)] });
    if (ts.isReturnStatement(node) && node.expression && ts.isObjectLiteralExpression(node.expression)) {
      for (const member of node.expression.properties) {
        if (ts.isMethodDeclaration(member) && ts.isIdentifier(member.name))
          symbols.push({ file: exercise.path, name: member.name.text, kind: 'method', range: [line(member.getStart(sf)), line(member.end)] });
      }
    }
    ts.forEachChild(node, collect);
  };
  collect(sf);
  writeFileSync(new URL('repo.json', root), `${JSON.stringify({ id: exercise.id, language: 'js', sizeTier: 'file', symbols }, null, 2)}\n`);
  pack.repoIds.push(exercise.id);
  exercise.questions.forEach((item, index) => {
    const id = `${exercise.id}-q${String(index + 1).padStart(2, '0')}`;
    const base = { id, conceptIds: [exercise.conceptId], stage: 2, prompt: item.prompt, codeRef: { repoId: exercise.id, file: exercise.path }, hints: ['Follow the values and calls involved in the described behavior.', 'Compare the relevant operation with the expected behavior.'], difficulty: [1, 2, 2, 3, 3, 4][index] };
    if (item.type === 'mcq' || item.type === 'multi_select') {
      pack.questions.push({ ...base, type: item.type, choices: item.choices, answerKey: { correct: item.type === 'mcq' ? item.correct : item.correct } });
    } else if (item.type === 'short_answer') {
      pack.questions.push({ ...base, type: item.type, answerKey: { accept: item.accept, match: item.match } });
    } else if (item.type === 'click_line') {
      pack.questions.push({ ...base, type: item.type, answerKey: item.key });
    } else if (item.type === 'click_function') {
      pack.questions.push({ ...base, type: item.type, answerKey: item.key });
    } else if (item.type === 'spot_error') {
      pack.questions.push({ ...base, type: item.type, answerKey: { lines: item.lines } });
    }
  });
}
writeFileSync(packPath, `${JSON.stringify(pack, null, 2)}\n`);
