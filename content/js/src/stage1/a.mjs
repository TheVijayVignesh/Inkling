const L = (...lines) => lines.join('\n');
const fence = (code) => '```js\n' + code + '\n```';

// ---- values-copy
const vcB = L(
  "const cart = { owner: 'ana', items: ['pen'] };",
  'const draft = { ...cart };',
  "draft.items.push('ink');",
  "draft.owner = 'bo';",
  'console.log(cart.owner, cart.items.length);',
);
const vcC = L(
  "const defaults = { theme: 'light', panel: { open: true } };",
  'const user = { ...defaults };',
  "user.theme = 'dark';",
  'user.panel.open = false;',
  'console.log(defaults.panel.open);',
);
const vcDSetup = "const original = { id: 7, address: { city: 'Oslo' } };\n";
const vcDExprs = [
  '{ ...original }',
  'Object.assign({}, original)',
  'structuredClone(original)',
  '{ ...original, address: { ...original.address } }',
  'JSON.parse(JSON.stringify(original))',
  'original',
];
const vcDCheck = L(
  vcDSetup.trim(),
  'const makers = [',
  ...vcDExprs.map((e) => `  () => (${e}),`),
  '];',
  'const unchanged = makers.map((make) => {',
  "  const copy = make();",
  "  copy.address.city = 'Rome';",
  "  const result = original.address.city === 'Oslo';",
  "  original.address.city = 'Oslo';",
  '  return result;',
  '});',
  'console.log(unchanged.join());',
);

// ---- types
const tyB = L(
  'function kind(value) {',
  "  if (value === ___) return 'empty';",
  "  if (___.isArray(value)) return 'list';",
  '  return typeof value;',
  '}',
  "console.log(kind(null), kind([]), kind('x'));",
);
const tyC = L(
  'function isRecord(value) {',
  "  return typeof value === 'object' && !Array.isArray(value);",
  '}',
  'console.log(isRecord({ id: 1 }), isRecord([1]), isRecord(null));',
);
const tyDExprs = ['typeof new Number(5)', 'typeof NaN', 'typeof /\\d+/', "typeof Symbol('id')", 'typeof new Map()', 'typeof class Cart {}'];

// ---- equality
const eqB = L("const flags = [ '' == 0, null == 0, '0' == false, [] == '', NaN == NaN ];", 'console.log(flags.filter(Boolean).length);');
const eqC = L(
  'function hasValue(field) {',
  "  return field != '';",
  '}',
  "console.log(hasValue('a'), hasValue(0), hasValue(''));",
);
const eqD = L(
  'function isBlank(value) {',
  '  return value ___ null;',
  '}',
  'function isZero(value) {',
  '  return value ___ 0;',
  '}',
  "console.log(isBlank(undefined), isBlank(0), isZero('0'), isZero(false));",
);

// ---- numbers
const nuB = L(
  'const priceCents = Math.round(19.99 * 100);',
  'console.log(19.99 * 100 === 1999);',
  'console.log(priceCents === 1999);',
  'console.log((priceCents * 3) / 100);',
);
const nuC = L(
  'function isPaidInFull(total, payments) {',
  '  const paid = payments.reduce((sum, p) => sum + p, 0);',
  '  return paid === total;',
  '}',
  'console.log(isPaidInFull(0.3, [0.1, 0.2]));',
);
const nuDExprs = ['2 ** 53 + 1 === 2 ** 53', 'Number.isSafeInteger(2 ** 53)', '0.5 + 0.25 === 0.75', '0.1 * 3 === 0.3', 'NaN === NaN', 'Number.isInteger(5.0)'];

// ---- strings
const stB = L(
  "let status = 'pending';",
  'status.toUpperCase();',
  "const note = status.concat('!');",
  "status = status.replace('p', 'P');",
  'console.log(status, note);',
);
const stC = L(
  "const user = 'Mira';",
  'const items = 3;',
  "const message = 'Hi ${user}, you have ${items} items';",
  'console.log(message);',
);
const stD = L('function receipt(name) {', '  return `Name:', '    ${name}`;', '}', "console.log(receipt('Ann').length);");

// ---- scope
const scB = L(
  "let level = 'info';",
  'function raise() {',
  "  level = 'warn';",
  '  var level;',
  '}',
  'raise();',
  'console.log(level);',
);
const scC = L(
  'function applyCoupon(total, code) {',
  '  let discounted = total;',
  "  if (code === 'SAVE10') {",
  '    let discounted = total * 0.9;',
  '  }',
  '  return discounted;',
  '}',
  "console.log(applyCoupon(100, 'SAVE10'));",
);
const scD = L(
  'function setup() {',
  '  return [typeof helper, typeof alias, typeof missing];',
  '  function helper() {}',
  '  var alias = () => 1;',
  '}',
  "console.log(setup().join(' '));",
);

// ---- functions
const fnB = L(
  "function formatPrice(amount, currency = 'USD', decimals = 2) {",
  '  return `${amount.toFixed(decimals)} ${currency}`;',
  '}',
  'console.log(formatPrice(5, undefined, 0));',
);
const fnC = L(
  'function addLineItems(...amounts) {',
  '  return amounts.reduce((sum, a) => sum + a, 0);',
  '}',
  'const lineItems = [12, 8, 5];',
  'console.log(addLineItems(lineItems));',
);
const fnD = L(
  'const seen = [];',
  'function track(id, log = seen) {',
  '  log.push(id);',
  '  return log.length;',
  '}',
  'track(1);',
  'track(2, []);',
  'track(3);',
  "console.log(seen.join());",
);

// ---- arrows
const arB = L(
  'const prices = [10, 20, 30];',
  'const withShipping = prices.map((price) => { price + 5 });',
  "console.log(withShipping.join());",
);
const arCExprs = ['() => { ok: true }', '() => ({ ok: true })', '() => { return { ok: true }; }', '() => ({ ok: true }).ok', '() => [{ ok: true }][0]'];
const arD = L(
  'const session = {',
  "  user: 'ana',",
  '  logins: [],',
  '  record(times) {',
  '    times.forEach((t) => this.logins.push(`${this.user}@${t}`));',
  '    return this;',
  '  },',
  '};',
  "const other = { user: 'bo', logins: [], record: session.record };",
  'other.record([1]);',
  'session.record([2, 3]);',
  "console.log(session.logins.join(), other.logins.join());",
);

export default [
  {
    concept: 'js-values-copy',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict what the lesson snippet prints: the three values of `source.score`, `copy.score` and `source.nested.active`. Then run it.',
        difficulty: 1,
        hints: ['The spread creates one new outer object, so assigning `copy.score` touches only that new object.'],
        verify: { output: '10\n12\nfalse' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: 'What does the last line print?\n\n' + fence(vcB),
        choices: ['ana 1', 'ana 2', 'bo 1', 'bo 2'],
        answerKey: { correct: 1 },
        difficulty: 2,
        hints: ['Only one of the two assignments to `draft` reaches an object that `cart` also points to.'],
        verify: { checks: [{ code: vcB, output: 'ana 2' }] },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt:
          'A user starts from the shared defaults and changes their own settings. `defaults.panel.open` must stay `true`, but the program prints `false`. Click the line responsible.\n\n' +
          fence(vcC),
        answerKey: { lines: [2] },
        difficulty: 3,
        hints: [],
        verify: { fix: { line: 2, text: 'const user = { ...defaults, panel: { ...defaults.panel } };' }, intended: 'true' },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt:
          "Given the setup below, which expressions can replace `EXPR` in `const copy = EXPR;` so that running `copy.address.city = 'Rome'` afterwards leaves `original.address.city` as `'Oslo'`? Select all that apply.\n\n" +
          fence(vcDSetup + 'const copy = EXPR;'),
        choices: vcDExprs,
        answerKey: { correct: [2, 3, 4] },
        difficulty: 4,
        hints: ['Ask for each expression whether `copy.address` and `original.address` can end up as the same object.'],
        verify: { checks: [{ code: vcDCheck, output: 'false,false,true,true,true,false' }] },
      },
    ],
  },
  {
    concept: 'js-types',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the five lines the lesson snippet prints (three `typeof` results from the loop, `typeof undefined`, then the `Array.isArray` result). Then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: 'object\nobject\nfunction\nundefined\ntrue' },
      },
      {
        key: 'b',
        type: 'fill_blank',
        prompt:
          'The `kind` helper should classify missing values and arrays before falling back to `typeof`. Fill in the blanks so the program prints `empty list string`.\n\n' +
          fence(tyB),
        answerKey: { blanks: [['null'], ['Array']] },
        difficulty: 2,
        hints: ['`typeof` alone reports the same category for `null` and `[]`, so each blank must use something other than `typeof`.'],
        verify: { output: 'empty list string' },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt:
          '`isRecord` should be `true` for an object that is not `null` and not an array (a Date or a Map would count too). The call with `null` prints `true` instead of `false`. Click the line responsible.\n\n' +
          fence(tyC),
        answerKey: { lines: [2] },
        difficulty: 3,
        hints: [],
        verify: {
          fix: { line: 2, text: "  return value !== null && typeof value === 'object' && !Array.isArray(value);" },
          intended: 'true false false',
        },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: 'Which of these expressions evaluate to the string "object"? Select all that apply.',
        choices: tyDExprs,
        answerKey: { correct: [0, 2, 4] },
        difficulty: 4,
        hints: [],
        verify: {
          checks: [{ code: `console.log([${tyDExprs.join(', ')}].map((t) => t === 'object').join());`, output: 'true,false,true,false,true,false' }],
        },
      },
    ],
  },
  {
    concept: 'js-equality',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the four comparison results the lesson snippet prints, in order, then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: 'true\nfalse\ntrue\nfalse' },
      },
      {
        key: 'b',
        type: 'short_answer',
        prompt: 'How many of the five entries in `flags` are `true`?\n\n' + fence(eqB),
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 2,
        hints: ['`null` is special under `==`: it equals only `undefined` (and itself), never `0`.'],
        verify: { checks: [{ code: eqB, output: '3' }] },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt:
          'A quantity of `0` is a real value, so `hasValue(0)` should be `true`. Right now the program prints `true false false`. Click the line responsible.\n\n' +
          fence(eqC),
        answerKey: { lines: [2] },
        difficulty: 3,
        hints: [],
        verify: { fix: { line: 2, text: "  return field !== '';" }, intended: 'true true false' },
      },
      {
        key: 'd',
        type: 'fill_blank',
        prompt:
          '`isBlank` must treat `undefined` as blank but not `0`; `isZero` must accept only the number `0`. Fill in the two operators (each `==` or `===`) so the program prints `true false false false`.\n\n' +
          fence(eqD),
        answerKey: { blanks: [['=='], ['===']] },
        difficulty: 4,
        hints: ['Under `==`, which values equal `null`, and which values equal `0`?'],
        verify: { output: 'true false false false' },
      },
    ],
  },
  {
    concept: 'js-numbers',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the five lines the lesson snippet prints, including the exact value of `total`, then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: 'false\n0.30000000000000004\ntrue\nfalse\ntrue' },
      },
      {
        key: 'b',
        type: 'predict_output',
        prompt: 'Predict the three lines about a price stored in cents, then run it.\n\n' + fence(nuB),
        difficulty: 2,
        hints: ['Decide separately whether `19.99 * 100` is exactly `1999` and whether `Math.round` of it is.'],
        verify: { output: 'false\ntrue\n59.97' },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt:
          'Payments of `0.1` and `0.2` should settle an invoice of `0.3`, but the program prints `false`. Click the line responsible.\n\n' +
          fence(nuC),
        answerKey: { lines: [3] },
        difficulty: 3,
        hints: [],
        verify: { fix: { line: 3, text: '  return Math.abs(paid - total) < 1e-9;' }, intended: 'true' },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: 'Which of these expressions evaluate to `true`? Select all that apply.',
        choices: nuDExprs,
        answerKey: { correct: [0, 2, 5] },
        difficulty: 4,
        hints: ['One sum is exact because every term is a sum of powers of two; one comparison is true only because of rounding at the top of the safe range.'],
        verify: { checks: [{ code: `console.log([${nuDExprs.join(', ')}].join());`, output: 'true,false,true,false,false,true' }] },
      },
    ],
  },
  {
    concept: 'js-strings',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the two lines the lesson snippet prints: the greeting, then the two lengths. Then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: 'Hello, Mira!\n8 4' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: 'After these statements run, what does the final `console.log` print?\n\n' + fence(stB),
        choices: ['PENDING pending!', 'Pending Pending!', 'Pending pending!', 'pending pending!'],
        answerKey: { correct: 2 },
        difficulty: 2,
        hints: ['Only statements whose result is stored back into a variable can change what `status` holds.'],
        verify: { checks: [{ code: stB, output: 'Pending pending!' }] },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt:
          '`message` should read `Hi Mira, you have 3 items`, but the program prints the text with the `${...}` pieces still in it. Click the line responsible.\n\n' +
          fence(stC),
        answerKey: { lines: [3] },
        difficulty: 3,
        hints: [],
        verify: { fix: { line: 3, text: 'const message = `Hi ${user}, you have ${items} items`;' }, intended: 'Hi Mira, you have 3 items' },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: 'What number does the last line print?\n\n' + fence(stD),
        answerKey: { accept: ['13'], match: 'number' },
        difficulty: 4,
        hints: ['Count the line break and the indentation spaces inside the template, as well as the visible characters.'],
        verify: { checks: [{ code: stD, output: '13' }] },
      },
    ],
  },
  {
    concept: 'js-scope',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the two lines the lesson snippet logs when `inspect(true)` runs, then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: 'function\nundefined' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: 'What does the last line print, and why?\n\n' + fence(scB),
        choices: [
          'info, because `var level` makes the assignment target a local variable',
          'warn, because the assignment updates the outer `level`',
          'undefined, because `var level` resets the outer variable',
          'ReferenceError, because `level` is declared twice',
        ],
        answerKey: { correct: 0 },
        difficulty: 2,
        hints: ['A `var` declaration anywhere in a function creates a binding that exists for the whole function body.'],
        verify: { checks: [{ code: scB, output: 'info' }] },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt:
          '`applyCoupon(100, \'SAVE10\')` should return `90`, but it returns `100`. Click the line responsible.\n\n' + fence(scC),
        answerKey: { lines: [4] },
        difficulty: 3,
        hints: [],
        verify: { fix: { line: 4, text: '    discounted = total * 0.9;' }, intended: '90' },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: 'What does the last line print? Answer with the three words separated by single spaces.\n\n' + fence(scD),
        answerKey: { accept: ['function undefined undefined'], match: 'text' },
        difficulty: 4,
        hints: ['Statements after a `return` never run, but declarations in the same function are still processed first.'],
        verify: { checks: [{ code: scD, output: 'function undefined undefined' }] },
      },
    ],
  },
  {
    concept: 'js-functions',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the three totals the lesson snippet prints for its three `sumFrom` calls, then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: '6\n4\n4' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: 'What does the call return?\n\n' + fence(fnB),
        choices: ['5.00 USD', '5 undefined', '5.00 undefined', '5 USD'],
        answerKey: { correct: 3 },
        difficulty: 2,
        hints: ['Passing `undefined` explicitly for a parameter is treated the same as leaving it out.'],
        verify: { checks: [{ code: fnB, output: '5 USD' }] },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt:
          '`addLineItems` must keep taking separate amounts. For the three line items it should print `25`, but it prints a string that starts with `012`. Click the line responsible.\n\n' +
          fence(fnC),
        answerKey: { lines: [5] },
        difficulty: 3,
        hints: [],
        verify: { fix: { line: 5, text: 'console.log(addLineItems(...lineItems));' }, intended: '25' },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: 'What does the last line print? Write the values separated by a comma and no spaces.\n\n' + fence(fnD),
        answerKey: { accept: ['1,3', '1, 3', '[1,3]', '[ 1, 3 ]'], match: 'text' },
        difficulty: 4,
        hints: ['One call supplies its own array for `log`; ask which calls fall back to `seen`.'],
        verify: { checks: [{ code: fnD, output: '1,3' }] },
      },
    ],
  },
  {
    concept: 'js-arrows',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the joined products and the arity of `scale` that the lesson snippet prints, then run it.',
        difficulty: 1,
        hints: [],
        verify: { output: '2,12\n2' },
      },
      {
        key: 'b',
        type: 'spot_error',
        prompt:
          'Each price should get 5 added for shipping, so the program should print `15,25,35`. It prints only commas. Click the line responsible.\n\n' +
          fence(arB),
        answerKey: { lines: [2] },
        difficulty: 2,
        hints: [],
        verify: { fix: { line: 2, text: 'const withShipping = prices.map((price) => price + 5);' }, intended: '15,25,35' },
      },
      {
        key: 'c',
        type: 'multi_select',
        prompt: 'Which of these arrow functions return the object `{ ok: true }` when called with no arguments? Select all that apply.',
        choices: arCExprs,
        answerKey: { correct: [1, 2, 4] },
        difficulty: 3,
        hints: ['Decide for each whether the braces open a function body or an object literal.'],
        verify: {
          checks: [
            {
              code: `const fns = [${arCExprs.join(', ')}];\nconsole.log(fns.map((f) => typeof f() === 'object' && f() !== null && f().ok === true).join());`,
              output: 'false,true,true,false,true',
            },
          ],
        },
      },
      {
        key: 'd',
        type: 'predict_output',
        prompt: 'Two objects share one `record` method. Predict the single line printed, then run it.\n\n' + fence(arD),
        difficulty: 4,
        hints: ['The arrow inside `record` reads `this` from the `record` call that created it, and each `record` call gets `this` from the object before the dot.'],
        verify: { output: 'ana@2,ana@3 bo@1' },
      },
    ],
  },
  {
    concept: 'js-closures',
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Predict the output of the lesson snippet, then run it.',
        difficulty: 1,
        hints: ['`++count` increments first and then evaluates to the new value.'],
        verify: { output: '3 4\n1' },
      },
      {
        key: 'b',
        type: 'short_answer',
        prompt:
          'An API client and an admin client each get their own limiter. After the code below runs, how many of the three values in `results` are `true`?\n\n```js\nfunction createRateLimiter(limit) {\n  let used = 0;\n  return {\n    tryAcquire() {\n      if (used >= limit) return false;\n      used += 1;\n      return true;\n    },\n  };\n}\nconst api = createRateLimiter(2);\nconst admin = createRateLimiter(2);\napi.tryAcquire();\nadmin.tryAcquire();\napi.tryAcquire();\nconst results = [api.tryAcquire(), admin.tryAcquire(), admin.tryAcquire()];\n```',
        answerKey: { accept: ['1'], match: 'number' },
        difficulty: 2,
        hints: ['Count how many times each limiter has been used before `results` is built; the two counts are separate.'],
        verify: {
          checks: [
            {
              code: "function createRateLimiter(limit) {\n  let used = 0;\n  return {\n    tryAcquire() {\n      if (used >= limit) return false;\n      used += 1;\n      return true;\n    },\n  };\n}\nconst api = createRateLimiter(2);\nconst admin = createRateLimiter(2);\napi.tryAcquire();\nadmin.tryAcquire();\napi.tryAcquire();\nconst results = [api.tryAcquire(), admin.tryAcquire(), admin.tryAcquire()];\nconsole.log(results.filter(Boolean).length);",
              output: '1',
            },
          ],
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt:
          'Each handler should describe the button it was created for, so `handlers[0]()` should return `clicked save`. Instead every handler describes a button that does not exist. Click the line responsible.\n\n```js\nconst buttons = ["save", "share", "delete"];\nconst handlers = [];\nfor (var i = 0; i < buttons.length; i++) {\n  handlers.push(() => `clicked ${buttons[i]}`);\n}\nconsole.log(handlers[0]());\n```',
        answerKey: { lines: [3] },
        difficulty: 3,
        hints: [],
        verify: { fix: { line: 3, text: 'for (let i = 0; i < buttons.length; i++) {' }, intended: 'clicked save' },
      },
      {
        key: 'd',
        type: 'mcq',
        prompt:
          'What is `calls` after the last line, and why?\n\n```js\nfunction memoize(fn) {\n  const cache = new Map();\n  return (n) => {\n    if (!cache.has(n)) cache.set(n, fn(n));\n    return cache.get(n);\n  };\n}\nlet calls = 0;\nconst square = memoize((n) => { calls++; return n * n; });\nconst cube = memoize((n) => { calls++; return n ** 3; });\nsquare(3);\nsquare(3);\ncube(3);\nsquare(4);\n```',
        choices: [
          '2, because `cube(3)` finds 3 already cached by `square`',
          '3, because `square` and `cube` each close over their own cache',
          '4, because the cache is created again on every call',
          '1, because only the first call reaches `fn`',
        ],
        answerKey: { correct: 1 },
        difficulty: 4,
        hints: ['Ask how many times `memoize` itself ran, and therefore how many `cache` maps exist.'],
        verify: {
          checks: [
            {
              code: "function memoize(fn) {\n  const cache = new Map();\n  return (n) => {\n    if (!cache.has(n)) cache.set(n, fn(n));\n    return cache.get(n);\n  };\n}\nlet calls = 0;\nconst square = memoize((n) => { calls++; return n * n; });\nconst cube = memoize((n) => { calls++; return n ** 3; });\nsquare(3);\nsquare(3);\ncube(3);\nsquare(4);\nconsole.log(calls, cube(3));",
              output: '3 27',
            },
          ],
        },
      },
    ],
  },
];
