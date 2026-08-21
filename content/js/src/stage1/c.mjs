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

// ---------- js-immutability ----------
const imPre = 'const state = { list: [3, 1, 2], meta: { page: 1 } };';
const imShow = (expr) => imPre + '\n' + expr + ';\nconsole.log(JSON.stringify(state));';

const imC = String.raw`const prev = { todos: [{ id: 1, done: false }, { id: 2, done: false }] };
const next = {
  ...prev,
  todos: prev.todos.map((t) => {
    if (t.id === 2) t.done = true;
    return t;
  }),
};
console.log(prev.todos[1].done, next.todos[1].done);`;

const imD = String.raw`const state = { user: { name: "Ari", tags: ["a"] }, prefs: { theme: "dark" } };
const next = { ...state, user: { ...state.user, name: "Bo" } };
console.log(next.user === state.user, next.user.tags === state.user.tags, next.prefs === state.prefs);
const frozen = Object.freeze({ cfg: { debug: false } });
frozen.cfg.debug = true;
frozen.mode = "x";
console.log(frozen.cfg.debug, frozen.mode);`;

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
          'Once checkout has finished, the program should report `true`, but it prints `false`. `checkout` itself is correct. Click the line responsible.\n\n' +
          fence(evD),
        answerKey: { lines: [5] },
        difficulty: 4,
        hints: [],
        verify: { fix: { line: 5, text: 'await checkout();' }, intended: 'true' },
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
        prompt: 'The pipeline is built from small functions. What does its last line print?\n\n' + fence(hoD),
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
    ],
  },
  {
    concept: 'js-immutability',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the output of the lesson snippet, including the line that reports the type, then run it.',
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
          '`next` should be the new state, and `prev` must stay untouched so it can be used for undo. The program should print `false true`, but it prints `true true`. Click the line responsible.\n\n' +
          fence(imC),
        answerKey: { lines: [5] },
        difficulty: 3,
        hints: [],
        verify: { fix: { line: 5, text: '    if (t.id === 2) return { ...t, done: true };' }, intended: 'false true' },
      },
      {
        key: 'd',
        type: 'predict_output',
        prompt: 'Predict the exact output of this program (it runs in sloppy mode, so writes to a frozen object do not throw).\n\n' + fence(imD),
        difficulty: 4,
        hints: ['`Object.freeze` blocks changes to the object it is given, not to the objects stored inside it.'],
        verify: { output: 'false true true\ntrue undefined' },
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
          'After saving and reloading a session, `loaded.ids` should be a list holding both ids, so the program should print `2`. It prints `undefined`. Click the line responsible.\n\n' +
          fence(jsD),
        answerKey: { lines: [2] },
        difficulty: 4,
        hints: [],
        verify: { fix: { line: 2, text: 'const saved = JSON.stringify({ ...session, ids: [...session.ids] });' }, intended: '2' },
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
          'All three ids are valid, so this should print `true,true,true`. It prints `true,false,true`. Click the line responsible.\n\n' +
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
        hints: [],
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
          'The shipping fee arrives as a string from a form. Fill the blank with a function name so the program prints the numeric total `2500` instead of joining two strings.\n\n' +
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
    ],
  },
];
