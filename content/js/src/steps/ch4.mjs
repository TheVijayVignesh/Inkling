// JavaScript Chapter 4 · Errors and async (scope B rework, 2026-10-14). Each lesson teaches everything its checks use;
// quoted output is verified by build-stage1.mjs (snippets run as an async function body, so top-level await works).
// Facts follow MDN and javascript.info (links in `sources`) and were run on Node.
const L = (...lines) => lines.join('\n');
const guess = (prompt, code, choices, correct, output, reveal) => ({ kind: 'guess', prompt, code, choices, correct, reveal, verify: { checks: [{ code, output }] } });
const explain = (title, text, code, output) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(output !== undefined ? { verify: { output } } : {}) });
const watch = (text) => ({ kind: 'watch', text });
const gotchaText = (text, code, output) => ({ kind: 'gotcha', text, ...(code ? { code, verify: { output } } : {}) });
const recap = (...points) => ({ kind: 'recap', points });
const mdn = (path, title) => ({ title: `MDN: ${title}`, url: `https://developer.mozilla.org/en-US/docs/${path}` });
const jsinfo = (path, title) => ({ title: `javascript.info: ${title}`, url: `https://javascript.info/${path}` });

// ---- js-loop-internals (WP-JS-S): Node-only examples run for real in a child `node` process by the build ----
const nodeDriver = (...files) => L("import { spawnSync } from 'node:child_process';", 'const run = (f) => spawnSync(process.execPath, [new URL(f, import.meta.url).pathname], { encoding: \'utf8\' }).stdout.trim();', ...files);
/** A Node-only example: shown as one file, run with `node main.mjs` by the build (the Run box has no `process`). */
const nodeRun = (title, text, code, output) => ({ kind: 'explain', title, text, code, verify: { files: { 'main.mjs': code }, driver: nodeDriver("console.log(run('./main.mjs'));"), output } });
const liPromises = L('const f = async () => \'f\';', "const g = async () => Promise.resolve('g');", 'g().then(console.log);', 'f().then(console.log);');
const liTicks = L(
  "const fast = async () => 'fast';",
  "const slow = async () => Promise.resolve('slow');",
  'slow().then(console.log);',
  'fast().then(console.log);',
  "Promise.resolve().then(() => console.log('t1')).then(() => console.log('t2')).then(() => console.log('t3')).then(() => console.log('t4'));",
);
const liRace = String.raw`const cache = new Map();
let loads = 0;
const fetchUser = async (id) => { loads++; await null; return { id }; };
async function getUser(id) {
  if (!cache.has(id)) cache.set(id, await fetchUser(id));
  return cache.get(id);
}
await Promise.all([getUser(1), getUser(1)]);
console.log(loads, cache.size);`;
const liPhases = L(
  "import { readFile } from 'node:fs';",
  'readFile(process.argv[1], () => {',
  "  setTimeout(() => console.log('timeout'), 0);",
  "  setImmediate(() => console.log('immediate'));",
  '});',
);
const liTickCode = L("Promise.resolve().then(() => console.log('promise'));", "process.nextTick(() => console.log('tick'));", "console.log('sync');");
const liUnhandled = L(
  "process.on('unhandledRejection', (e) => console.log('unhandled', e.message));",
  "process.on('rejectionHandled', () => console.log('handled late'));",
  "const early = Promise.reject(new Error('early'));",
  "queueMicrotask(() => early.catch(() => console.log('caught early')));",
  "const late = Promise.reject(new Error('late'));",
  "setTimeout(() => late.catch(() => console.log('caught late')), 10);",
);
const liExit = L(
  "process.on('beforeExit', () => console.log('beforeExit'));",
  "process.on('exit', (code) => console.log('exit', code));",
  "setTimeout(() => console.log('timer'), 10);",
  'process.exitCode = 3;',
  "console.log('main done');",
);
const liGotcha = L("async function save() { throw new Error('disk full'); }", 'save();', "setTimeout(() => console.log('timer'), 0);");

export const sources = {
  'js-errors': [jsinfo('try-catch', 'Error handling, "try...catch"'), jsinfo('custom-errors', 'Custom errors, extending Error'), mdn('Web/JavaScript/Reference/Statements/try...catch', 'try...catch'), mdn('Web/JavaScript/Reference/Global_Objects/Error', 'Error')],
  'js-promises': [jsinfo('promise-basics', 'Promise'), jsinfo('promise-api', 'Promise API'), mdn('Web/JavaScript/Guide/Using_promises', 'Using promises'), mdn('Web/API/Fetch_API/Using_Fetch', 'Using the Fetch API')],
  'js-event-loop': [jsinfo('event-loop', 'Event loop: microtasks and macrotasks'), jsinfo('microtask-queue', 'Microtasks'), mdn('Web/JavaScript/Reference/Execution_model', 'JavaScript execution model'), { title: 'Node.js: The event loop, timers and nextTick', url: 'https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick' }],
  'js-async': [jsinfo('async-await', 'Async/await'), mdn('Web/JavaScript/Reference/Statements/async_function', 'async function'), mdn('Web/JavaScript/Reference/Global_Objects/Promise/all', 'Promise.all()')],
  'js-loop-internals': [{ title: 'Node.js: The event loop, timers and nextTick', url: 'https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick' }, { title: 'Node.js: process (nextTick, exit, unhandledRejection)', url: 'https://nodejs.org/api/process.html' }, { title: 'V8: Faster async functions and promises', url: 'https://v8.dev/blog/fast-async' }, mdn('Web/JavaScript/Reference/Global_Objects/Promise/resolve', 'Promise.resolve() (thenables)')],
};

export default {
  'js-errors': [
    guess('What does this print?', L('try {', "  console.log('a');", "  throw new Error('stop');", "  console.log('b');", '} catch (e) {', "  console.log('c');", '}'), ['a, b, c', 'a, c', 'a, b'], 1, 'a\nc', '`throw` leaves the `try` block at once, so b is skipped, and the `catch` block runs.'),
    explain(
      'throw, try and catch',
      '`throw value` stops the normal flow of the program and hands `value` to the nearest enclosing `try...catch`. Any value can be thrown, but throw an Error object: it records where the error happened. The rest of the `try` block is skipped and the `catch (error)` block runs with what was thrown; `catch` without the `(error)` part is allowed when you don\'t need it. If nothing catches it, the error leaves the function, then its caller, and so on, until the runtime reports it (Node stops the program). JavaScript throws errors itself too: reading a property of `null` throws a TypeError, and using a name that was never declared throws a ReferenceError.',
      L('function check(n) {', '  try {', "    if (n < 0) throw new Error('negative');", "    return 'fine';", '  } catch (error) {', '    return error.message;', '  }', '}', 'console.log(check(1), check(-1));', 'try { null.x; } catch (e) { console.log(e.name); }', 'try { missing; } catch (e) { console.log(e.name); }'),
      'fine negative\nTypeError\nReferenceError',
    ),
    explain(
      'finally always runs',
      'A `finally` block runs when the `try` (and `catch`, if any) is left, whatever happened: normal completion, a caught error, or a `return`. When `try` or `catch` returns, the return value waits while `finally` runs, then the function returns. So in the example each call prints closing before its result is printed by the caller. `JSON.parse(text)` (Chapter 5) turns JSON text into a value and throws a SyntaxError on malformed text, which `catch` turns into 0 here.',
      L('function read(raw) {', '  try {', '    return JSON.parse(raw).n;', '  } catch {', '    return 0;', '  } finally {', "    console.log('closing');", '  }', '}', "console.log(read('{\"n\":5}'));", "console.log(read('oops'));"),
      'closing\n5\nclosing\n0',
    ),
    explain(
      'A return in finally wins',
      'Because `finally` runs last, a `return` inside it replaces whatever was about to happen: a pending `return` from `try` or `catch`, or even an error on its way out. In the example, `grade(5)` returns pass from `try`, `grade(-1)` returns error from `catch`, but for `grade(0)` the `finally` block returns zero, overriding the pass that `try` had already chosen. This makes code hard to follow, so keep `finally` for cleanup, such as closing a file, and never return from it.',
      L('function grade(n) {', '  try {', "    if (n < 0) throw new Error('bad');", "    return 'pass';", '  } catch {', "    return 'error';", '  } finally {', "    if (n === 0) return 'zero';", '  }', '}', 'console.log(grade(5), grade(-1), grade(0));'),
      'pass error zero',
    ),
    explain(
      'A throw in finally wins too',
      'A `throw` inside `finally` replaces whatever was pending as well: a value `try` was about to return, or an earlier error. Cleanup can fail, for example when closing a file, and then the caller sees only the cleanup error and never learns that the work succeeded. In the example, `save` has already chosen to return saved, but its `finally` throws first, so the caller\'s `catch` prints the cleanup error. When both the work and the cleanup fail, only the cleanup error survives; wrap risky cleanup in its own `try...catch` to keep the first. The async lesson shows the same with `await`.',
      L('function save() {', '  try {', "    return 'saved';", '  } finally {', "    throw new Error('cleanup failed');", '  }', '}', 'try {', '  console.log(save());', '} catch (e) {', '  console.log(e.message);', '}'),
      'cleanup failed',
    ),
    explain(
      'Kinds of error',
      '`new Error(message)` makes an error object with `name` (\'Error\') and `message`. More specific kinds are also Errors: `RangeError` (a value out of range), `TypeError` (wrong kind of value), `ReferenceError` (a name that doesn\'t exist) and `SyntaxError` (bad text to parse). Unlike Java or Python, a `catch` has no type to match: one `catch` receives everything, so you test the kind yourself with `e instanceof RangeError` and rethrow what you don\'t handle. `throw e` passes on the original; `throw new Error(e.message)` creates a new plain Error, so the kind is lost and `instanceof RangeError` becomes false.',
      L("const e = new RangeError('too big');", 'console.log(e.name, e.message, e instanceof RangeError, e instanceof Error);', 'try {', '  try { throw e; } catch (x) { throw new Error(x.message); }', '} catch (y) {', '  console.log(y instanceof RangeError);', '}'),
      'RangeError too big true true\nfalse',
    ),
    explain(
      'Your own error types',
      'Make your own kind of error with a class that extends `Error`. Call `super(message)` first, then set `this.name`, or the name stays \'Error\'. `new Error(message, { cause: original })` keeps the error that led to this one in `.cause`; a subclass forwards it with `super(message, { cause })`. Because one `catch` gets everything, test the kind with `instanceof` and rethrow the rest. In the example, a `NotFound` becomes its name, while the TypeError from `null.x` is wrapped, with the original as its cause, and thrown on to the outer `catch`. For a failure you expect, such as a missing user, returning a result object like `{ ok: false, error }` can be simpler than throwing.',
      L('class NotFound extends Error {', "  constructor(id) { super('no item ' + id); this.name = 'NotFound'; }", '}', 'function run(id) {', '  try {', '    if (id === 1) throw new NotFound(id);', '    null.x;', '  } catch (e) {', '    if (e instanceof NotFound) return e.name;', "    throw new Error('failed', { cause: e });", '  }', '}', 'console.log(run(1));', 'try { run(2); } catch (e) { console.log(e.message, e.cause.name); }'),
      'NotFound\nfailed TypeError',
    ),
    watch('Step through `parseCount("")`: the `throw` skips the `return`, the `catch` prints the error\'s name, RangeError, and `finally` runs last, printing checked.'),
    gotchaText('`finally` can replace what `try` was about to do, by returning or by throwing, so keep it to simple cleanup. And a `catch` that handles every error hides bugs: handle the kinds you expect with `instanceof` and rethrow the rest.'),
    recap(
      '`throw` jumps to the nearest `catch`; uncaught errors travel up to the callers.',
      '`finally` always runs, even after a `return`, and a `return` or `throw` inside it replaces the pending result.',
      'One `catch` gets every error: check the kind with `instanceof`, and rethrow with `throw e` to keep it.',
      'Custom errors extend `Error`: call `super(message)`, set `this.name`, pass `cause` to wrap.',
    ),
  ],
  'js-promises': [
    explain(
      'Results that arrive later',
      'Some work takes time: a network request, a file read, a timer. JavaScript doesn\'t stop and wait; it hands you a promise, an object standing for a result that will arrive later. A promise starts pending and then settles once: fulfilled with a value, or rejected with an error. `Promise.resolve(x)` and `Promise.reject(err)` make settled ones. `new Promise((resolve, reject) => ...)` makes your own: the function runs at once, and `resolve(value)` fulfills the promise or `reject(err)` rejects it. Only the first call counts, and a throw inside rejects. It is like a Java `Future` that is already running.',
      L('const later = new Promise((resolve, reject) => {', "  console.log('started');", '  setTimeout(() => resolve(42), 10);', "  setTimeout(() => reject(new Error('late')), 20);", '});', 'later.then((v) => console.log(v));', "console.log('waiting');"),
      'started\nwaiting\n42',
    ),
    guess('In what order are the lines printed?', L("Promise.resolve(1).then(() => console.log('then 1'));", "console.log('after');"), ['then 1, after', 'after, then 1', 'only after'], 1, 'after\nthen 1', 'A `then` handler never runs straight away, even for a promise that is already fulfilled: it runs after the current code has finished.'),
    explain(
      'then chains',
      '`promise.then(fn)` registers `fn` to run with the value once the promise is fulfilled, and returns a new promise for whatever `fn` returns. Chaining passes each result to the next step; a handler that returns nothing passes `undefined`. If `fn` returns a promise, the next step waits for it and receives its value, so `wait(5, \'early\').then(...)` can start more waiting. Handlers run later, after the current code has finished, so waiting prints first. The first two chains advance one step at a time, in turn, so the shorter one prints undefined before the longer prints 10. The last line prints after about 10 ms.',
      L('Promise.resolve(2)', '  .then((v) => v + 3)', '  .then((v) => v * 2)', '  .then((v) => console.log(v));', 'Promise.resolve(1).then(() => {}).then((v) => console.log(v));', 'const wait = (ms, v) => new Promise((resolve) => setTimeout(resolve, ms, v));', "wait(5, 'early').then((v) => wait(5, v + ' then late')).then(console.log);", "console.log('waiting');"),
      'waiting\nundefined\n10\nearly then late',
    ),
    explain(
      'Rejections skip to catch',
      'When a promise is rejected, or a handler throws an error, the chain skips every `.then` handler until it reaches a `.catch(fn)`. Whatever the catch handler returns becomes an ordinary fulfilled value for the next step, so the chain recovers. `.then(onOk, onFail)` with two functions handles both cases in one step. In the example, then 1 is skipped, the catch turns the error into fallback, and the last `then` prints then 2 fallback.',
      L("Promise.reject(new Error('timeout'))", "  .then((v) => console.log('then 1', v))", "  .catch((e) => 'fallback')", "  .then((v) => console.log('then 2', v));"),
      'then 2 fallback',
    ),
    explain(
      'finally and rethrowing',
      '`.finally(fn)` runs `fn` whether the promise was fulfilled or rejected, and passes the original outcome through unchanged, whatever `fn` returns. The exception: if `fn` throws or returns a rejected promise, that error replaces the outcome. A catch handler that throws also makes a new rejection, which travels to the next rejection handler. In the first chain, the catch prints caught empty and throws again, finally prints cleanup and passes the error on, so the last `then` prints final gave up. In the second, the error thrown by finally replaces the value 7. The examples `await` their chains: `await` waits for a promise and gives its value, allowed at the top level here (see Async).',
      L("await Promise.resolve('')", "  .then((s) => { if (!s) throw new Error('empty'); return s; })", "  .catch((e) => { console.log('caught', e.message); throw new Error('gave up'); })", "  .finally(() => console.log('cleanup'))", "  .then(() => console.log('unreachable'), (e) => console.log('final', e.message));", 'await Promise.resolve(7)', "  .finally(() => { throw new Error('cleanup failed'); })", "  .catch((e) => console.log('replaced:', e.message));"),
      'caught empty\ncleanup\nfinal gave up\nreplaced: cleanup failed',
    ),
    explain(
      'Waiting for several promises',
      '`Promise.all(list)` fulfills with all the values, in list order, or rejects at once with the first error. `allSettled(list)` never rejects: it fulfills with one object per promise, `{ status: \'fulfilled\', value }` or `{ status: \'rejected\', reason }`. `race(list)` settles like the first promise to settle: an already settled promise beats a pending one, and among settled ones the earliest listed wins. `any(list)` fulfills with the first fulfilled value, and rejects only if every promise rejects, with an `AggregateError` (an error holding all the reasons). `slow` fulfills with c after 10 ms, because `setTimeout(fn, ms, x)` calls `fn(x)`.',
      L("const ok = () => Promise.resolve('a');", "const bad = () => Promise.reject(new Error('x'));", "const slow = () => new Promise((resolve) => setTimeout(resolve, 10, 'c'));", 'console.log(await Promise.all([ok(), slow()]));', "console.log(await Promise.all([ok(), bad()]).catch((e) => 'rejected ' + e.message));", 'const [one, two] = await Promise.allSettled([ok(), bad()]);', 'console.log(one, two.status, two.reason.message);', "console.log(await Promise.race([slow(), bad()]).catch(() => 'race rejected'));", 'console.log(await Promise.race([ok(), bad()]));', 'console.log(await Promise.any([bad(), slow()]));'),
      "[ 'a', 'c' ]\nrejected x\n{ status: 'fulfilled', value: 'a' } rejected x\nrace rejected\na\nc",
    ),
    explain(
      'fetch: a promise from the network',
      '`fetch(url)` asks a server for data and returns a promise of a `Response`. A 404 or 500 still fulfills, so check `res.ok` (true for statuses 200 to 299) before reading; a network failure or an abort rejects. `await res.json()` parses the body, and a body can be read once: a second `res.json()` rejects with a TypeError. To send data, add options: `fetch(url, { method: \'POST\', headers: { \'Content-Type\': \'application/json\' }, body: JSON.stringify(data) })`. A promise can\'t be cancelled, but a request can: pass `signal: controller.signal` and call `controller.abort()`. This Run box has no network, so `fetch` is off here; the example builds the `Response` and `Request` by hand.',
      L('const res = new Response(JSON.stringify({ id: 7 }), { status: 404 });', 'console.log(res.ok, res.status);', 'console.log(await res.json());', 'await res.json().catch((e) => console.log(e.name));', "const req = new Request('https://example.com/api/items', {", "  method: 'POST',", "  headers: { 'Content-Type': 'application/json' },", "  body: JSON.stringify({ name: 'pen' }),", '});', "console.log(req.method, req.headers.get('content-type'));", 'console.log(await req.text());', 'const controller = new AbortController();', 'controller.abort();', 'console.log(controller.signal.aborted);'),
      'false 404\n{ id: 7 }\nTypeError\nPOST application/json\n{"name":"pen"}\ntrue',
    ),
    watch('Step through the snippet: "scheduled" prints first, because the `then` handlers only run after the current code has finished. Then the chained value arrives: 2 + 3 is 5, and 5 × 2 prints 10.'),
    gotchaText('A `then` handler that forgets `return` passes `undefined` on: a promise it starts but does not return is not waited for, and if it fails, nothing is listening.'),
    recap(
      'A promise is a result that arrives later; the `new Promise` function runs at once and the first `resolve` or `reject` counts.',
      '`then` handlers run later; each passes its return value on, and a returned promise is waited for.',
      'Errors skip to the next `catch`, whose return value recovers the chain; `finally` passes outcomes through unless it throws.',
      '`all` fails fast, `allSettled` never rejects, `race` follows the first to settle, `any` the first to fulfill; `fetch` fulfills on a 404, so check `res.ok`.',
    ),
  ],
  'js-event-loop': [
    guess('In what order are the lines printed?', L("setTimeout(() => console.log('timer'), 0);", "Promise.resolve().then(() => console.log('promise'));", "console.log('now');"), ['timer, promise, now', 'now, promise, timer', 'now, timer, promise'], 1, 'now\npromise\ntimer', 'The current code runs to the end first; then promise handlers (microtasks) run before the timer (a task).'),
    explain(
      'One thing at a time',
      'JavaScript runs one piece of code at a time. Whatever is running always runs to its end without interruption. Callbacks that should happen later, a timer firing or a promise handler, don\'t interrupt it: they wait in a queue until the current code has finished. That is why `setTimeout(fn, 0)` doesn\'t run `fn` at once, even with a delay of 0: it puts `fn` in the queue, and the lines after it run first. The engine\'s loop of taking the next waiting callback and running it is called the event loop.',
      L("setTimeout(() => console.log('timer'), 0);", "console.log('first');", "console.log('second');"),
      'first\nsecond\ntimer',
    ),
    explain(
      'Tasks and microtasks',
      'There are two queues. Timers and events add tasks. Promise handlers (`then`, `catch`, `finally`, and code after an `await`) add microtasks, and so does `queueMicrotask(fn)`, in the order they were added. The rule: when the current code finishes, the engine runs every waiting microtask, including microtasks added while doing so, until none are left. Only then does it run the next task, after which it empties the microtasks again, and so on. So a promise handler set up after a timer still runs before it, as the example shows.',
      L("console.log('sync');", "setTimeout(() => console.log('task'), 0);", "Promise.resolve().then(() => console.log('microtask'));", "queueMicrotask(() => console.log('queued'));", "console.log('end');"),
      'sync\nend\nmicrotask\nqueued\ntask',
    ),
    explain(
      'Tracing the queues',
      'To predict the order, keep two lists. Run the main code, adding timers to the task list and handlers to the microtask list. Then empty the microtask list (adding to it as handlers make new ones), take one task, empty the microtasks again, and repeat. In the example: microtasks first, A, then B, which A queued. Then task 1, whose handler queues inner, which runs before task 2, because microtasks are emptied after every task.',
      L("setTimeout(() => {", "  console.log('task 1');", "  Promise.resolve().then(() => console.log('inner'));", '}, 0);', "setTimeout(() => console.log('task 2'), 0);", 'Promise.resolve().then(() => {', "  console.log('A');", "  Promise.resolve().then(() => console.log('B'));", '});'),
      'A\nB\ntask 1\ninner\ntask 2',
    ),
    explain(
      'Timers: order and delay',
      'A timer\'s delay is a minimum, not a promise: when it is due, its callback joins the task queue and waits for the running code to finish, so long-running code delays every timer. Due timers run in the order they became due, so equal delays run in the order set. `setTimeout` returns an id; `clearTimeout(id)` cancels a timer that has not run yet. A delay is stored as a 32-bit number, so `Infinity` or more than 2147483647 ms overflows and Node treats it as 1 ms: it runs in the order set, like a zero-delay timer (to wait forever, set no timer). The loop waits until `Date.now()` (the clock, in ms) is 30 past `start`, so blocked prints first, then the timers in due order; never was cancelled.',
      L('const start = Date.now();', "setTimeout(() => console.log('late'), 20);", "setTimeout(() => console.log('b'), 10);", "setTimeout(() => console.log('a1'), 10);", "const id = setTimeout(() => console.log('never'), 5);", 'clearTimeout(id);', "setTimeout(() => console.log('zero'), 0);", 'while (Date.now() - start < 30) {}', "console.log('blocked');"),
      'blocked\nzero\nb\na1\nlate',
    ),
    explain(
      'Reading too early',
      'An `async` function (next lesson) runs like normal code until its first `await`, then pauses (`await null` pauses too: a plain value counts as an already fulfilled promise); the rest of it runs later as a microtask, while the caller carries on. Likewise, a promise\'s handlers run later. So a line written right after starting such work sees the old state. In the example, `save()` starts, but `done` is still false when it is printed straight after. Wait for the work first: `await save()` or `save().then(...)`, and the second print shows true.',
      L('const state = { done: false };', 'function save() {', '  return Promise.resolve().then(() => { state.done = true; });', '}', 'save();', 'console.log(state.done);', 'await save();', 'console.log(state.done);'),
      'false\ntrue',
    ),
    explain(
      'Callbacks and setImmediate',
      'Before promises, async functions took a callback. Node\'s convention is error-first: `callback(err, value)`, where `err` is an Error, or `null` when all went well, so a callback starts with `if (err)`. A function must call its callback exactly once: after reporting an error, `return` so the success call below it cannot also run. To use such a function with `await`, wrap the call in `new Promise` and call `reject(err)` or `resolve(value)` from the callback; Node\'s `util.promisify` does that for you. Node also has `setImmediate(fn)`, which runs `fn` after the current work and I/O callbacks; browsers and this Run box don\'t have it.',
      L('function readNumber(text, callback) {', '  setTimeout(() => {', '    const n = Number(text);', "    if (Number.isNaN(n)) callback(new Error('bad ' + text));", '    else callback(null, n);', '  }, 0);', '}', "readNumber('42', (err, n) => console.log(err, n));", "readNumber('x', (err, n) => console.log(err.message, n));"),
      'null 42\nbad x undefined',
    ),
    watch('Step through the snippet: "sync" prints, the timer and the promise handler are queued, and "end" prints before either runs. Then the microtask prints, and the timer task prints last.'),
    gotchaText('A zero-delay timer does not run inline; it schedules a task after the current stack and queued microtasks. And a timer\'s delay is only a minimum: busy code makes every timer late.'),
    recap(
      'Running code always finishes before any queued callback starts; a timer delay is only a minimum.',
      'Timers queue tasks; promise handlers, `queueMicrotask` and code after `await` queue microtasks, and all microtasks run before the next task.',
      'A line right after starting async work sees the old state: wait for it first.',
      'Older callbacks are error-first, `(err, value)`, and must be called exactly once.',
    ),
  ],
  'js-async': [
    guess('In what order are the lines printed?', L('async function f() {', "  console.log('in');", '  await null;', "  console.log('resumed');", '}', 'f();', "console.log('out');"), ['in, resumed, out', 'in, out, resumed', 'out, in, resumed'], 1, 'in\nout\nresumed', 'The body runs at once until `await`; the rest waits, so the caller prints out first.'),
    explain(
      'async and await',
      'An `async function` always returns a promise: returning 5 fulfills it with 5, and throwing an error rejects it. Inside one, `await promise` pauses the function until the promise settles, then gives its value, or throws its error, so the code reads top to bottom like ordinary code. While it is paused, other code runs. A plain value works too: it counts as an already fulfilled promise, and the function still resumes a moment later. `await` also works at the top level of ES modules and in this app\'s Run box, but not in CommonJS files. In the example, both awaits give their values and `pair()` fulfills with AB.',
      L('async function five() { return 5; }', 'console.log(five() instanceof Promise);', 'async function pair() {', "  const a = await Promise.resolve('A');", "  const b = await 'B';", '  return a + b;', '}', 'console.log(await pair());'),
      'true\nAB',
    ),
    explain(
      'One after another, or together',
      'Each `await` waits for its promise before the next line starts, so awaiting two slow steps one after the other takes the sum of their times. To run them at the same time, start them all first and wait for all of them with `await Promise.all([...])`. In the example, the timers are 30 and 10 milliseconds. Awaited one by one, first finishes before second. Started together, quick finishes first, after 10 ms, and slow after 30 ms.',
      L('const step = (name, ms) =>', "  new Promise((resolve) => setTimeout(() => { console.log('done ' + name); resolve(); }, ms));", "await step('first', 30);", "await step('second', 10);", "await Promise.all([step('slow', 30), step('quick', 10)]);"),
      'done first\ndone second\ndone quick\ndone slow',
    ),
    explain(
      'await an array does not wait',
      '`await` only waits for a promise. An array of promises is not itself a promise, so `await list` gives back the array at once, while the work in it carries on in the background. That is why `await items.map((item) => save(item))` moves on before anything is saved. Wrap the array: `await Promise.all(items.map(...))` waits until every promise in it has fulfilled. In the example, the first count is 0 and the second 4: a and b land in the background while we wait for c and d.',
      L('const saved = [];', 'const save = (item) => new Promise((resolve) => setTimeout(() => { saved.push(item); resolve(); }, 5));', "await ['a', 'b'].map(save);", 'console.log(saved.length);', "await Promise.all(['c', 'd'].map(save));", 'console.log(saved.length);'),
      '0\n4',
    ),
    explain(
      'map with an async callback',
      'Put `async` before an arrow\'s parameters to make an async arrow: `async (n) => { ... }`. With `items.map(async (n) => ...)`, every callback starts at once and runs to its first `await`, so all the work is under way before any of it finishes; `Promise.all` then gives the results in list order, whatever order they finished in. `forEach` is different: it ignores what its callback returns, so `forEach(async ...)` cannot be awaited and the code after it runs too early (the last line prints 0). Starting thousands of tasks at once can overload a server: use a loop with `await`, or work in batches.',
      L('const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));', 'const results = await Promise.all(', '  [30, 10, 20].map(async (ms) => {', "    console.log('start ' + ms);", '    await wait(ms);', "    console.log('end ' + ms);", '    return ms * 2;', '  }),', ');', 'console.log(results);', 'const seen = [];', '[1, 2].forEach(async (n) => { await wait(5); seen.push(n); });', 'console.log(seen.length);'),
      'start 30\nstart 10\nstart 20\nend 10\nend 20\nend 30\n[ 60, 20, 40 ]\n0',
    ),
    explain(
      'try/catch with await',
      'With `await`, an ordinary `try...catch` catches a rejected promise, because `await` turns the rejection into a thrown error. But `return promise` inside `try`, without `await`, hands the promise straight to the caller: the function is left before the promise rejects, so its `catch` never runs. `return await promise` waits inside the `try`, so the `catch` sees the error. A `finally` can `await` too, and if that rejects, the rejection replaces the result: `tidy` is about to return saved, but its cleanup fails, so the caller gets the error. `quick` rejects, `careful` returns caught.',
      L("async function fail() { throw new Error('bad'); }", 'async function quick() {', "  try { return fail(); } catch { return 'caught'; }", '}', 'async function careful() {', "  try { return await fail(); } catch { return 'caught'; }", '}', "console.log(await quick().catch(() => 'rejected'), await careful());", 'async function tidy() {', "  try { return 'saved'; } finally { await fail(); }", '}', "console.log(await tidy().catch((e) => 'replaced ' + e.message));"),
      'rejected caught\nreplaced bad',
    ),
    explain(
      'Coming from asyncio or futures',
      'If you know Python\'s `asyncio` or Java\'s `CompletableFuture`, three things differ. There is no loop to start and no `run()`: calling an async function runs its body at once, up to the first `await`, and returns a promise. Forgetting `await` is silent: the work still happens, and nothing warns you. Everything runs on one thread, so code between two awaits is never interrupted. The tools match: `Promise.all` is `gather`, `allSettled` is `gather` with `return_exceptions`, `race` is `wait` with `FIRST_COMPLETED`, and a `then` that returns a promise is `thenCompose`. A promise can\'t be cancelled.',
      L('const log = [];', 'async function save(name) {', '  await null;', '  log.push(name);', '}', "save('a');", "console.log('forgot await:', log.length);", "await save('b');", "console.log('awaited:', log.join());"),
      'forgot await: 0\nawaited: a,b',
    ),
    watch('Step through the snippet: `readPair` pauses at its first `await`, so "started" prints first. Then the function resumes, takes A and B, and the result AB is printed by `.then(console.log)`.'),
    gotchaText('Calling an async function and ignoring the promise it returns hides its failure: nothing waits for it, so the code after the call carries on. A rejection that nothing handles is reported only after the current code and its microtasks have run, so lines such as `end` print first; then it stops Node with the error, shows "Uncaught (in promise)" in browsers, and ends a run in this app. `await` the call, return it, or add `.catch`.', L("async function f() { throw new Error('x'); }", 'f();', "console.log('still runs');"), 'still runs\nUncaught (in promise) Error: x'),
    recap(
      'An `async` function returns a promise; `await` pauses it until a promise (or any value) settles, and calling it starts the work at once.',
      'Sequential awaits add up; start work first and `await Promise.all` to run it together; `map(async ...)` starts everything at once.',
      '`await` on an array and `forEach(async ...)` don\'t wait: use `Promise.all(list.map(...))`.',
      'Use `return await` inside `try` so `catch` sees the rejection; a rejecting `await` in `finally` replaces the result.',
    ),
  ],
  // ---- js-loop-internals (WP-JS-S) ----
  'js-loop-internals': [
    guess('`g()` starts first. Which line prints first?', liPromises, ['g, then f', 'f, then g', 'both together, in either order'], 1, 'f\ng', '`f` returns a plain value, so its promise is ready at once. `g` returns a promise, which the engine must unwrap first, and that costs extra microtask ticks, so `f` prints first although it started second.'),
    explain(
      'Counting microtask ticks',
      'A tick is one pass through the microtask queue, so a handler "N ticks later" runs after N rounds. A `then` handler runs one tick after its promise settles, and `await promise` resumes after one tick as well. Resolving with a promise or any thenable (an object with a `then` method) costs more: the engine calls that `then` in a microtask of its own. So an `async` function that returns a promise, or a `then` callback that returns one, settles three ticks later, not one. In the example, `slow` starts first but prints after `fast` and after `t2`. A thenable\'s `then` is never called at once either. Exact counts are an engine detail: use them to read an odd interleaving, not to build on.',
      liTicks,
      'fast\nt1\nt2\nslow\nt3\nt4',
    ),
    explain(
      'Check, await, act',
      'Code between two `await`s runs to its end without interruption, so a step with no `await` is atomic. An `await` is a gap where other code runs, and a check made before the gap can be false after it. Here two `getUser(1)` calls start together: both see an empty cache, both fetch, and `loads` is 2. Fix it by claiming in the same stretch as the check, with no `await` between: store the promise itself, `cache.set(id, fetchUser(id))`, and let each caller `await` it. The same hole is in read-modify-write: in `total = total + await price()`, `total` is read before the wait, so two calls lose an update. There are no threads, but there are still races.',
      liRace,
      '2 1',
    ),
    nodeRun(
      "Phases of Node's event loop",
      "Node's loop visits phases in order: timers (due `setTimeout` and `setInterval` callbacks), pending callbacks, poll (I/O callbacks, such as a finished file read), check (`setImmediate` callbacks) and close callbacks, then it starts again. The microtask queue is emptied after every callback. `setImmediate(fn)` runs in the check phase, right after poll; `setTimeout(fn, 0)` waits for a timers phase. So inside an I/O callback `setImmediate` always runs first, as the example shows, while from the main module the order is not fixed. Run it with `node main.mjs`: the Run box has no `process`, `setImmediate` or `node:fs`. The example reads its own file, then queues both from the callback.",
      liPhases,
      'immediate\ntimeout',
    ),
    {
      kind: 'explain',
      title: 'process.nextTick and microtasks',
      text: "`process.nextTick(fn)` is Node's own queue. It is not a phase: it runs as soon as the current operation ends, before the loop moves on, and is drained completely, including ticks added by ticks, so code that keeps calling itself with `nextTick` starves I/O. Each time the tick queue empties, the microtask queue (promises, `queueMicrotask`) is emptied. A CommonJS file runs outside the microtask queue, so its ticks come first; an ES module runs inside one, so its promise callbacks come first. The same three lines saved as `a.cjs` and `a.mjs` print `tick` and `promise` in opposite orders. Prefer `queueMicrotask`: same behaviour in browsers and Node. Run with `node`; the Run box has no `process`.",
      code: '// a.cjs and a.mjs hold these same lines\n' + liTickCode,
      verify: {
        files: { 'a.cjs': liTickCode, 'a.mjs': liTickCode },
        driver: nodeDriver("console.log('cjs', run('./a.cjs').replace(/\\n/g, ' '));", "console.log('mjs', run('./a.mjs').replace(/\\n/g, ' '));"),
        output: 'cjs sync tick promise\nmjs sync promise tick',
      },
    },
    nodeRun(
      'Unhandled rejections',
      "A rejected promise is unhandled if no handler is attached by the time the microtask queue empties. Browsers log an error and fire `unhandledrejection`. Node (15 and later) throws by default: it emits `'unhandledRejection'`, and when nothing handles that event the process crashes with exit code 1, even with timers pending. A handler attached in time is fine (`caught early`); a later one is too late, though it still works: Node reports it, and emits `'rejectionHandled'` when the late `catch` arrives. So `await` every promise or add a `catch`, and wrap `async` event listeners in `try/catch`: nothing awaits them. `process.on(name, fn)` adds a listener to Node\'s process events.",
      liUnhandled,
      'caught early\nunhandled late\ncaught late\nhandled late',
    ),
    nodeRun(
      'Exiting a process',
      "A Node program ends when nothing is left to do. `process.exitCode = n` sets the status and lets pending work finish, as the example shows (status 3, after `timer`). `process.exit(n)` stops at once: timers, pending I/O and unflushed writes to a pipe are abandoned, so output can be cut off. `'beforeExit'` fires when the loop empties (not after `process.exit()`) and may schedule more work; `'exit'` fires last and can only run synchronous code. A server should handle `SIGTERM` (sent by deploy tools) and `SIGINT` (Ctrl+C): stop taking work, finish the current requests, then exit. `'uncaughtException'` is for synchronous cleanup before exit, not for carrying on.",
      liExit,
      'main done\ntimer\nbeforeExit\nexit 3',
    ),
    watch('Step through the snippet: both `getUser(1)` calls run `cache.has(1)` before either fetch finishes, so both see an empty cache and `loads` becomes 2. The fetches resolve one after the other, and the second `set` writes over the first, so the cache still holds one entry.'),
    {
      kind: 'gotcha',
      text: 'An `async` function called without `await` or `catch` fails quietly in a browser console, but in Node its rejection ends the process with exit code 1 before the pending timer prints. Await it, or end the chain with `.catch`. The example prints no `timer` line.',
      code: liGotcha,
      verify: { files: { 'main.mjs': liGotcha }, driver: nodeDriver("const r = spawnSync(process.execPath, [new URL('./main.mjs', import.meta.url).pathname], { encoding: 'utf8' });", "console.log('stdout [' + r.stdout.trim() + '] exit ' + r.status);"), output: 'stdout [] exit 1' },
    },
    recap(
      'A tick is one microtask round: `await` and `then` take one, returning a promise from an `async` function or a `then` takes three.',
      'Every `await` is a gap where other code runs: check and claim in the same stretch (store the promise), and read shared values after the `await`.',
      "Node's loop has timers, poll, check (`setImmediate`) and close phases; `process.nextTick` runs before promise callbacks in CommonJS and after them in ES modules.",
      'In Node an unhandled rejection crashes the process; `exitCode` lets pending work finish, `process.exit()` does not.',
    ),
  ],
};
