const L = (...lines) => lines.join('\n');
const fence = (code) => '```js\n' + code + '\n```';
const q = (text, code) => text + '\n\n' + fence(code);

// ---------- js-this ----------
const thisCounter = L(
  'const counter = {',
  '  count: 0,',
  '  increment() { this.count += 1; },',
  '};',
  'const { increment } = counter;',
  'increment();',
  'increment();',
  'console.log(counter.count);',
);
const thisLogger = L(
  'const logger = {',
  '  prefix: "[app]",',
  '  format(msg) { return `${this.prefix} ${msg}`; },',
  '};',
  'const lines = ["start", "stop"].map(logger.format);',
  'console.log(lines[0]);',
);
const thisBind = L(
  'function tagOf() { return this.tag; }',
  'const a = tagOf.bind({ tag: "A" });',
  'const b = a.bind({ tag: "B" });',
  'const holder = { tag: "C", tagOf: a };',
  'console.log(a(), b(), holder.tagOf(), a.call({ tag: "D" }));',
);

// ---------- js-objects ----------
const objInvoice = L(
  'const invoice = {};',
  'Object.defineProperty(invoice, "id", { value: 42 });',
  'invoice.id = 99;',
  'delete invoice.id;',
  'console.log(invoice.id);',
);
const objSettings = L(
  'const settings = { theme: "dark" };',
  'Object.defineProperty(settings, "token", { value: "k-1", writable: true });',
  'console.log(JSON.stringify(settings));',
);
const objSpread = L(
  'const base = {',
  '  _n: 1,',
  '  get next() { return this._n + 1; },',
  '};',
  'const copy = { ...base };',
  'base._n = 10;',
  'console.log(copy.next, base.next);',
);

// ---------- js-prototypes ----------
const protoInvoice = L(
  'class Invoice {',
  '  constructor(number) { this.number = number; }',
  '  total() { return 100; }',
  '}',
  'const inv = new Invoice(7);',
  'const other = new Invoice(8);',
  'inv.total = () => 5;',
);
const protoTicket = L(
  'class Ticket {',
  '  static issued = 0;',
  '  #id;',
  '  constructor() {',
  '    ___.issued += 1;',
  '    this.#id = Ticket.issued;',
  '  }',
  '  get id() { return this.#id; }',
  '}',
  'const first = new Ticket();',
  'const second = new Ticket();',
  'console.log(first.id, second.id, Ticket.issued);',
);
const protoSavings = L(
  'class Account {',
  '  constructor(owner) { this.owner = owner; }',
  '  describe() { return `Account of ${this.owner}`; }',
  '}',
  'class Savings extends Account {',
  '  describe() { return `${this.describe()} (savings)`; }',
  '}',
  'console.log(new Savings("Ira").describe());',
);

// ---------- js-arrays ----------
const arrSort = L('const ranks = [3, 12, 5];', 'const ordered = ranks.sort();', 'console.log(ordered.join(), ranks.join());');
const arrReduce = L(
  'const orders = [{ c: "ann", t: 5 }, { c: "bo", t: 3 }, { c: "ann", t: 4 }];',
  'const byCustomer = orders.reduce((acc, o) => {',
  '  acc[o.c] = (acc[o.c] ?? 0) + o.t;',
  '  return ___;',
  '}, ___);',
  'console.log(JSON.stringify(byCustomer));',
);
const arrParse = L('const raw = ["10", "20", "30"];', 'const nums = raw.map(parseInt);', 'console.log(nums.reduce((sum, n) => sum + n, 0));');

// ---------- js-collections ----------
const colLookup = L(
  'const lookup = new Map();',
  'lookup.set({ sku: "A" }, 5);',
  'lookup.set({ sku: "A" }, 5);',
  'lookup.set("A", 1);',
  'lookup.set("A", 2);',
  'lookup.set(NaN, 1);',
  'lookup.set(NaN, 2);',
);
const colVisits = L(
  'const visits = [{ user: 1 }, { user: 2 }, { user: 1 }];',
  'const unique = new Set(visits);',
  'console.log(unique.size);',
);
const colWeak = L('let el = { id: 1 };', 'const meta = new WeakMap();', 'meta.set(el, "x");');
const catchName = (expr) => `try { ${expr}; console.log("no error"); } catch (e) { console.log(e.name); }`;

// ---------- js-destructuring ----------
const desDefaults = L('const { port = 8080, host = "local" } = { port: null, host: undefined };', 'console.log(port, host);');
const desSwap = L(
  'let low = 10, high = 3;',
  'if (low > high) [low, high] = [___, ___];',
  'console.log(low, high);',
);
const desCities = L(
  'const users = [{ name: "Ana", profile: { city: "Pune" } }, { name: "Bo" }];',
  'const cities = users.map((u) => u?.profile.city ?? "unknown");',
  'console.log(cities.join());',
);

// ---------- js-modules ----------
const modCounter = L(
  'let calls = 0;',
  'export let count = 0;',
  'export function increment() {',
  '  calls += 1;',
  '  count += 1;',
  '}',
);
const modMain = L(
  'import { count, increment } from "./counter.js";',
  'console.log(count, typeof calls);',
  'increment();',
  'console.log(count);',
  'try { count = 5; } catch (e) { console.log(e.name); }',
);
const modSnippet = L('// counter.js', modCounter, '', '// main.js', modMain);

const ledger = L('export let total = 0;', 'export function add(amount) {', '  total += amount;', '}');
const ledgerMain = L('import { total, add } from "./ledger.js";', 'const before = total;', 'add(5);', 'console.log(before, total);');

const cartJs = 'export const items = [];';
const promoJs = L('import { items } from "./cart.js";', 'items.push("coupon");');
const cartMain = L('import { items } from "./cart.js";', 'import "./promo.js";', 'console.log(items.length);');

const cntJs = L('export let count = 0;', 'export function increment() { count += 1; }');
const cntHead = L('import { count, increment } from "./counter.js";', 'import * as counter from "./counter.js";');
const mod = (body) => ({ files: { 'counter.js': cntJs, 'main.js': cntHead + '\n' + body }, driver: "import './main.js';" });

const cycA = L('import { b } from "./b.js";', 'export const a = "A";', 'console.log("a sees", b);');
const cycB = L('import { a } from "./a.js";', 'export const b = "B";', 'console.log("b sees", a);');
const cycDriver = "try { await import('./main.js'); } catch (e) { console.log(e.name); }";

// ---------- js-errors ----------
const errConfig = L(
  'function readConfig(raw) {',
  '  try {',
  '    return JSON.parse(raw).port;',
  '  } catch {',
  '    return 80;',
  '  } finally {',
  '    console.log("parsed");',
  '  }',
  '}',
  'console.log(readConfig(\'{"port":3000}\'));',
  'console.log(readConfig("{oops"));',
);
const errPick = L(
  'function pick(n) {',
  '  if (n > 3) throw new RangeError("too big");',
  '  return n;',
  '}',
  'function safePick(n) {',
  '  try {',
  '    return pick(n);',
  '  } catch (e) {',
  '    throw new Error(e.message);',
  '  }',
  '}',
  'try { safePick(9); } catch (e) { console.log(e instanceof RangeError ? "retry" : "fatal"); }',
);
const errStatus = L(
  'function status(code) {',
  '  try {',
  '    if (code >= 400) throw new Error("http");',
  '    return "ok";',
  '  } catch (error) {',
  '    return "failed";',
  '  } finally {',
  '    if (code === 404) return "missing";',
  '  }',
  '}',
);

// ---------- js-iterators ----------
const itLines = L(
  'function* readLines() {',
  '  console.log("open");',
  '  yield "a";',
  '  console.log("mid");',
  '  yield "b";',
  '  console.log("close");',
  '}',
  'const lines = readLines();',
  'console.log("created");',
  'lines.next();',
  'lines.next();',
);
const itRoster = L(
  'const roster = {',
  '  names: ["Ana", "Bo", "Cy"],',
  '  *[___]() { ___ this.names; },',
  '};',
  'console.log([...roster].join("-"));',
);
const itCountdown = L(
  'function* countdown(n) {',
  '  try {',
  '    while (n > 0) yield n--;',
  '  } finally {',
  '    console.log("cleanup");',
  '  }',
  '}',
  'for (const n of countdown(5)) {',
  '  if (n < 4) break;',
  '  console.log(n);',
  '}',
  'console.log("done");',
);

export default [
  {
    concept: 'js-this',
    lesson: {
      snippet: L(
        'const user = {',
        '  name: "Ravi",',
        '  label() { return this.name; },',
        '};',
        'const holder = { name: "Kai", label: user.label };',
        'console.log(user.label());',
        'console.log(holder.label());',
        'console.log(user.label.call({ name: "Nia" }));',
      ),
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict what the lesson snippet prints, then run it.',
        difficulty: 1,
        hints: ['In `holder.label()` the object to the left of the dot is `holder`, even though the function was written inside `user`.'],
        verify: { output: 'Ravi\nKai\nNia' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: q('Assume non-strict (sloppy) mode. What does this print, and why?', thisCounter),
        choices: [
          '2, because the method remembers the object it was defined in',
          'NaN, because `this.count` is read from `counter` but the addition fails',
          '0, because the bare call has no receiver, so `counter` is never updated',
          'An error is thrown, because the destructured method is no longer a function',
        ],
        answerKey: { correct: 2 },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            { code: thisCounter, output: '0' },
            { code: thisCounter.replace('const { increment } = counter;\nincrement();\nincrement();', 'counter.increment();\ncounter.increment();'), output: '2' },
            { code: thisCounter.replace('console.log(counter.count);', 'console.log(typeof increment);'), output: 'function' },
          ],
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: q('Assume non-strict (sloppy) mode. `lines[0]` should be `[app] start`, but it comes out as `undefined start`. Click the line responsible.', thisLogger),
        answerKey: { lines: [5] },
        difficulty: 3,
        hints: [],
        verify: { fix: { line: 5, text: 'const lines = ["start", "stop"].map((msg) => logger.format(msg));' }, intended: '[app] start' },
      },
      {
        key: 'd',
        type: 'predict_output',
        prompt: q('Predict the output. All four calls end up using the same `tagOf` function.', thisBind),
        difficulty: 4,
        hints: [],
        verify: { output: 'A A A A' },
      },
    ],
  },
  {
    concept: 'js-objects',
    lesson: {
      gotcha:
        'When Object.defineProperty creates a new property, every omitted flag defaults to false, so it is non-enumerable, non-configurable and (for a data property) read-only unless you opt in. On an existing property, omitted flags keep their current values.',
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Run the lesson snippet in your head first: what are its two output lines?',
        difficulty: 1,
        hints: [],
        verify: { output: '5\n_value,value' },
      },
      {
        key: 'b',
        type: 'short_answer',
        prompt: q('Assume non-strict (sloppy) mode, where a failed assignment or delete is silently ignored. What value does the last line print?', objInvoice),
        answerKey: { accept: ['42'], match: 'number' },
        difficulty: 2,
        hints: ['Flags left out of a descriptor default to false, and two of those flags guard the assignment and the delete.'],
        verify: { checks: [{ code: objInvoice, output: '42' }] },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: q('The settings object should be serialized as `{"theme":"dark","token":"k-1"}`, but the text is missing the token. Click the line responsible.', objSettings),
        answerKey: { lines: [2] },
        difficulty: 3,
        hints: [],
        verify: {
          fix: { line: 2, text: 'Object.defineProperty(settings, "token", { value: "k-1", writable: true, enumerable: true });' },
          intended: '{"theme":"dark","token":"k-1"}',
        },
      },
      {
        key: 'd',
        type: 'mcq',
        prompt: q('What does this print after the copy is made, and why?', objSpread),
        choices: [
          '2 11, because spread read `base.next` once and stored the result as a plain value',
          '11 11, because the copy keeps a getter that reads `base._n`',
          '2 2, because `base._n = 10` creates a new property instead of changing `_n`',
          'undefined 11, because spread skips accessor properties',
        ],
        answerKey: { correct: 0 },
        difficulty: 4,
        hints: ['Spread copies each own enumerable property using an ordinary property read.'],
        verify: {
          checks: [
            { code: objSpread, output: '2 11' },
            { code: objSpread.replace('console.log(copy.next, base.next);', 'const d = Object.getOwnPropertyDescriptor(copy, "next");\nconsole.log(d.value, typeof d.get);'), output: '2 undefined' },
          ],
        },
      },
    ],
  },
  {
    concept: 'js-prototypes',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the three lines the lesson snippet prints, then run it to check.',
        difficulty: 1,
        hints: [],
        verify: { output: 'Milo sound bark\ntrue\nanimal' },
      },
      {
        key: 'b',
        type: 'multi_select',
        prompt: q('After this code runs, which statements are true? Select all that apply.', protoInvoice),
        choices: [
          '`inv.total()` returns 5, because the own property is found before the prototype method',
          '`other.total()` returns 5, because assigning on an instance edits the shared method',
          'After `delete inv.total`, `inv.total()` returns 100 again',
          '`Invoice.prototype.total()` returns 5, because `inv` and the class share one function',
          '`other.hasOwnProperty("total")` is true, because every instance holds a copy of the method',
        ],
        answerKey: { correct: [0, 2] },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            { code: protoInvoice + '\nconsole.log(inv.total());', output: '5' },
            { code: protoInvoice + '\nconsole.log(other.total());', output: '100' },
            { code: protoInvoice + '\ndelete inv.total;\nconsole.log(inv.total());', output: '100' },
            { code: protoInvoice + '\nconsole.log(Invoice.prototype.total());', output: '100' },
            { code: protoInvoice + '\nconsole.log(other.hasOwnProperty("total"));', output: 'false' },
          ],
        },
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: q('Fill the blank so the class counts every ticket it creates, and the code prints `1 2 2`.', protoTicket),
        answerKey: { blanks: [['Ticket', 'this.constructor', 'new.target']] },
        difficulty: 3,
        hints: [],
        verify: { output: '1 2 2' },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: q('A savings account should describe itself as `Account of Ira (savings)`. Instead the program crashes with a stack-overflow error. Click the line responsible.', protoSavings),
        answerKey: { lines: [6] },
        difficulty: 4,
        hints: [],
        verify: { fix: { line: 6, text: '  describe() { return `${super.describe()} (savings)`; }' }, intended: 'Account of Ira (savings)' },
      },
    ],
  },
  {
    concept: 'js-arrays',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Work out what the lesson snippet prints for `scores` and for `passing` and `total`, then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: '8,2,11\n16,22 38' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: q('What does this print, and why?', arrSort),
        choices: [
          '3,5,12 3,12,5, because the numbers are sorted into a copy',
          '12,3,5 3,12,5, because `sort` returns a sorted copy and leaves `ranks` alone',
          '3,5,12 3,5,12, because `sort` compares the numbers and changes `ranks`',
          '12,3,5 12,3,5, because the default order compares strings and `sort` changes `ranks` in place',
        ],
        answerKey: { correct: 3 },
        difficulty: 2,
        hints: ['Compare the strings "12" and "3" one character at a time, and ask whether `ordered` and `ranks` are the same array.'],
        verify: {
          checks: [
            { code: arrSort, output: '12,3,5 12,3,5' },
            { code: arrSort.replace('ranks.sort()', 'ranks.sort((a, b) => a - b)'), output: '3,5,12 3,5,12' },
            { code: arrSort.replace('console.log(ordered.join(), ranks.join());', 'console.log(ordered === ranks);'), output: 'true' },
          ],
        },
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: q('Fill the two blanks so the reducer totals each customer\'s orders and the code prints `{"ann":9,"bo":3}`.', arrReduce),
        answerKey: { blanks: [['acc'], ['{}', 'Object.create(null)']] },
        difficulty: 3,
        hints: [],
        verify: { output: '{"ann":9,"bo":3}' },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: q('Parsing the three strings and adding them should print 60, but it prints NaN. Click the line responsible.', arrParse),
        answerKey: { lines: [2] },
        difficulty: 4,
        hints: ['`map` passes each callback three arguments: the element, its index and the array.'],
        verify: { fix: { line: 2, text: 'const nums = raw.map((text) => parseInt(text, 10));' }, intended: '60' },
      },
    ],
  },
  {
    concept: 'js-collections',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the two lines the lesson snippet prints about its Map, Set and WeakMap, then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: '1 updated\n2 true' },
      },
      {
        key: 'b',
        type: 'short_answer',
        prompt: q('How many entries does `lookup.size` report after this code runs?', colLookup),
        answerKey: { accept: ['4'], match: 'number' },
        difficulty: 2,
        hints: ['Primitive keys match by value, `NaN` included; object keys match only when they are the very same object.'],
        verify: { checks: [{ code: colLookup + '\nconsole.log(lookup.size);', output: '4' }] },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: q('Two distinct users visited, so this should print 2, but it prints 3. Click the line responsible.', colVisits),
        answerKey: { lines: [2] },
        difficulty: 3,
        hints: [],
        verify: { fix: { line: 2, text: 'const unique = new Set(visits.map((v) => v.user));' }, intended: '2' },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: q('Which statements about this WeakMap are true? Select all that apply.', colWeak),
        choices: [
          '`meta.get({ id: 1 })` returns `undefined`, because that object literal is a different object',
          '`meta.set("session", 1)` throws a TypeError, because only objects can be keys',
          '`meta.size` is 1, because one entry was added',
          'Spreading with `[...meta]` throws a TypeError, because a WeakMap is not iterable',
          '`for (const k of meta.keys())` visits `el` once',
        ],
        answerKey: { correct: [0, 1, 3] },
        difficulty: 4,
        hints: [],
        verify: {
          checks: [
            { code: colWeak + '\nconsole.log(meta.get({ id: 1 }));', output: 'undefined' },
            { code: colWeak + '\n' + catchName('meta.set("session", 1)'), output: 'TypeError' },
            { code: colWeak + '\nconsole.log(meta.size);', output: 'undefined' },
            { code: colWeak + '\n' + catchName('[...meta]'), output: 'TypeError' },
            { code: colWeak + '\nconsole.log(typeof meta.keys);', output: 'undefined' },
          ],
        },
      },
    ],
  },
  {
    concept: 'js-destructuring',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict what the lesson snippet prints for `theme`, `retryLimit` and `rest.extra`, then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: 'light 3\ntrue undefined' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: q('Which pair of values is printed, and what rule produces it?', desDefaults),
        choices: [
          '8080 local, because both defaults replace values that look missing',
          'null local, because a default replaces only `undefined`',
          'null undefined, because defaults apply only when the key is absent',
          '8080 undefined, because defaults replace only `null`',
        ],
        answerKey: { correct: 1 },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            { code: desDefaults, output: 'null local' },
            { code: 'const { host = "local" } = { host: undefined };\nconsole.log(host);', output: 'local' },
            { code: 'const { port = 8080 } = {};\nconsole.log(port);', output: '8080' },
          ],
        },
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: q('The range must end up ordered as `low <= high`. Fill the blanks so the code prints `3 10`.', desSwap),
        answerKey: { blanks: [['high'], ['low']] },
        difficulty: 3,
        hints: [],
        verify: { output: '3 10' },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: q('Users without a profile should show `unknown`, so this should print `Pune,unknown`. Instead it throws a TypeError. Click the line responsible.', desCities),
        answerKey: { lines: [2] },
        difficulty: 4,
        hints: ['Optional chaining guards only the access it is attached to, and only against that exact value being nullish.'],
        verify: { fix: { line: 2, text: 'const cities = users.map((u) => u.profile?.city ?? "unknown");' }, intended: 'Pune,unknown' },
      },
    ],
  },
  {
    concept: 'js-modules',
    snippetRuns: false,
    lesson: {
      snippet: modSnippet,
      verify: { files: { 'counter.js': modCounter, 'main.js': modMain }, driver: "import './main.js';", output: '0 undefined\n1\nTypeError' },
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: q('These two files are real ES modules. What two values does `main.js` print, in order? Answer as two numbers separated by a space.', '// ledger.js\n' + ledger + '\n\n// main.js\n' + ledgerMain),
        answerKey: { accept: ['0 5', '0, 5', '0,5'], match: 'text' },
        difficulty: 1,
        hints: ['One value is copied into a `const` before `add` runs; the other is read from the module binding afterwards.'],
        verify: { checks: [{ files: { 'ledger.js': ledger, 'main.js': ledgerMain }, driver: "import './main.js';", output: '0 5' }] },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: q('These three files are real ES modules, and `main.js` is the entry point. What does `main.js` print, and why?', '// cart.js\n' + cartJs + '\n\n// promo.js\n' + promoJs + '\n\n// main.js\n' + cartMain),
        choices: [
          '1, because `cart.js` is evaluated once and both importers share the same array',
          '0, because each importing file gets its own copy of `items`',
          '0, because `promo.js` runs only if `main.js` uses a name from it',
          '2, because `promo.js` and `main.js` each add a coupon',
        ],
        answerKey: { correct: 0 },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            { files: { 'cart.js': cartJs, 'promo.js': promoJs, 'main.js': cartMain }, driver: "import './main.js';", output: '1' },
            { files: { 'cart.js': cartJs, 'promo.js': promoJs + '\nconsole.log("promo ran");', 'main.js': cartMain }, driver: "import './main.js';", output: 'promo ran\n1' },
          ],
        },
      },
      {
        key: 'c',
        type: 'multi_select',
        prompt: q(
          'Both files are real ES modules. Which statements are true when added to the end of `main.js`? Select all that apply.',
          '// counter.js\n' + cntJs + '\n\n// main.js\n' + cntHead,
        ),
        choices: [
          'After `increment()`, `count` in `main.js` reads 1',
          'Running `count += 1;` in `main.js` throws a TypeError',
          'Running `counter.count = 5;` in `main.js` throws a TypeError',
          'After `increment()`, `counter.count` still reads 0 until `main.js` imports it again',
          'Declaring `let count = 10;` next to the import is allowed and shadows it',
        ],
        answerKey: { correct: [0, 1, 2] },
        difficulty: 3,
        hints: [],
        verify: {
          checks: [
            { ...mod('increment();\nconsole.log(count);'), output: '1' },
            { ...mod('try { count += 1; } catch (e) { console.log(e.name); }'), output: 'TypeError' },
            { ...mod('try { counter.count = 5; } catch (e) { console.log(e.name); }'), output: 'TypeError' },
            { ...mod('increment();\nconsole.log(counter.count);'), output: '1' },
            {
              files: { 'counter.js': cntJs, 'bad.js': cntHead + '\nlet count = 10;', 'main.js': "try { await import('./bad.js'); } catch (e) { console.log(e.name); }" },
              driver: "import './main.js';",
              output: 'SyntaxError',
            },
          ],
        },
      },
      {
        key: 'd',
        type: 'mcq',
        prompt: q(
          'These three files are real ES modules, and `main.js` imports `a.js`. Which describes what happens when `main.js` runs?',
          '// a.js\n' + cycA + '\n\n// b.js\n' + cycB + '\n\n// main.js\nimport "./a.js";',
        ),
        choices: [
          'It prints "b sees A" and then "a sees B", because exports exist before evaluation',
          'Evaluation fails with a ReferenceError inside `b.js`, because `a` is not initialized yet',
          'It prints "b sees undefined" and then "a sees B", because an unfinished export reads as undefined',
          'It fails with a SyntaxError, because circular imports are not allowed',
        ],
        answerKey: { correct: 1 },
        difficulty: 4,
        hints: [],
        verify: {
          checks: [
            { files: { 'a.js': cycA, 'b.js': cycB, 'main.js': 'import "./a.js";', 'run.js': cycDriver.replace('main.js', 'a.js') }, driver: "import './run.js';", output: 'ReferenceError' },
            {
              files: { 'a.js': cycA.replace('export const a', 'export var a'), 'b.js': cycB, 'main.js': 'import "./a.js";' },
              driver: "import './main.js';",
              output: 'b sees undefined\na sees B',
            },
          ],
        },
      },
    ],
  },
  {
    concept: 'js-errors',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict what the lesson snippet prints around the `throw` and `finally`, then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: 'RangeError\nchecked' },
      },
      {
        key: 'b',
        type: 'predict_output',
        prompt: q('Predict the output, including the order of the `parsed` lines.', errConfig),
        difficulty: 2,
        hints: [],
        verify: { output: 'parsed\n3000\nparsed\n80' },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: q('Callers should retry when the limit is exceeded, so this should print `retry`. Instead it prints `fatal`. Click the line responsible.', errPick),
        answerKey: { lines: [9] },
        difficulty: 3,
        hints: [],
        verify: { fix: { line: 9, text: '    throw e;' }, intended: 'retry' },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: q('What does `console.log(status(200), status(500), status(404))` print? Answer as three words separated by spaces.', errStatus),
        answerKey: { accept: ['ok failed missing'], match: 'text' },
        difficulty: 4,
        hints: [],
        verify: { checks: [{ code: errStatus + '\nconsole.log(status(200), status(500), status(404));', output: 'ok failed missing' }] },
      },
    ],
  },
  {
    concept: 'js-iterators',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the three lines the lesson snippet prints from its generator, then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: '4\nfalse\ntrue' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: q('In what order does this code log its messages?', itLines),
        choices: [
          'open, created, mid, close, because calling `readLines()` runs the whole body',
          'created, open, mid, close, because the second `next()` runs to the end',
          'created, open, mid, because each `next()` runs only up to the following `yield`',
          'created, because nothing consumes the yielded values',
        ],
        answerKey: { correct: 2 },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            { code: itLines, output: 'created\nopen\nmid' },
            { code: itLines + '\nlines.next();', output: 'created\nopen\nmid\nclose' },
          ],
        },
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: q('Fill the blanks so the object can be spread into an array and the code prints `Ana-Bo-Cy`.', itRoster),
        answerKey: { blanks: [['Symbol.iterator'], ['yield*']] },
        difficulty: 3,
        hints: [],
        verify: { output: 'Ana-Bo-Cy' },
      },
      {
        key: 'd',
        type: 'predict_output',
        prompt: q('Predict the output, including when `cleanup` appears.', itCountdown),
        difficulty: 4,
        hints: [],
        verify: { output: '5\n4\ncleanup\ndone' },
      },
    ],
  },
];
