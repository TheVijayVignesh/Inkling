// JavaScript Chapter 4 · Errors and async (scope B rework, 2026-10-14). Each lesson teaches everything its checks use;
// quoted output is verified by build-stage1.mjs (snippets run as an async function body, so top-level await works).
// Facts follow MDN and javascript.info (links in `sources`) and were run on Node.
const L = (...lines) => lines.join('\n');
const guess = (prompt, code, choices, correct, output, reveal) => ({ kind: 'guess', prompt, code, choices, correct, reveal, verify: { checks: [{ code, output }] } });
const explain = (title, text, code, output) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(output !== undefined ? { verify: { output } } : {}) });
const watch = (text) => ({ kind: 'watch', text });
const gotcha = { kind: 'gotcha' };
const recap = (...points) => ({ kind: 'recap', points });
const mdn = (path, title) => ({ title: `MDN: ${title}`, url: `https://developer.mozilla.org/en-US/docs/${path}` });
const jsinfo = (path, title) => ({ title: `javascript.info: ${title}`, url: `https://javascript.info/${path}` });

export const sources = {
  'js-errors': [jsinfo('try-catch', 'Error handling, "try...catch"'), mdn('Web/JavaScript/Reference/Statements/try...catch', 'try...catch'), mdn('Web/JavaScript/Reference/Global_Objects/Error', 'Error')],
  'js-promises': [jsinfo('promise-basics', 'Promise'), jsinfo('promise-chaining', 'Promises chaining'), jsinfo('promise-error-handling', 'Error handling with promises'), jsinfo('promise-api', 'Promise API')],
  'js-event-loop': [jsinfo('event-loop', 'Event loop: microtasks and macrotasks'), jsinfo('microtask-queue', 'Microtasks'), mdn('Web/JavaScript/Reference/Execution_model', 'JavaScript execution model')],
  'js-async': [jsinfo('async-await', 'Async/await'), mdn('Web/JavaScript/Reference/Statements/async_function', 'async function'), mdn('Web/JavaScript/Reference/Global_Objects/Promise/all', 'Promise.all()')],
};

export default {
  'js-errors': [
    guess('What does this print?', L('try {', "  console.log('a');", "  throw new Error('stop');", "  console.log('b');", '} catch (e) {', "  console.log('c');", '}'), ['a, b, c', 'a, c', 'a, b'], 1, 'a\nc', '`throw` leaves the `try` block at once, so b is skipped, and the `catch` block runs.'),
    explain(
      'throw, try and catch',
      '`throw value` stops the normal flow of the program and hands `value`, usually an error object, to the nearest enclosing `try...catch`. The rest of the `try` block is skipped and the `catch (error)` block runs with what was thrown; `catch` without the `(error)` part is allowed when you don\'t need it. If nothing catches it, the error leaves the function, then its caller, and so on, and finally stops the program. JavaScript throws errors itself too: reading a property of `null` throws a TypeError.',
      L('function check(n) {', '  try {', "    if (n < 0) throw new Error('negative');", "    return 'fine';", '  } catch (error) {', '    return error.message;', '  }', '}', 'console.log(check(1), check(-1));', 'try { null.x; } catch (e) { console.log(e.name); }'),
      'fine negative\nTypeError',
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
      'Kinds of error',
      '`new Error(message)` makes an error object with `name` (\'Error\') and `message`. JavaScript has more specific kinds, each also an Error: `RangeError` (a value out of range), `TypeError` (wrong kind of value) and `SyntaxError` (bad text to parse). `e instanceof RangeError` checks the kind, so callers can react differently. When you catch and rethrow, `throw e` passes on the original; `throw new Error(e.message)` creates a new plain Error, so the kind is lost and `instanceof RangeError` becomes false.',
      L("const e = new RangeError('too big');", 'console.log(e.name, e.message, e instanceof RangeError, e instanceof Error);', 'try {', '  try { throw e; } catch (x) { throw new Error(x.message); }', '} catch (y) {', '  console.log(y instanceof RangeError);', '}'),
      'RangeError too big true true\nfalse',
    ),
    watch('Step through `parseCount("")`: the `throw` skips the `return`, the `catch` prints the error\'s name, RangeError, and `finally` runs last, printing checked.'),
    gotcha,
    recap(
      '`throw` jumps to the nearest `catch`; uncaught errors travel up to the callers.',
      '`finally` always runs, even after a `return`, and a `return` inside it wins.',
      'Check the kind with `instanceof`; rethrow with `throw e` to keep it.',
    ),
  ],
  'js-promises': [
    explain(
      'Results that arrive later',
      'Some work takes time: fetching data over the network, reading a file, waiting for a timer. JavaScript doesn\'t stop and wait; it hands you a promise, an object standing for a result that will arrive later. A promise starts pending and then settles once: fulfilled with a value, or rejected with an error. `Promise.resolve(x)` makes one already fulfilled with x, and `Promise.reject(err)` one already rejected. `new Promise((resolve) => ...)` makes your own: call `resolve(value)` when the work is done.',
      L('const later = new Promise((resolve) => setTimeout(() => resolve(42), 10));', 'later.then((v) => console.log(v));', "console.log('waiting');"),
      'waiting\n42',
    ),
    guess('In what order are the lines printed?', L("Promise.resolve(1).then(() => console.log('then 1'));", "console.log('after');"), ['then 1, after', 'after, then 1', 'only after'], 1, 'after\nthen 1', 'A `then` handler never runs straight away, even for a promise that is already fulfilled: it runs after the current code has finished.'),
    explain(
      'then chains',
      '`promise.then(fn)` registers `fn` to run with the value once the promise is fulfilled, and returns a new promise for whatever `fn` returns. Chaining `.then` calls passes each result to the next step. Handlers always run later, after the code that set them up has finished, so in the example waiting is printed before 10. If a handler returns nothing, the next step receives `undefined`, as the second chain shows.',
      L('Promise.resolve(2)', '  .then((v) => v + 3)', '  .then((v) => v * 2)', '  .then((v) => console.log(v));', 'Promise.resolve(1).then(() => {}).then((v) => console.log(v));', "console.log('waiting');"),
      'waiting\nundefined\n10',
    ),
    explain(
      'Rejections skip to catch',
      'When a promise is rejected, or a handler throws an error, the chain skips every `.then` handler until it reaches a `.catch(fn)`. Whatever the catch handler returns becomes an ordinary fulfilled value for the next step, so the chain recovers. `.then(onOk, onFail)` with two functions handles both cases in one step. In the example, then 1 is skipped, the catch turns the error into fallback, and the last `then` prints then 2 fallback.',
      L("Promise.reject(new Error('timeout'))", "  .then((v) => console.log('then 1', v))", "  .catch((e) => 'fallback')", "  .then((v) => console.log('then 2', v));"),
      'then 2 fallback',
    ),
    explain(
      'finally and rethrowing',
      '`.finally(fn)` runs `fn` whether the promise was fulfilled or rejected, and passes the original outcome through unchanged. A catch handler that throws produces a new rejection, which travels on to the next rejection handler. In the example, the first handler throws, the catch prints caught empty and throws again, finally prints cleanup and passes the error on, so the second function of the last `then` prints final gave up, and the first one never runs.',
      L("Promise.resolve('')", "  .then((s) => { if (!s) throw new Error('empty'); return s; })", "  .catch((e) => { console.log('caught', e.message); throw new Error('gave up'); })", "  .finally(() => console.log('cleanup'))", "  .then(() => console.log('unreachable'), (e) => console.log('final', e.message));"),
      'caught empty\ncleanup\nfinal gave up',
    ),
    explain(
      'Waiting for several promises',
      '`Promise.all(list)` fulfills with an array of all values, in the order of the list, once every promise has fulfilled; if any rejects, it rejects at once with that error. `Promise.allSettled(list)` never rejects: it waits for all and reports each one\'s status. `Promise.race(list)` settles like whichever promise settles first, fulfilled or rejected. `setTimeout(fn, ms, x)` calls `fn(x)` after ms milliseconds, so `slow` fulfills with c after 10 ms; `ok` and `bad` are settled already, so they win any race against it.',
      L("const ok = () => Promise.resolve('a');", "const bad = () => Promise.reject(new Error('x'));", "const slow = () => new Promise((resolve) => setTimeout(resolve, 10, 'c'));", 'console.log(await Promise.all([ok(), slow()]));', "console.log(await Promise.all([ok(), bad()]).catch((e) => 'rejected ' + e.message));", 'console.log((await Promise.allSettled([ok(), bad()])).map((r) => r.status));', "console.log(await Promise.race([slow(), bad()]).catch(() => 'race rejected'));"),
      "[ 'a', 'c' ]\nrejected x\n[ 'fulfilled', 'rejected' ]\nrace rejected",
    ),
    watch('Step through the snippet: "scheduled" prints first, because the `then` handlers only run after the current code has finished. Then the chained value arrives: 2 + 3 is 5, and 5 × 2 prints 10.'),
    gotcha,
    recap(
      'A promise is a result that arrives later: fulfilled with a value or rejected with an error.',
      '`then` handlers run later; each passes its return value on.',
      'Errors skip to the next `catch`, whose return value recovers the chain; `finally` passes outcomes through.',
      '`all` fails fast, `allSettled` never rejects, `race` follows the first to settle.',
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
      'There are two queues. Timers and events add tasks. Promise handlers (`then`, `catch`, `finally`, and code after an `await`) add microtasks. The rule: when the current code finishes, the engine runs every waiting microtask, including microtasks added while doing so, until none are left. Only then does it run the next task, after which it empties the microtasks again, and so on. So a promise handler set up after a timer still runs before it, as the example shows.',
      L("console.log('sync');", "setTimeout(() => console.log('task'), 0);", "Promise.resolve().then(() => console.log('microtask'));", "console.log('end');"),
      'sync\nend\nmicrotask\ntask',
    ),
    explain(
      'Tracing the queues',
      'To predict the order, keep two lists. Run the main code, adding timers to the task list and handlers to the microtask list. Then empty the microtask list (adding to it as handlers make new ones), take one task, empty the microtasks again, and repeat. In the example: microtasks first, A, then B, which A queued. Then task 1, whose handler queues inner, which runs before task 2, because microtasks are emptied after every task.',
      L("setTimeout(() => {", "  console.log('task 1');", "  Promise.resolve().then(() => console.log('inner'));", '}, 0);', "setTimeout(() => console.log('task 2'), 0);", 'Promise.resolve().then(() => {', "  console.log('A');", "  Promise.resolve().then(() => console.log('B'));", '});'),
      'A\nB\ntask 1\ninner\ntask 2',
    ),
    explain(
      'Reading too early',
      'An `async` function (next lesson) runs like normal code until its first `await`, then pauses; the rest of it runs later as a microtask, while the caller carries on. Likewise, a promise\'s handlers run later. So a line written right after starting such work sees the old state. In the example, `save()` starts, but `done` is still false when it is printed straight after. Wait for the work first: `await save()` or `save().then(...)`, and the second print shows true.',
      L('const state = { done: false };', 'function save() {', '  return Promise.resolve().then(() => { state.done = true; });', '}', 'save();', 'console.log(state.done);', 'await save();', 'console.log(state.done);'),
      'false\ntrue',
    ),
    watch('Step through the snippet: "sync" prints, the timer and the promise handler are queued, and "end" prints before either runs. Then the microtask prints, and the timer task prints last.'),
    gotcha,
    recap(
      'Running code always finishes before any queued callback starts.',
      'Timers queue tasks; promise handlers and code after `await` queue microtasks.',
      'All microtasks run before the next task, and again after every task.',
      'A line right after starting async work sees the old state: wait for it first.',
    ),
  ],
  'js-async': [
    guess('In what order are the lines printed?', L('async function f() {', "  console.log('in');", '  await null;', "  console.log('resumed');", '}', 'f();', "console.log('out');"), ['in, resumed, out', 'in, out, resumed', 'out, in, resumed'], 1, 'in\nout\nresumed', 'The body runs at once until `await`; the rest waits, so the caller prints out first.'),
    explain(
      'async and await',
      'An `async function` always returns a promise: returning 5 fulfills it with 5, and throwing an error rejects it. Inside one, `await promise` pauses the function until the promise settles, then gives its value, or throws its error, so the code reads top to bottom like ordinary code. While it is paused, other code runs. `await` also works at the top level of modules and of this course\'s examples. In the example, both awaits give their values and `pair()` fulfills with AB.',
      L('async function five() { return 5; }', 'console.log(five() instanceof Promise);', 'async function pair() {', "  const a = await Promise.resolve('A');", "  const b = await Promise.resolve('B');", '  return a + b;', '}', 'console.log(await pair());'),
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
      'try/catch with await',
      'With `await`, an ordinary `try...catch` catches a rejected promise, because `await` turns the rejection into a thrown error. But `return promise` inside `try`, without `await`, hands the promise straight to the caller: the function is left before the promise rejects, so its `catch` never runs and the caller gets the rejection. `return await promise` waits inside the `try`, so the `catch` sees the error. In the example, `quick` rejects, while `careful` returns caught.',
      L("async function fail() { throw new Error('bad'); }", 'async function quick() {', "  try { return fail(); } catch { return 'caught'; }", '}', 'async function careful() {', "  try { return await fail(); } catch { return 'caught'; }", '}', "console.log(await quick().catch(() => 'rejected'), await careful());"),
      'rejected caught',
    ),
    watch('Step through the snippet: `readPair` pauses at its first `await`, so "started" prints first. Then the function resumes, takes A and B, and the result AB is printed by `.then(console.log)`.'),
    gotcha,
    recap(
      'An `async` function returns a promise; `await` pauses it until a promise settles.',
      'Sequential awaits add up; start work first and `await Promise.all` to run it together.',
      '`await` on an array doesn\'t wait: use `Promise.all`.',
      'Use `return await` inside `try` so `catch` sees the rejection.',
    ),
  ],
};
