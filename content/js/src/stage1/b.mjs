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

const thisCart = L(
  'const cart = {',
  '  owed: 0,',
  '  prices: [4, 6, 10],',
  '  sum() {',
  '    this.prices.forEach(function (p) {',
  '      this.owed += p;',
  '    });',
  '    return this.owed;',
  '  },',
  '};',
  'console.log(cart.sum());',
);
const thisStrict = L(
  'function loose() { return typeof this; }',
  'function strict() {',
  "  'use strict';",
  '  return typeof this;',
  '}',
  'console.log(loose(), strict());',
);
const thisBuild = L(
  'function build() {',
  '  return { n: 1, read: () => this.n, bump() { this.n += 1; return this.n; } };',
  '}',
  'const o = build.call({ n: 10 });',
  'o.bump();',
  'console.log(o.read(), o.n, o.bump());',
);
const thisReport = (callback) =>
  L(
    'const report = {',
    "  title: 'Q3',",
    '  lines(items) {',
    callback,
    '  },',
    '};',
    "console.log(report.lines(['a', 'b']).join());",
  );
const thisReportBase = thisReport(L('    return items.map(function (item) {', "      return this.title + ':' + item;", '    });'));
const thisReportVariants = [
  thisReport(L('    return items.map((item) => this.title + \':\' + item);')),
  thisReport(L('    return items.map(function (item) {', "      return this.title + ':' + item;", '    }.bind(this));')),
  thisReport(L('    return items.map(function (item) {', "      return this.title + ':' + item;", '    }.call(this));')),
  thisReport(L('    return items.map(function (item) {', "      return report.title + ':' + item;", '    });')),
  '"use strict";\n' + thisReportBase,
  thisReport(L('    const self = this;', '    return items.map(function (item) {', "      return self.title + ':' + item;", '    });')),
];
const thisRunVariant = (code) => code.replace("console.log(report.lines(['a', 'b']).join());", "try {\n  console.log(report.lines(['a', 'b']).join() === 'Q3:a,Q3:b');\n} catch (e) {\n  console.log(false);\n}");

// ---------- js-objects ----------
const objExisting = L(
  'const p = { x: 1 };',
  'Object.defineProperty(p, "x", { writable: false });',
  'p.x = 5;',
  'console.log(p.x, Object.keys(p));',
);
const objSettings = L(
  'const settings = { theme: "dark" };',
  'Object.defineProperty(settings, "token", { value: "k-1", writable: true });',
  'console.log(JSON.stringify(settings));',
);
const objOrder = L(
  'const o = { b: 1, 2: "x", a: 2, 1: "y" };',
  'Object.defineProperty(o, "a", { enumerable: false });',
  'console.log(Object.keys(o).join(), JSON.stringify(o));',
);
const objCart = L(
  'const cart = { items: ["pen"], get count() { return this.items.length; } };',
  'const snap = { ...cart };',
  'cart.items.push("ink");',
  'console.log(snap.count, cart.count, snap.items.length);',
);
const objGauge = L(
  '"use strict";',
  'const gauge = { _level: 3, get level() { return this._level; } };',
  'gauge.level = 9;',
  'console.log(gauge.level);',
);

// ---------- js-prototypes ----------
const protoBase = L(
  'const base = { kind: "base", hi() { return "hi " + this.id; } };',
  'const item = Object.create(base);',
  'item.id = 7;',
);
const protoPet = L(
  'class Pet {',
  '  static count = 0;',
  '  constructor(name) {',
  '    this.name = name;',
  '    ___.count += 1;',
  '  }',
  '  static from(data) { return new ___(data.name); }',
  '}',
  'new Pet("Rex");',
  'const p = Pet.from({ name: "Ola" });',
  'console.log(Pet.count, p.name);',
);
const protoFn = L(
  'function Base(name) { this.name = name; }',
  'Base.prototype.hello = function () { return "hi " + this.name; };',
  'function Sub(name, n) { Base.call(this, name); this.n = n; }',
  'Sub.prototype = Object.create(Base.prototype);',
  'const s = new Sub("Ann", 2);',
  'console.log(s.hello(), s instanceof Base, s.constructor === Sub, Object.keys(s).join());',
);
const protoAdmin = L(
  'class User {',
  '  constructor(name) { this.name = name; }',
  '}',
  'class Admin extends User {',
  '  constructor(name) {',
  '    this.role = "admin";',
  '  }',
  '}',
  'console.log(new Admin("Ira").role);',
);
const protoStatic = L(
  'class T {',
  '  static n = 0;',
  '  constructor() { this.constructor.n += 1; }',
  '}',
  'class V extends T {}',
  'new T();',
  'new V();',
  'new V();',
  'console.log(T.n, V.n, Object.hasOwn(V, "n"));',
);

// ---------- js-arrays ----------
const arrNums = L(
  'const nums = [30, 4, 21];',
  'const copy = nums.toSorted();',
  'const same = nums.sort((a, b) => b - a);',
  'console.log(copy.join(), nums.join(), same === nums);',
);
const arrQueue = L(
  'const queue = ["a", "b", "c"];',
  'const first = queue.___();',
  'queue.___("z");',
  'console.log(first, queue.join());',
);
const arrEmpty = L(
  'const tasks = [{ done: true, mins: 30 }, { done: true, mins: 15 }];',
  'const open = tasks.filter((t) => !t.done);',
  'const left = open.reduce((sum, t) => sum + t.mins);',
  'console.log(left);',
);
const arrHoles = L(
  'const a = [1, 2];',
  'a[4] = 5;',
  'const b = a.concat(6, [7, [8]]);',
  'console.log(a.length, Object.keys(a).join(), b.length, b.slice(-2).length);',
);
const arrParse = L('const raw = ["10", "20", "30"];', 'const nums = raw.map(parseInt);', 'console.log(nums.reduce((sum, n) => sum + n, 0));');
const arrPeople = L(
  'const people = [{ n: "Zed", age: 30 }, { n: "amy", age: 25 }, { n: "Bo", age: 30 }];',
  'const byAge = [...people].sort((a, b) => a.age - b.age).map((p) => p.n).join();',
  'const byName = people.map((p) => p.n).sort((a, b) => a.localeCompare(b)).join();',
  'console.log(byAge, byName, people.findIndex((p) => p.age > 30), people.every((p) => p.age >= 25));',
);

// ---------- js-collections ----------
const colSize = L(
  'const m = new Map();',
  'const k = {};',
  'm.set(1, "a");',
  'm.set("1", "b");',
  'm.set(0, "c");',
  'm.set(-0, "d");',
  'm.set(k, 1);',
  'm.set(k, 2);',
  'm.set({}, 3);',
);
const colBucket = L(
  'const byLen = new Map();',
  'for (const w of ["ab", "cd", "efg"]) {',
  '  byLen.set(w.length, [w]);',
  '}',
  'console.log(byLen.get(2).join());',
);
const colSeen = L('const seen = new WeakSet();', 'const node = { id: 1 };', 'seen.add(node);');
const colOrder = L(
  'const m = new Map([["a", 1], ["b", 2], ["c", 3]]);',
  'm.set("a", 9);',
  'm.delete("b");',
  'm.set("b", 4).set("d", 5);',
  'console.log([...m.keys()].join(), [...m.values()].join(), m.size);',
);
const colReduce = L(
  'const counts = ["b", "a", "b"].reduce((m, w) => {',
  '  m.set(w, (m.get(w) ?? 0) + 1);',
  '}, new Map());',
  'console.log(counts.get("b"));',
);
const catchName = (expr) => `try { ${expr}; console.log("no error"); } catch (e) { console.log(e.name); }`;

// ---------- js-destructuring ----------
const desDefaults = L(
  'const cfg = { size: 0, name: null, tags: undefined };',
  'const { size = 5, name = "anon", tags = [] } = cfg;',
  'console.log(size, name, tags.length);',
);
const desRename = L(
  'const cfg = { port: 8080, host: "local", tls: true };',
  'const { port: ___, ...___ } = cfg;',
  'console.log(p, Object.keys(rest).join());',
);
const desOrders = L(
  'const orders = [{ id: 1, customer: { email: "a@x.io" } }, { id: 2 }];',
  'const emails = orders.map((o) => o?.customer.email ?? "none");',
  'console.log(emails.join());',
);
const desParams = L(
  'function f({ id, tags: [first = "none"] = [], ...rest } = {}) {',
  '  return [id, first, Object.keys(rest).join("+")];',
  '}',
  'console.log(f(), f({ id: 1, tags: [], extra: true, more: 1 }), f({ id: 2, tags: ["t"] }));',
);
const desAssign = L(
  'const opts = { retries: 0, name: null, label: "" };',
  'opts.retries ??= 3;',
  'opts.name ??= "anon";',
  'opts.label ||= "none";',
  'opts.mode ??= "fast";',
  'console.log(Object.values(opts).join("|"));',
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

const cjsA = L("exports.name = 'A';", "const b = require('./b.cjs');", "exports.late = 'L';", "console.log('a sees', b.name);");
const cjsB = L("const a = require('./a.cjs');", "console.log('b sees', a.name, a.late);", "exports.name = 'B';");
const cjsMain = "require('./a.cjs');";
const cjsFilesCycle = { 'a.cjs': cjsA, 'b.cjs': cjsB, 'main.cjs': cjsMain };

const slugPkg = '{ "name": "slug", "main": "dist/slug.js" }';
const slugFiles = {
  'node_modules/slug/package.json': slugPkg,
  'node_modules/slug/index.js': "module.exports = () => 'index.js';",
  'node_modules/slug/src/slug.js': "module.exports = () => 'src/slug.js';",
  'node_modules/slug/dist/slug.js': "module.exports = () => 'dist/slug.js';",
  'main.cjs': "console.log(require('slug')());",
};

const coreJs = L("export default function plan() { return 'plan'; }", "export function run() { return 'run'; }");
const apiJs = L("export { default as start, run } from './core.js';", 'export const version = 2;');
const apiMain = L("import { start, run, version } from './api.js';", 'console.log(start(), run(), version);');

const diaShared = "console.log('shared'); export const n = 1;";
const diaA = "import { n } from './shared.js'; console.log('a', n);";
const diaB = "import { n } from './shared.js'; console.log('b', n);";
const diaMain = "import './a.js'; import './b.js'; console.log('main');";
const listing = (files) => Object.entries(files).map(([n, src]) => '// ' + n + '\n' + src).join('\n\n');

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

const errLimit = L(
  'class LimitError extends Error {',
  '  constructor(max) {',
  "    super('over ' + max);",
  "    this.name = 'LimitError';",
  '  }',
  '}',
  'function guard(n) {',
  '  try {',
  '    if (n > 10) throw new LimitError(10);',
  "    return 'ok';",
  '  } catch (e) {',
  "    return e.name + ' ' + e.message;",
  '  } finally {',
  "    console.log('checked ' + n);",
  '  }',
  '}',
  'console.log(guard(3));',
  'console.log(guard(30));',
);
const errFinal = L(
  'function run(items) {',
  '  try {',
  "    return 'done ' + items.length;",
  '  } finally {',
  "    if (items.length > 2) throw new Error('too many');",
  '  }',
  '}',
);
const errSwallow = L(
  'function parse(text) {',
  "  if (text === '') throw new RangeError('empty');",
  '  return JSON.parse(text).items.length;',
  '}',
  'function count(text) {',
  '  try {',
  '    return parse(text);',
  '  } catch (e) {',
  '    return 0;',
  '  }',
  '}',
  "console.log(count(''));",
  "try { count('{}'); } catch (e) { console.log(e.name); }",
);
const errWrap = L(
  'class DbError extends Error {',
  "  constructor(msg, cause) { super(msg, { cause }); this.name = 'DbError'; }",
  '}',
  'function query(sql) {',
  '  try {',
  "    if (!sql) throw new RangeError('empty sql');",
  "    return 'rows';",
  '  } catch (e) {',
  "    throw new DbError('query failed', e);",
  '  } finally {',
  "    console.log('closed');",
  '  }',
  '}',
  "console.log(query('select 1'));",
  "try { query(''); } catch (e) { console.log(e.name, e.cause.name, e.cause.message); }",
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
const itTake = L(
  'function* take(n, items) {',
  '  let i = 0;',
  '  try {',
  '    for (const x of items) {',
  '      if (i++ >= n) return;',
  '      yield x;',
  '    }',
  '  } finally {',
  '    console.log("closed");',
  '  }',
  '}',
  'for (const x of take(2, "abcd")) console.log(x);',
  'console.log("end");',
);
const itFeed = L(
  'function* ids() {',
  '  let n = 100;',
  '  while (true) yield n++;',
  '}',
  'const feed = ids();',
  'const [x, y] = feed;',
  'console.log(x, y, feed.next().done);',
);
const itPair = L(
  'function* pair() {',
  '  yield 1;',
  '  yield 2;',
  '}',
  'const g = pair();',
  'const first = Array.from(g);',
  'const second = Array.from(g);',
  'console.log(first.length, second.length, Array.from(pair(), (v) => v * 10).join());',
);

const itGate = L(
  'function* gate() {',
  '  let total = 0;',
  '  try {',
  '    while (true) total += yield total;',
  '  } catch (e) {',
  "    return 'stopped at ' + total;",
  '  } finally {',
  "    console.log('done');",
  '  }',
  '}',
  'const it = gate();',
  'console.log(it.next(100).value, it.next(5).value, it.next(7).value);',
  "console.log(it.throw(new Error('x')), it.next(1));",
);
const itClose = L(
  'const feed = {',
  '  [Symbol.iterator]() {',
  '    let i = 0;',
  '    return {',
  '      next: () => ({ value: i++, done: false }),',
  "      return() { console.log('closed at', i); return { done: true }; },",
  '    };',
  '  },',
  '};',
  'for (const x of feed) if (x === 2) break;',
  'const [first, second] = feed;',
  'console.log(first, second);',
);

// ---------- js-memory-and-shapes (WP-JS-S) ----------
const mbSnippet = String.raw`const cache = new Map();
function load(id, limit) {
  if (!cache.has(id)) cache.set(id, { id, rows: new Array(1000).fill(id) });
  while (cache.size > limit) cache.delete(cache.keys().next().value);
  return cache.get(id);
}
for (let i = 0; i < 6; i++) load(i, Infinity);
console.log(cache.size);
for (let i = 6; i < 12; i++) load(i, 3);
console.log(cache.size, [...cache.keys()].join());`;
const mbB = L('let order = { id: 7 };', 'const ref = new WeakRef(order);', 'order = null;', 'console.log(ref.deref()?.id);');
const mbD = L(
  'function merge(target, source) {',
  '  for (const key of Object.keys(source)) {',
  "    if (source[key] && typeof source[key] === 'object') merge((target[key] ??= {}), source[key]);",
  '    else target[key] = source[key];',
  '  }',
  '  return target;',
  '}',
  "merge({}, JSON.parse('{\"__proto__\": {\"role\": \"admin\"}}'));",
  'console.log(({}).role);',
  'delete Object.prototype.role;',
);
const mbE = L(
  'const base = { v: 1 };',
  'const a = Object.create(base);',
  'const b = { __proto__: base };',
  'const c = Object.create(null);',
  'c.__proto__ = base;',
  "const d = JSON.parse('{\"__proto__\": {\"v\": 1}}');",
  'console.log(a.v, b.v, c.v, d.v);',
);
const mbF = L(
  'const log = [];',
  'const stock = new Proxy({ qty: 2 }, {',
  "  get(t, k, r) { log.push('get ' + k); return Reflect.get(t, k, r); },",
  "  set(t, k, v, r) { log.push('set ' + k); return Reflect.set(t, k, v, r); },",
  "  deleteProperty(t, k) { log.push('delete ' + k); return Reflect.deleteProperty(t, k); },",
  '});',
  'stock.qty++;',
  'delete stock.qty;',
  'stock.qty;',
  "console.log(log.join(', '), Object.keys(stock).length);",
);
const mbH = L(
  'class Counter {',
  '  #n = 0;',
  '  inc() { return ++this.#n; }',
  '}',
  'const counter = new Proxy(new Counter(), {});',
  'console.log(counter.inc());',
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
      {
        key: 'e',
        type: 'spot_error',
        prompt: q('Assume non-strict (sloppy) mode. `cart.sum()` should return `20`, but it returns `0`. Click the line where the callback that loses `this` is written.', thisCart),
        answerKey: { lines: [5] },
        difficulty: 4,
        hints: ['The callback is an ordinary function called by `forEach`, not a method of `cart`.'],
        verify: { fix: { line: 5, text: '    this.prices.forEach((p) => {' }, intended: '20' },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: q("Assume non-strict (sloppy) mode, the mode of the Run box. What does the last line print? Write the two words separated by a single space.", thisStrict),
        answerKey: { accept: ['object undefined'], match: 'text' },
        difficulty: 4,
        hints: ['In a bare call, `this` is the global object unless the function is strict.'],
        verify: { checks: [{ code: thisStrict, output: 'object undefined' }] },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: q('After `build.call({ n: 10 })` and one `bump()`, what do the three values on the last line show?', thisBuild),
        choices: [
          '`2 2 3`, because `read` is a method of `o` and sees its `n`',
          '`10 10 11`, because `bump` was called on the object given to `call`',
          '`10 2 3`, because `read` is an arrow and keeps the `this` of the `build` call',
          '`undefined 2 3`, because an arrow function has no `this`',
        ],
        answerKey: { correct: 2 },
        difficulty: 5,
        hints: ['Ask which object `this` is while `build` runs, and which one `bump` uses when it is called as `o.bump()`.'],
        verify: { checks: [{ code: thisBuild, output: '10 2 3' }] },
      },
      {
        key: 'h',
        type: 'multi_select',
        prompt: q(
          'In non-strict mode this prints `undefined:a,undefined:b`; it should print `Q3:a,Q3:b`. Which changes fix it? Select all that apply.',
          thisReportBase,
        ),
        choices: [
          'Replace the callback with an arrow function: `(item) => this.title + ":" + item`',
          'Add `.bind(this)` right after the callback\'s closing brace',
          'Add `.call(this)` right after the callback\'s closing brace',
          'Write `report.title` instead of `this.title` in the callback',
          'Add `"use strict";` as the first line',
          'Add `const self = this;` before the `return` and write `self.title` in the callback',
        ],
        answerKey: { correct: [0, 1, 3, 5] },
        difficulty: 5,
        hints: ['A fix must make the callback reach `report`, either through its own `this` or through another name.'],
        verify: {
          checks: [
            { code: thisRunVariant(thisReportBase), output: 'false' },
            ...thisReportVariants.map((code, i) => ({ code: thisRunVariant(code), output: ['true', 'true', 'false', 'true', 'false', 'true'][i] })),
          ],
        },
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
        type: 'predict_output',
        prompt: q('Assume non-strict (sloppy) mode, where a failed assignment is silently ignored. What does the last line print?', objExisting),
        difficulty: 2,
        hints: ['`x` already exists, so the flags missing from the descriptor keep their current values; only `writable` changes.'],
        verify: { output: '1 [ \'x\' ]' },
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
        type: 'predict_output',
        prompt: q('Predict the exact output: which keys are listed, in what order, and what the JSON text holds.', objOrder),
        difficulty: 3,
        hints: ['Keys that look like whole numbers come first, in ascending order. A property that is not enumerable is left out of both.'],
        verify: { output: '1,2,b {"1":"y","2":"x","b":1}' },
      },
      {
        key: 'e',
        type: 'mcq',
        prompt: q('What does this print after the copy is made, and why?', objCart),
        choices: [
          '2 2 2, because the copy keeps the getter and reads the shared array',
          '1 1 1, because the push only changes the original `cart`',
          '1 2 2, because `count` was copied as a plain value, but `items` is still the same array',
          '1 2 1, because spread copies the array as well',
        ],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: ['Spread reads `count` once and copies the result; for `items` it copies the reference to the array, not the array.'],
        verify: {
          checks: [
            { code: objCart, output: '1 2 2' },
            { code: objCart.replace(/console\.log\(.*\);$/, 'console.log(typeof Object.getOwnPropertyDescriptor(snap, "count").get, snap.items === cart.items);'), output: 'undefined true' },
          ],
        },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: q('This code runs in strict mode, as classes and modules do. What happens at `gauge.level = 9`?', objGauge),
        choices: [
          'Nothing: the assignment is silently ignored and the code prints 3',
          'It creates a new own property, so the code prints 9',
          'The getter returns whatever was assigned, so the code prints 9',
          'It throws a TypeError, because `level` has a getter but no setter',
        ],
        answerKey: { correct: 3 },
        difficulty: 5,
        hints: ['Without a setter, an assignment to the property can never succeed; strict code reports that instead of hiding it.'],
        verify: {
          checks: [
            { code: objGauge.replace('"use strict";\n', ''), output: '3' },
            { code: objGauge.replace('gauge.level = 9;\nconsole.log(gauge.level);', 'try { gauge.level = 9; console.log("no error"); } catch (e) { console.log(e.name); }'), output: 'TypeError' },
          ],
        },
      },
    ],
  },
  {
    concept: 'js-prototypes',
    lesson: {
      gotcha:
        'A subclass constructor that uses `this` before calling `super(...)` throws a ReferenceError. And an override that calls `this.speak()` instead of `super.speak()` calls itself again and again until the stack overflows.',
    },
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
        prompt: q('After this code runs, which statements are true? Select all that apply.', protoBase),
        choices: [
          '`\'kind\' in item` is true, because `in` also looks along the prototype chain',
          '`item.hasOwnProperty(\'kind\')` is true, because `item.kind` reads \'base\'',
          '`Object.keys(item)` is `[\'id\', \'kind\']`, because keys include inherited ones',
          '`item.hi()` returns \'hi 7\', because `this` is `item` when it is called',
          '`for (const k in item)` visits `id`, and then the inherited `kind` and `hi`',
        ],
        answerKey: { correct: [0, 3, 4] },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            { code: protoBase + '\nconsole.log("kind" in item);', output: 'true' },
            { code: protoBase + '\nconsole.log(item.hasOwnProperty("kind"));', output: 'false' },
            { code: protoBase + '\nconsole.log(item.hi());', output: 'hi 7' },
            { code: protoBase + '\nconsole.log(Object.keys(item));', output: "[ 'id' ]" },
            { code: protoBase + '\nconst seen = [];\nfor (const k in item) seen.push(k);\nconsole.log(seen.join());', output: 'id,kind,hi' },
          ],
        },
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: q('Fill the two blanks so the class counts every `Pet` it creates, and the code prints `2 Ola`.', protoPet),
        answerKey: { blanks: [['Pet', 'this.constructor', 'new.target'], ['Pet', 'this']] },
        difficulty: 3,
        hints: ['Static state lives on the class, and a static method runs with the class as `this`.'],
        verify: { output: '2 Ola' },
      },
      {
        key: 'd',
        type: 'predict_output',
        prompt: q('Predict the exact output of this pre-`class` code.', protoFn),
        difficulty: 4,
        hints: ['Replacing `Sub.prototype` threw away the `constructor` property the old one had; `Object.keys` lists only own properties.'],
        verify: { output: 'hi Ann true false name,n' },
      },
      {
        key: 'e',
        type: 'spot_error',
        prompt: q('An admin should have the role `admin`, but the program throws a ReferenceError. Click the line responsible.', protoAdmin),
        answerKey: { lines: [6] },
        difficulty: 4,
        hints: [],
        verify: { fix: { line: 6, text: '    super(name);\n    this.role = "admin";' }, intended: 'admin' },
      },
      {
        key: 'f',
        type: 'predict_output',
        prompt: q('Predict the exact output. `Object.hasOwn(V, "n")` asks whether `n` is a property of the class `V` itself.', protoStatic),
        difficulty: 5,
        hints: ['`V` inherits the static `n` from `T`, but `V.n += 1` reads the inherited value and then stores a new own property on `V`.'],
        verify: { output: '1 3 true' },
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
        prompt: q('What does this print, and why?', arrNums),
        choices: [
          '21,30,4 30,21,4 true, because `toSorted` compares as text, while `sort` with a comparator changes `nums` and returns it',
          '4,21,30 30,21,4 true, because `toSorted` sorts numbers by default',
          '21,30,4 30,4,21 false, because `sort` returns a copy',
          '30,21,4 30,21,4 true, because both calls use the comparator',
        ],
        answerKey: { correct: 0 },
        difficulty: 2,
        hints: ['`toSorted` with no argument compares text, like `sort`; the difference is only that it works on a copy.'],
        verify: {
          checks: [
            { code: arrNums, output: '21,30,4 30,21,4 true' },
            { code: arrNums.replace('console.log(copy.join(), nums.join(), same === nums);', 'console.log(nums.toSorted().join());'), output: '21,30,4' },
          ],
        },
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: q('Fill the two blanks so the first item is taken off the front of the queue and `"z"` is added at the back. The code prints `a b,c,z`.', arrQueue),
        answerKey: { blanks: [['shift'], ['push']] },
        difficulty: 2,
        hints: [],
        verify: { output: 'a b,c,z' },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: q('All the tasks are done, so the program should print 0 minutes left, but it throws a TypeError. Click the line responsible.', arrEmpty),
        answerKey: { lines: [3] },
        difficulty: 3,
        hints: ['`filter` returned an empty array, and a `reduce` without a start value cannot begin with no items.'],
        verify: { fix: { line: 3, text: 'const left = open.reduce((sum, t) => sum + t.mins, 0);' }, intended: '0' },
      },
      {
        key: 'e',
        type: 'predict_output',
        prompt: q('Predict the exact output: the length and keys of `a`, then the length of `b` and of its last two items.', arrHoles),
        difficulty: 4,
        hints: ['`concat` adds 6 as one item and spreads `[7, [8]]` by one level, so the inner `[8]` stays one item.'],
        verify: { output: '5 0,1,4 8 2' },
      },
      {
        key: 'f',
        type: 'spot_error',
        prompt: q('Parsing the three strings and adding them should print 60, but it prints NaN. Click the line responsible.', arrParse),
        answerKey: { lines: [2] },
        difficulty: 4,
        hints: ['`map` passes each callback three arguments: the element, its index and the array.'],
        verify: { fix: { line: 2, text: 'const nums = raw.map((text) => parseInt(text, 10));' }, intended: '60' },
      },
      {
        key: 'g',
        type: 'predict_output',
        prompt: q('Predict the exact output. Remember that `sort` is stable.', arrPeople),
        difficulty: 5,
        hints: ['Zed comes before Bo in the list, and both are 30, so a stable sort keeps that order.'],
        verify: { output: 'amy,Zed,Bo amy,Bo,Zed -1 true' },
      },
      {
        key: 'h',
        type: 'multi_select',
        prompt: 'Which of these expressions are `true`? Select all that apply.',
        choices: [
          '`[1, 2, 3][-1] === 3`',
          '`[].every((x) => x > 0)`',
          '`[NaN].indexOf(NaN) !== -1`',
          '`[1, 2, 3].at(-1) === 3`',
          '`Array.isArray({ length: 0 })`',
          '`[3, 1].find((x) => x > 5) === undefined`',
        ],
        answerKey: { correct: [1, 3, 5] },
        difficulty: 5,
        hints: [],
        verify: {
          checks: [
            { code: 'console.log([].every((x) => x > 0));', output: 'true' },
            { code: 'console.log([NaN].indexOf(NaN) !== -1);', output: 'false' },
            { code: 'console.log([1, 2, 3].at(-1) === 3);', output: 'true' },
            { code: 'console.log([1, 2, 3][-1] === 3);', output: 'false' },
            { code: 'console.log([3, 1].find((x) => x > 5) === undefined);', output: 'true' },
            { code: 'console.log(Array.isArray({ length: 0 }));', output: 'false' },
          ],
        },
      },
    ],
  },
  {
    concept: 'js-collections',
    lesson: {
      gotcha:
        '`map.get(key)` gives `undefined` for a missing key, so `map.get(k).push(x)` throws the first time a key is seen. Create the empty bucket with `map.set(k, [])` first.',
    },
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
        prompt: q('How many entries does `m.size` report after this code runs?', colSize),
        answerKey: { accept: ['5'], match: 'number' },
        difficulty: 2,
        hints: ['Numbers and strings are different keys; `0` and `-0` are the same key; an object key matches only the very same object.'],
        verify: { checks: [{ code: colSize + '\nconsole.log(m.size);', output: '5' }] },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: q('Words of the same length should be grouped, so this should print `ab,cd`, but it prints only `cd`. Click the line responsible.', colBucket),
        answerKey: { lines: [3] },
        difficulty: 3,
        hints: [],
        verify: { fix: { line: 3, text: '  byLen.set(w.length, [...(byLen.get(w.length) ?? []), w]);' }, intended: 'ab,cd' },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: q('Which statements about this WeakSet are true? Select all that apply.', colSeen),
        choices: [
          '`seen.has({ id: 1 })` is true, because the contents match',
          '`seen.has(node)` is true',
          '`seen.size` is 1, because one object was added',
          '`seen.add("x")` throws a TypeError, because only objects can be members',
          '`[...seen]` throws a TypeError, because a WeakSet is not iterable',
        ],
        answerKey: { correct: [1, 3, 4] },
        difficulty: 4,
        hints: [],
        verify: {
          checks: [
            { code: colSeen + '\nconsole.log(seen.has(node));', output: 'true' },
            { code: colSeen + '\nconsole.log(seen.has({ id: 1 }));', output: 'false' },
            { code: colSeen + '\n' + catchName('seen.add("x")'), output: 'TypeError' },
            { code: colSeen + '\nconsole.log(seen.size);', output: 'undefined' },
            { code: colSeen + '\n' + catchName('[...seen]'), output: 'TypeError' },
          ],
        },
      },
      {
        key: 'e',
        type: 'predict_output',
        prompt: q('Predict the exact output: the keys and the values in iteration order, and the size.', colOrder),
        difficulty: 4,
        hints: ['Setting an existing key keeps its place in the order; deleting a key and setting it again puts it at the end.'],
        verify: { output: 'a,c,b,d 9,3,4,5 4' },
      },
      {
        key: 'f',
        type: 'spot_error',
        prompt: q('The words should be counted, so this should print 2, but it throws a TypeError. Click the one statement in the callback body that must hand its result on.', colReduce),
        answerKey: { lines: [2] },
        difficulty: 4,
        hints: ['A `reduce` callback must return the accumulator, and `set` returns the Map it was called on.'],
        verify: { fix: { line: 2, text: '  return m.set(w, (m.get(w) ?? 0) + 1);' }, intended: '2' },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: 'Which statements about a `Map` and a plain object used as a dictionary are true? Select all that apply.',
        choices: [
          "`Object.keys({ 2: 'x', b: 1, 1: 'y' })` lists `b` first, because keys keep insertion order",
          "`{}['constructor']` is a function, but `new Map().get('constructor')` is `undefined`",
          "A Map reports its entry count with `.size`, while an object needs `Object.keys(obj).length`",
          "`new Map().set(1, 'a').get('1')` is `'a'`, because Map keys are converted to strings",
          "`[...new Map([['x', 1]])]` is `[['x', 1]]`, a list of key-value pairs",
        ],
        answerKey: { correct: [1, 2, 4] },
        difficulty: 5,
        hints: [],
        verify: {
          checks: [
            { code: "console.log(typeof {}['constructor'], new Map().get('constructor'));", output: 'function undefined' },
            { code: "console.log(Object.keys({ 2: 'x', b: 1, 1: 'y' })[0]);", output: '1' },
            { code: "console.log(new Map([['x', 1]]).size, Object.keys({ x: 1 }).length);", output: '1 1' },
            { code: "console.log(new Map().set(1, 'a').get('1'));", output: 'undefined' },
            { code: "console.log(JSON.stringify([...new Map([['x', 1]])]));", output: '[["x",1]]' },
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
        prompt: q('Which values are printed, and what rule produces them?', desDefaults),
        choices: [
          '5 anon 0, because defaults replace every falsy value',
          '0 null 0, because a default replaces only `undefined`',
          '0 anon 0, because a default also replaces `null`',
          '5 null 0, because a default replaces zero but not `null`',
        ],
        answerKey: { correct: 1 },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            { code: desDefaults, output: '0 null 0' },
            { code: 'const { name = "anon" } = { name: undefined };\nconsole.log(name);', output: 'anon' },
            { code: 'const { size = 5 } = { size: 0 };\nconsole.log(size);', output: '0' },
          ],
        },
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: q('Fill the blanks so `port` is read into a variable called `p`, the other properties are collected in `rest`, and the code prints `8080 host,tls`.', desRename),
        answerKey: { blanks: [['p'], ['rest']] },
        difficulty: 3,
        hints: ['A colon renames: `{ port: p }` creates `p`. A `...` element collects the leftovers into a new object.'],
        verify: { output: '8080 host,tls' },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: q('Orders without a customer should show `none`, so this should print `a@x.io,none`. Instead it throws a TypeError. Click the line responsible.', desOrders),
        answerKey: { lines: [2] },
        difficulty: 4,
        hints: ['Optional chaining guards only the access it is attached to, and only against that exact value being nullish.'],
        verify: { fix: { line: 2, text: 'const emails = orders.map((o) => o.customer?.email ?? "none");' }, intended: 'a@x.io,none' },
      },
      {
        key: 'e',
        type: 'predict_output',
        prompt: q('Predict the exact output of the three calls.', desParams),
        difficulty: 4,
        hints: ['`= {}` makes a missing argument an empty object; the `= []` makes a missing `tags` an empty array; `...rest` collects the properties not named in the pattern.'],
        verify: { output: "[ undefined, 'none', '' ] [ 1, 'none', 'extra+more' ] [ 2, 't', '' ]" },
      },
      {
        key: 'f',
        type: 'predict_output',
        prompt: q('Predict the exact output.', desAssign),
        difficulty: 4,
        hints: ['`??=` assigns only when the left side is `null` or `undefined`; `||=` assigns whenever it is falsy.'],
        verify: { output: '0|anon|none|fast' },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: 'Each statement runs on its own. Which of them throw a TypeError? Select all that apply.',
        choices: [
          '`const { a } = null;`',
          '`const [x] = undefined;`',
          '`const { a } = {};`',
          '`const [y] = [];`',
          '`const { a: { b } } = { a: {} };`',
          '`const { a: { b } } = {};`',
        ],
        answerKey: { correct: [0, 1, 5] },
        difficulty: 5,
        hints: [],
        verify: {
          checks: [
            { code: catchName('const { a } = null'), output: 'TypeError' },
            { code: catchName('const [x] = undefined'), output: 'TypeError' },
            { code: catchName('const { a } = {}'), output: 'no error' },
            { code: catchName('const [y] = []'), output: 'no error' },
            { code: catchName('const { a: { b } } = { a: {} }'), output: 'no error' },
            { code: catchName('const { a: { b } } = {}'), output: 'TypeError' },
          ],
        },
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
      {
        key: 'e',
        type: 'mcq',
        prompt:
          'These three files are CommonJS, and `main.cjs` is the entry point. What does the program print?\n\n```js\n' + listing(cjsFilesCycle) + '\n```',
        choices: [
          '`b sees A L`, then `a sees B`, because `require(\'./a.cjs\')` waits until `a.cjs` has finished',
          'It fails with a ReferenceError inside `b.cjs`, as the same cycle would with ES modules',
          '`b sees A undefined`, then `a sees B`, because `require` returns what `a.cjs` has exported so far',
          '`b sees undefined undefined`, because a file that is still loading exports nothing',
        ],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: ['Ask which of `a.cjs`\'s two `exports` lines has already run when `b.cjs` calls `require`.'],
        verify: {
          checks: [
            { files: cjsFilesCycle, driver: "import './main.cjs';", output: 'b sees A undefined\na sees B' },
            { files: { ...cjsFilesCycle, 'a.cjs': L("const b = require('./b.cjs');", "exports.name = 'A';", "console.log('a sees', b.name);") }, driver: "import './main.cjs';", output: 'b sees undefined undefined\na sees B' },
          ],
        },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt:
          'The `slug` package is installed in `node_modules`. `main.cjs` calls `require(\'slug\')()`. Which file runs the function it prints?\n\n```js\n' + listing(slugFiles) + '\n```',
        choices: ['`node_modules/slug/dist/slug.js`', '`node_modules/slug/src/slug.js`', '`node_modules/slug/index.js`', 'None: `require` fails because `main` is not `index.js`'],
        answerKey: { correct: 0 },
        difficulty: 4,
        hints: [],
        verify: {
          checks: [
            { files: slugFiles, driver: "import './main.cjs';", output: 'dist/slug.js' },
            { files: { ...slugFiles, 'node_modules/slug/package.json': '{ "name": "slug" }' }, driver: "import './main.cjs';", output: 'index.js' },
          ],
        },
      },
      {
        key: 'g',
        type: 'short_answer',
        prompt:
          'These three files are real ES modules. What does `main.js` print? Answer as three words or numbers separated by spaces.\n\n```js\n' + listing({ 'core.js': coreJs, 'api.js': apiJs, 'main.js': apiMain }) + '\n```',
        answerKey: { accept: ['plan run 2'], match: 'text' },
        difficulty: 4,
        hints: ['`api.js` defines only `version`; the other two names come through its `export ... from` line, one of them renamed.'],
        verify: { checks: [{ files: { 'core.js': coreJs, 'api.js': apiJs, 'main.js': apiMain }, driver: "import './main.js';", output: 'plan run 2' }] },
      },
      {
        key: 'h',
        type: 'mcq',
        prompt:
          'These four files are real ES modules, and `main.js` is the entry point. In what order are the lines printed?\n\n```js\n' + listing({ 'shared.js': diaShared, 'a.js': diaA, 'b.js': diaB, 'main.js': diaMain }) + '\n```',
        choices: [
          '`shared`, `a 1`, `shared`, `b 1`, `main`, because each importer runs its own copy of `shared.js`',
          '`a 1`, `b 1`, `shared`, `main`, because a file\'s own code runs before the files it imports',
          '`main`, `shared`, `a 1`, `b 1`, because `main.js` runs first',
          '`shared`, `a 1`, `b 1`, `main`, because imports run first and `shared.js` runs only once',
        ],
        answerKey: { correct: 3 },
        difficulty: 5,
        hints: [],
        verify: {
          checks: [
            { files: { 'shared.js': diaShared, 'a.js': diaA, 'b.js': diaB, 'main.js': diaMain }, driver: "import './main.js';", output: 'shared\na 1\nb 1\nmain' },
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
        answerKey: { accept: ['ok failed missing', 'ok,failed,missing'], match: 'text' },
        difficulty: 4,
        hints: [],
        verify: { checks: [{ code: errStatus + '\nconsole.log(status(200), status(500), status(404));', output: 'ok failed missing' }] },
      },
      {
        key: 'e',
        type: 'predict_output',
        prompt: q('Predict the exact output, including where the `checked` lines appear.', errLimit),
        difficulty: 4,
        hints: ['`finally` runs when the function is left, before the caller prints what was returned.'],
        verify: { output: 'checked 3\nok\nchecked 30\nLimitError over 10' },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: q('What reaches the caller of `run([1, 2, 3])`?', errFinal),
        choices: [
          'The string `done 3`: the `return` in `try` is already decided, so the error in `finally` is ignored',
          'The `too many` error is thrown to the caller, and `done 3` is lost',
          'Both: `done 3` is returned, and then the error is thrown',
          'Neither: an error thrown in `finally` is only logged',
        ],
        answerKey: { correct: 1 },
        difficulty: 4,
        hints: [],
        verify: {
          checks: [
            { code: errFinal + "\ntry { console.log(run([1, 2, 3])); } catch (e) { console.log('caught ' + e.message); }", output: 'caught too many' },
            { code: errFinal + "\nconsole.log(run([1, 2]));", output: 'done 2' },
          ],
        },
      },
      {
        key: 'g',
        type: 'spot_error',
        prompt: q('Only an empty text should give `0`; any other error must reach the caller, which prints its name. The code prints `0` and then nothing. Click the line that returns `0` for every error.', errSwallow),
        answerKey: { lines: [9] },
        difficulty: 4,
        hints: [],
        verify: { fix: { line: 9, text: '    if (e instanceof RangeError) return 0;\n    throw e;' }, intended: '0\nTypeError' },
      },
      {
        key: 'h',
        type: 'predict_output',
        prompt: q('Predict the exact output, including the `closed` lines and the last line.', errWrap),
        difficulty: 5,
        hints: ['A `catch` that throws still lets `finally` run, and `cause` holds the error that was caught.'],
        verify: { output: 'closed\nrows\nclosed\nDbError RangeError empty sql' },
      },
    ],
  },
  {
    concept: 'js-iterators',
    lesson: {
      gotcha:
        'An iterator is single-use: once a generator has been looped over or spread, doing it again gives nothing, because the generator is already finished. Call the generator function again for a fresh one.',
    },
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
        prompt: q('Predict the output, including when `closed` appears.', itTake),
        difficulty: 4,
        hints: ['When the generator returns, its `try` block is left, so `finally` runs before the loop ends.'],
        verify: { output: 'a\nb\nclosed\nend' },
      },
      {
        key: 'e',
        type: 'predict_output',
        prompt: q('Predict the exact output. The generator never ends by itself.', itFeed),
        difficulty: 4,
        hints: ['Array destructuring takes two values and then closes the iterator, the way `break` does in a loop.'],
        verify: { output: '100 101 true' },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: q('Which three values are printed, and why?', itPair),
        choices: [
          '2 2 10,20, because every `Array.from` restarts the generator',
          '2 0 10,20, because the first `Array.from` used the generator up',
          '2 0 1,2, because `Array.from` ignores its second argument',
          '2 1 10,20, because `Array.from` leaves one value behind',
        ],
        answerKey: { correct: 1 },
        difficulty: 5,
        hints: ['`Array.from(iterable, fn)` applies `fn` to every item. A generator object can be consumed only once.'],
        verify: {
          checks: [
            { code: itPair, output: '2 0 10,20' },
            { code: itPair.replace(/console\.log\(.*\);$/, 'console.log(second.length, Array.from(pair()).length);'), output: '0 2' },
          ],
        },
      },
      {
        key: 'g',
        type: 'predict_output',
        prompt: q('Predict the exact output, including where `done` appears and what `throw` returns.', itGate),
        difficulty: 5,
        hints: ['The argument of the first `next()` is ignored; later arguments become the result of the paused `yield`.'],
        verify: { output: "0 5 12\ndone\n{ value: 'stopped at 12', done: true } { value: undefined, done: true }" },
      },
      {
        key: 'h',
        type: 'predict_output',
        prompt: q('Predict the exact output. The iterator never ends by itself and has a `return()` method.', itClose),
        difficulty: 5,
        hints: ['`break` and array destructuring both stop early, so both call `return()` on the iterator.'],
        verify: { output: 'closed at 3\nclosed at 2\n0 1' },
      },
    ],
  },
  // ---- js-memory-and-shapes (WP-JS-S) ----
  {
    concept: 'js-memory-and-shapes',
    lesson: {
      mentalModel: 'The engine frees what nothing reachable refers to, optimises objects and arrays that keep one shape, and lets a Proxy intercept operations on an object.',
      snippet: mbSnippet,
      gotcha: 'Guarding only `__proto__` is not enough: a key `constructor` with a `prototype` inside it reaches `Object.prototype` too.',
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the two lines the lesson snippet prints about the cache, then run it.',
        difficulty: 1,
        hints: ['The first loop passes `Infinity` as the limit, so nothing is deleted; the second passes 3.'],
        verify: { output: '6\n3 9,10,11' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: q('The target of a `WeakRef` is read after the variable that held it was cleared. What does this program print?', mbB),
        choices: [
          'It depends on when the garbage collector runs',
          '`undefined`, because `order` was set to `null`',
          '`null`, because the reference was cleared',
          '`7`, because the target stays alive until the end of the current job',
        ],
        answerKey: { correct: 3 },
        difficulty: 2,
        hints: ['A `WeakRef` never keeps an object alive for later, but code still running in the same job can read it.'],
        verify: { checks: [{ code: mbB, output: '7' }] },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt:
          'The program merges untrusted JSON into a new object, then checks that an unrelated empty object has no `role`. It should print `undefined`, but it prints `admin`. Click the line whose recursive call descends into `Object.prototype` itself.\n\n' +
          fence(mbD),
        answerKey: { lines: [3] },
        difficulty: 4,
        hints: ['For the key `__proto__`, `target[key]` is `Object.prototype` itself, and the recursion then writes into it.'],
        verify: {
          fix: { line: 3, text: "    if (source[key] && typeof source[key] === 'object') merge(Object.hasOwn(target, key) ? target[key] : (target[key] = {}), source[key]);" },
          intended: 'undefined',
        },
      },
      {
        key: 'd',
        type: 'mcq',
        prompt: q('Which of these four reads find the property `v`, and what does the program print?', mbE),
        choices: ['`1 1 undefined undefined`', '`1 1 1 1`', '`1 1 1 undefined`', '`1 undefined undefined undefined`'],
        answerKey: { correct: 0 },
        difficulty: 4,
        hints: ['An object with no prototype has no `__proto__` accessor, and `JSON.parse` stores the key as plain data.'],
        verify: { checks: [{ code: mbE, output: '1 1 undefined undefined' }] },
      },
      {
        key: 'e',
        type: 'predict_output',
        prompt: q('Predict the exact output. Remember what `stock.qty++` reads and writes.', mbF),
        difficulty: 4,
        hints: ['`Object.keys(stock)` has no trap here, so it adds nothing to `log`.'],
        verify: { output: 'get qty, set qty, delete qty, get qty 0' },
      },
      {
        key: 'f',
        type: 'multi_select',
        prompt: 'Which statements about arrays with holes are true?',
        choices: [
          '`0 in new Array(3)` is `false`.',
          '`new Array(3).map(() => 1)` returns `[1, 1, 1]`.',
          '`Array.from({ length: 3 }, () => 1)` has no holes.',
          'After `delete a[1]` on `[1, 2, 3]`, `a.length` is 2.',
          'After `delete a[1]` on `[1, 2, 3]`, `a.includes(undefined)` is `true` but `a.indexOf(undefined)` is `-1`.',
          '`new Array(5).forEach(fn)` calls `fn` five times.',
        ],
        answerKey: { correct: [0, 2, 4] },
        difficulty: 4,
        hints: [],
        verify: {
          checks: [
            { code: "console.log(0 in new Array(3));", output: 'false' },
            { code: "const r = new Array(3).map(() => 1);\nconsole.log(r.length, 0 in r);", output: '3 false' },
            { code: "console.log(0 in Array.from({ length: 3 }, () => 1));", output: 'true' },
            { code: "const a = [1, 2, 3];\ndelete a[1];\nconsole.log(a.length);", output: '3' },
            { code: "const a = [1, 2, 3];\ndelete a[1];\nconsole.log(a.includes(undefined), a.indexOf(undefined));", output: 'true -1' },
            { code: "let n = 0;\nnew Array(5).forEach(() => n++);\nconsole.log(n);", output: '0' },
          ],
        },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: q('A class with a private field is wrapped in a `Proxy` with no traps. What happens when this program runs?', mbH),
        choices: [
          'It prints `1`, because the proxy forwards `inc` to the counter',
          'It prints `NaN`, because the proxy has no `#n`',
          'It prints `undefined`, because proxies hide private fields',
          'It throws a TypeError, because `inc` runs with the proxy as `this` and the proxy has no `#n`',
        ],
        answerKey: { correct: 3 },
        difficulty: 5,
        hints: ['A call `counter.inc()` runs `inc` with `this` set to what is before the dot.'],
        verify: {
          checks: [
            { code: mbH.replace('console.log(counter.inc());', "try { console.log(counter.inc()); } catch (e) { console.log(e.name); }"), output: 'TypeError' },
            { code: mbH.replace('new Proxy(new Counter(), {})', 'new Counter()'), output: '1' },
          ],
        },
      },
    ],
  },
];
