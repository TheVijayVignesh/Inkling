// JavaScript Chapter 5 · Real-world JavaScript (scope B rework, 2026-10-14). Each lesson teaches everything its checks
// use; quoted output is verified by build-stage1.mjs (module examples run as real ES modules through a driver). Facts
// follow MDN and javascript.info (links in `sources`) and were run on Node.
const L = (...lines) => lines.join('\n');
const guess = (prompt, code, choices, correct, output, reveal) => ({ kind: 'guess', prompt, code, choices, correct, reveal, verify: { checks: [{ code, output }] } });
const explain = (title, text, code, output) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(output !== undefined ? { verify: { output } } : {}) });
/** A module example: shown as the files one after the other, run as real modules through `main.js`. */
const modules = (title, text, files, output) => ({
  kind: 'explain',
  title,
  text,
  code: Object.entries(files).map(([name, src]) => `// ${name}\n${src}`).join('\n\n'),
  verify: { files, driver: "import './main.js';", output },
});
const watch = (text) => ({ kind: 'watch', text });
const gotcha = { kind: 'gotcha' };
const recap = (...points) => ({ kind: 'recap', points });
const mdn = (path, title) => ({ title: `MDN: ${title}`, url: `https://developer.mozilla.org/en-US/docs/${path}` });
const jsinfo = (path, title) => ({ title: `javascript.info: ${title}`, url: `https://javascript.info/${path}` });

const cjsFiles = {
  'node_modules/shout/package.json': '{ "name": "shout", "main": "lib/index.js" }',
  'node_modules/shout/lib/index.js': "exports.loud = (s) => s.toUpperCase() + '!';",
  'node_modules/shout/index.js': "module.exports = 'not the entry';",
  'main.cjs': L("const shout = require('shout');", "console.log(shout.loud('hi'), shout === require('shout'));", 'console.log(typeof __dirname, typeof exports);'),
};

// ---- js-packages-and-edges (WP-JS-S): examples shared by the lesson ----
/** A multi-file example whose listing shows only some of the files (`show`); the build runs all of `files` as real ES modules. */
const filesShown = (title, text, show, files, output) => ({
  kind: 'explain',
  title,
  text,
  code: Object.entries(show).map(([name, src]) => `// ${name}\n${src}`).join('\n\n'),
  verify: { files, driver: "import './main.js';", output },
});
const peBytes = L('const bytes = new Uint8Array([1, 2, 3, 4]);', 'const view = bytes.subarray(1, 3);', 'const copy = bytes.slice(1, 3);', 'view[0] = 9;', "console.log(bytes.join(), view.join(), copy.join());", 'console.log(view.byteOffset, view.buffer === bytes.buffer, copy.buffer === bytes.buffer);');
const peDst = L(
  '// dateStyle/timeStyle \'short\': 07/03/2026, 12:30; hourCycle \'h23\': hours 0 to 23',
  "const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/New_York', dateStyle: 'short', timeStyle: 'short', hourCycle: 'h23' });",
  "const before = new Date('2026-03-07T17:30:00Z');",
  'const dayLater = new Date(before.getTime() + 24 * 3600 * 1000);',
  "console.log(fmt.format(before), '|', fmt.format(dayLater));",
  "console.log((new Date('2026-03-09T00:00:00-04:00') - new Date('2026-03-08T00:00:00-05:00')) / 3600000);",
);
const peRegex = L(
  'const safe = /^a+$/;',
  'const risky = /^(a+)+$/;',
  'const ms = (re, s) => { const t = performance.now(); re.test(s); return performance.now() - t; };',
  "const long = 'a'.repeat(24) + '!';",
  "console.log(safe.test('aaa'), risky.test('aaa'), safe.test('aaa!'), risky.test('aaa!'));",
  'console.log(ms(risky, long) > 20 * ms(safe, long));',
);

// ---- js-node-deeper (WP-JS-S2): runnable parts use browser-safe code; Node-only parts run in a child `node` process ----
const ndDriver = L("import { spawnSync } from 'node:child_process';", "console.log(spawnSync(process.execPath, [new URL('./main.mjs', import.meta.url).pathname], { encoding: 'utf8' }).stdout.trim());");
/** A Node-only example: shown as one file, run with `node main.mjs` by the build (the Run box has no `node:` modules). */
const nodeOnly = (title, text, code, output) => ({ kind: 'explain', title, text, code, verify: { files: { 'main.mjs': code }, driver: ndDriver, output } });
const ndGuess = L('async function* count() {', "  console.log('a');", '  yield 1;', "  console.log('b');", '  yield 2;', '}', 'const it = count();', "console.log('c');", 'console.log((await it.next()).value);');
const ndTicks = L(
  'async function* ticks(n) {',
  '  for (let i = 1; i <= n; i++) {',
  '    await new Promise((r) => setTimeout(r, 10));',
  "    console.log('made', i);",
  '    yield i * 10;',
  '  }',
  '}',
  'for await (const t of ticks(3)) {',
  "  console.log('got', t);",
  '  await new Promise((r) => setTimeout(r, 30));',
  '}',
  "console.log('done');",
);
const ndPipeline = L(
  "import { pipeline } from 'node:stream/promises';",
  "import { Readable, Writable } from 'node:stream';",
  "async function* feed() { yield 'a'; throw new Error('boom'); }",
  'const sink = new Writable({ write(chunk, enc, cb) { cb(); } });',
  'try {',
  '  await pipeline(Readable.from(feed()), sink);',
  '} catch (e) {',
  '  console.log(e.message, sink.destroyed);',
  '}',
);
const ndPull = L(
  'let made = 0;',
  'const src = new ReadableStream({',
  '  pull(c) { made++; c.enqueue(made); if (made === 5) c.close(); },',
  '}, { highWaterMark: 2 });',
  'const reader = src.getReader();',
  'await new Promise((r) => setTimeout(r, 10));',
  'console.log(made);',
  'console.log((await reader.read()).value, made);',
  'await new Promise((r) => setTimeout(r, 10));',
  'console.log(made);',
);
const ndWorker = L(
  "import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';",
  'if (isMainThread) {',
  '  const w = new Worker(new URL(import.meta.url), { workerData: 20 });',
  "  w.on('message', (m) => console.log('fib', m));",
  '} else {',
  '  const fib = (n) => (n < 2 ? n : fib(n - 1) + fib(n - 2));',
  '  parentPort.postMessage(fib(workerData));',
  '}',
);
const ndLeftovers = L(
  "const raw = { when: new Date(0), tags: new Set(['x']) };",
  'raw.self = raw;',
  'const copy = structuredClone(raw);',
  "console.log(copy.self === copy, copy.when instanceof Date, copy.tags.has('x'));",
  'try { structuredClone({ run() {} }); } catch (e) { console.log(e.name); }',
  "const bad = 'ab\\uD800';",
  'console.log(bad.isWellFormed(), bad.toWellFormed().at(-1) === \'\\uFFFD\', JSON.stringify(bad));',
);
const ndTable = L(
  '// need                              tool',
  '// wait for a response or a file     await (the event loop)',
  '// take values as they arrive        async generator + for await',
  '// big data in steady memory         streams: pipeline or pipeTo',
  '// heavy calculation, UI stays live  Worker + postMessage',
  '// several threads, one counter      SharedArrayBuffer + Atomics',
);
const ndSnippet = L(
  "const src = new ReadableStream({ start(c) { c.enqueue('x'); c.enqueue('y'); c.close(); } });",
  "const loud = new TransformStream({ transform(chunk, ctrl) { ctrl.enqueue(chunk.toUpperCase() + '!'); } });",
  'const reader = src.pipeThrough(loud).getReader();',
  'for (let i = 0; i < 3; i++) {',
  '  const { value, done } = await reader.read();',
  '  console.log(value, done);',
  '}',
);

export const sources = {
  'js-modules': [mdn('Web/JavaScript/Guide/Modules', 'JavaScript modules'), mdn('Web/JavaScript/Reference/Statements/export', 'export'), { title: 'Node.js: CommonJS modules', url: 'https://nodejs.org/api/modules.html' }, { title: 'Node.js: Packages (package.json)', url: 'https://nodejs.org/api/packages.html' }],
  'js-json': [jsinfo('json', 'JSON methods, toJSON'), mdn('Web/JavaScript/Reference/Global_Objects/JSON/stringify', 'JSON.stringify()'), mdn('Web/JavaScript/Reference/Global_Objects/JSON/parse', 'JSON.parse()'), mdn('Web/API/Window/structuredClone', 'structuredClone()')],
  'js-regex': [jsinfo('regexp-introduction', 'Patterns and flags'), jsinfo('regexp-greedy-and-lazy', 'Greedy and lazy quantifiers'), mdn('Web/JavaScript/Guide/Regular_expressions', 'Regular expressions'), mdn('Web/JavaScript/Reference/Global_Objects/RegExp/lastIndex', 'RegExp: lastIndex')],
  'js-dates': [jsinfo('date', 'Date and time'), mdn('Web/JavaScript/Reference/Global_Objects/Date', 'Date'), mdn('Web/JavaScript/Reference/Global_Objects/Date/UTC', 'Date.UTC()'), mdn('Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat', 'Intl.DateTimeFormat')],
  'js-bug-patterns': [mdn('Learn_web_development/Core/Scripting/What_went_wrong', 'What went wrong? Troubleshooting JavaScript'), mdn('Web/JavaScript/Reference/Global_Objects/Array/map', 'Array.prototype.map()'), mdn('Web/JavaScript/Reference/Global_Objects/Error/stack', 'Error: stack'), { title: 'Node.js: Packages (package.json)', url: 'https://nodejs.org/api/packages.html' }],
  'js-node-io': [{ title: 'Node.js: Events', url: 'https://nodejs.org/api/events.html' }, { title: 'Node.js: Stream', url: 'https://nodejs.org/api/stream.html' }, { title: 'Node.js: Buffer', url: 'https://nodejs.org/api/buffer.html' }, { title: 'Node.js: Asynchronous context tracking', url: 'https://nodejs.org/api/async_context.html' }],
  'js-node-deeper': [{ title: 'Node.js: Stream', url: 'https://nodejs.org/api/stream.html' }, { title: 'Node.js: Worker threads', url: 'https://nodejs.org/api/worker_threads.html' }, mdn('Web/API/Streams_API/Concepts', 'Streams API concepts'), mdn('Web/JavaScript/Reference/Statements/async_function*', 'async function*')],
  'js-packages-and-edges': [mdn('Web/JavaScript/Guide/Modules', 'JavaScript modules (top-level await)'), { title: 'Node.js: Packages (exports, conditions)', url: 'https://nodejs.org/api/packages.html' }, { title: 'OWASP: Regular expression Denial of Service', url: 'https://community.owasp.org/attacks/Regular_expression_Denial_of_Service_-_ReDoS' }, mdn('Web/JavaScript/Reference/Global_Objects/Date', 'Date')],
};

// ---- js-node-io (WP-JS-N): examples shared by the lesson and its checks ----
const nioEmitter = String.raw`class Emitter {
  fns = {};
  // (x ||= []) stores [] only if x is falsy, then gives back x
  on(n, f) { (this.fns[n] ||= []).push(f); return this; }
  once(n, f) { const w = (...a) => { this.fns[n] = this.fns[n].filter((g) => g !== w); f(...a); }; return this.on(n, w); }
  emit(n, ...a) { const l = this.fns[n] || []; l.slice().forEach((f) => f(...a)); return l.length > 0; }
}`;
const nioGuess = String.raw`class Emitter {
  fns = {};
  on(n, f) { (this.fns[n] ||= []).push(f); }
  emit(n, x) { (this.fns[n] || []).forEach((f) => f(x)); }
}
const bus = new Emitter();
bus.emit('hi', 1);
bus.on('hi', (x) => console.log('got', x));
bus.emit('hi', 2);
console.log('done');`;
const nioHub = nioEmitter + String.raw`
const hub = new Emitter();
hub.on('ping', (n) => console.log('A', n));
hub.once('ping', (n) => console.log('B', n));
hub.on('ping', (n) => console.log('C', n));
console.log(hub.emit('ping', 1));
console.log(hub.emit('ping', 2), hub.emit('quiet'));`;
const nioBytes = String.raw`const concat = (list) => Uint8Array.from(list.flatMap((c) => [...c])); // like Buffer.concat: flatMap maps each chunk to its bytes and joins them
const bytes = new TextEncoder().encode('héllo');
console.log('héllo'.length, bytes.length, bytes[1]);
const [a, b] = [bytes.subarray(0, 2), bytes.subarray(2)]; // subarray(i, j): a view of bytes i up to j
const dec = new TextDecoder();
console.log(dec.decode(a) + '|' + dec.decode(b));
console.log(dec.decode(concat([a, b])));`;
export const nioSnippet = String.raw`class Emitter {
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
const nioDrain = String.raw`const queue = ['x', 'y', 'z'];
const stream = { read: () => (queue.length ? queue.shift() : null) };
console.log('waiting', queue.length);
let dropped = 0;
while (stream.read() !== null) dropped++;
console.log('dropped', dropped, 'waiting', queue.length);`;
const nioCallback = String.raw`function readName(id, cb) {
  if (id < 0) return queueMicrotask(() => cb(new Error('bad id')));
  setTimeout(() => cb(null, 'user' + id), 0);
}
const done = (err, name) => console.log(err ? 'failed: ' + err.message : name);
readName(-1, done);
readName(7, done);
console.log('queued');`;
const nioContext = String.raw`let current; // stands in for als.getStore()
const run = (store, fn) => { const prev = current; current = store; try { fn(); } finally { current = prev; } };
const bind = (fn) => { const store = current; return (...a) => run(store, () => fn(...a)); };
const listeners = [];
run('req-1', () => {
  listeners.push(() => console.log('plain:', current));
  listeners.push(bind(() => console.log('bound:', current)));
});
run('req-2', () => listeners.forEach((f) => f()));
listeners.forEach((f) => f());`;
const nioError = String.raw`class Emitter {
  fns = {};
  on(n, f) { (this.fns[n] ||= []).push(f); }
  emit(n, ...a) {
    const l = this.fns[n] || [];
    if (n === 'error' && !l.length) throw a[0];
    l.forEach((f) => f(...a));
  }
}
const job = new Emitter();
job.emit('progress', 50);
try { job.emit('error', new Error('disk full')); } catch (e) { console.log('thrown:', e.message); }
job.on('error', (e) => console.log('handled:', e.message));
job.emit('error', new Error('disk full'));`;

export default {
  'js-modules': [
    modules(
      'Programs in many files',
      'Real programs are split into files. In JavaScript each file can be a module with its own top-level scope: its variables are private. `export` before a declaration shares that name, and `import { name } from \'./file.js\'` brings it into another module. Modules run in strict mode, a stricter rule set that turns silent mistakes, such as assigning to an undeclared name, into errors. To run modules in Node, name the file `.mjs` or put `"type": "module"` in `package.json`; in a web page use `<script type="module">`. Here `main.js` can use `total` and `add`, but `secret` is invisible outside `ledger.js`, so its type there is undefined.',
      { 'ledger.js': L('const secret = 1;', 'export let total = 0;', 'export function add(n) {', '  total += n;', '}'), 'main.js': L("import { total, add } from './ledger.js';", 'add(5);', 'console.log(total, typeof secret);') },
      '5 undefined',
    ),
    {
      kind: 'guess',
      prompt: 'A module imports `count` and then calls the exporter\'s `increment()`. Does it see the new value of `count`?',
      choices: ['Yes: imports are live bindings', 'No: it keeps the value from import time', 'Only if it imports again'],
      correct: 0,
      reveal: 'An import is a live view of the exported variable, so it always shows the current value.',
      verify: { reasoning: 'ES modules export bindings, not values (ECMA-262 module environment records); the lesson question a runs this exact case.' },
    },
    modules(
      'Live, read-only imports',
      'An import is not a copy: it is a live view of the exporting module\'s variable (unlike Python\'s `from m import x`, which copies the value), so after `increment()` the imported `count` reads 1. A `const before = count` taken earlier is an ordinary copy and keeps 0. The importer may read the name but not assign to it: `count += 1` throws a TypeError. `import * as counter` gives an object whose properties are all the exports, equally live and equally read-only. Declaring your own variable with the name of an import, such as `let count`, is a SyntaxError.',
      { 'counter.js': L('export let count = 0;', 'export function increment() { count += 1; }'), 'main.js': L("import { count, increment } from './counter.js';", "import * as counter from './counter.js';", 'const before = count;', 'increment();', 'console.log(before, count, counter.count);', 'try { count += 1; } catch (e) { console.log(e.name); }', 'try { counter.count = 5; } catch (e) { console.log(e.name); }') },
      '0 1 1\nTypeError\nTypeError',
    ),
    modules(
      'Each module runs once',
      'A module\'s code runs once, the first time any module imports it; every later import gets the same module, so all importers share its variables and objects. A file\'s imports are run before its own code, in the order written. `import \'./setup.js\'`, with no names, runs a file only for its effects. In the example, `setup.js` pushes into the shared `list` before `main.js`\'s own code runs, so `main.js` sees 1 item and setup ran is printed first.',
      { 'store.js': 'export const list = [];', 'setup.js': L("import { list } from './store.js';", "list.push('x');", "console.log('setup ran');"), 'main.js': L("import { list } from './store.js';", "import './setup.js';", 'console.log(list.length);') },
      'setup ran\n1',
    ),
    modules(
      'Circular imports',
      'Two modules may import each other. Then one must run first while the other is still unfinished. When `main.js` imports `a.js`, which imports `b.js`, the imports run first: `b.js` runs before `a.js` has run any of its own code. If `b.js` reads `a`\'s exported `const`, `let` or `class` at that moment, it is in its temporal dead zone (Chapter 2) and a ReferenceError is thrown; an exported function declaration works even this early. The example catches and prints the error. If nothing catches it, the whole import fails and nothing after it runs.',
      { 'a.js': L("import { b } from './b.js';", "export const a = 'A';"), 'b.js': L("import { a } from './a.js';", "export const b = 'B';", 'try { console.log(a); } catch (e) { console.log(e.name); }'), 'main.js': "import './a.js';" },
      'ReferenceError',
    ),
    modules(
      'Other ways to export',
      'A module can have one default export, `export default function area...`, imported without braces under any name you choose: `import sameArea from \'./area.js\'`. Named exports can be renamed with `export { base as rate }`, and `export class Box {}` works like `export function`. A file can also re-export: `export { default as area, Box, rate } from \'./area.js\'` passes names on without using them itself, which is how a package\'s `index.js` gathers its public API. `import(\'./area.js\')` loads a module while the program runs and returns a promise of its namespace object, whose keys are the export names, `default` included.',
      { 'area.js': L('export default function area(w, h) { return w * h; }', 'export class Box {}', 'const base = 3; export { base as rate };'), 'index.js': "export { default as area, Box, rate } from './area.js';", 'main.js': L("import { area, Box, rate } from './index.js';", "import sameArea from './area.js';", 'console.log(area(2, 3), typeof Box, rate, sameArea === area);', "const m = await import('./area.js');", "console.log(Object.keys(m).join());") },
      '6 function 3 true\nBox,default,rate',
    ),
    {
      kind: 'explain',
      title: 'CommonJS: the older format',
      text: 'CommonJS is Node\'s older module format, used by many packages and by the qs and multer repos. `require(\'./x\')` runs a file once and returns its `module.exports`, cached for later calls. `exports` starts as another name for that same object: `exports.loud = fn` adds to it, but `exports = fn` only rebinds the name, so to export one value write `module.exports = fn`. In a cycle, `require` hands back what the other file has exported so far (often `{}`), so a property reads `undefined` with no error. `require(\'shout\')` finds `node_modules/shout/package.json` and loads its `main` file, else `index.js`. `__dirname` is the file\'s folder.',
      code: Object.entries(cjsFiles).map(([name, src]) => `// ${name}\n${src}`).join('\n\n'),
      verify: { files: cjsFiles, driver: "import './main.cjs';", output: 'HI! true\nstring object' },
    },
    { kind: 'gotcha', text: 'Two module systems behave differently. In CommonJS, `exports = fn` exports nothing (`require` still returns `{}`), and `const { count } = require(...)` is a copy that never changes; in ES modules an import is a live, read-only view. In a cycle, an unfinished ES `const` throws a ReferenceError, while an unfinished CommonJS export is just missing.' },
    recap(
      'A module has its own scope and strict mode; `export` shares names, `import` brings them in; run it as `.mjs` or with `"type": "module"`.',
      'ES imports are live and read-only; a module runs once, its imports first; a cycle can throw a ReferenceError that stops the import.',
      'Default exports, `export { a as b }`, re-exports and `import()` are the other ways to share names across files.',
      'CommonJS: `require` returns the cached `module.exports`; use `module.exports = fn`, never `exports = fn`; `main` names the entry file.',
    ),
  ],
  'js-json': [
    guess('What does this print?', 'console.log(JSON.stringify({ a: undefined, b: 1 }));', ['{"a":undefined,"b":1}', '{"b":1}', '{"a":null,"b":1}'], 1, '{"b":1}', 'JSON has no `undefined`, so `JSON.stringify` leaves out properties holding it.'),
    explain(
      'JSON: data as text',
      'JSON is a text format for data, used to save it or send it over the network. It looks like JavaScript but is stricter: property names and strings must use double quotes, and there are no functions, comments or trailing commas. `JSON.stringify(value)` turns a value into compact JSON text: no spaces or line breaks, properties in the order they were added. `JSON.parse(text)` turns JSON text back into a value, and throws a SyntaxError if the text isn\'t valid JSON, as with single quotes in the example. `JSON.stringify(value, null, 2)` indents by 2 spaces for reading; the `null` is explained below.',
      L("const text = JSON.stringify({ name: 'Ari', tags: ['a'] });", 'console.log(text);', 'console.log(JSON.parse(text).tags[0]);', 'try { JSON.parse("{\'a\':1}"); } catch (e) { console.log(e.name); }'),
      '{"name":"Ari","tags":["a"]}\na\nSyntaxError',
    ),
    explain(
      'What stringify changes or drops',
      'JSON can only hold strings, numbers, true/false, null, arrays and plain objects, so `stringify` converts or drops everything else. In an object, properties holding `undefined`, a function or a Symbol are left out. In an array they can\'t be left out without shifting positions, so they become `null`. `NaN` and `Infinity` become `null` too. A Date (the next lesson covers dates: `new Date(0)` is the moment 1 January 1970 00:00 UTC, and `toISOString()` writes a moment as text) becomes its ISO text. A Map or Set becomes `{}`, losing its contents: convert it first, for example with `[...set]`.',
      L('const data = { f: () => 1, gone: undefined, n: NaN, big: Infinity, list: [1, undefined, 3] };', 'console.log(JSON.stringify(data));', "console.log(JSON.stringify({ when: new Date(0), s: new Set([1, 2]) }));", 'console.log(JSON.stringify({ ids: [...new Set([1, 2])] }));'),
      '{"n":null,"big":null,"list":[1,null,3]}\n{"when":"1970-01-01T00:00:00.000Z","s":{}}\n{"ids":[1,2]}',
    ),
    explain(
      'Parse gives back plain data',
      'Whatever went in, `JSON.parse` gives back only plain data: a saved Date comes back as a string, and a dropped property is simply missing. `Object.hasOwn(obj, key)` checks whether an object has its own property of that name. To rebuild richer values, pass a reviver, a function `(key, value) => ...` that `parse` calls for every property, nested ones included; whatever it returns is used instead. `new Date(text)` reads an ISO text, so returning it for the date field turns the text back into a Date, and `getUTCFullYear()` gives its year in UTC.',
      L('const text = \'{"id":9,"due":"2024-05-01T10:00:00.000Z"}\';', 'console.log(typeof JSON.parse(text).due);', "const inv = JSON.parse(text, (key, value) => (key === 'due' ? new Date(value) : value));", "console.log(inv.due.getUTCFullYear(), Object.hasOwn(inv, 'id'), Object.hasOwn(inv, 'note'));"),
      'string\n2024 true false',
    ),
    explain(
      'toJSON and the replacer',
      'An object with a `toJSON()` method is written as whatever that method returns; this is how a Date becomes text. The second argument of `stringify` is a replacer. A function `(key, value) => ...` is called for every property, and what it returns is written instead; returning `undefined` leaves the property out. An array of names, such as `[\'id\', \'total\']`, keeps only those properties, at every level, and after `toJSON` has run: a name inside a `toJSON` result must be listed too. In the example `price.toJSON()` writes the cents as a string like "19.99", the array keeps `id` and `total`, and the function drops `secret`.',
      L('const price = { cents: 1999, toJSON() { return (this.cents / 100).toFixed(2); } };', "const order = { id: 7, total: price, secret: 'x' };", 'console.log(JSON.stringify(order));', "console.log(JSON.stringify(order, ['id', 'total']));", "console.log(JSON.stringify(order, (key, value) => (key === 'secret' ? undefined : value)));"),
      '{"id":7,"total":"19.99","secret":"x"}\n{"id":7,"total":"19.99"}\n{"id":7,"total":"19.99"}',
    ),
    explain(
      'When stringify throws',
      'Two things throw a TypeError instead of being dropped: a BigInt, and an object that contains itself, a circular structure. Fix them before serialising, for example `String(big)` or a replacer that converts it. Symbols are dropped, as shown. `JSON.parse` reads numbers into ordinary numbers, so integers beyond `Number.MAX_SAFE_INTEGER` (Chapter 1) lose digits: keep very large ids as strings.',
      L("try { JSON.stringify({ big: 10n }); } catch (e) { console.log(e.name); }", 'const node = {};', 'node.self = node;', 'try { JSON.stringify(node); } catch (e) { console.log(e.name); }', "console.log(JSON.stringify({ big: String(10n), [Symbol('k')]: 1 }));", "console.log(JSON.parse('12345678901234567890'));"),
      'TypeError\nTypeError\n{"big":"10"}\n12345678901234567000',
    ),
    explain(
      'JSON copy or structuredClone',
      'Chapter 1 showed `JSON.parse(JSON.stringify(x))` as a deep copy. It is only a copy of what JSON can hold: a Date turns into text, a Set into `{}`, `undefined` properties vanish, and a circular structure throws. `structuredClone(x)` keeps Dates, Maps, Sets, `undefined` and cycles, but it throws a `DataCloneError` for a function instead of silently dropping it. Neither keeps methods or prototypes: a class instance comes back as a plain object.',
      L("const src = { when: new Date(0), tags: new Set(['a']), n: undefined };", 'const viaJson = JSON.parse(JSON.stringify(src));', 'const viaClone = structuredClone(src);', "console.log(typeof viaJson.when, viaJson.tags, 'n' in viaJson);", "console.log(viaClone.when instanceof Date, viaClone.tags, 'n' in viaClone);", 'try { structuredClone({ f() {} }); } catch (e) { console.log(e.name); }'),
      "string {} false\ntrue Set(1) { 'a' } true\nDataCloneError",
    ),
    watch('Step through the snippet: `hidden` (undefined) disappears from `text`, `score` (NaN) becomes null, and `when` becomes a string. So `hasOwn` reports false for hidden, and the restored score is null.'),
    { kind: 'gotcha', text: 'A JSON round trip is lossy, and `stringify` can throw. `undefined`, functions and Symbols vanish, `NaN` and `Infinity` become `null`, Dates become strings, Maps and Sets become `{}`, and a BigInt or a circular structure throws a TypeError. `parse` gives back only plain data: rebuild Dates with a reviver.' },
    recap(
      '`stringify` makes compact JSON text; `parse` reads it and throws SyntaxError on bad text.',
      'undefined, functions and Symbols are dropped from objects and become null in arrays; NaN and Infinity become null; Dates become strings and Maps/Sets become `{}`.',
      '`toJSON` and the replacer shape what is written; a reviver rebuilds values, nested ones included.',
      'A BigInt or a circular structure throws a TypeError; `structuredClone` copies more types than a JSON round trip but throws on functions.',
    ),
  ],
  'js-regex': [
    guess('What does this print?', L("console.log(/cat/.test('concat'));", "console.log(/^cat/.test('concat'));"), ['true, then true', 'true, then false', 'false, then false'], 1, 'true\nfalse', 'Without anchors a pattern can match anywhere; `^` requires the match to start at the beginning.'),
    explain(
      'Patterns',
      'A regular expression is a pattern for text, written between slashes: `/cat/`. `pattern.test(text)` returns true if the pattern matches somewhere in the text. Ordinary characters match themselves, case sensitively unless the pattern ends with the `i` flag. Special pieces match kinds of characters: `\\d` a digit, `\\w` an ASCII letter, digit or underscore, `\\s` a space or other whitespace, `.` any character except a line break (`[\\s\\S]` or the `s` flag also covers line breaks). Square brackets list allowed characters: `[A-Z]` is one capital letter, `[a-z0-9]` a lower-case letter or digit. In the example, the last line shows `.` failing on a line break and `[\\s\\S]` matching it.',
      L("console.log(/cat/.test('concat'), /cat/i.test('CAT'));", "console.log(/\\d/.test('room 5'), /[A-Z]/.test('abc'));", "console.log(/a.c/.test('a\\nc'), /a[\\s\\S]c/.test('a\\nc'));"),
      'true true\ntrue false\nfalse true',
    ),
    explain(
      'Anchors and counts',
      '`^` matches only at the start of the text and `$` only at the end, so `/^...$/` must match the whole text, with nothing before or after, not even a space. Counts follow the piece they repeat: `+` one or more, `*` zero or more, `?` optional, `{2}` exactly two, `{3,4}` three or four, `{3,}` three or more. So `/^[A-Z]{2}-\\d{3,4}$/` means: two capitals, a dash, then three or four digits, and nothing else. In the example, AB-123 and XY-9999 match; AB-12345 has too many digits and ab-123 is lower case.',
      L('const code = /^[A-Z]{2}-\\d{3,4}$/;', "console.log(['AB-123', 'XY-9999', 'AB-12345', 'ab-123', 'AB-123 '].map((s) => code.test(s)).join());"),
      'true,true,false,false,false',
    ),
    explain(
      'Capture groups',
      'Parentheses in a pattern capture the part of the text they match. `pattern.exec(text)` returns an array for the first match, or `null` when there is none: item 0 is the whole match, item 1 the first group, item 2 the second, and so on. `text.match(pattern)` gives the same result for a pattern without the `g` flag. In the example, the whole match is item-42 and the group captured just the digits, 42. Captured parts are strings, or `undefined` for a group that did not take part in the match (as in `/(a)?b/.exec(\'b\')`); `join` writes `undefined` as an empty string.',
      L('const m = /^item-(\\d+)$/.exec(\'item-42\');', 'console.log(m[0], m[1], typeof m[1]);', "console.log(/^item-(\\d+)$/.exec('item-x'));"),
      'item-42 42 string\nnull',
    ),
    explain(
      'Greedy, lazy and replace',
      'Counts are greedy: they match as much text as they can while the rest of the pattern still matches. So in `<li>apple</li><li>pear</li>`, the pattern `<li>(.+)<\\/li>` lets `.+` run on to the last `</li>`, capturing apple</li><li>pear. (`\\/` is a slash inside a pattern.) Adding `?` makes a count lazy, matching as little as possible: `(.+?)` captures apple. `text.replace(pattern, replacement)` swaps each match: in the replacement, `$1` stands for group 1; with a function instead, it is called as `(match, group1, group2, ...)` and its result is used, so `(n) => n * 2` doubles every number. Without `g`, only the first match is replaced.',
      L("const html = '<li>apple</li><li>pear</li>';", 'console.log(html.match(/<li>(.+)<\\/li>/)[1]);', 'console.log(html.match(/<li>(.+?)<\\/li>/)[1]);', "console.log(html.replace(/<li>(.+?)<\\/li>/g, '[$1]'));", "console.log('a1b22'.replace(/\\d+/g, (n) => n * 2));"),
      'apple</li><li>pear\napple\n[apple][pear]\na2b44',
    ),
    explain(
      'The g flag remembers its place',
      'The `g` (global) flag means "all matches": `text.match(/\\d+/g)` returns every match, and `replace(/l/g, ...)` replaces every one. But a `g` pattern keeps a `lastIndex`, the position where its next search starts. After a successful `test` or `exec`, it moves past the match, so testing the same pattern on the next string can start in the wrong place; after a failure it resets to 0. So results alternate, as in the example: don\'t use `g` on a pattern you only `test` with. The same memory drives a loop: `while ((m = re.exec(text)) !== null)` visits each match, with `m.index` its position. `[...text.matchAll(re)]` collects them all.',
      L('const isId = /^[A-Z]\\d+$/g;', "console.log(['A1', 'B2', 'C3'].map((id) => isId.test(id)).join());", 'const word = /[a-z]+/g;', 'const found = [];', 'let m;', "while ((m = word.exec('ab cd')) !== null) found.push(m[0] + '@' + m.index);", "console.log(found.join(' '), word.lastIndex, [...'a1b22'.matchAll(/\\d+/g)].length);"),
      'true,false,true\nab@0 cd@3 0 2',
    ),
    explain(
      'Reading real patterns',
      'Real patterns, such as those in marked, combine a few more pieces. `a|b` matches a or b. `(?:...)` groups without capturing, so it takes no group number. `[^\\/\\s]` is any character except slash and whitespace, and a `-` first or last in a class, as in `[\\w-]`, is a plain hyphen. `\\b` matches a word edge. `(?=x)` requires x to follow and `(?!x)` forbids it, without using up text. `\\1` repeats what group 1 matched. `\\.`, `\\(`, `\\[` match the literal character. `[\\s\\S]` matches any character, line breaks included. The `m` flag lets `^` and `$` match at every line, and `s` lets `.` match line breaks.',
      L("const url = /^(?:https?|ftp):\\/\\/([^\\/\\s]+)/;", "console.log(url.exec('ftp://host.org/x')[1], url.test('mailto:a@b'));", "console.log('cat concat'.match(/\\bcat\\b/g).length, /^(\\w)\\1/.test('aab'));", "console.log(/\\d+(?=%)/.exec('50% of 80')[0], /foo(?!bar)/.test('foobar'));", "console.log(/a[\\s\\S]c/.test('a\\nc'), /^b$/m.test('a\\nb\\nc'), /a.c/s.test('a\\nc'));"),
      'host.org false\n1 true\n50 false\ntrue true true',
    ),
    watch('Step through the snippet: `match` holds the whole string, item-42, and the captured digits, 42. "item-x" has no digits after the dash, so the pattern fails: false.'),
    { kind: 'gotcha', text: 'A regular expression with the `g` flag is stateful: its `lastIndex` survives between `test` and `exec` calls, so the same pattern can give different answers on the next string. Create the pattern without `g` for a yes/no test, or reset `lastIndex` to 0. Also remember that `.` stops at a line break: use `[\\s\\S]` or the `s` flag to cross lines.' },
    recap(
      '`\\d`, `\\w`, `\\s`, `.` (any character except a line break) and `[A-Z]` match kinds of characters; `+ * ? {n,m}` count them; `^` and `$` pin the start and end.',
      '`exec`/`match` give [whole, group1, ...] or null; counts are greedy unless followed by `?`; `$1` in `replace` is group 1.',
      'Real patterns add `a|b`, `(?:...)`, `[^...]`, `\\b`, lookahead `(?=...)`, `\\1` and `[\\s\\S]`.',
      'A `g` pattern keeps `lastIndex`, so repeated `test` calls can alternate; `while (m = re.exec(...))` and `matchAll` walk all matches.',
    ),
  ],
  'js-dates': [
    guess('What does this print?', L("const a = new Date('2024-01-01T00:00:00Z');", "const b = new Date('2024-01-01T01:00:00+01:00');", 'console.log(a.getTime() === b.getTime());'), ['true', 'false', 'An error'], 0, 'true', 'Midnight in UTC and 01:00 at one hour ahead of UTC are the same moment, so both give the same milliseconds.'),
    explain(
      'A Date is one instant',
      'A `Date` object holds a single instant in time, stored as the number of milliseconds since the start of 1 January 1970 in UTC (Coordinated Universal Time, the world reference time). `date.getTime()` gives that number. `toISOString()` writes the instant as text in UTC, ending in Z, the marker for UTC. `new Date(0)` is that starting moment itself, and `toISOString()` always writes three digits for the milliseconds. For a modern date the number is large: 2024-01-01T00:00:00Z is 1704067200000, and every hour adds 3600000. Whatever time zone a date was written in, the stored instant is just this one number.',
      L('const d = new Date(0);', 'console.log(d.getTime(), d.toISOString());', "console.log(new Date('2024-01-01T00:00:00Z').getTime());"),
      '0 1970-01-01T00:00:00.000Z\n1704067200000',
    ),
    explain(
      'Offsets in date strings',
      'A date string like `2024-01-02T00:00:00+05:30` names a local time and its offset from UTC: +05:30 means 5½ hours ahead of UTC, so this is 18:30 UTC on 1 January. `Z` means the offset is zero. Two strings with different local times and offsets can name the same instant, and then their `getTime()` values are equal. A date-only string such as `2024-05-01` is read as midnight UTC. A date-time without any offset is read as local time on the machine running it, so it differs between machines.',
      L("const india = new Date('2024-01-02T00:00:00+05:30');", 'console.log(india.toISOString());', "console.log(india.getTime() === new Date('2024-01-01T18:30:00Z').getTime());"),
      '2024-01-01T18:30:00.000Z\ntrue',
    ),
    explain(
      'Comparing dates',
      'Dates are objects, so `===` asks "the same object?", not "the same instant?": two separate Date objects are never `===`, even for the same moment. Compare their numbers instead: `a.getTime() === b.getTime()`. For before and after, `<` and `>` work directly, because they convert both sides to numbers. So does `-`: subtracting two dates gives milliseconds, and dividing by 60000 gives minutes. `+` is different: it joins a date to the other side as text. In the example, 09:00 at +02:00 and 07:00Z are the same instant, so only `===` says false; 08:30Z is 90 minutes later.',
      L("const cutoff = new Date('2024-06-01T09:00:00+02:00');", "const received = new Date('2024-06-01T07:00:00Z');", 'console.log(received === cutoff, received.getTime() === cutoff.getTime());', "console.log(received < new Date('2024-06-02T00:00:00Z'));", "const later = new Date('2024-06-01T08:30:00Z');", 'console.log((later - received) / 60000, typeof (later + 1));'),
      'false true\ntrue\n90 string',
    ),
    explain(
      'UTC parts and months from 0',
      '`Date.UTC(year, month, day)` gives the milliseconds for a UTC date, and months count from 0: January is 0, February 1, December 11. `getUTCMonth()` and `setUTCMonth()` read and change the month in UTC, and `getUTCDate()` and `setUTCDate()` the day of the month (`getMonth()` and friends use the machine\'s time zone instead). Setting a day that doesn\'t exist rolls over: 31 January plus one month asks for 31 February, and 2024\'s February has 29 days, so it becomes 2 March. Setters change the date itself, so copy first with `new Date(d.getTime())` to keep the original. `toISOString().slice(0, 10)` keeps the YYYY-MM-DD part.',
      L('const due = new Date(Date.UTC(2024, 0, 31));', 'const next = new Date(due.getTime());', 'next.setUTCMonth(next.getUTCMonth() + 1);', 'console.log(next.toISOString().slice(0, 10), due.toISOString().slice(0, 10));', "console.log(new Date('2024-05-01').getTime() === Date.UTC(2024, 4, 1));"),
      '2024-03-02 2024-01-31\ntrue',
    ),
    explain(
      'Invalid dates and the current time',
      'A date string that can\'t be read does not throw: `new Date(\'not a date\')` is an Invalid Date, a Date whose number is `NaN`. Test for it with `Number.isNaN(d.getTime())`; its `toISOString()` throws a RangeError. `Date.now()` returns the current instant as that number, so `Date.now() - start` is the milliseconds elapsed since `start` was taken. `new Date()` with no argument is the current instant as a Date.',
      L("const bad = new Date('not a date');", 'console.log(bad.getTime(), Number.isNaN(bad.getTime()));', 'try { bad.toISOString(); } catch (e) { console.log(e.name); }', 'const start = Date.now();', "console.log(typeof start, Date.now() - start >= 0);"),
      'NaN true\nRangeError\nnumber true',
    ),
    explain(
      'Day keys and formatting',
      '`toISOString().slice(0, 10)` gives the day in UTC, which is not always the day a person saw: an event at 20:00 on 31 January at -04:00 is already 1 February in UTC. To show a calendar day for a place, format with `Intl.DateTimeFormat(locale, { timeZone: \'America/New_York\', ... })`, which names the zone instead of using the machine\'s. The wording depends on the locale and the engine, so never compare formatted text or parse it back. `Date` is the older API; the newer `Temporal` is replacing it, but check support before using it.',
      L("const evening = new Date('2024-01-31T20:00:00-04:00');", 'console.log(evening.toISOString().slice(0, 10));', "const opts = { year: 'numeric', month: 'long', day: 'numeric' };", "console.log(new Intl.DateTimeFormat('en-US', { ...opts, timeZone: 'UTC' }).format(evening));", "console.log(new Intl.DateTimeFormat('en-US', { ...opts, timeZone: 'America/New_York' }).format(evening));"),
      '2024-02-01\nFebruary 1, 2024\nJanuary 31, 2024',
    ),
    watch('Step through the snippet: the +05:30 time is printed in UTC as 2024-01-01T18:30:00.000Z, its millisecond count is printed, and the Z time names the same instant, so the comparison prints true.'),
    { kind: 'gotcha', text: 'Local-time getters such as `getMonth()` and `getHours()` depend on the machine\'s time zone, so their output differs between machines; use the `getUTC...` versions or `toISOString()`. An unreadable date string gives an Invalid Date with number `NaN`, not an error, until you call `toISOString()`. And `+` on a date joins text, while `-` subtracts milliseconds.' },
    recap(
      'A Date is one instant: milliseconds since 1970 in UTC; offsets (`+05:30`, `Z`) say how a local time relates to UTC, and date-only strings are UTC.',
      'Compare with `getTime()`, never `===`; `-` gives milliseconds, `+` joins text; setters change the date, so copy first.',
      'Months count from 0 and out-of-range days roll over; an unreadable string gives an Invalid Date (`NaN`); `Date.now()` is the current number.',
      '`toISOString().slice(0, 10)` is the UTC day; use `Intl.DateTimeFormat` with a `timeZone` to show a local day.',
    ),
  ],
  'js-bug-patterns': [
    guess('What does this print?', L('const list = [1, 2];', 'let sum = 0;', 'for (let i = 0; i <= list.length; i++) sum += list[i];', 'console.log(sum);'), ['3', 'NaN', 'An error'], 1, 'NaN', 'The loop reads `list[2]`, which is undefined, and adding undefined to a number gives NaN.'),
    explain(
      'Off by one, and counting windows',
      'An array of length n has indexes 0 to n - 1, so loop while `i < list.length`. Writing `<=` reads `list[list.length]`: not an error in JavaScript, but `undefined`, and `undefined` added to a number is `NaN`, which then spreads through every later calculation (`Number.isNaN(x)` checks for it). `list.slice(start, end)` copies from `start` up to, but not including, `end`, so a window of `size` items is `slice(start, start + size)`. The last window starts at `length - size`, so the loop must use `start <= length - size`; `<` misses it. Four readings in windows of 2 give 3 windows.',
      L('const prices = [125, 250];', 'console.log(prices[2], 5 + undefined);', 'let total = 0;', 'for (let i = 0; i < prices.length; i++) total += prices[i];', 'const readings = [4, 8, 6, 10];', 'const windows = [];', 'for (let start = 0; start <= readings.length - 2; start++) windows.push(readings.slice(start, start + 2));', 'console.log(total, Number.isNaN(total), windows.length, windows[2]);'),
      'undefined NaN\n375 false 3 [ 6, 10 ]',
    ),
    explain(
      'Text numbers and missing returns',
      'Values from forms and files arrive as strings, and `+` with a string joins text: `2000 + \'500\'` is 2000500. `Number(text)` converts all of it (NaN if any of it isn\'t a number, 0 for an empty string); `parseInt(text, 10)` and `parseFloat(text)` read a number from the start and ignore the rest. `map` returns an array of the same length, holding whatever the callback returned: a callback that returns only inside an `if` leaves `undefined` for the other items. Return the item unchanged for those, or use `filter` to drop them.',
      L("console.log(2000 + '500', 2000 + Number('500'), Number('5 0'), Number(''), parseFloat('5.5kg'));", 'const doubled = [1, 2].map((x) => {', '  if (x > 1) return x * 2;', '});', 'console.log(doubled, doubled.length);', 'console.log([1, 2].map((x) => (x > 1 ? x * 2 : x)));'),
      '2000500 2500 NaN 0 5.5\n[ undefined, 4 ] 2\n[ 1, 4 ]',
    ),
    explain(
      'Reading an unfamiliar repo',
      'Start at `package.json`. `main` names the entry file (`exports` replaces it when present; bundlers also read `module`), `scripts` shows how the tests run, `dependencies` are needed to run the code and `devDependencies` only to build and test it, and `src` is source while `lib` or `dist` is built output. Then follow one call at a time from the entry: list each function the value passes through, in call order, including a factory and the lookup it calls, and skip helpers that never touch it. In the example the trace is `handle > parse > clean`; `unused` never runs. For shared state, search for every write to the variable and ask if each also resets what was built from it.',
      L('const log = [];', "const clean = (s) => { log.push('clean'); return s.trim(); };", "const parse = (s) => { log.push('parse'); return clean(s).split('='); };", "const handle = (s) => { log.push('handle'); return parse(s)[0]; };", "const unused = () => log.push('unused');", "console.log(handle(' a=1 '), log.join(' > '));"),
      'a handle > parse > clean',
    ),
    explain(
      'Tests are the specification',
      'A test file says what the code is meant to do. Each test has a title, a call and an expected value: `t.deepEqual(parse(\'a=1\'), { a: \'1\' }, \'splits pairs\')` reads as "parse turns `a=1` into `{ a: \'1\' }`". Read the titles first. Each names a behaviour, and the unusual ones name edge cases such as an empty value or a repeated key. When a test and the code disagree, the test is the specification, so the code is the likely bug. `tape`, `node:test` and `mocha` differ only in the words around title, call and expected value. `Object.fromEntries(pairs)` builds an object from `[key, value]` pairs. In the example the last test fails: the title says `parse(\'a\').a` should be an empty string.',
      L("const test = (title, ok) => console.log(ok ? 'pass' : 'FAIL', title);", "const parse = (s) => Object.fromEntries(s.split('&').map((p) => p.split('=')));", "test('splits pairs on &', parse('a=1&b=2').b === '2');", "test('an empty value is an empty string', parse('a=').a === '');", "test('a repeated key keeps the last value', parse('a=1&a=2').a === '2');", "test('a key without = is an empty string', parse('a').a === '');"),
      'pass splits pairs on &\npass an empty value is an empty string\npass a repeated key keeps the last value\nFAIL a key without = is an empty string',
    ),
    explain(
      'From a bug report to a test',
      'To fix a reported bug: reproduce it with the smallest call that shows it, and try a neighbouring input that works. If something throws, read the stack trace: its top line is where it threw, each line below is the caller (the layout differs by engine). Explain the cause in three parts: what the code does, why that breaks this input, and why the neighbour is unaffected. Make the smallest fix in the function that is wrong, then add a regression test that fails before the fix and passes after, plus one for the neighbour that must not change. When one phase needs facts that arrive later, collect first and resolve after, as in the next part.',
      L("// report: tags('a,,b') returns an empty tag", 'const tags = (s) => s.split(",");', "console.log(tags('a,,b'), tags('a,b'));", 'const fixed = (s) => s.split(",").filter((t) => t !== "");', "console.log(fixed('a,,b'), fixed('a,b'));"),
      "[ 'a', '', 'b' ] [ 'a', 'b' ]\n[ 'a', 'b' ] [ 'a', 'b' ]",
    ),
    explain(
      'Collect first, resolve later',
      'Some work needs facts that arrive later in the input: in Markdown a link `[text][ref]` can appear before the line `[ref]: url` that defines it, so resolving at once sees an incomplete table. Use two phases. Walk the input once, record the definitions and `push` each line that needs one onto a queue. Afterwards drain the queue: `while ((item = queue.shift()) !== undefined)` takes items from the front until none is left. The `replace` callback receives `(match, group1)`, and returning nothing writes the text undefined. The marked repo does this with its `inlineQueue`. A list handed over empty and filled later gives the same trap: read it only after the first phase has finished.',
      L('const defs = {};', 'const queue = [];', 'const out = [];', 'function line(text) {', '  const def = /^\\[(\\w+)\\]: (\\S+)$/.exec(text);', '  if (def) defs[def[1]] = def[2];', '  else queue.push(text);', '}', "['see [a]', '[a]: x.com', 'and [a]'].forEach(line);", 'let item;', 'while ((item = queue.shift()) !== undefined) out.push(item.replace(/\\[(\\w+)\\]/, (m, id) => defs[id]));', "console.log(out.join(' | '));"),
      'see x.com | and x.com',
    ),
    watch('Step through the loop and watch `total`: 125, then 375, but the last round adds `prices[2]`, which is undefined, so `total` turns into NaN. The second line confirms it: true.'),
    { kind: 'gotcha', text: 'An out-of-range array read returns `undefined`, not an error, and adding it to a number gives `NaN`, which contaminates every later calculation. The bug shows up far from its cause, so trace the concrete value through the exact path, one call at a time, before changing anything.' },
    recap(
      'Loop while `i < length`; reading past the end gives undefined, then NaN; a window loop runs while `start <= length - size`.',
      'Convert form strings with `Number`, `parseInt` or `parseFloat` before adding; a `map` callback must return for every item.',
      'Read a repo from `package.json` and the entry file, one call at a time, with the tests as the specification.',
      'Fix a bug from the smallest reproduction: say the cause in three parts, change the least, add a regression test and a neighbour test; collect first, resolve after.',
    ),
  ],
  // ---- js-node-io (WP-JS-N) ----
  'js-node-io': [
    guess('Nothing has been registered when the first event is emitted. What does this print?', nioGuess, ['got 1, got 2, done', 'got 2, done', 'done, got 2'], 1, 'got 2\ndone', 'The first `emit` found no listener, so its value was lost. The second `emit` ran the new listener at once, before `emit` returned, so `got 2` comes before `done`.'),
    explain(
      'Events: on, once and emit',
      'Many Node objects report what happens through events. An `EventEmitter` (from `node:events`) keeps listener functions by event name: `on(name, fn)` adds one and `emit(name, ...args)` calls them. `emit` is synchronous: it runs every listener for that name, in the order they were added, before it returns. It ignores what they return and gives back `true` if any listener ran, `false` if none did, and an event nobody listens to is simply lost. `once` adds a listener that is removed just before its first call; `off(name, fn)` removes one. Names are plain strings, with no typed interface as in Java. The Run box has no Node modules, so the 6-line `Emitter` below follows the same rules.',
      nioHub,
      'A 1\nB 1\nC 1\ntrue\nA 2\nC 2\ntrue false',
    ),
    explain(
      'Bytes and Buffer',
      'Files and networks carry bytes (numbers 0 to 255), not text. Node\'s `Buffer` is a fixed-length run of bytes, a `Uint8Array` like Java\'s `byte[]`: `buf[i]` is a number and `buf.length` counts bytes. `Buffer.from(\'héllo\')` encodes text as UTF-8 and `buf.toString()` decodes it. UTF-8 uses 1 byte for ASCII, 2 for é, 3 for € or ☕ and 4 for an emoji, so `\'héllo\'.length` is 5 but its buffer has 6 bytes. `length` counts UTF-16 units: 1 for ☕, 2 for an emoji. A stream chunk can end inside a character, and decoding half gives the replacement character �, so join with `Buffer.concat([a, b])` first. The Run box has no `Buffer`: the example uses `TextEncoder`, `TextDecoder` and a small `concat`.',
      nioBytes,
      '5 6 195\nh�|�llo\nhéllo',
    ),
    explain(
      'Streams, chunks and pipe',
      'A stream moves data in pieces called chunks, so a large file or upload never has to fit in memory at once. A Readable is a source: it emits `\'data\'` for each chunk and `\'end\'` when none are left. A Writable is a destination: it takes `write(chunk)` calls, then `end()`, and emits `\'finish\'` once everything is handed on. A Duplex is both, and a Transform is a Duplex that changes data passing through. `source.pipe(dest)` connects them: each chunk goes to `dest.write`, and the source\'s `\'end\'` calls `dest.end()`. The example wires that by hand; real pipes add backpressure: `write` returns `false` when the destination is full (it still keeps the chunk), and the source pauses until `\'drain\'`.',
      nioSnippet,
      'data ab\ndata cd\nend\nABCD',
    ),
    explain(
      'Draining and the end events',
      'A Readable only flows when something consumes it: a `\'data\'` listener, `pipe`, or `resume()`. Until then chunks wait in its buffer, `\'end\'` never comes, and the sender (for an upload, the client) can stall. To throw data away, call `stream.resume()`, or read until `read()` returns `null`, which is what multer\'s `drainStream` does when the stream says `\'readable\'`. The end events differ: `\'end\'` means a Readable is finished, `\'finish\'` that a Writable has flushed, and `\'close\'` that the stream is shut, which also follows `destroy()` or an aborted request with no `\'end\'`. So code that waits for the end also listens for `\'close\'` and `\'error\'`.',
      nioDrain,
      'waiting 3\ndropped 3 waiting 0',
    ),
    explain(
      'Error-first callbacks and ticks',
      'Before promises, Node functions took a callback with the error first: `cb(err, value)`. On success `err` is `null`; on failure it is an Error and there is no value. Call it exactly once: after `cb(err)`, `return`, or the success path runs too (multer\'s `done` has a `called` flag for this). And never call it sometimes at once and sometimes later. Defer with `process.nextTick(fn)`, which runs right after the current code, even ticks queued by ticks, before the event loop continues, or `setImmediate(fn)`, which runs on a later turn of the loop. The Run box has neither, so the example uses `queueMicrotask` and `setTimeout`.',
      nioCallback,
      'queued\nfailed: bad id\nuser7',
    ),
    explain(
      'Context that follows async work',
      'A busy server wants each log line to carry its request\'s id. `AsyncLocalStorage` (from `node:async_hooks`) keeps a value, the store, for everything started inside `als.run(store, fn)`: `als.getStore()` returns it in `fn`, its timers and promises, and `undefined` outside. It is like Python\'s `contextvars` or Java\'s `ThreadLocal`. But a listener runs in the context of the code that calls `emit`, not the code that called `on`. `new AsyncResource(\'name\')` captures the context where it is created; `resource.runInAsyncScope(fn, thisArg, ...args)` runs `fn` in it later. Multer does this to `next`, so stream events call it in the request\'s context. `AsyncResource.bind(fn)` is a short form.',
      nioContext,
      'plain: req-2\nbound: req-1\nplain: undefined\nbound: req-1',
    ),
    watch('Step through the snippet: the two listeners are stored, then each `emit(\'data\', ...)` calls the data listener, which logs the chunk and writes it upper-cased to `dest`. `emit(\'end\')` calls the end listener, which logs `end` and lets `dest` print its text.'),
    {
      kind: 'gotcha',
      text: 'An `\'error\'` event is special. If `emit(\'error\', err)` runs and nothing listens for `\'error\'`, Node throws `err`, and uncaught it crashes the process. Events with another name and no listener are ignored. Streams and requests emit `\'error\'`, so attach `on(\'error\', ...)` before anything can fail.',
      code: nioError,
    },
    recap(
      '`emit` calls listeners synchronously in the order they were added; `once` removes itself first; an event with no listener is lost, except `\'error\'`, which throws.',
      'A Buffer is bytes: `length` counts bytes, not characters, so join chunks with `Buffer.concat` before decoding text.',
      'Streams pass chunks: `\'data\'` and `\'end\'` on a Readable, `write`, `end` and `\'finish\'` on a Writable; `pipe` connects them. An unread stream never ends: `resume()` or read until `null`.',
      'Callbacks are `(err, value)`, called once and never half sync; `nextTick` and `setImmediate` defer. `AsyncLocalStorage` keeps a store, `AsyncResource` re-enters one.',
    ),
  ],
  // ---- js-packages-and-edges (WP-JS-S) ----
  'js-packages-and-edges': [
    guess('What does this print?', L('const bytes = new Uint8Array([1, 2, 3, 4]);', 'const part = bytes.subarray(0, 2);', 'part[0] = 9;', 'console.log(bytes[0]);'), ['1', '9', 'undefined'], 1, '9', '`subarray` returns another view on the same bytes, not a copy, so writing through `part` changes `bytes`. Views, and other places where the plain picture hides a cost, are the subject of this lesson.'),
    modules(
      'Module phases and top-level await',
      'A module graph loads in phases. First every file is found and parsed, and each `import` is linked to its `export`: a missing export is a SyntaxError raised before any code runs. Then the modules run, dependencies first, in import order. A module may use top-level `await` (outside any function). It pauses that module, and every module that imports it waits, but modules that do not depend on it carry on. Here `slow.js` starts, `fast.js` runs while it waits, then `slow.js` finishes and `main.js` runs. `require()` cannot load a graph with top-level `await`: Node throws `ERR_REQUIRE_ASYNC_MODULE`, so such a module is loaded with `import()`.',
      {
        'main.js': L("import './slow.js';", "import './fast.js';", "console.log('main');"),
        'slow.js': L("console.log('slow start');", 'await new Promise((resolve) => setTimeout(resolve, 20));', "console.log('slow done');"),
        'fast.js': "console.log('fast');",
      },
      'slow start\nfast\nslow done\nmain',
    ),
    filesShown(
      'Package exports maps',
      'A package\'s `exports` field lists its public entry points. Once it exists, nothing else can be imported: a deep path such as `pkg/secret.js` throws `ERR_PACKAGE_PATH_NOT_EXPORTED`, for `import` and `require` alike. `"."` is the main entry; other keys are subpaths (`pkg/util`). An entry can be an object of conditions, tried in order, and the first match wins: `import` is used by `import`, `require` by `require()`, and `default` matches anything, so it goes last. In the example `esm.js` exports `kind` as \'esm\', `cjs.cjs` sets it to \'cjs\', and `util.js` exports `util`; the main entry and the subpath load, the deep path is refused.',
      {
        'node_modules/pkg/package.json': '{ "exports": { ".": { "import": "./esm.js", "require": "./cjs.cjs" }, "./util": "./util.js" } }',
        'main.js': L("import { kind } from 'pkg';", "import { util } from 'pkg/util';", 'console.log(kind, util);', "try { await import('pkg/secret.js'); } catch (e) { console.log(e.code); }"),
      },
      {
        'node_modules/pkg/package.json': '{ "exports": { ".": { "import": "./esm.js", "require": "./cjs.cjs" }, "./util": "./util.js" } }',
        'node_modules/pkg/esm.js': "export const kind = 'esm';",
        'node_modules/pkg/cjs.cjs': "exports.kind = 'cjs';",
        'node_modules/pkg/util.js': "export const util = 'util';",
        'node_modules/pkg/secret.js': 'export const secret = 1;',
        'main.js': L("import { kind } from 'pkg';", "import { util } from 'pkg/util';", 'console.log(kind, util);', "try { await import('pkg/secret.js'); } catch (e) { console.log(e.code); }"),
      },
      'esm util\nERR_PACKAGE_PATH_NOT_EXPORTED',
    ),
    filesShown(
      'The dual-package hazard',
      'If a package\'s `exports` gives `import` the file `index.js` and `require` the file `index.cjs`, one app can load both: `import \'store\'` runs one, a CommonJS dependency\'s `require(\'store\')` the other. Two files are two module instances with separate state, so the example\'s counters print 1 2 1 2, not 1 2 3 4; Fixes: keep no state in the package; make the ES entry a thin wrapper (`import cjs from \'./index.cjs\'; export const bump = cjs.bump;`) so both paths share one copy; or ship ESM only, since Node 22.12 and later can `require()` an ES module without top-level `await`. `createRequire(import.meta.url)` gives an ES module a `require` function (`import.meta.url` is this file\'s address).',
      {
        'node_modules/store/index.js': L('let count = 0;', 'export const bump = () => ++count;'),
        'node_modules/store/index.cjs': L('let count = 0;', 'exports.bump = () => ++count;'),
        'main.js': L("import { createRequire } from 'node:module';", "import { bump } from 'store';", "const { bump: bumpCjs } = createRequire(import.meta.url)('store');", 'console.log(bump(), bump(), bumpCjs(), bumpCjs());'),
      },
      {
        'node_modules/store/package.json': '{ "name": "store", "exports": { "import": "./index.js", "require": "./index.cjs" } }',
        'node_modules/store/index.js': L('let count = 0;', 'export const bump = () => ++count;'),
        'node_modules/store/index.cjs': L('let count = 0;', 'exports.bump = () => ++count;'),
        'main.js': L("import { createRequire } from 'node:module';", "import { bump } from 'store';", "const { bump: bumpCjs } = createRequire(import.meta.url)('store');", 'console.log(bump(), bump(), bumpCjs(), bumpCjs());'),
      },
      '1 2 1 2',
    ),
    explain(
      'Catastrophic backtracking (ReDoS)',
      'When a match fails, the regex engine backtracks: it tries every other way of splitting the text. A repeat inside a repeat, such as `(a+)+`, or overlapping alternatives, such as `(a|aa)+`, gives a number of ways that doubles with each extra character. `safe` and `risky` agree on short inputs; the last line times both on 24 letters and a `!` with `performance.now()` (a clock in milliseconds) and prints `true`: `risky` needs about 0.1 s, 26 letters 0.5 s, and 35 letters minutes. One hostile request can freeze a server (ReDoS). Defences: avoid nested or overlapping repeats, cap the input length first, never build patterns from user input, use a linear-time engine for untrusted text.',
      peRegex,
      'true true false false\ntrue',
    ),
    explain(
      'Daylight saving and elapsed time',
      'A local time depends on a time zone, and zones move their clocks. The day they go forward lasts 23 hours, the day they go back 25. Some local times do not exist or happen twice (New York has no 02:30 on the spring-forward day); `Date` picks the earlier one, or moves a missing time forward. So adding 24 hours is not "the same time tomorrow": in the example, 12:30 in New York on 7 March becomes 13:30 on the 8th, and that day lasts 23 hours. `en-GB` writes day/month/year, a comma, then the time. For calendar steps use `setDate(getDate() + 1)`. Elapsed time is measured with `performance.now()`, which never jumps, not `Date.now()`, which follows the wall clock. Store instants and zone names.',
      peDst,
      '07/03/2026, 12:30 | 08/03/2026, 13:30\n23',
    ),
    explain(
      'Views share memory',
      'A typed array such as `Uint8Array` is a view onto an `ArrayBuffer`, a block of bytes. `subarray` makes another view on the same bytes: `view[0] = 9` changes `bytes` too, while the `slice` copy keeps 2. `view.byteOffset` is the view\'s start in bytes (1 here). Node\'s `Buffer` is a `Uint8Array`, and small buffers from `Buffer.from` or `allocUnsafe` are cut from one shared pool: `buf.buffer` is then much larger than `buf` and `buf.byteOffset` is usually not 0. So `new Uint8Array(buf.buffer)` would expose other buffers\' bytes; pass `buf.byteOffset` and `buf.length` as well. `Buffer.allocUnsafe` is not zeroed; `Buffer.alloc` is. `buf.slice` is a view too (unlike array `slice`); prefer `subarray`.',
      peBytes,
      '1,9,3,4 9,3 2,3\n1 true false',
    ),
    watch('Step through the snippet: `before` and `dayLater` are exactly 24 hours apart as instants, yet `fmt` shows them in New York as 12:30 and 13:30, because the clocks moved one hour in between. The second line counts the hours from midnight on 8 March to midnight on 9 March: 23.'),
    { kind: 'gotcha', text: 'Adding an `exports` field to a package hides everything else in it. A deep import that worked yesterday, such as `pkg/lib/helper.js`, throws `ERR_PACKAGE_PATH_NOT_EXPORTED` once the package lists its entry points. Use a path the package documents, or ask the maintainer to export it.' },
    recap(
      'Modules link before they run; a module with top-level `await` makes its importers wait, not its siblings, and `require()` cannot load it.',
      'An `exports` map is the package\'s public surface, matched in order with `default` last; a package loaded both as ESM and CommonJS has two copies of its state.',
      'Nested or overlapping regex repeats can take exponential time on a failing match: bound the input and avoid them.',
      'Days are not always 24 hours; use `performance.now()` for elapsed time. `subarray` and `Buffer` slices share memory, and pooled buffers have a non-zero `byteOffset`.',
    ),
  ],
  // ---- js-node-deeper (WP-JS-S2) ----
  'js-node-deeper': [
    guess('Which lines print, and in what order?', ndGuess, ['`a`, `c`, `1`', '`c`, `a`, `1`', '`c`, `1`'], 1, 'c\na\n1', 'Calling `count()` runs none of its body. The first `next()` starts it and runs to the first `yield`, so `a` comes after `c`, and `b` never prints because nothing asks for a second value. Generators that produce values on demand are what this lesson builds on.'),
    explain(
      'Async generators and for await',
      'An `async function*` can use both `await` and `yield`. Calling it returns an async generator, and each `next()` returns a promise of `{ value, done }`. `for await (const x of source)` calls `next()`, waits for the promise, runs the body, then asks again. The generator pauses at each `yield` until the loop asks, so a slow loop slows the producer: this is backpressure, the consumer setting the pace. In the example the 30 ms pause in the loop delays the next `made`. The argument of `next(v)` becomes the value of the paused `yield`, so the first call\'s argument is lost. Calls made without waiting are queued and answered in order.',
      ndTicks,
      'made 1\ngot 10\nmade 2\ngot 20\nmade 3\ngot 30\ndone',
    ),
    nodeOnly(
      'Node streams and pipeline',
      'A Node stream moves data in chunks. A `Readable` is a source, a `Writable` a destination, a `Transform` is both. `write()` returns `false` once the destination\'s buffer passes its `highWaterMark` (bytes, or objects in object mode); wait for `\'drain\'` before writing more. `readable.pipe(dest)` handles that but not failures: it destroys the erroring middle stream but leaves source and `dest` open. `pipeline` from `node:stream/promises` accepts async generators as stages, destroys every stream on an error and rejects, so this prints `boom true`. Node only: the Run box has no `node:stream`, so run it with `node`.',
      ndPipeline,
      'boom true',
    ),
    explain(
      'Web streams',
      'Browsers, Deno and Node 18+ have web streams: `ReadableStream`, `WritableStream`, `TransformStream`. `pipeThrough(transform)` returns the readable side; `pipeTo(writable)` ends a chain. `fetch(url)` gives `response.body`, a `ReadableStream` of bytes, so `body.pipeThrough(new TextDecoderStream())` decodes while downloading. The stream queues chunks up to its `highWaterMark` and calls the source\'s `pull` only while there is room. With a limit of 2 the first line is `2`; one `read()` makes room, `pull` runs once more (`1 3`), and the queue is full again (`3`). A stream has one reader at a time; `tee()` splits it in two.',
      ndPull,
      '2\n1 3\n3',
    ),
    nodeOnly(
      'Workers and message passing',
      'A long calculation on the main thread freezes everything else; waiting for I/O does not, because the event loop handles it. Move CPU-bound work to a worker: a web `Worker` in the browser, `worker_threads` in Node. A worker has its own event loop and memory; `postMessage` and `workerData` copy values with the structured clone algorithm. Putting an `ArrayBuffer` in the transfer list moves it instead: the sender\'s copy becomes empty. A `SharedArrayBuffer` is shared; use `Atomics.add`, since `a[0]++` can lose updates. Reuse workers: starting one costs time. Node only: run this listing with `node`; it prints `fib 6765`.',
      ndWorker,
      'fib 6765',
    ),
    explain(
      'Clones, listeners and lone surrogates',
      '`structuredClone` keeps cycles, `Date`, `Map`, `Set` and typed arrays. It drops the prototype (a class instance becomes a plain object), turns getters into plain values, and throws `DataCloneError` for functions. Node\'s `EventEmitter` loops over a copy of its listeners: one removed during `emit` still runs that time, and one added waits for the next emit. A rejection from an `async` listener is unhandled unless `captureRejections: true`. In UTF-16 an emoji is two code units; half of one is a lone surrogate. `JSON.stringify` escapes it, `encodeURIComponent` throws `URIError`, and `toWellFormed()` swaps it for U+FFFD.',
      ndLeftovers,
      'true true true\nDataCloneError\nfalse true "ab\\ud800"',
    ),
    explain(
      'Which concurrency tool?',
      'Pick by what you wait for. Waiting on a response or a file needs only `await`: the event loop already runs other work meanwhile, and a worker would add nothing. To handle values as they arrive, use an async generator and `for await`. For large data, use streams so memory stays flat, and `pipeline` or `pipeTo` so errors close every stage. Only a calculation that blocks the loop earns a worker. Pass it plain data by clone, move big buffers by transfer, and share one with `SharedArrayBuffer` only when copies are too slow. Each step down this list costs more complexity.',
      ndTable,
    ),
    watch('Step through the snippet: `pipeThrough` connects the two streams, and each `read()` pulls one chunk through `loud`. The first two reads give `X!` and `Y!`; after the source closes, the third gives `undefined` and `done` true.'),
    { kind: 'gotcha', text: 'Each tool has a trap. A `Transform` that `return`s a value sends nothing: stream stages must call `enqueue` (web) or `push`/the callback (Node). And a `for await` over a stream you stop early with `break` cancels it, so do not reuse that stream afterwards.' },
    recap(
      'An async generator produces values on demand and `for await` sets the pace, so a slow consumer slows the producer.',
      'Streams move data in chunks with backpressure; use `pipeline` (Node) or `pipeTo` (web) so one error closes every stage.',
      'Workers are for CPU-bound work, not for waiting; messages are copied (cloned) unless transferred or shared with `SharedArrayBuffer` and `Atomics`.',
      'Structured clone drops prototypes and functions; `EventEmitter` calls a copy of its listeners; lone surrogates break `encodeURIComponent` until `toWellFormed()`.',
    ),
  ],
};
