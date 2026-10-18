const fence = (code) => '```js\n' + code + '\n```';

// ---------- js-event-loop ----------
const evB = String.raw`async function load() {
  console.log("load start");
  await null;
  console.log("load resumed");
}
console.log("boot");
load();
console.log("boot done");`;

const evC = String.raw`setTimeout(() => console.log("timer 1"), 0);
setTimeout(() => {
  console.log("timer 2");
  Promise.resolve().then(() => console.log("micro in timer 2"));
}, 0);
setTimeout(() => console.log("timer 3"), 0);
Promise.resolve().then(() => {
  console.log("micro 1");
  Promise.resolve().then(() => console.log("micro 2"));
});`;

const evD = String.raw`const cart = { paid: false };
function checkout() {
  return Promise.resolve().then(() => { cart.paid = true; });
}
checkout();
console.log(cart.paid);`;

const evE = String.raw`const start = Date.now();
setTimeout(() => console.log("t30"), 30);
setTimeout(() => console.log("t5a"), 5);
setTimeout(() => console.log("t5b"), 5);
setTimeout(() => console.log("t0"), 0);
Promise.resolve().then(() => console.log("micro"));
while (Date.now() - start < 40) {}
console.log("busy done");`;

const evF = String.raw`function parseAll(items, callback) {
  const out = [];
  for (const text of items) {
    const n = Number(text);
    if (Number.isNaN(n)) callback(new Error("bad " + text));
    out.push(n);
  }
  callback(null, out);
}
parseAll(["1", "x"], (err, out) => {
  if (err) console.log("error " + err.message);
  else console.log(out.join());
});`;

const evG = String.raw`setTimeout(() => console.log("forever"), Infinity);
setTimeout(() => console.log("50 ms"), 50);
setTimeout(() => console.log("zero"), 0);
queueMicrotask(() => console.log("micro"));`;

const evH = String.raw`console.log("A");
setTimeout(() => console.log("B"), 0);
async function job() {
  console.log("C");
  await Promise.resolve();
  console.log("D");
  setTimeout(() => console.log("E"), 0);
  await new Promise((resolve) => queueMicrotask(resolve));
  console.log("F");
}
job();
Promise.resolve().then(() => console.log("G")).then(() => console.log("H"));
console.log("I");`;

// ---------- js-promises ----------
const prB = String.raw`Promise.reject(new Error("timeout"))
  .then((v) => console.log("then 1", v))
  .catch((e) => "fallback")
  .then((v) => console.log("then 2", v));`;

const prPre = String.raw`const ok = () => Promise.resolve("a");
const bad = () => Promise.reject(new Error("x"));
const slow = () => new Promise((resolve) => setTimeout(resolve, 10, "c"));`;
const prShow = (expr) =>
  prPre + '\n' + expr + '.then((v) => console.log("fulfilled", v), (e) => console.log("rejected", e.message));';

const prD = String.raw`Promise.resolve("draft")
  .then((s) => {
    if (s === "draft") throw new Error("not published");
    return s;
  })
  .catch((e) => {
    console.log("caught", e.message);
    throw new Error("retry failed");
  })
  .finally(() => console.log("cleanup"))
  .then(
    () => console.log("unreachable"),
    (e) => console.log("final", e.message)
  );`;

const prE = String.raw`const wait = (ms, v) => new Promise((resolve) => setTimeout(resolve, ms, v));
new Promise((resolve) => {
  console.log("executor");
  resolve("a");
  resolve("b");
}).then((v) => {
  console.log("got", v);
  wait(5, "x");
}).then((v) => {
  console.log("next", v);
  return wait(5, "y");
}).then((v) => console.log("last", v));
console.log("sync");`;
const prKind = (expr) =>
  prPre + '\nconsole.log(await ' + expr + '.then((v) => "fulfilled " + (typeof v === "string" ? v : "list"), (e) => "rejected " + e.name));';

const prG = String.raw`const res = new Response('{"n":3}', { status: 500 });
const data = await res.json();
console.log(res.ok, data.n);
try {
  await res.json();
} catch (e) {
  console.log(e.name);
}`;

const prH = String.raw`const settle = (fn) =>
  Promise.resolve("v").finally(fn).then((v) => "ok " + v, (e) => "failed " + e.message);
console.log(await settle(() => "ignored"));
console.log(await settle(() => { throw new Error("boom"); }));
console.log(await settle(() => Promise.reject(new Error("late"))));
console.log(await settle(() => Promise.resolve("fine")));`;

// ---------- js-async ----------
const asStep = String.raw`const step = (name, ms) =>
  new Promise((resolve) => setTimeout(() => { console.log("done " + name); resolve(); }, ms));
async function main() {
  await step("a", 20);
  await step("b", 10);
  await Promise.all([step("c", 20), step("d", 10)]);
}
main();`;

const asC = String.raw`const saved = [];
const save = (item) => new Promise((resolve) => setTimeout(() => { saved.push(item); resolve(); }, 5));
async function saveAll(items) {
  await items.map((item) => save(item));
  console.log("saved " + saved.length + " items");
}
await saveAll(["a", "b", "c"]);`;

const asD = String.raw`async function lookup(id) {
  if (id < 0) throw new Error("bad id");
  return id;
}
async function direct(id) {
  try {
    return lookup(id);
  } catch {
    return "direct caught";
  }
}
async function awaited(id) {
  try {
    return await lookup(id);
  } catch {
    return "awaited caught";
  }
}
console.log(await direct(-1).catch(() => "direct rejected"));
console.log(await awaited(-1));`;

const asE = String.raw`const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const order = [];
await Promise.all(
  ["x", "y", "z"].map(async (name, i) => {
    order.push("start " + name);
    await wait(30 - i * 10);
    order.push("end " + name);
  }),
);
for (const name of ["p", "q"]) {
  order.push("loop " + name);
  await wait(5);
}
console.log(order.join(", "));`;

const asF = String.raw`const saved = [];
const save = async (name) => {
  await Promise.resolve();
  saved.push(name);
};
async function saveAll(names) {
  names.forEach(async (name) => await save(name));
  console.log("saved " + saved.length);
}
await saveAll(["a", "b"]);`;

const asG = String.raw`async function load() { throw new Error("missing"); }
try {
  load();
  console.log("after call");
} catch {
  console.log("caught");
}
console.log("end");`;

const asH = String.raw`const log = [];
const execute = async (id) => { if (id === 2) throw new Error("exec " + id); return "r" + id; };
const close = async (id) => { log.push("close " + id); if (id === 3) throw new Error("close " + id); };
async function runOne(id) {
  try {
    return await execute(id);
  } catch (e) {
    return "failed " + e.message;
  } finally {
    await close(id);
  }
}
for (const id of [1, 2, 3]) {
  console.log(await runOne(id).catch((e) => e.message));
}
console.log(log.join());`;

// ---------- js-higher-order ----------
const hoB = String.raw`const pipe = (...fns) => (input) => fns.reduce((acc, fn) => fn(acc), input);
const double = (n) => n * 2;
const inc = (n) => n + 1;
const square = (n) => n * n;
const compute = pipe(___, ___, ___);
console.log(compute(4));`;

const hoC = String.raw`const compose = (...fns) => (x) => fns.reduceRight((acc, fn) => fn(acc), x);
const addTax = (cents) => Math.round(cents * 1.1);
const applyCoupon = (cents) => cents - 100;
const finalPrice = compose(applyCoupon, addTax);
console.log(finalPrice(1000));`;

const hoD = String.raw`const once = (fn) => {
  let done = false;
  let value;
  return (...args) => {
    if (!done) {
      done = true;
      value = fn(...args);
    }
    return value;
  };
};
let calls = 0;
const connect = once((host) => { calls++; return "link:" + host; });
const other = once((host) => { calls++; return "link:" + host; });
console.log(connect("db"), connect("cache"), other("cache"), calls);`;

const hoE = String.raw`function label(prefix, name, suffix) {
  return prefix + name + suffix;
}
const hello = label.bind(null, "Hi ");
const shout = hello.bind(null, "Ann");
console.log([hello("Bo", "!"), shout("?"), shout("?", "extra")].join("|"));`;

const hoF = String.raw`const guard = (done) => {
  let called = false;
  return (err, value) => {
    if (called) return;
    called = true;
    done(err, value);
  };
};
const log = [];
const make = (name) => guard((err, v) => log.push(name + ":" + (err ? "fail" : v)));
const x = make("x");
const y = make("y");
x(null, 1);
y("bad");
x("late");
y(null, 2);
console.log(log.join(" "));`;

// ---------- js-immutability ----------
const imPre = 'const state = { list: [3, 1, 2], meta: { page: 1 } };';
const imShow = (expr) => imPre + '\n' + expr + ';\nconsole.log(JSON.stringify(state));';

const imC = String.raw`const state = { user: { name: "Ari", tags: ["a"] }, count: 1 };
const next = { ...state, count: 2 };
next.user.name = "Bo";
console.log(state.user.name, next.user.name);`;

const imD = String.raw`const state = { user: { name: "Ari", tags: ["a"] }, prefs: { theme: "dark" } };
const next = { ...state, user: { ...state.user, name: "Bo" } };
console.log(next.user === state.user, next.user.tags === state.user.tags, next.prefs === state.prefs);
const frozen = Object.freeze({ cfg: { debug: false } });
frozen.cfg.debug = true;
frozen.mode = "x";
console.log(frozen.cfg.debug, frozen.mode);`;

const imE = String.raw`const s = { list: [1, 2], meta: { page: 1 } };
const next = { ...s, list: [...s.list, 3], meta: Object.assign({}, s.meta, { page: 2 }) };
next.list.push(4);
const frozen = Object.freeze([1, 2]);
try { frozen.push(3); } catch (e) { console.log(e.name); }
console.log(s.list.length, next.list.length, s.meta.page, next.meta.page, frozen.length);`;

const imF = String.raw`"use strict";
const cfg = Object.freeze({ mode: "a", tags: ["x"] });
cfg.mode = "b";
cfg.tags.push("y");
cfg.extra = 1;
delete cfg.mode;
const copy = { ...cfg };
copy.mode = "c";`;
// Each line of imF on its own, after the setup (lines 1-2), in a strict snippet.
const imFLine = (n) => {
  const lines = imF.split('\n');
  return lines.slice(0, 2).join('\n') + '\ntry { ' + lines[n - 1] + ' console.log("no error"); } catch (e) { console.log(e.name); }';
};

const imG = String.raw`const cfg = Object.seal({ port: 80, tags: ['a'] });
cfg.port = 8080;
cfg.host = 'x';
delete cfg.port;
cfg.tags.push('b');
Object.defineProperty(cfg, 'port', { writable: false });
cfg.port = 9;
console.log(JSON.stringify(cfg), Object.isSealed(cfg), Object.isFrozen(cfg));
try { Object.defineProperty(cfg, 'port', { writable: true }); } catch (e) { console.log(e.name); }`;

// ---------- js-json ----------
const jsB = String.raw`const text = '{"id":9,"due":"2024-05-01T10:00:00.000Z"}';
const invoice = JSON.parse(text, (key, value) => (key === "due" ? ___ : value));
console.log(invoice.due.getUTCFullYear());`;

const jsC = String.raw`const settings = {
  theme: "dark",
  onChange: () => {},
  retries: [1, undefined, 3],
  timeout: Infinity,
  parent: undefined,
};
console.log(JSON.stringify(settings));`;

const jsD = String.raw`const session = { user: "ari", ids: new Set([1, 2]) };
const saved = JSON.stringify(session);
const loaded = JSON.parse(saved);
console.log(loaded.ids.length);`;

const jsE = String.raw`const temp = { c: 20, toJSON() { return { f: (this.c * 9) / 5 + 32 }; } };
console.log(JSON.stringify({ id: 3, temp }, ["id", "temp", "f"]));`;

const jsF = String.raw`const row = { id: 7, cents: 1999n };
const text = JSON.stringify(row, (key, value) => (typeof value === "bigint" ? ___ : value));
console.log(text);`;

const jsG = String.raw`const user = { name: "Ari", friends: [] };
const friend = { name: "Bo", friends: [user] };
user.friends.push(friend);
console.log(JSON.stringify(user));`;

const jsH = [
  '`copy.when` is a string',
  '`copy.tags` is a Set',
  '`"note" in copy` is false',
  '`"run" in copy` is true',
  '`structuredClone(src)` also drops `run` quietly',
  '`structuredClone(src)` throws an error',
];
const jsHBase = String.raw`const src = { id: 1, when: new Date(0), tags: new Set(["a"]), note: undefined, run() {} };
const copy = JSON.parse(JSON.stringify(src));
`;

// ---------- js-regex ----------
const rxB = String.raw`const pattern = /^[A-Z]{2}-\d{3,4}$/;`;
const rxInputs = ['"AB-123"', '"AB-12345"', '"ab-123"', '"XY-9999"', '"XY-99"', '"AB-123 "'];

const rxC = String.raw`const isId = /^[A-Z]\d+$/g;
const ids = ["A1", "B2", "C3"];
const flags = ids.map((id) => isId.test(id));
console.log(flags.join());`;

const rxD = String.raw`const html = "<li>apple</li><li>pear</li>";
const m = html.match(/<li>(.+)<\/li>/);
console.log(m[1]);`;

const rxE = String.raw`const re = /^([\w-]+)\.(?:png|jpe?g)$/;
const files = ["logo.png", "me.jpeg", "a.gif", "x.y.jpg"];
console.log(files.map((f) => (re.exec(f) || [])[1]).join());`;

const rxF = String.raw`const re = /\d+/g;
const out = [];
let m;
while ((m = re.exec("a1b22c333")) !== null) out.push(m[0] + "@" + m.index + "/" + re.lastIndex);
console.log(out.join(" "));`;

const rxG = String.raw`const html = "<b>x</b> and <b>yy</b>";
console.log(html.replace(/<b>(.+?)<\/b>/g, "[$1]"));`;

const rxH = String.raw`const text = "a1 b22 c333 d4444x";
console.log(text.match(/\b[a-z](?=\d{2,3}\b)/g).join());`;

// ---------- js-dates ----------
const dtB = String.raw`const cutoff = new Date("2024-06-01T09:00:00+02:00");
const received = new Date("2024-06-01T07:00:00Z");
const status = received === cutoff ? "on the dot" : "different instant";
console.log(status);`;

const dtC = String.raw`const due = new Date(Date.UTC(2024, 0, 31));
due.setUTCMonth(due.getUTCMonth() + 1);
console.log(due.toISOString().slice(0, 10));`;

const dtD = [
  'new Date("2024-05-01T12:00:00Z").getTime() === new Date("2024-05-01T14:00:00+02:00").getTime()',
  'new Date("2024-05-01T12:00:00Z").getTime() === new Date("2024-05-01T12:00:00+02:00").getTime()',
  'new Date("2024-05-01").getTime() === Date.UTC(2024, 4, 1)',
  'new Date("2024-05-01T00:00:00Z").getTime() === Date.UTC(2024, 5, 1)',
  'new Date(0).toISOString() === "1970-01-01T00:00:00.000Z"',
];

const dtE = String.raw`const start = new Date("2024-06-01T09:00:00+02:00");
const end = new Date("2024-06-01T07:45:00Z");
console.log((end - start) / 60000);`;

const dtF = 'console.log(new Date("2024-03-31T21:30:00-05:00").toISOString().slice(0, 10));';

const dtG = String.raw`const due = new Date("soon");
console.log(due.getTime());`;

const dtH = String.raw`function addDays(date, n) {
  const result = date;
  result.setUTCDate(result.getUTCDate() + n);
  return result;
}
const start = new Date("2024-01-30T00:00:00Z");
const end = addDays(start, 3);
console.log((end - start) / 86400000);`;

// ---------- js-bug-patterns ----------
const bgB = String.raw`const subtotalCents = 2000;
const shipping = "500";
const totalCents = subtotalCents + ___(shipping);
console.log(totalCents);`;

const bgC = String.raw`function applyBulkPrice(lines) {
  return lines.map((line) => {
    if (line.qty >= 10) {
      return { ...line, price: line.price * 0.9 };
    }
  });
}
const priced = applyBulkPrice([{ sku: "pen", qty: 12, price: 10 }, { sku: "pad", qty: 1, price: 5 }]);
console.log(priced.length, priced[1]);`;

const bgD = String.raw`const readings = [4, 8, 6, 10, 12];
const windows = [];
const size = 3;
for (let start = 0; start < readings.length - size; start++) {
  windows.push(readings.slice(start, start + size));
}
console.log(windows.length);`;

const bgE = String.raw`function lineTotal(line) { return line.qty * line.price; }
function total(lines) { return lines.map(lineTotal).reduce((a, b) => a + b, 0); }
function checkout(cart) { return total(cart.lines) * 1.2; }
try {
  checkout({ lines: [{ qty: 2, price: 5 }, undefined] });
} catch (e) {
  console.log(e.message);
  console.log(e.stack.split("\n").slice(1).map((l) => l.trim().split(" ")[1]).filter(Boolean).slice(0, 4).join(" < "));
}`;
const bgETrace = [
  "TypeError: Cannot read properties of undefined (reading 'qty')",
  '    at lineTotal (cart.js:1:49)',
  '    at Array.map (<anonymous>)',
  '    at total (cart.js:2:30)',
  '    at checkout (cart.js:3:40)',
].join('\n');

const bgF = String.raw`const test = (title, ok) => console.log(ok ? "pass" : "FAIL", title);
const slug = (s) => s.trim().toLowerCase().split(" ").join("-");
test("lower-cases", slug("Hi") === "hi");
test("joins words with a dash", slug("Big Cat") === "big-cat");
test("collapses repeated spaces into one dash", slug("a  b") === "a-b");
test("trims the ends", slug(" a ") === "a");`;

const bgG = String.raw`const names = {};
const out = [];
function read(line) {
  const m = /^(\w+)=(\w+)$/.exec(line);
  if (m) names[m[1]] = m[2];
  else out.push(line.replace(/@(\w+)/, (_, k) => names[k]));
}
["Hi @x", "x=Ana", "Bye @x"].forEach(read);
console.log(out.join(" | "));`;

const bgWindows = (cmp) => `function windows(list, size) {
  const out = [];
  for (let i = 0; i ${cmp} list.length - size; i++) out.push(list.slice(i, i + size));
  return out;
}`;
const bgHPairs = [
  ['windows([1, 2, 3], 3)', '[[1,2,3]]', 'windows([1, 2], 3)', '[]'],
  ['windows([1, 2], 3)', '[]', 'windows([], 2)', '[]'],
  ['windows([1, 2, 3], 3)', '[[1,2,3]]', 'windows([1, 2, 3, 4], 2)', '[[1,2],[2,3],[3,4]]'],
  ['windows([1, 2, 3], 3)', '[]', 'windows([1, 2], 3)', '[]'],
];
const bgHRun = (cmp, [c1, w1, c2, w2]) =>
  bgWindows(cmp) + `\nconst t = (call, want) => (JSON.stringify(call) === want ? "pass" : "FAIL");\nconsole.log(t(${c1}, "${w1}"), t(${c2}, "${w2}"));`;



// ---------- js-node-io (WP-JS-N) ----------
// Node-only code in a prompt (require, process, setImmediate) is checked by running the Node equivalent: `nioNode`
// turns each require into a dynamic import, because snippets run as an async function body.
const nioNode = (code) => code.replace(/const \{ ([^}]+) \} = require\('([^']+)'\);/g, "const { $1 } = await import('$2');");
const nioEmitterClass = String.raw`class Emitter {
  fns = {};
  on(n, f) { (this.fns[n] ||= []).push(f); return this; }
  once(n, f) { const w = (...a) => { this.fns[n] = this.fns[n].filter((g) => g !== w); f(...a); }; return this.on(n, w); }
  emit(n, ...a) { const l = this.fns[n] || []; l.slice().forEach((f) => f(...a)); return l.length > 0; }
}`;
const nioSnippet = String.raw`class Emitter {
  fns = {};
  on(n, f) { (this.fns[n] ||= []).push(f); }
  emit(n, ...a) { (this.fns[n] || []).forEach((f) => f(...a)); }
}
const dest = { text: '', write(c) { this.text += c.toUpperCase(); }, end() { console.log(this.text); } };
const source = new Emitter();
source.on('data', (c) => { console.log('data', c); dest.write(c); });
source.on('end', () => { console.log('end'); dest.end(); });
['ab', 'cd'].forEach((c) => source.emit('data', c));
source.emit('end');`;
const nioB = nioEmitterClass + String.raw`
const bus = new Emitter();
bus.on('save', () => console.log('log'));
bus.once('save', () => console.log('mail'));
console.log('before');
bus.emit('save');
console.log('between');
bus.emit('save');`;
// the same program on the real EventEmitter
const nioBReal = String.raw`const { EventEmitter } = await import('node:events');
const bus = new EventEmitter();
bus.on('save', () => console.log('log'));
bus.once('save', () => console.log('mail'));
console.log('before');
bus.emit('save');
console.log('between');
bus.emit('save');`;
const nioC = String.raw`const price = '€5 ☕';
const bytes = new TextEncoder().encode(price);
console.log(price.length, bytes.length);`;
const nioD = String.raw`function parsePort(text, cb) {
  const port = Number(text);
  if (Number.isNaN(port)) cb(new Error('not a number'));
  cb(null, port);
}
parsePort('80x', (err, port) => console.log(err ? 'bad' : 'port ' + port));`;
const nioE = String.raw`const concat = (list) => Uint8Array.from(list.flatMap((c) => [...c]));
const bytes = new TextEncoder().encode('日本語');
const chunks = [bytes.subarray(0, 4), bytes.subarray(4)];
const dec = new TextDecoder();
const text = chunks.map((c) => dec.decode(c)).join('');
console.log(text);`;
const nioF = String.raw`setImmediate(() => console.log('immediate'));
process.nextTick(() => {
  console.log('tick 1');
  process.nextTick(() => console.log('tick 2'));
});
console.log('sync');`;
const nioStreamImport = "const { Readable, Writable } = await import('node:stream');\n";
const nioH = String.raw`const { AsyncLocalStorage } = require('node:async_hooks');
const { EventEmitter } = require('node:events');
const als = new AsyncLocalStorage();
const bus = new EventEmitter();
als.run('req-1', () => {
  bus.on('done', () => console.log('listener sees', als.getStore()));
});
als.run('req-2', () => bus.emit('done'));`;
const nioHWith = (line) =>
  nioNode(
    "const { AsyncLocalStorage, AsyncResource } = require('node:async_hooks');\n" +
      nioH.split('\n').slice(1).join('\n').replace("  bus.on('done', () => console.log('listener sees', als.getStore()));", line),
  );

// ---------- js-loop-internals (WP-JS-S) ----------
// Node-only programs are run for real in a child `node` process: `files` + a driver that prints what the child printed.
const liSpawn = (code, tail) => ({
  files: { 'main.mjs': code },
  driver: "import { spawnSync } from 'node:child_process';\nconst r = spawnSync(process.execPath, [new URL('./main.mjs', import.meta.url).pathname], { encoding: 'utf8' });\n" + tail,
});
const liOut = (code) => liSpawn(code, 'console.log(r.stdout.trim());');
const liOutExit = (code) => liSpawn(code, "console.log('out [' + r.stdout.trim().replace(/\\n/g, ' ') + '] exit ' + r.status);");
const liSnippet = String.raw`const cache = new Map();
let loads = 0;
const fetchUser = async (id) => { loads++; await null; return { id }; };
async function getUser(id) {
  if (!cache.has(id)) cache.set(id, await fetchUser(id));
  return cache.get(id);
}
await Promise.all([getUser(1), getUser(1)]);
console.log(loads, cache.size);`;
const liB = String.raw`async function a() { console.log('a1'); await null; console.log('a2'); }
async function b() { console.log('b1'); await null; console.log('b2'); }
a();
b();
console.log('sync');`;
const liC = String.raw`const thenable = { then(resolve) { console.log('then called'); resolve('x'); } };
Promise.resolve().then(() => thenable).then((v) => console.log('got', v));
Promise.resolve()
  .then(() => console.log('n1'))
  .then(() => console.log('n2'))
  .then(() => console.log('n3'))
  .then(() => console.log('n4'));
console.log('sync');`;
const liD = String.raw`let balance = 100;
const fee = async () => { await null; return 10; };
async function charge() { balance = balance - (await fee()); }
await Promise.all([charge(), charge()]);
console.log(balance);`;
const liE = String.raw`const seats = new Set();
const pause = () => new Promise((resolve) => setTimeout(resolve, 1));
async function book(seat) {
  if (seats.has(seat)) return 'taken';
  await pause();
  seats.add(seat);
  return 'booked';
}
console.log((await Promise.all([book('A1'), book('A1')])).join());`;
const liF = String.raw`process.on('unhandledRejection', (e) => console.log('unhandled', e));
const a = Promise.reject('A');
const b = Promise.reject('B');
queueMicrotask(() => a.catch(() => console.log('caught A')));
setTimeout(() => b.catch(() => console.log('caught B')), 0);`;
const liH = String.raw`import { readFile } from 'node:fs';
readFile(process.argv[1], () => {
  setTimeout(() => console.log('timeout'), 0);
  setImmediate(() => console.log('immediate'));
  process.nextTick(() => console.log('tick'));
  Promise.resolve().then(() => console.log('promise'));
});
console.log('sync');`;

// ---------- js-node-deeper (WP-JS-S2) ----------
// Browser-safe checks run in the Run box harness; Node-only programs run for real in a child `node` process.
const ndSpawn = (code) => ({
  files: { 'main.mjs': code },
  driver: "import { spawnSync } from 'node:child_process';\nconsole.log(spawnSync(process.execPath, [new URL('./main.mjs', import.meta.url).pathname], { encoding: 'utf8' }).stdout.trim());",
});
const ndSnippet = String.raw`const src = new ReadableStream({ start(c) { c.enqueue('x'); c.enqueue('y'); c.close(); } });
const loud = new TransformStream({ transform(chunk, ctrl) { ctrl.enqueue(chunk.toUpperCase() + '!'); } });
const reader = src.pipeThrough(loud).getReader();
for (let i = 0; i < 3; i++) {
  const { value, done } = await reader.read();
  console.log(value, done);
}`;
const ndB = String.raw`let made = 0;
const src = new ReadableStream({ pull(c) { made++; c.enqueue(made); } }, { highWaterMark: 3 });
const reader = src.getReader();
await new Promise((r) => setTimeout(r, 10));
await reader.read();
await reader.read();
await new Promise((r) => setTimeout(r, 10));
console.log(made);`;
const ndC = String.raw`async function* g() {
  console.log('start');
  const x = yield 1;
  console.log('x', x);
  yield 2;
}
const it = g();
const p1 = it.next('a');
const p2 = it.next('b');
console.log('sync');
console.log(await p1, await p2);`;
const ndD = String.raw`const nums = new ReadableStream({ start(c) { [1, 2, 3].forEach((n) => c.enqueue(n)); c.close(); } });
const double = new TransformStream({
  transform(n, ctrl) {
    return n * 2;
  },
});
const reader = nums.pipeThrough(double).getReader();
const out = [];
for (let r = await reader.read(); !r.done; r = await reader.read()) out.push(r.value);
console.log(out.join());`;
const ndEHead = String.raw`import { pipeline } from 'node:stream/promises';
import { Readable, Transform, Writable } from 'node:stream';
const make = () => {
  let n = 0;
  return {
    src: Readable.from(['a', 'b', 'c', 'd']),
    t: new Transform({ transform(chunk, enc, cb) { n++; n === 2 ? cb(new Error('bad')) : cb(null, chunk); } }),
    sink: new Writable({ write(chunk, enc, cb) { cb(); } }),
  };
};`;
const ndEPipeline = String.raw`const { src, t, sink } = make();
try { await pipeline(src, t, sink); } catch (e) { console.log(src.destroyed, t.destroyed, sink.destroyed); }`;
const ndEPipe = String.raw`const { src, t, sink } = make();
t.on('error', () => {});
src.pipe(t).pipe(sink);
setTimeout(() => console.log(src.destroyed, t.destroyed, sink.destroyed), 50);`;
const ndGBody = (body) => String.raw`import { Worker, isMainThread, workerData } from 'node:worker_threads';
if (isMainThread) {
  const sab = new SharedArrayBuffer(8);
  let left = 2;
  const done = new Promise((resolve) => {
    for (let i = 0; i < 2; i++) new Worker(new URL(import.meta.url), { workerData: sab }).on('exit', () => --left || resolve());
  });
  const flag = new Int32Array(sab, 4);
  await new Promise((r) => setTimeout(r, 300));
  Atomics.store(flag, 0, 1);
  Atomics.notify(flag, 0);
  await done;
  console.log(new Int32Array(sab)[0] === 2000000);
} else {
  const a = new Int32Array(workerData);
  Atomics.wait(new Int32Array(workerData, 4), 0, 0);
  for (let i = 0; i < 1000000; i++) { ${body} }
}`;
const ndHBody = String.raw`import { EventEmitter } from 'node:events';
const bus = new EventEmitter();
const log = () => console.log('log');
bus.on('save', () => {
  console.log('save');
  bus.off('save', log);
  bus.on('save', () => console.log('audit'));
});
bus.on('save', log);
bus.emit('save');
bus.emit('save');`;

// ---------- js-packages-and-edges (WP-JS-S) ----------
// Module and package examples run as real files through a driver (`files` + `driver`), like the js-modules checks.
const peSnippet = String.raw`const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/New_York', dateStyle: 'short', timeStyle: 'short', hourCycle: 'h23' });
const before = new Date('2026-03-07T17:30:00Z');
const dayLater = new Date(before.getTime() + 24 * 3600 * 1000);
console.log(fmt.format(before), '|', fmt.format(dayLater));
console.log((new Date('2026-03-09T00:00:00-04:00') - new Date('2026-03-08T00:00:00-05:00')) / 3600000);`;
const peB = String.raw`// main.js
import './a.js';
import './b.js';
console.log('main');
// a.js
import './c.js';
console.log('a');
// b.js
console.log('b');
// c.js
console.log('c start');
await new Promise((resolve) => setTimeout(resolve, 10));
console.log('c done');`;
const peBFiles = {
  'main.js': "import './a.js';\nimport './b.js';\nconsole.log('main');",
  'a.js': "import './c.js';\nconsole.log('a');",
  'b.js': "console.log('b');",
  'c.js': "console.log('c start');\nawait new Promise((resolve) => setTimeout(resolve, 10));\nconsole.log('c done');",
};
const peToolFiles = (exportsField) => ({
  'node_modules/tool/package.json': `{ "name": "tool", "exports": ${exportsField} }`,
  'node_modules/tool/esm.js': "export default 'esm.js';",
  'node_modules/tool/cjs.cjs': "module.exports = 'cjs.cjs';",
  'main.js': "import { createRequire } from 'node:module';\ntry {\n  const { default: which } = await import('tool');\n  const r = createRequire(import.meta.url)('tool');\n  console.log(which, r.default ?? r);\n} catch (e) {\n  console.log(e.code);\n}",
});
const peD = String.raw`const data = new Uint8Array([10, 20, 30, 40, 50]);
const mid = data.subarray(1, 4);
const tail = data.slice(3);
mid[2] = 99;
tail[0] = 77;
console.log(data.join(), mid.length, tail.length, mid.byteOffset);`;
const peE = String.raw`const isSlug = (s) => /^([a-z0-9]+-?)+$/.test(s);
const input = 'a'.repeat(24) + '!';
const start = performance.now();
const ok = isSlug(input);
console.log(ok, performance.now() - start < 50);`;
const peF = String.raw`const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/New_York', dateStyle: 'short', timeStyle: 'short', hourCycle: 'h23' });
const start = new Date('2026-10-31T16:00:00Z');
const next = new Date(start.getTime() + 24 * 3600 * 1000);
console.log(fmt.format(start), '|', fmt.format(next));
console.log((new Date('2026-11-02T00:00:00-05:00') - new Date('2026-11-01T00:00:00-04:00')) / 3600000);`;
const peStore = (esEntry) => ({
  'node_modules/store/package.json': '{ "name": "store", "exports": { "import": "./index.js", "require": "./index.cjs" } }',
  'node_modules/store/index.js': esEntry,
  'node_modules/store/index.cjs': 'let count = 0;\nexports.bump = () => ++count;',
  'main.js': "import { createRequire } from 'node:module';\nimport { bump } from 'store';\nconst { bump: bumpCjs } = createRequire(import.meta.url)('store');\nconsole.log(bump(), bump(), bumpCjs(), bumpCjs());",
});
const peH = String.raw`// node_modules/store/package.json
{ "name": "store", "exports": { "import": "./index.js", "require": "./index.cjs" } }
// node_modules/store/index.js
let count = 0;
export const bump = () => ++count;
// node_modules/store/index.cjs
let count = 0;
exports.bump = () => ++count;
// main.js
import { createRequire } from 'node:module';
import { bump } from 'store';
const { bump: bumpCjs } = createRequire(import.meta.url)('store');
console.log(bump(), bump(), bumpCjs(), bumpCjs());`;

export default [
  {
    concept: 'js-event-loop',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the order in which the lesson snippet prints its four lines, then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: 'sync\nend\nmicrotask\ntask' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: 'In which order does this program print its four lines?\n\n' + fence(evB),
        choices: [
          'boot, load start, load resumed, boot done',
          'boot, boot done, load start, load resumed',
          'boot, load start, boot done, load resumed',
          'load start, boot, boot done, load resumed',
        ],
        answerKey: { correct: 2 },
        difficulty: 2,
        hints: ['The part of `load` after `await null` is queued rather than run inline; ask what the caller does before that queue is read.'],
        verify: { checks: [{ code: evB, output: 'boot\nload start\nboot done\nload resumed' }] },
      },
      {
        key: 'c',
        type: 'predict_output',
        prompt: 'Predict the exact output of this program.\n\n' + fence(evC),
        difficulty: 3,
        hints: ['Microtasks queued by other microtasks still run before any timer callback gets its turn.'],
        verify: { output: 'micro 1\nmicro 2\ntimer 1\ntimer 2\nmicro in timer 2\ntimer 3' },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt:
          'Once checkout has finished, the program should report `true`, but it prints `false`. `checkout` itself is correct. Click the line that starts the work without waiting for it to finish.\n\n' +
          fence(evD),
        answerKey: { lines: [5] },
        difficulty: 4,
        hints: ['Ask which line begins the work and carries on straight away.'],
        verify: { fix: { line: 5, text: 'await checkout();' }, intended: 'true' },
      },
      {
        key: 'e',
        type: 'predict_output',
        prompt: 'Predict the exact output. The loop blocks for 40 ms.\n\n' + fence(evE),
        difficulty: 4,
        hints: ['A timer is only a minimum delay: when the loop ends, every timer is already due, so they run in the order they became due.'],
        verify: { output: 'busy done\nmicro\nt0\nt5a\nt5b\nt30' },
      },
      {
        key: 'f',
        type: 'spot_error',
        prompt:
          '`parseAll` should call its callback exactly once. For `["1", "x"]` it should print only `error bad x`, but it prints a second line as well. Click the line that lets the loop carry on after reporting the error.\n\n' +
          fence(evF),
        answerKey: { lines: [5] },
        difficulty: 4,
        hints: [],
        verify: { fix: { line: 5, text: '    if (Number.isNaN(n)) return callback(new Error("bad " + text));' }, intended: 'error bad x' },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: 'In which order does this program print its lines?\n\n' + fence(evG),
        choices: [
          'micro, forever, zero, 50 ms',
          'micro, zero, 50 ms; forever never prints',
          'forever, micro, zero, 50 ms',
          'micro, zero, 50 ms, forever',
        ],
        answerKey: { correct: 0 },
        difficulty: 4,
        hints: [],
        verify: { checks: [{ code: evG, output: 'micro\nforever\nzero\n50 ms' }] },
      },
      {
        key: 'h',
        type: 'predict_output',
        prompt: 'Predict the exact output: nine lines, one letter each.\n\n' + fence(evH),
        difficulty: 5,
        hints: ['Count each microtask: the `await` continuation, the two `then` handlers, and what `queueMicrotask` adds. Timers wait until all of them are done.'],
        verify: { output: 'A\nC\nI\nD\nG\nH\nF\nB\nE' },
      },
    ],
  },
  {
    concept: 'js-promises',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Trace the lesson snippet: which line is printed first, and what is the last line? Predict the full output, then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: 'scheduled\n10' },
      },
      {
        key: 'b',
        type: 'short_answer',
        prompt: 'The chain below starts from a rejected promise. What single line does it print?\n\n' + fence(prB),
        answerKey: { accept: ['then 2 fallback'], match: 'text' },
        difficulty: 2,
        hints: ['A `catch` handler that returns normally turns the chain back into fulfillment with that return value.'],
        verify: { checks: [{ code: prB, output: 'then 2 fallback' }] },
      },
      {
        key: 'c',
        type: 'multi_select',
        prompt:
          'Given these helpers, which statements are true? Each expression is created fresh and awaited on its own.\n\n' +
          fence(prPre),
        choices: [
          '`Promise.all([ok(), slow()])` fulfills with `["a", "c"]`',
          '`Promise.all([ok(), bad(), slow()])` rejects with the error from `bad()`',
          '`Promise.allSettled([ok(), bad(), slow()])` rejects because one input rejected',
          '`Promise.race([ok(), bad()])` rejects, because `bad()` is an error',
          '`Promise.race([slow(), bad()])` fulfills with `"c"` because `slow()` is listed first',
        ],
        answerKey: { correct: [0, 1] },
        difficulty: 3,
        hints: [],
        verify: {
          checks: [
            { code: prShow('Promise.all([ok(), slow()])').replace('console.log("fulfilled", v)', 'console.log("fulfilled", JSON.stringify(v))'), output: 'fulfilled ["a","c"]' },
            { code: prShow('Promise.all([ok(), bad(), slow()])'), output: 'rejected x' },
            { code: prShow('Promise.allSettled([ok(), bad(), slow()])').replace('console.log("fulfilled", v)', 'console.log("fulfilled", v.map((r) => r.status).join())'), output: 'fulfilled fulfilled,rejected,fulfilled' },
            { code: prShow('Promise.race([ok(), bad()])'), output: 'fulfilled a' },
            { code: prShow('Promise.race([slow(), bad()])'), output: 'rejected x' },
          ],
        },
      },
      {
        key: 'd',
        type: 'predict_output',
        prompt: 'Predict the exact output of this chain.\n\n' + fence(prD),
        difficulty: 4,
        hints: ['A `finally` callback passes the incoming outcome on unchanged, so the rejection created in `catch` is still pending for the next link.'],
        verify: { output: 'caught not published\ncleanup\nfinal retry failed' },
      },
      {
        key: 'e',
        type: 'predict_output',
        prompt: 'Predict the exact output. Remember when the function given to `new Promise` runs.\n\n' + fence(prE),
        difficulty: 4,
        hints: ['The second handler starts `wait(5, "x")` but does not return it, so the next step does not wait for it.'],
        verify: { output: 'executor\nsync\ngot a\nnext undefined\nlast y' },
      },
      {
        key: 'f',
        type: 'multi_select',
        prompt: 'Which of these claims about the combinators are true? Each expression is created fresh and awaited on its own.\n\n' + fence(prPre),
        choices: [
          '`Promise.allSettled([bad(), bad()])` rejects, because nothing fulfilled',
          '`Promise.race([bad(), ok()])` rejects with the error from `bad()`',
          '`Promise.any([slow(), bad()])` rejects, because `bad()` fails first',
          '`Promise.any([bad(), ok()])` fulfills with `"a"`',
          '`Promise.any([bad(), bad()])` rejects with an `AggregateError`',
          '`Promise.race([slow(), ok()])` fulfills with `"c"`, because `slow()` is listed first',
        ],
        answerKey: { correct: [1, 3, 4] },
        difficulty: 4,
        hints: [],
        verify: {
          checks: [
            { code: prKind('Promise.allSettled([bad(), bad()])'), output: 'fulfilled list' },
            { code: prKind('Promise.race([bad(), ok()])'), output: 'rejected Error' },
            { code: prKind('Promise.any([slow(), bad()])'), output: 'fulfilled c' },
            { code: prKind('Promise.any([bad(), ok()])'), output: 'fulfilled a' },
            { code: prKind('Promise.any([bad(), bad()])'), output: 'rejected AggregateError' },
            { code: prKind('Promise.race([slow(), ok()])'), output: 'fulfilled a' },
          ],
        },
      },
      {
        key: 'g',
        type: 'predict_output',
        prompt: 'Predict the exact output of this response handling.\n\n' + fence(prG),
        difficulty: 4,
        hints: ['A 500 status is still a fulfilled `fetch` result; ask what `ok` says and what happens to a body that was already read.'],
        verify: { output: 'false 3\nTypeError' },
      },
      {
        key: 'h',
        type: 'predict_output',
        prompt: 'Predict the exact output of these four awaited calls.\n\n' + fence(prH),
        difficulty: 5,
        hints: ['`finally` replaces the outcome only when its callback throws or returns a rejected promise.'],
        verify: { output: 'ok v\nfailed boom\nfailed late\nok v' },
      },
    ],
  },
  {
    concept: 'js-async',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Read the lesson snippet and predict its complete output before running it.',
        difficulty: 1,
        hints: [],
        verify: { output: 'started\nAB' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: 'In which order are the four `done` lines printed?\n\n' + fence(asStep),
        choices: [
          'a, b, c, d',
          'b, a, d, c',
          'b, a, c, d',
          'a, b, d, c',
        ],
        answerKey: { correct: 3 },
        difficulty: 2,
        hints: ['Separate `await` statements run one after another, while the two promises inside `Promise.all` are both already started when it is called.'],
        verify: { checks: [{ code: asStep, output: 'done a\ndone b\ndone d\ndone c' }] },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt:
          '`saveAll` should log how many items were saved only after all three saves finish, but it logs `saved 0 items`. Click the line responsible.\n\n' +
          fence(asC),
        answerKey: { lines: [4] },
        difficulty: 3,
        hints: [],
        verify: { fix: { line: 4, text: '  await Promise.all(items.map((item) => save(item)));' }, intended: 'saved 3 items' },
      },
      {
        key: 'd',
        type: 'predict_output',
        prompt: 'Predict what this program prints on its two lines.\n\n' + fence(asD),
        difficulty: 4,
        hints: ['A `catch` only sees a rejection that happens while its `try` block is still running; ask when the rejection from `lookup(-1)` reaches `direct`.'],
        verify: { output: 'direct rejected\nawaited caught' },
      },
      {
        key: 'e',
        type: 'predict_output',
        prompt: 'Predict what this program prints on its single line.\n\n' + fence(asE),
        difficulty: 4,
        hints: ['All three callbacks start before any `wait` ends; the loop at the end waits for each turn.'],
        verify: { output: 'start x, start y, start z, end z, end y, end x, loop p, loop q' },
      },
      {
        key: 'f',
        type: 'spot_error',
        prompt:
          '`saveAll` should log `saved 2` after both saves finish, but it logs `saved 0`. Click the line responsible.\n\n' +
          fence(asF),
        answerKey: { lines: [7] },
        difficulty: 4,
        hints: [],
        verify: { fix: { line: 7, text: '  await Promise.all(names.map((name) => save(name)));' }, intended: 'saved 2' },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: 'Which description of this run is correct?\n\n' + fence(asG),
        choices: [
          '`caught`, then `end`: the `try` sees the error',
          '`after call`, then `end`; the error disappears silently',
          '`after call`, then `end`, then an uncaught error from the rejected promise; the `catch` never runs',
          '`after call`, then `caught`, then `end`',
        ],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: [],
        verify: { checks: [{ code: asG, output: 'after call\nend\nUncaught (in promise) Error: missing' }] },
      },
      {
        key: 'h',
        type: 'predict_output',
        prompt: 'Predict the exact output. Notice which result `runOne(3)` gives.\n\n' + fence(asH),
        difficulty: 5,
        hints: ['`runOne(3)` succeeds in `try`; ask what the rejecting `await close(3)` in `finally` does to its result.'],
        verify: { output: 'r1\nfailed exec 2\nclose 3\nclose 1,close 2,close 3' },
      },
    ],
  },
  {
    concept: 'js-higher-order',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Work out what the lesson snippet prints, line by line, then run it to compare.',
        difficulty: 1,
        hints: [],
        verify: { output: '10\nfunction' },
      },
      {
        key: 'b',
        type: 'fill_blank',
        prompt:
          '`pipe` applies its functions left to right. Fill the three blanks with `double`, `inc` and `square`, each used once, in the order that makes the program print 81.\n\n' +
          fence(hoB),
        answerKey: { blanks: [['double'], ['inc'], ['square']] },
        difficulty: 2,
        hints: [],
        verify: { output: '81' },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt:
          '`compose` follows the usual convention: the last function listed runs first. The coupon must come off before tax is added, so a 1000-cent order should cost 990 cents, but the program prints 1000. Click the line responsible.\n\n' +
          fence(hoC),
        answerKey: { lines: [4] },
        difficulty: 3,
        hints: ['Work out which of the two price functions receives the original 1000.'],
        verify: { fix: { line: 4, text: 'const finalPrice = compose(addTax, applyCoupon);' }, intended: '990' },
      },
      {
        key: 'd',
        type: 'mcq',
        prompt: '`once` wraps a function so that it runs only the first time. What does the last line print?\n\n' + fence(hoD),
        choices: [
          '`link:db link:db link:cache 2`',
          '`link:db link:cache link:cache 3`',
          '`link:db link:db link:db 1`',
          '`link:db link:cache link:cache 2`',
        ],
        answerKey: { correct: 0 },
        difficulty: 4,
        hints: ['Each call to `once` creates its own `done` and `value`; ask which of the two wrappers each call goes through.'],
        verify: { checks: [{ code: hoD, output: 'link:db link:db link:cache 2' }] },
      },
      {
        key: 'e',
        type: 'short_answer',
        prompt: 'What does the last line print? Write the three results as they appear, separated by `|`.\n\n' + fence(hoE),
        answerKey: { accept: ['Hi Bo!|Hi Ann?|Hi Ann?'], match: 'text' },
        difficulty: 4,
        hints: ['Binding again adds more early arguments in front of the later ones, and arguments beyond the third are ignored.'],
        verify: { checks: [{ code: hoE, output: 'Hi Bo!|Hi Ann?|Hi Ann?' }] },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: 'Each name gets its own guard. What does the last line print? Write the entries separated by single spaces.\n\n' + fence(hoF),
        answerKey: { accept: ['x:1 y:fail'], match: 'text' },
        difficulty: 4,
        hints: ['Each call of `guard` makes its own `called` flag; only the first call through each guard reaches `done`.'],
        verify: { checks: [{ code: hoF, output: 'x:1 y:fail' }] },
      },
    ],
  },
  {
    concept: 'js-immutability',
    lesson: {
      gotcha:
        'A new array from `map` is not a new set of items: if the callback changes the item it receives (`t.done = true`), the shared original object changes too. Return a copy of the item instead.',
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the three lines the lesson snippet prints about `state` and `next`, then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: '1 2\nfalse\ntrue' },
      },
      {
        key: 'b',
        type: 'multi_select',
        prompt:
          'Each expression below is evaluated on its own against a fresh copy of this `state`. Which ones leave `state`, including its nested values, unchanged?\n\n' +
          fence(imPre),
        choices: [
          '`state.list.concat(4)`',
          '`state.list.sort((a, b) => a - b)`',
          '`[...state.list, 4]`',
          '`Object.assign(state.meta, { page: 2 })`',
          '`state.list.toSorted((a, b) => a - b)`',
          '`state.list.reverse()`',
        ],
        answerKey: { correct: [0, 2, 4] },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            { code: imShow('state.list.concat(4)'), output: '{"list":[3,1,2],"meta":{"page":1}}' },
            { code: imShow('state.list.sort((a, b) => a - b)'), output: '{"list":[1,2,3],"meta":{"page":1}}' },
            { code: imShow('[...state.list, 4]'), output: '{"list":[3,1,2],"meta":{"page":1}}' },
            { code: imShow('Object.assign(state.meta, { page: 2 })'), output: '{"list":[3,1,2],"meta":{"page":2}}' },
            { code: imShow('state.list.toSorted((a, b) => a - b)'), output: '{"list":[3,1,2],"meta":{"page":1}}' },
            { code: imShow('state.list.reverse()'), output: '{"list":[2,1,3],"meta":{"page":1}}' },
          ],
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt:
          '`next` should be a new state with the name changed, and `state` must stay untouched so it can be used for undo. The program should print `Ari Bo`, but it prints `Bo Bo`. Click the line responsible.\n\n' +
          fence(imC),
        answerKey: { lines: [3] },
        difficulty: 3,
        hints: [],
        verify: { fix: { line: 3, text: 'next.user = { ...state.user, name: "Bo" };' }, intended: 'Ari Bo' },
      },
      {
        key: 'd',
        type: 'predict_output',
        prompt: 'Predict the exact output of this program (it runs in sloppy mode, so writes to a frozen object do not throw).\n\n' + fence(imD),
        difficulty: 4,
        hints: ['`Object.freeze` blocks changes to the object it is given, not to the objects stored inside it.'],
        verify: { output: 'false true true\ntrue undefined' },
      },
      {
        key: 'e',
        type: 'predict_output',
        prompt: 'Predict the exact output of this program (it runs in sloppy mode).\n\n' + fence(imE),
        difficulty: 4,
        hints: ['A method that changes a frozen array throws even in sloppy mode; `Object.assign({}, ...)` writes into the new empty object, not into `s.meta`.'],
        verify: { output: 'TypeError\n2 4 1 2 2' },
      },
      {
        key: 'f',
        type: 'multi_select',
        prompt:
          'This listing is a module, so it runs in strict mode. Each of lines 3 to 8 is run on its own after lines 1 and 2. Which of them throw a TypeError? Select all that apply.\n\n' +
          fence(imF),
        choices: [
          'Line 3, `cfg.mode = "b";`',
          'Line 4, `cfg.tags.push("y");`',
          'Line 5, `cfg.extra = 1;`',
          'Line 6, `delete cfg.mode;`',
          'Line 8, `copy.mode = "c";`',
        ],
        answerKey: { correct: [0, 2, 3] },
        difficulty: 5,
        hints: ['Freezing blocks changing, adding and removing properties of the frozen object itself; it does not reach into `tags`, and a spread copy is a new, unfrozen object.'],
        verify: {
          checks: [
            { code: imFLine(3), output: 'TypeError' },
            { code: imFLine(4), output: 'no error' },
            { code: imFLine(5), output: 'TypeError' },
            { code: imFLine(6), output: 'TypeError' },
            { code: imF.split('\n').slice(0, 2).join('\n') + '\n' + imF.split('\n')[6] + '\n' + imFLine(8).split('\n').slice(2).join('\n'), output: 'no error' },
          ],
        },
      },
      {
        key: 'g',
        type: 'predict_output',
        prompt: 'Predict the exact output of this program (it runs in sloppy mode, so refused writes do not throw).\n\n' + fence(imG),
        difficulty: 5,
        hints: ['A sealed object keeps its properties and their values can change, but nothing can be added or deleted. Which way may a non-configurable property\'s `writable` flag still change?'],
        verify: { output: '{"port":8080,"tags":["a","b"]} true false\nTypeError' },
      },
    ],
  },
  {
    concept: 'js-json',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the three lines the lesson snippet prints, then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: '{"score":null,"when":"2024-01-02T00:00:00.000Z"}\nfalse\nnull' },
      },
      {
        key: 'b',
        type: 'fill_blank',
        prompt:
          'The `due` field arrives as an ISO string, but the program should read its year from a real `Date`. Fill the blank so it prints 2024.\n\n' +
          fence(jsB),
        answerKey: { blanks: [['new Date(value)', 'new Date(Date.parse(value))']] },
        difficulty: 2,
        hints: [],
        verify: { output: '2024' },
      },
      {
        key: 'c',
        type: 'short_answer',
        prompt: 'What exact string does the last line print?\n\n' + fence(jsC),
        answerKey: { accept: ['{"theme":"dark","retries":[1,null,3],"timeout":null}'], match: 'text' },
        difficulty: 3,
        hints: ['Inside an array, an unsupported value cannot be skipped without shifting positions, so it is written as a placeholder.'],
        verify: { checks: [{ code: jsC, output: '{"theme":"dark","retries":[1,null,3],"timeout":null}' }] },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt:
          'After saving and reloading a session, `loaded.ids` should be a list holding both ids, so the program should print `2`. It prints `undefined`. Click the line whose result already has the ids wrong.\n\n' +
          fence(jsD),
        answerKey: { lines: [2] },
        difficulty: 4,
        hints: [],
        verify: { fix: { line: 2, text: 'const saved = JSON.stringify({ ...session, ids: [...session.ids] });' }, intended: '2' },
      },
      {
        key: 'e',
        type: 'short_answer',
        prompt: 'This program serialises an object that has a `toJSON` method and a list of allowed names. Give its exact output, with no spaces.\n\n' + fence(jsE),
        answerKey: { accept: ['{"id":3,"temp":{"f":68}}'], match: 'text' },
        difficulty: 4,
        hints: ['`toJSON` runs first and replaces `temp`; then the list of names filters the properties of what it returned.'],
        verify: {
          checks: [
            { code: jsE, output: '{"id":3,"temp":{"f":68}}' },
            { code: jsE.replace(', "f"]', ']'), output: '{"id":3,"temp":{}}' },
          ],
        },
      },
      {
        key: 'f',
        type: 'fill_blank',
        prompt:
          'A price is stored as a BigInt number of cents, and `JSON.stringify` throws on it. Fill the blank so the replacer turns the BigInt into text and the program prints `{"id":7,"cents":"1999"}`.\n\n' +
          fence(jsF),
        answerKey: { blanks: [['String(value)', 'value.toString()', '`${value}`', 'value + ""']] },
        difficulty: 4,
        hints: [],
        verify: { output: '{"id":7,"cents":"1999"}' },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: 'What happens when the last line runs?\n\n' + fence(jsG),
        choices: [
          'It prints `{"name":"Ari","friends":[{"name":"Bo","friends":[null]}]}`, because the repeated object becomes `null`',
          'It prints `{"name":"Ari","friends":[{"name":"Bo"}]}`, because the repeated object is left out',
          'It prints `{"name":"Ari","friends":[]}`, because the push happened after `friends` was read',
          'It throws a TypeError, because `user` contains itself through `friend`',
        ],
        answerKey: { correct: 3 },
        difficulty: 4,
        hints: [],
        verify: {
          checks: [
            { code: jsG.replace('console.log(JSON.stringify(user));', 'try { JSON.stringify(user); } catch (e) { console.log(e.name); }'), output: 'TypeError' },
            { code: jsG.replace('console.log(JSON.stringify(user));', 'console.log(structuredClone(user).friends[0].friends[0].name);'), output: 'Ari' },
          ],
        },
      },
      {
        key: 'h',
        type: 'multi_select',
        prompt: 'After `copy` is made from `src` by a JSON round trip, which statements are true? Select all that apply.\n\n' + fence(jsHBase.trimEnd()),
        choices: jsH,
        answerKey: { correct: [0, 2, 5] },
        difficulty: 5,
        hints: [],
        verify: {
          checks: [
            {
              code:
                jsHBase +
                'let cloneErr = "none";\ntry { structuredClone(src); } catch (e) { cloneErr = e.name; }\n' +
                'console.log([typeof copy.when, copy.tags instanceof Set, "note" in copy, "run" in copy, cloneErr].join());',
              output: 'string,false,false,false,DataCloneError',
            },
          ],
        },
      },
    ],
  },
  {
    concept: 'js-regex',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the output of the lesson snippet, paying attention to the pattern and the capture group, then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: 'item-42\n42\nfalse' },
      },
      {
        key: 'b',
        type: 'multi_select',
        prompt: 'For which of these inputs does `pattern.test(input)` return `true`?\n\n' + fence(rxB),
        choices: rxInputs.map((s) => '`' + s + '`'),
        answerKey: { correct: [0, 3] },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            {
              code: rxB + '\nconsole.log([' + rxInputs.join(', ') + '].map((s) => pattern.test(s)).join());',
              output: 'true,false,false,true,false,false',
            },
          ],
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt:
          'All three ids are valid, so this should print `true,true,true`. It prints `true,false,true`. Click the line that creates the pattern with the stateful behaviour.\n\n' +
          fence(rxC),
        answerKey: { lines: [1] },
        difficulty: 3,
        hints: ['The failure lands on the second id only; ask what the pattern remembers after the first successful test.'],
        verify: { fix: { line: 1, text: 'const isId = /^[A-Z]\\d+$/;' }, intended: 'true,true,true' },
      },
      {
        key: 'd',
        type: 'mcq',
        prompt: 'What does this program print?\n\n' + fence(rxD),
        choices: [
          '`apple`',
          '`apple</li><li>pear`',
          '`pear`',
          '`<li>apple</li><li>pear</li>`',
        ],
        answerKey: { correct: 1 },
        difficulty: 4,
        hints: ['`.+` takes as many characters as it can, and only gives some back if the rest of the pattern would otherwise fail.'],
        verify: {
          checks: [
            { code: rxD, output: 'apple</li><li>pear' },
            { code: rxD.replace('(.+)', '(.+?)'), output: 'apple' },
          ],
        },
      },
      {
        key: 'e',
        type: 'short_answer',
        prompt: 'What does this program print? Give the exact output, with the commas.\n\n' + fence(rxE),
        answerKey: { accept: ['logo,me,,'], match: 'text' },
        difficulty: 4,
        hints: ['An item with no match gives `[]`, and `[][1]` is `undefined`, which `join` writes as nothing. Check each name against `[\\w-]+`, the dot and the group of endings.'],
        verify: { checks: [{ code: rxE, output: 'logo,me,,' }] },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: 'The loop visits every match. Give the exact output: each part is `match@index/lastIndex`, separated by one space.\n\n' + fence(rxF),
        answerKey: { accept: ['1@1/2 22@3/5 333@6/9'], match: 'text' },
        difficulty: 4,
        hints: ['`index` is where the match starts; after each match `lastIndex` is where it ended.'],
        verify: { checks: [{ code: rxF, output: '1@1/2 22@3/5 333@6/9' }] },
      },
      {
        key: 'g',
        type: 'short_answer',
        prompt: 'Give the exact text this program prints, brackets included.\n\n' + fence(rxG),
        answerKey: { accept: ['[x] and [yy]'], match: 'text' },
        difficulty: 4,
        hints: [],
        verify: {
          checks: [
            { code: rxG, output: '[x] and [yy]' },
            { code: rxG.replace('(.+?)', '(.+)'), output: '[x</b> and <b>yy]' },
          ],
        },
      },
      {
        key: 'h',
        type: 'mcq',
        prompt: 'Which output does this program give? Read the lookahead and the word edges carefully.\n\n' + fence(rxH),
        choices: ['`b22,c333`', '`b,c,d`', '`b,c`', '`a,b,c,d`'],
        answerKey: { correct: 2 },
        difficulty: 5,
        hints: ['The lookahead checks what follows the letter but does not become part of the match; `\\b` is a word edge.'],
        verify: {
          checks: [
            { code: rxH, output: 'b,c' },
            { code: rxH.replace('(?=', '(').replace('\\b[a-z]', '\\b[a-z]'), output: 'b22,c333' },
          ],
        },
      },
    ],
  },
  {
    concept: 'js-dates',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the output of the lesson snippet, then run it to see how the instant is printed.',
        difficulty: 1,
        hints: ['The second line is the number of milliseconds; the lesson gives the number for 2024-01-01T00:00:00Z, and an hour is 3600000 milliseconds.'],
        verify: { output: '2024-01-01T18:30:00.000Z\n1704133800000\ntrue' },
      },
      {
        key: 'b',
        type: 'spot_error',
        prompt:
          'Both timestamps name the same instant (07:00 UTC), so this should print `on the dot`. It prints `different instant`. Click the line responsible.\n\n' +
          fence(dtB),
        answerKey: { lines: [3] },
        difficulty: 2,
        hints: [],
        verify: {
          fix: { line: 3, text: 'const status = received.getTime() === cutoff.getTime() ? "on the dot" : "different instant";' },
          intended: 'on the dot',
        },
      },
      {
        key: 'c',
        type: 'short_answer',
        prompt: 'In `YYYY-MM-DD` form, what date does the last line print?\n\n' + fence(dtC),
        answerKey: { accept: ['2024-03-02'], match: 'text' },
        difficulty: 3,
        hints: ['2024 is a leap year, so February has a certain number of days; the month setter does not clamp the day of the month.'],
        verify: { checks: [{ code: dtC, output: '2024-03-02' }] },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: 'Which of these comparisons evaluate to `true` on every machine, whatever its time zone?',
        choices: dtD.map((s) => '`' + s + '`'),
        answerKey: { correct: [0, 2, 4] },
        difficulty: 4,
        hints: [],
        verify: { checks: [{ code: 'console.log([\n' + dtD.map((s) => '  ' + s).join(',\n') + ',\n].join());', output: 'true,false,true,false,true' }] },
      },
      {
        key: 'e',
        type: 'short_answer',
        prompt: 'How many minutes does the program print? Answer with a number.\n\n' + fence(dtE),
        answerKey: { accept: ['45'], match: 'number' },
        difficulty: 4,
        hints: ['Convert the first time to UTC before comparing: 09:00 at +02:00 is 07:00Z.'],
        verify: { checks: [{ code: dtE, output: '45' }] },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: 'In `YYYY-MM-DD` form, what does this program print?\n\n' + fence(dtF),
        answerKey: { accept: ['2024-04-01'], match: 'text' },
        difficulty: 4,
        hints: ['`toISOString()` writes the instant in UTC; add the 5 hours of the offset to the clock time.'],
        verify: { checks: [{ code: dtF, output: '2024-04-01' }] },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: 'A form field holds the text `soon`. After the first two lines below, what happens when `due.toISOString()` runs?\n\n' + fence(dtG),
        choices: [
          'It returns `"Invalid Date"`, and the first line printed `NaN`',
          'It returns `"1970-01-01T00:00:00.000Z"`, and the first line printed `0`',
          'It throws a RangeError, and the first line printed `NaN`',
          'Nothing runs: `new Date("soon")` already threw an error',
        ],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: [],
        verify: {
          checks: [
            { code: dtG, output: 'NaN' },
            { code: dtG + '\ntry { due.toISOString(); console.log("no error"); } catch (e) { console.log(e.name); }', output: 'NaN\nRangeError' },
          ],
        },
      },
      {
        key: 'h',
        type: 'spot_error',
        prompt:
          '`addDays` should return a date 3 days after `start` and leave `start` alone, so the program should print `3`. It prints `0`. Click the line where the copy should be made.\n\n' +
          fence(dtH),
        answerKey: { lines: [2] },
        difficulty: 5,
        hints: [],
        verify: { fix: { line: 2, text: '  const result = new Date(date.getTime());' }, intended: '3' },
      },
    ],
  },
  {
    concept: 'js-bug-patterns',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the two lines the lesson snippet prints, then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: 'NaN\ntrue' },
      },
      {
        key: 'b',
        type: 'fill_blank',
        prompt:
          'The shipping fee arrives as a string from a form. Fill the blank with one of the three conversion functions this lesson showed, so the program prints the numeric total `2500` instead of joining two strings.\n\n' +
          fence(bgB),
        answerKey: { blanks: [['Number', 'parseFloat', 'parseInt']] },
        difficulty: 2,
        hints: [],
        verify: { output: '2500' },
      },
      {
        key: 'c',
        type: 'mcq',
        prompt: 'Only orders of 10 or more get the bulk price; smaller orders should keep their price. What does the last line print, and why?\n\n' + fence(bgC),
        choices: [
          "`1 undefined`, because `map` drops the lines the callback skips",
          "`2 { sku: 'pad', qty: 1, price: 5 }`, because `map` keeps a line unchanged when nothing is returned",
          "`1 { sku: 'pen', qty: 12, price: 9 }`, because only discounted lines are kept",
          '`2 undefined`, because the callback returns nothing for the small order',
        ],
        answerKey: { correct: 3 },
        difficulty: 3,
        hints: [],
        verify: {
          checks: [
            { code: bgC, output: '2 undefined' },
            { code: bgC + '\nconsole.log(priced[0]);', output: "2 undefined\n{ sku: 'pen', qty: 12, price: 9 }" },
          ],
        },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt:
          'Every window of 3 consecutive readings should be collected, so five readings give 3 windows. The program prints `2`. Click the line responsible.\n\n' +
          fence(bgD),
        answerKey: { lines: [4] },
        difficulty: 4,
        hints: ['Count how many valid start positions exist for a window of 3 in 5 readings, then compare with where the loop stops.'],
        verify: { fix: { line: 4, text: 'for (let start = 0; start <= readings.length - size; start++) {' }, intended: '3' },
      },
      {
        key: 'e',
        type: 'mcq',
        prompt:
          'A bug report pastes this stack trace. Which statement is right?\n\n```text\n' + bgETrace + '\n```',
        choices: [
          '`lineTotal` threw while running inside `map`, which `total` called, and `checkout` called `total`',
          '`checkout` threw, because it is the last line of the trace',
          '`total` threw, and it was called by `lineTotal`',
          '`Array.map` threw, because it is a built-in and built-ins cannot be called with a callback',
        ],
        answerKey: { correct: 0 },
        difficulty: 4,
        hints: ['The top line is where the error was raised; every line below it is the code that called the line above.'],
        verify: {
          checks: [{ code: bgE, output: "Cannot read properties of undefined (reading 'qty')\nlineTotal < Array.map < total < checkout" }],
        },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: 'The test titles are the specification. Which test prints `FAIL`? Answer with the first word of its title.\n\n' + fence(bgF),
        answerKey: { accept: ['collapses'], match: 'text' },
        difficulty: 4,
        hints: [],
        verify: { checks: [{ code: bgF, output: 'pass lower-cases\npass joins words with a dash\nFAIL collapses repeated spaces into one dash\npass trims the ends' }] },
      },
      {
        key: 'g',
        type: 'short_answer',
        prompt:
          'A mention `@x` can come before the line `x=Ana` that defines it. What exact text does this program print? Keep the ` | ` between the two parts.\n\n' +
          fence(bgG),
        answerKey: { accept: ['Hi undefined | Bye Ana'], match: 'text' },
        difficulty: 4,
        hints: ['Each line is resolved the moment it is read.'],
        verify: {
          checks: [
            { code: bgG, output: 'Hi undefined | Bye Ana' },
            {
              code: bgG.replace('out.push(line.replace(/@(\\w+)/, (_, k) => names[k]))', 'out.push(line)').replace('console.log(out.join(" | "));', 'console.log(out.map((l) => l.replace(/@(\\w+)/, (_, k) => names[k])).join(" | "));'),
              output: 'Hi Ana | Bye Ana',
            },
          ],
        },
      },
      {
        key: 'h',
        type: 'mcq',
        prompt:
          'Report: `windows([1, 2, 3], 3)` returns `[]` but should return `[[1, 2, 3]]`. The fix changes `<` to `<=`. Which pair of regression tests is right: one that fails before the fix and passes after, and one for a neighbouring case that must not change?\n\n' +
          fence(bgWindows('<')),
        choices: [
          '`windows([1, 2], 3)` must give `[]`, and `windows([], 2)` must give `[]`',
          '`windows([1, 2, 3], 3)` must give `[[1, 2, 3]]`, and `windows([1, 2], 3)` must still give `[]`',
          '`windows([1, 2, 3], 3)` must give `[[1, 2, 3]]`, and `windows([1, 2, 3, 4], 2)` must give three windows',
          '`windows([1, 2, 3], 3)` must give `[]`, and `windows([1, 2], 3)` must give `[]`',
        ],
        answerKey: { correct: 1 },
        difficulty: 5,
        hints: [],
        verify: {
          checks: [
            { code: bgHRun('<', bgHPairs[0]), output: 'FAIL pass' },
            { code: bgHRun('<=', bgHPairs[0]), output: 'pass pass' },
            { code: bgHRun('<', bgHPairs[1]), output: 'pass pass' },
            { code: bgHRun('<', bgHPairs[2]), output: 'FAIL FAIL' },
            { code: bgHRun('<=', bgHPairs[3]), output: 'FAIL pass' },
          ],
        },
      },
    ],
  },
  // ---- js-node-io (WP-JS-N) ----
  {
    concept: 'js-node-io',
    lesson: {
      mentalModel: 'Node programs react to events, move bytes in chunks through streams, and keep a per-request context alive across async calls.',
      snippet: nioSnippet,
      gotcha: 'An emitted `error` event with no `error` listener is thrown, and uncaught it crashes the process; add an `error` listener before anything can fail.',
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the four lines the lesson snippet prints, then run it.',
        difficulty: 1,
        hints: ['Each `emit(\'data\', ...)` runs the data listener at once; `end` is emitted after both chunks.'],
        verify: { output: 'data ab\ndata cd\nend\nABCD' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: 'The `Emitter` follows the rules of Node\'s `EventEmitter`. What does the program print, in order?\n\n' + fence(nioB),
        choices: [
          '`before`, `log`, `mail`, `between`, `log`',
          '`before`, `between`, `log`, `mail`, `log`',
          '`before`, `mail`, `log`, `between`, `mail`, `log`',
          '`before`, `log`, `mail`, `between`, `log`, `mail`',
        ],
        answerKey: { correct: 0 },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            { code: nioB, output: 'before\nlog\nmail\nbetween\nlog' },
            { code: nioBReal, output: 'before\nlog\nmail\nbetween\nlog' },
          ],
        },
      },
      {
        key: 'c',
        type: 'short_answer',
        prompt: 'What does the program print: `length` (UTF-16 units), then the number of UTF-8 bytes? Answer with two numbers separated by a space.\n\n' + fence(nioC),
        answerKey: { accept: ['4 8', '4, 8'], match: 'text' },
        difficulty: 2,
        hints: ['`€` and `☕` are outside plain ASCII; UTF-8 gives each of them 3 bytes.'],
        verify: { checks: [{ code: nioC, output: '4 8' }] },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt:
          'The callback should be called exactly once, so for the input `80x` the program should print only `bad`. It prints `bad` and then `port NaN`. Click the line responsible.\n\n' +
          fence(nioD),
        answerKey: { lines: [3] },
        difficulty: 3,
        hints: [],
        verify: { fix: { line: 3, text: "  if (Number.isNaN(port)) return cb(new Error('not a number'));" }, intended: 'bad' },
      },
      {
        key: 'e',
        type: 'spot_error',
        prompt:
          'The three characters arrive in two chunks, cut in the middle of the second one. The program should print `日本語`, but it prints damaged text. Click the line responsible.\n\n' +
          fence(nioE),
        answerKey: { lines: [5] },
        difficulty: 3,
        hints: ['A character that is cut in two cannot be decoded from either half alone.'],
        verify: { fix: { line: 5, text: 'const text = dec.decode(concat(chunks));' }, intended: '日本語' },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: 'In what order does this Node program print its four lines?\n\n' + fence(nioF),
        choices: [
          '`sync`, `immediate`, `tick 1`, `tick 2`',
          '`sync`, `tick 1`, `immediate`, `tick 2`',
          '`sync`, `tick 1`, `tick 2`, `immediate`',
          '`tick 1`, `tick 2`, `sync`, `immediate`',
        ],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: ['Both kinds of tick run after the current code finishes and before the event loop moves on.'],
        verify: { checks: [{ code: nioF, output: 'sync\ntick 1\ntick 2\nimmediate' }] },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: 'Which statements about Node streams are true?',
        choices: [
          'A Readable that nothing consumes (no `\'data\'` listener, no `pipe`, no `resume()`) never emits `\'end\'`.',
          'Calling `resume()` on a Readable with no `\'data\'` listener throws the chunks away, and `\'end\'` then follows.',
          '`\'finish\'` is the event a Readable emits after its last chunk has been read.',
          'When `write()` returns `false`, the chunk was lost and must be written again.',
          'With `source.pipe(dest)`, `dest` emits `\'finish\'` before `source` emits `\'end\'`.',
          'A destroyed Readable can emit `\'close\'` without ever emitting `\'end\'`.',
        ],
        answerKey: { correct: [0, 1, 5] },
        difficulty: 4,
        hints: [],
        verify: {
          checks: [
            { code: nioStreamImport + "const r = Readable.from(['a', 'b']);\nr.on('end', () => console.log('end'));\nawait new Promise((res) => setTimeout(res, 50));\nconsole.log('waited');", output: 'waited' },
            { code: nioStreamImport + "const r = Readable.from(['a', 'b']);\nr.on('end', () => console.log('end'));\nr.resume();", output: 'end' },
            { code: nioStreamImport + "const r = Readable.from(['a', 'b']);\nr.on('end', () => console.log('end')).on('finish', () => console.log('finish'));\nr.resume();", output: 'end' },
            {
              code: nioStreamImport + "const w = new Writable({ highWaterMark: 2, write(c, e, cb) { setTimeout(() => { console.log('got', c.toString()); cb(); }, 5); } });\nconsole.log(w.write('abc'));\nw.on('drain', () => console.log('drain'));",
              output: 'false\ngot abc\ndrain',
            },
            { code: nioStreamImport + "Readable.from(['a']).on('end', () => console.log('end')).pipe(new Writable({ write(c, e, cb) { cb(); } }).on('finish', () => console.log('finish')));", output: 'end\nfinish' },
            { code: nioStreamImport + "const r = Readable.from(['a', 'b']);\nr.on('end', () => console.log('end')).on('close', () => console.log('close'));\nr.destroy();", output: 'close' },
          ],
        },
      },
      {
        key: 'h',
        type: 'mcq',
        prompt:
          'The listener should see `req-1`, the request that registered it, but the program prints `listener sees req-2`. Which change makes it print `listener sees req-1`?\n\n' +
          fence(nioH),
        choices: [
          'Register it with `bus.once` instead of `bus.on`.',
          'Register it with `bus.on(\'done\', AsyncResource.bind(() => console.log(\'listener sees\', als.getStore())))`.',
          'Move the `bus.on(...)` call out of `als.run`, above it.',
          'Pass `als.getStore()` as a third argument of `bus.on`.',
        ],
        answerKey: { correct: 1 },
        difficulty: 5,
        hints: ['A listener runs in the context of the code that calls `emit`. Which choice pins it to the context where it was registered?'],
        verify: {
          checks: [
            { code: nioNode(nioH), output: 'listener sees req-2' },
            { code: nioHWith("  bus.on('done', AsyncResource.bind(() => console.log('listener sees', als.getStore())));"), output: 'listener sees req-1' },
            { code: nioHWith("  bus.once('done', () => console.log('listener sees', als.getStore()));"), output: 'listener sees req-2' },
            {
              code: "const { AsyncLocalStorage } = await import('node:async_hooks');\nconst { EventEmitter } = await import('node:events');\nconst als = new AsyncLocalStorage();\nconst bus = new EventEmitter();\nbus.on('done', () => console.log('listener sees', als.getStore()));\nals.run('req-1', () => {});\nals.run('req-2', () => bus.emit('done'));",
              output: 'listener sees req-2',
            },
            { code: nioHWith("  bus.on('done', () => console.log('listener sees', als.getStore()), als.getStore());"), output: 'listener sees req-2' },
          ],
        },
      },
    ],
  },
  // ---- js-loop-internals (WP-JS-S) ----
  {
    concept: 'js-loop-internals',
    lesson: {
      mentalModel: 'Promise handlers run in microtask ticks, every await is a gap where other code runs, and Node adds its own phases, ticks and exit rules on top of the browser model.',
      snippet: liSnippet,
      gotcha: 'An async function called without await or catch fails quietly in a browser, but in Node its rejection ends the process before pending timers run.',
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the line the lesson snippet prints (the number of fetches, then the size of the cache), then run it.',
        difficulty: 1,
        hints: ['Both calls check the cache before either fetch has finished.'],
        verify: { output: '2 1' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: 'In what order does this program print its five lines?\n\n' + fence(liB),
        choices: ['`a1`, `a2`, `b1`, `b2`, `sync`', '`sync`, `a1`, `b1`, `a2`, `b2`', '`a1`, `sync`, `a2`, `b1`, `b2`', '`a1`, `b1`, `sync`, `a2`, `b2`'],
        answerKey: { correct: 3 },
        difficulty: 2,
        hints: ['An `async` function runs like normal code up to its first `await`, then hands control back to the caller.'],
        verify: { checks: [{ code: liB, output: 'a1\nb1\nsync\na2\nb2' }] },
      },
      {
        key: 'c',
        type: 'predict_output',
        prompt: 'Predict the exact output. One `then` callback returns an object with a `then` method (a thenable).\n\n' + fence(liC),
        difficulty: 3,
        hints: ['The engine calls the thenable\'s `then` in a microtask of its own, and the step waiting for it finishes a tick or two after that.'],
        verify: { output: 'sync\nn1\nthen called\nn2\ngot x\nn3\nn4' },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt:
          'Two `charge()` calls run together and each should take a fee of 10, so the program should print `80`. It prints `90`. Click the line that reads `balance` before the wait.\n\n' +
          fence(liD),
        answerKey: { lines: [3] },
        difficulty: 3,
        hints: ['In `balance = balance - (await fee())`, which part is evaluated first?'],
        verify: { fix: { line: 3, text: 'async function charge() { const f = await fee(); balance -= f; }' }, intended: '80' },
      },
      {
        key: 'e',
        type: 'spot_error',
        prompt:
          'Two guests book seat A1 at the same moment. The program should print `booked,taken`, but it prints `booked,booked`. Click the line that opens a gap between the check and the claim.\n\n' +
          fence(liE),
        answerKey: { lines: [5] },
        difficulty: 4,
        hints: ['The seat is claimed only after the wait, so the second call still finds it free.'],
        verify: { fix: { line: 5, text: '  seats.add(seat);\n  await pause();' }, intended: 'booked,taken' },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: 'This Node program runs as an ES module. What does it print, in order?\n\n' + fence(liF),
        choices: [
          '`caught A`, `unhandled B`, `caught B`',
          '`unhandled A`, `unhandled B`, `caught A`, `caught B`',
          '`caught A`, `caught B`',
          '`unhandled B`, `caught A`, `caught B`',
        ],
        answerKey: { correct: 0 },
        difficulty: 4,
        hints: ['Rejections are checked once the microtask queue has emptied; a timer runs later.'],
        verify: { checks: [{ ...liOut(liF), output: 'caught A\nunhandled B\ncaught B' }] },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: 'Which statements about how a Node program ends are true?',
        choices: [
          '`process.exitCode = 2` lets a pending timer run, and the process then exits with status 2.',
          '`process.exit(2)` first lets pending timers run.',
          'A `\'beforeExit\'` listener also runs when the program stops through `process.exit()`.',
          'By default, a rejected promise that nothing handles ends the process with status 1, even while a timer is pending.',
          'A `setTimeout` created inside an `\'exit\'` listener still fires.',
          'Once a `SIGTERM` listener exists, the process no longer dies at once on that signal; the listener decides what happens next.',
        ],
        answerKey: { correct: [0, 3, 5] },
        difficulty: 5,
        hints: [],
        verify: {
          checks: [
            { ...liOutExit("setTimeout(() => console.log('timer'), 5);\nprocess.exitCode = 2;"), output: 'out [timer] exit 2' },
            { ...liOutExit("setTimeout(() => console.log('timer'), 5);\nprocess.exit(2);"), output: 'out [] exit 2' },
            { ...liOutExit("process.on('beforeExit', () => console.log('beforeExit'));\nprocess.exit(0);"), output: 'out [] exit 0' },
            { ...liOutExit("Promise.reject(new Error('x'));\nsetTimeout(() => console.log('timer'), 0);"), output: 'out [] exit 1' },
            { ...liOutExit("process.on('exit', () => {\n  setTimeout(() => console.log('late'), 0);\n  console.log('exit');\n});"), output: 'out [exit] exit 0' },
            { ...liOutExit("process.on('SIGTERM', () => {\n  console.log('graceful');\n  process.exit(0);\n});\nsetInterval(() => {}, 1000);\nsetTimeout(() => process.kill(process.pid, 'SIGTERM'), 20);"), output: 'out [graceful] exit 0' },
          ],
        },
      },
      {
        key: 'h',
        type: 'mcq',
        prompt: 'This Node program runs as an ES module. In what order does it print its lines?\n\n' + fence(liH),
        choices: [
          '`sync`, `immediate`, `timeout`, `tick`, `promise`',
          '`sync`, `tick`, `promise`, `immediate`, `timeout`',
          '`sync`, `promise`, `tick`, `timeout`, `immediate`',
          '`sync`, `tick`, `promise`, `timeout`, `immediate`',
        ],
        answerKey: { correct: 1 },
        difficulty: 5,
        hints: ['The file-read callback is an I/O callback, not a promise job. Which queue is emptied first after it, and which phase comes next?'],
        verify: { checks: [{ ...liOut(liH), output: 'sync\ntick\npromise\nimmediate\ntimeout' }] },
      },
    ],
  },
  // ---- js-packages-and-edges (WP-JS-S) ----
  {
    concept: 'js-packages-and-edges',
    lesson: {
      mentalModel: 'Some everyday code hides a cost or a trap: module graphs with top-level await, package exports maps, regex backtracking, clocks that skip, and views that share memory.',
      snippet: peSnippet,
      gotcha: 'Adding an exports field to a package hides everything else in it: deep imports that worked before throw ERR_PACKAGE_PATH_NOT_EXPORTED.',
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the two lines the lesson snippet prints about the New York clocks, then run it.',
        difficulty: 1,
        hints: ['Both dates are instants; `fmt` shows them as New York wall-clock times, and the clocks moved between them.'],
        verify: { output: '07/03/2026, 12:30 | 08/03/2026, 13:30\n23' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: 'These four files are ES modules, and `main.js` is the entry point. In what order does the program print its lines?\n\n' + fence(peB),
        choices: [
          '`c start`, `c done`, `a`, `b`, `main`',
          '`c start`, `b`, `c done`, `a`, `main`',
          '`b`, `c start`, `c done`, `a`, `main`',
          '`a`, `c start`, `b`, `c done`, `main`',
        ],
        answerKey: { correct: 1 },
        difficulty: 2,
        hints: ['Which modules does `c.js` hold up, and which does it not?'],
        verify: { checks: [{ files: peBFiles, driver: "import './main.js';", output: 'c start\nb\nc done\na\nmain' }] },
      },
      {
        key: 'c',
        type: 'mcq',
        prompt:
          'A package should give `import \'tool\'` the file `esm.js` and `require(\'tool\')` the file `cjs.cjs`. Which `exports` field of its `package.json` does that?',
        choices: [
          '`{ ".": { "default": "./cjs.cjs", "import": "./esm.js" } }`',
          '`{ ".": { "import": "./esm.js", "default": "./cjs.cjs" } }`',
          '`{ ".": { "require": "./esm.js", "import": "./cjs.cjs" } }`',
          '`{ ".": "./esm.js", "default": "./cjs.cjs" }`',
        ],
        answerKey: { correct: 1 },
        difficulty: 3,
        hints: ['Conditions are tried in the order written, and the first one that matches the way the package is loaded wins.'],
        verify: {
          checks: [
            { files: peToolFiles('{ ".": { "default": "./cjs.cjs", "import": "./esm.js" } }'), driver: "import './main.js';", output: 'cjs.cjs cjs.cjs' },
            { files: peToolFiles('{ ".": { "import": "./esm.js", "default": "./cjs.cjs" } }'), driver: "import './main.js';", output: 'esm.js cjs.cjs' },
            { files: peToolFiles('{ ".": { "require": "./esm.js", "import": "./cjs.cjs" } }'), driver: "import './main.js';", output: 'cjs.cjs esm.js' },
            { files: peToolFiles('{ ".": "./esm.js", "default": "./cjs.cjs" }'), driver: "import './main.js';", output: 'ERR_INVALID_PACKAGE_CONFIG' },
          ],
        },
      },
      {
        key: 'd',
        type: 'predict_output',
        prompt: 'Predict the exact output. Which of the arrays share bytes with `data`?\n\n' + fence(peD),
        difficulty: 3,
        hints: ['`subarray` is a view onto the same bytes; `slice` makes a copy. `byteOffset` is where the view starts in the buffer.'],
        verify: { output: '10,20,30,99,50 3 2 1' },
      },
      {
        key: 'e',
        type: 'spot_error',
        prompt:
          '`isSlug` should accept words made of letters and digits, joined by single hyphens, and give its answer quickly for any input. The result is right, but the call on a hostile 25-character input takes far too long: the program should print `false true`. Click the line with the risky pattern.\n\n' +
          fence(peE),
        answerKey: { lines: [1] },
        difficulty: 4,
        hints: ['A group with a `+` inside, itself repeated with `+`, can split the same letters in many ways.'],
        verify: { fix: { line: 1, text: "const isSlug = (s) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s);" }, intended: 'false true' },
      },
      {
        key: 'f',
        type: 'predict_output',
        prompt: 'Predict the exact output. In autumn New York clocks go back at 02:00 on 1 November 2026.\n\n' + fence(peF),
        difficulty: 4,
        hints: ['The instants are exactly 24 hours apart, but one hour of wall-clock time repeats. The second line counts hours between two midnights.'],
        verify: { output: '31/10/2026, 12:00 | 01/11/2026, 11:00\n25' },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: 'Which statements about modules, packages and buffers are true? Assume Node 22.12 or later.',
        choices: [
          '`require()` of an ES module whose import graph contains a top-level `await` throws `ERR_REQUIRE_ASYNC_MODULE`.',
          'A missing named export is reported only when the line that imports it runs.',
          'With an `exports` field that lists only `"."`, `import \'pkg/package.json\'` still works, because that file exists.',
          'If a package\'s ES and CommonJS entry files each declare their own `let count`, the two copies count separately.',
          '`new Uint8Array(buf.buffer)` has the same length as `buf` for a small `Buffer.from(\'hello\')`.',
          'A view made with `subarray` shares its bytes with the original array.',
        ],
        answerKey: { correct: [0, 3, 5] },
        difficulty: 5,
        hints: [],
        verify: {
          checks: [
            {
              files: { 'node_modules/tla/package.json': '{ "name": "tla", "exports": "./index.mjs" }', 'node_modules/tla/index.mjs': 'export const v = await Promise.resolve(1);', 'main.cjs': "try { require('tla'); } catch (e) { console.log(e.code); }" },
              driver: "import { spawnSync } from 'node:child_process';\nconsole.log(spawnSync(process.execPath, [new URL('./main.cjs', import.meta.url).pathname], { encoding: 'utf8' }).stdout.trim());",
              output: 'ERR_REQUIRE_ASYNC_MODULE',
            },
            { files: { 'main.js': "console.log('never printed');\nimport { nope } from './dep.js';", 'dep.js': 'export const yes = 1;' }, driver: "import './main.js';", output: "SyntaxError: The requested module './dep.js' does not provide an export named 'nope'" },
            {
              files: { 'node_modules/pkg/package.json': '{ "name": "pkg", "exports": "./index.js" }', 'node_modules/pkg/index.js': 'export const v = 1;', 'main.js': "try { await import('pkg/package.json'); console.log('loaded'); } catch (e) { console.log(e.code); }" },
              driver: "import './main.js';",
              output: 'ERR_PACKAGE_PATH_NOT_EXPORTED',
            },
            { files: peStore('let count = 0;\nexport const bump = () => ++count;'), driver: "import './main.js';", output: '1 2 1 2' },
            { code: "const buf = Buffer.from('hello');\nconsole.log(new Uint8Array(buf.buffer).length === buf.length);", output: 'false' },
            { code: "const a = new Uint8Array([1, 2]);\nconst v = a.subarray(0, 1);\nv[0] = 7;\nconsole.log(a[0]);", output: '7' },
          ],
        },
      },
      {
        key: 'h',
        type: 'mcq',
        prompt:
          'This listing is the whole program. It prints `1 2 1 2`, but it should print `1 2 3 4`, with one shared counter. Which change achieves that?\n\n' +
          fence(peH),
        choices: [
          'Make `index.js` a wrapper: `import cjs from \'./index.cjs\'; export const bump = cjs.bump;`',
          'Swap the order of the `import` and `require` entries in `exports`.',
          'Add `"default": "./index.js"` after the two entries.',
          'Rename `count` to `total` in both files.',
        ],
        answerKey: { correct: 0 },
        difficulty: 5,
        hints: ['The counters are separate because they live in two separate files. How can both entry points share one file?'],
        verify: {
          checks: [
            { files: peStore("import cjs from './index.cjs';\nexport const bump = cjs.bump;"), driver: "import './main.js';", output: '1 2 3 4' },
            { files: { ...peStore('let count = 0;\nexport const bump = () => ++count;'), 'node_modules/store/package.json': '{ "name": "store", "exports": { "require": "./index.cjs", "import": "./index.js" } }' }, driver: "import './main.js';", output: '1 2 1 2' },
            { files: { ...peStore('let count = 0;\nexport const bump = () => ++count;'), 'node_modules/store/package.json': '{ "name": "store", "exports": { "import": "./index.js", "require": "./index.cjs", "default": "./index.js" } }' }, driver: "import './main.js';", output: '1 2 1 2' },
            { files: peStore('let total = 0;\nexport const bump = () => ++total;'), driver: "import './main.js';", output: '1 2 1 2' },
          ],
        },
      },
    ],
  },
  // ---- js-node-deeper (WP-JS-S2) ----
  {
    concept: 'js-node-deeper',
    lesson: {
      mentalModel: 'Values can arrive over time (async generators, streams), heavy work can leave the main thread (workers), and each tool has its own rules for errors, copies and pacing.',
      snippet: ndSnippet,
      gotcha: 'A transform stage must pass its result on with enqueue (web) or push or its callback (Node); returning a value sends nothing downstream.',
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the three lines the lesson snippet prints (the chunk, then `done`), then run it. The third `read()` comes after the source has closed.',
        difficulty: 1,
        hints: ['Each `read()` resolves to `{ value, done }`; the transform changes each chunk on its way.'],
        verify: { output: "X! false\nY! false\nundefined true" },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: 'This web stream never closes and its limit is 3 chunks. What does the program print?\n\n' + fence(ndB),
        choices: ['`3`', '`2`', '`5`', 'It keeps growing: `pull` is called in a loop that never stops.'],
        answerKey: { correct: 2 },
        difficulty: 2,
        hints: ['`pull` runs while the queue holds fewer chunks than the limit. How many chunks are queued after each `read()`?'],
        verify: { checks: [{ code: ndB, output: '5' }] },
      },
      {
        key: 'c',
        type: 'predict_output',
        prompt: 'Predict the exact output. Two `next()` calls are made before either is awaited.\n\n' + fence(ndC),
        difficulty: 3,
        hints: ['The body of an async generator starts running at the first `next()`. Which value does the first `yield` hand back, and which `next` argument becomes `x`?'],
        verify: { output: 'start\nsync\nx b\n{ value: 1, done: false } { value: 2, done: false }' },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt:
          'The transform should double each number, so the program should print `2,4,6`. It prints an empty line. Click the line that sends nothing downstream.\n\n' +
          fence(ndD),
        answerKey: { lines: [4] },
        difficulty: 3,
        hints: ['A `transform` method is called with a controller. What does a stage have to do with the result?'],
        verify: { fix: { line: 4, text: '    ctrl.enqueue(n * 2);' }, intended: '2,4,6' },
      },
      {
        key: 'e',
        type: 'mcq',
        prompt:
          'The `Transform` fails on its second chunk. Each run prints which of `src`, `t` and `sink` are destroyed, once after `await pipeline(src, t, sink)` rejects and once for `src.pipe(t).pipe(sink)`. Which pair of lines is printed?\n\n' +
          fence(ndEHead + '\n\n// run 1\n' + ndEPipeline + '\n\n// run 2\n' + ndEPipe),
        choices: [
          '`true true true`, then `false true false`',
          '`false true false`, then `true true true`',
          '`true true true`, then `true true true`',
          '`false true true`, then `false false false`',
        ],
        answerKey: { correct: 0 },
        difficulty: 4,
        hints: ['One of the two helpers destroys every stage on an error; the other leaves it to you.'],
        verify: {
          checks: [
            { ...ndSpawn(ndEHead + '\n' + ndEPipeline + '\n' + ndEPipe.replace('const { src, t, sink } = make();', 'const { src: s2, t: t2, sink: k2 } = make();').replace('t.on', 't2.on').replace('src.pipe(t).pipe(sink)', 's2.pipe(t2).pipe(k2)').replace('src.destroyed, t.destroyed, sink.destroyed', 's2.destroyed, t2.destroyed, k2.destroyed')), output: 'true true true\nfalse true false' },
          ],
        },
      },
      {
        key: 'f',
        type: 'multi_select',
        prompt: 'Which statements about copying data between threads and strings are true?',
        choices: [
          'A class instance copied with `structuredClone` is no longer an `instanceof` its class.',
          '`structuredClone` throws on an object that contains a cycle.',
          '`structuredClone` throws `DataCloneError` for an object with a function property.',
          'After an `ArrayBuffer` is moved with a transfer list, the sender\'s `byteLength` is 0.',
          'A getter on the original object is copied as a getter.',
          '`toWellFormed()` replaces a lone surrogate with U+FFFD.',
        ],
        answerKey: { correct: [0, 2, 3, 5] },
        difficulty: 4,
        hints: [],
        verify: {
          checks: [
            { code: 'class P {}\nconsole.log(!(structuredClone(new P()) instanceof P));', output: 'true' },
            { code: "const o = { n: 1 };\no.self = o;\ntry {\n  structuredClone(o);\n  console.log(false);\n} catch (e) {\n  console.log(true);\n}", output: 'false' },
            { code: "try {\n  structuredClone({ run() {} });\n  console.log(false);\n} catch (e) {\n  console.log(e.name === 'DataCloneError');\n}", output: 'true' },
            { code: 'const b = new ArrayBuffer(8);\nstructuredClone(b, { transfer: [b] });\nconsole.log(b.byteLength === 0);', output: 'true' },
            { code: "const c = structuredClone({ get x() { return 1; } });\nconsole.log(Object.getOwnPropertyDescriptor(c, 'x').get !== undefined);", output: 'false' },
            { code: "console.log('q\\uD800'.toWellFormed() === 'q\\uFFFD');", output: 'true' },
          ],
        },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: 'Two worker threads each run this loop body 1000000 times on the same `Int32Array` cell, which starts at 0 (`a` is the array). Which body always leaves 2000000 in the cell?',
        choices: ['`a[0]++;`', '`a[0] += 1;`', '`a[0] = a[0] + 1;`', '`Atomics.add(a, 0, 1);`'],
        answerKey: { correct: 3 },
        difficulty: 5,
        hints: ['Each plain form reads the cell, adds one, then writes it back: a step in which the other thread can write in between.'],
        verify: {
          checks: [
            { ...ndSpawn(ndGBody('a[0]++;')), output: 'false' },
            { ...ndSpawn(ndGBody('a[0] += 1;')), output: 'false' },
            { ...ndSpawn(ndGBody('a[0] = a[0] + 1;')), output: 'false' },
            { ...ndSpawn(ndGBody('Atomics.add(a, 0, 1);')), output: 'true' },
          ],
        },
      },
      {
        key: 'h',
        type: 'mcq',
        prompt: 'In what order does this Node program print its lines?\n\n' + fence(ndHBody),
        choices: [
          '`save`, `save`, `audit`',
          '`save`, `log`, `save`, `audit`',
          '`save`, `log`, `audit`, `save`, `audit`',
          '`save`, `log`, `save`, `audit`, `audit`',
        ],
        answerKey: { correct: 1 },
        difficulty: 5,
        hints: ['`emit` runs a copy of the listener list made when it starts. What does the list look like at the start of each `emit`?'],
        verify: { checks: [{ ...ndSpawn(ndHBody), output: 'save\nlog\nsave\naudit' }] },
      },
    ],
  },
];
