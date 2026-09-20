const L = (...lines) => lines.join('\n');
const fence = (code) => '```js\n' + code + '\n```';

// ---- values-copy
const vcB = L(
  "const profile = { name: 'Mo', tags: ['new'] };",
  "const update = { ...profile, name: 'Jo' };",
  "update.tags.push('vip');",
  "profile.name = 'Al';",
  'console.log(update.name, profile.tags.length);',
);
const vcC = L(
  "const defaults = { theme: 'light', panel: { open: true } };",
  'const user = { ...defaults };',
  "user.theme = 'dark';",
  'user.panel.open = false;',
  'console.log(defaults.panel.open);',
);
const vcE = L(
  'function addTag(list) {',
  "  list.push('new');",
  "  list = ['x'];",
  '  return list;',
  '}',
  "const tags = ['a'];",
  'const out = addTag(tags);',
  'console.log(tags.length, out.length);',
);
const vcF = L(
  'const rows = [{ n: 1 }, { n: 2 }];',
  'const copy = [...rows];',
  'copy[0].n = 9;',
  'copy.push({ n: 3 });',
  'console.log(rows[0].n, rows.length);',
);
const vcGSetup = L(
  'const original = { when: new Date(0), score: NaN, tags: [\'a\'] };',
  'const viaJson = JSON.parse(JSON.stringify(original));',
  'const viaClone = structuredClone(original);',
);
const vcGExprs = [
  "typeof viaJson.when === 'string'",
  "typeof viaClone.when === 'object'",
  'Number.isNaN(viaJson.score)',
  'Number.isNaN(viaClone.score)',
  'viaClone.tags === original.tags',
  'viaJson.tags === original.tags',
];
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
const tyE = L(
  'function describe(v) {',
  "  if (v === undefined) return 'missing';",
  "  if (v === null) return 'empty';",
  "  if (Array.isArray(v)) return 'list';",
  '  return typeof v;',
  '}',
  'const config = { retries: 0, label: null };',
  'console.log(describe(config.retries), describe(config.label), describe(config.mode), describe([]), describe(5n));',
);
const tyFExprs = ['typeof ghost', 'ghost === undefined', "typeof ghost === 'undefined'", 'ghost == null', 'typeof ghost.name', 'Array.isArray(ghost)'];
const tyDExprs = ['typeof new Number(5)', 'typeof NaN', 'typeof /\\d+/', "typeof Symbol('id')", 'typeof new Map()', 'typeof class Cart {}'];

// ---- equality
const eqB = L("const flags = [ '' == 0, null == 0, '0' == false, [] == '', NaN == NaN ];", 'console.log(flags.filter(Boolean).length);');
const eqE = L("console.log('2' < '12', '2' < 12, null <= 0, [3] == 3, [3] === [3]);");
const eqFExprs = ["[1, 2] == '1,2'", '({ n: 1 }) == ({ n: 1 })', 'Object.is(NaN, NaN)', '[NaN].indexOf(NaN) !== -1', 'undefined >= 0', "'abc' < 'abd'"];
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
const nuE = L(
  "const fields = ['5', '', 'x', '7px'];",
  'for (const text of fields) {',
  '  const n = Number(text);',
  '  if (Number.isFinite(n)) console.log(n, parseInt(text, 10));',
  '}',
);
const nuF = L(
  'function sameAmount(a, b) {',
  '  return Math.abs(a - b) < Number.EPSILON;',
  '}',
  'console.log(sameAmount(0.1 + 0.2, 0.3));',
  'console.log(sameAmount(1000.1 + 1000.2, 2000.3));',
);
const nuGExprs = ["Number.isNaN('abc')", "Number.isFinite('5')", '1 / 0 === Infinity', "parseInt('12px', 10) === 12", "Number('') === 0", 'Number.isFinite(0 / 0)'];
const nuH = L('const fee = (2.5).toFixed(2);', 'console.log(fee + 1, fee * 2, typeof fee);');
const nuDExprs = ['2 ** 53 + 1 === 2 ** 53', 'Number.isSafeInteger(2 ** 53)', '0.5 + 0.25 === 0.75', '0.1 * 3 === 0.3', 'NaN === NaN', 'Number.isInteger(5.0)'];

// ---- strings
const stB = L(
  "let status = 'pending';",
  'status.toUpperCase();',
  "const note = status.concat('!');",
  "status = status.replace('p', 'P');",
  'console.log(status, note);',
);
const stE = L(
  "const entry = 'page:7:draft';",
  "const first = entry.indexOf(':');",
  'console.log(entry.slice(first + 1), entry.slice(0, first), entry.at(-1));',
);
const stF = L("const path = 'a/b/a/c';", "console.log(path.replace('a', 'x'));", "console.log(path.replaceAll('a', 'x'));", "console.log(path.split('/').join('+'));");
const stG = L("const word = 'noon';", 'console.log(word[0], word[4], word.at(-1), word.slice(-2));');
const stHExprs = ["'Zoe'.startsWith('Z')", "'zoe'.includes('Z')", "'Zebra' < 'apple'", "'apple'.localeCompare('Zebra') > 0", "'7'.padStart(3, '0') === '007'", "'a,b,'.split(',').length === 2"];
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
  '  var alias = function () { return 1; };',
  '}',
  "console.log(setup().join(' '));",
);

const scE = L(
  'const level = 3;',
  'function show() {',
  '  console.log(level);',
  '  const level = 5;',
  '  return level;',
  '}',
  'show();',
);
const scF = L(
  'function loose() {',
  '  bonusPoints = 1;',
  '  return typeof bonusPoints;',
  '}',
  'function strict() {',
  "  'use strict';",
  '  try {',
  '    capLevel = 1;',
  '    return typeof capLevel;',
  '  } catch (e) {',
  '    return e.name;',
  '  }',
  '}',
  'console.log(loose(), strict());',
);

// ---- functions
const fnE = L(
  'console.log(perimeter(2));',
  'console.log(area(2));',
  'function perimeter(r) { return 6 * r; }',
  'var area = function (r) { return 3 * r * r; };',
);
const fnF = L(
  'function span(a, b = a + 1, c = a + b) {',
  "  return a + '/' + b + '/' + c;",
  '}',
  'console.log(span(1), span(1, undefined, 0), span(1, null));',
);
const fnG = L(
  'function describe(first) {',
  "  return arguments.length + ':' + first + ':' + arguments[2];",
  '}',
  "console.log(describe('a', 'b', 'c'), describe());",
);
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
const arE = L(
  'function outer() {',
  '  const inner = () => arguments.length;',
  '  return inner(9, 9, 9, 9);',
  '}',
  'console.log(outer(1, 2));',
);
const arF = L(
  'const a = (x, y = 2) => x + y;',
  'const b = (...rest) => rest.length;',
  'const c = (x, y) => x;',
  'console.log(a.length, b.length, c.length);',
);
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
        choices: ['Al 1', 'Jo 1', 'Al 2', 'Jo 2'],
        answerKey: { correct: 3 },
        difficulty: 2,
        hints: ['The spread gives `update` its own `name`, but the `tags` array is not copied.'],
        verify: { checks: [{ code: vcB, output: 'Jo 2' }] },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt:
          'A user starts from the shared defaults and changes their own settings. `defaults.panel.open` must stay `true`, but the program prints `false`. Click the line that makes `user.panel` the same object as `defaults.panel`.\n\n' +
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
      {
        key: 'e',
        type: 'predict_output',
        prompt: 'Predict the two numbers the last line prints, then run it.\n\n' + fence(vcE),
        difficulty: 4,
        hints: ['`push` works on the array both names share; the assignment `list = [\'x\']` only changes the parameter.'],
        verify: { output: '2 1' },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: 'What does the last line print: `rows[0].n`, then `rows.length`? Give the two numbers separated by a space.\n\n' + fence(vcF),
        answerKey: { accept: ['9 2'], match: 'exact' },
        difficulty: 4,
        hints: ['A copied array has its own list of positions, but the objects at those positions are shared.'],
        verify: { checks: [{ code: vcF, output: '9 2' }] },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: 'Given the setup below, which expressions are `true`? Select all that apply.\n\n' + fence(vcGSetup),
        choices: vcGExprs,
        answerKey: { correct: [0, 1, 3] },
        difficulty: 4,
        hints: ['A JSON round trip passes through text: ask what text can hold. `structuredClone` copies values directly.'],
        verify: { checks: [{ code: vcGSetup + `\nconsole.log([${vcGExprs.join(', ')}].join());`, output: 'true,true,false,true,false,false' }] },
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
      {
        key: 'e',
        type: 'predict_output',
        prompt: 'Predict the line this prints (five words), then run it.\n\n' + fence(tyE),
        difficulty: 4,
        hints: ['`config.mode` is a property that does not exist, and `0` is neither `undefined` nor `null`.'],
        verify: { output: 'number empty missing list bigint' },
      },
      {
        key: 'f',
        type: 'multi_select',
        prompt: 'The name `ghost` is not declared anywhere in the program. Which expressions run without throwing an error? Select all that apply.',
        choices: tyFExprs,
        answerKey: { correct: [0, 2] },
        difficulty: 4,
        hints: ['Reading an undeclared name is an error, except in one operator made for this case.'],
        verify: {
          checks: [
            {
              code: `const ok = [];\nconst tests = [${tyFExprs.map((e) => `() => ${e}`).join(', ')}];\nfor (const t of tests) {\n  try { t(); ok.push('ok'); } catch (e) { ok.push('throws'); }\n}\nconsole.log(ok.join());`,
              output: 'ok,throws,ok,throws,throws,throws',
            },
          ],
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
        prompt: 'How many of the five entries in `flags` are `true`? (`filter(Boolean)` keeps the `true` entries and `length` counts them.)\n\n' + fence(eqB),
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
          '`isBlank` must treat `undefined` as blank but not `0`, and `isZero("0")` and `isZero(false)` must both be false. Fill in the two operators (each `==` or `===`) so the program prints `true false false false`.\n\n' +
          fence(eqD),
        answerKey: { blanks: [['=='], ['===']] },
        difficulty: 4,
        hints: ['Under `==`, which values equal `null`, and which values equal `0`?'],
        verify: { output: 'true false false false' },
      },
      {
        key: 'e',
        type: 'predict_output',
        prompt: 'Predict the five results this prints on one line, then run it.\n\n' + fence(eqE),
        difficulty: 4,
        hints: ['Two strings compare as text; anything else compares as numbers. An array compared with a number first becomes text.'],
        verify: { output: 'false true true true false' },
      },
      {
        key: 'f',
        type: 'multi_select',
        prompt: 'Which of these comparisons come out `true`? Select all that apply.',
        choices: eqFExprs,
        answerKey: { correct: [0, 2, 5] },
        difficulty: 4,
        hints: ['Ask for each one: does it compare two separate objects, convert a value, or treat NaN specially?'],
        verify: { checks: [{ code: `console.log([${eqFExprs.join(', ')}].join());`, output: 'true,false,true,false,false,true' }] },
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
        hints: ['Decide separately which sums are exact in binary and which comparisons only look equal because of rounding.'],
        verify: { checks: [{ code: `console.log([${nuDExprs.join(', ')}].join());`, output: 'true,false,true,false,false,true' }] },
      },
      {
        key: 'e',
        type: 'predict_output',
        prompt: 'Predict what this prints (two lines), then run it.\n\n' + fence(nuE),
        difficulty: 4,
        hints: ['Work out `Number(text)` for each entry first and decide which results `Number.isFinite` lets through.'],
        verify: { output: '5 5\n0 NaN' },
      },
      {
        key: 'f',
        type: 'spot_error',
        prompt: 'Both calls should print `true`: the sums differ from the targets only by rounding. The second call prints `false`. Click the line responsible.\n\n' + fence(nuF),
        answerKey: { lines: [2] },
        difficulty: 4,
        hints: ['`Number.EPSILON` is the gap between 1 and the next number. How big is the rounding error near 2000?'],
        verify: { fix: { line: 2, text: '  return Math.abs(a - b) < 1e-9;' }, intended: 'true\ntrue' },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: 'Which of these number checks and conversions give `true`? Select all that apply.',
        choices: nuGExprs,
        answerKey: { correct: [2, 3, 4] },
        difficulty: 4,
        hints: ['`Number.isNaN` and `Number.isFinite` do not convert their argument; `Number(...)` and `parseInt` read text.'],
        verify: { checks: [{ code: `console.log([${nuGExprs.join(', ')}].join());`, output: 'false,false,true,true,true,false' }] },
      },
      {
        key: 'h',
        type: 'mcq',
        prompt: 'What does the last line print for the `fee` text?\n\n' + fence(nuH),
        choices: ['3.5 5 number', '2.501 5 string', '3.50 5 string', '2.501 NaN string'],
        answerKey: { correct: 1 },
        difficulty: 5,
        hints: ['`toFixed` returns text. Which operator joins text, and which one converts it to a number?'],
        verify: { checks: [{ code: nuH, output: '2.501 5 string' }] },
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
      {
        key: 'e',
        type: 'short_answer',
        prompt: 'What does the last line print: three values separated by spaces?\n\n' + fence(stE),
        answerKey: { accept: ['7:draft page t'], match: 'exact' },
        difficulty: 4,
        hints: ['`indexOf` gives the position of the first colon. `slice(a, b)` stops before `b`.'],
        verify: { checks: [{ code: stE, output: '7:draft page t' }] },
      },
      {
        key: 'f',
        type: 'predict_output',
        prompt: 'Predict the three lines this prints, then run it.\n\n' + fence(stF),
        difficulty: 4,
        hints: ['One of the two replacing calls changes every `a`; the other stops at the first.'],
        verify: { output: 'x/b/a/c\nx/b/x/c\na+b+a+c' },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: 'What does the last line print for these index and slice calls?\n\n' + fence(stG),
        choices: ['n undefined n on', 'n o n on', 'n undefined n no', 'n n n on'],
        answerKey: { correct: 0 },
        difficulty: 4,
        hints: ['The last position of a four-letter word is 3. `at` and `slice` accept negative numbers; `[ ]` does not need to.'],
        verify: { checks: [{ code: stG, output: 'n undefined n on' }] },
      },
      {
        key: 'h',
        type: 'multi_select',
        prompt: 'Which of these string expressions give `true`? Select all that apply.',
        choices: stHExprs,
        answerKey: { correct: [0, 2, 4] },
        difficulty: 5,
        hints: ['Work out the pieces `split` makes, including an empty last piece, and remember that `<` compares character codes.'],
        verify: { checks: [{ code: `console.log([${stHExprs.join(', ')}].join());`, output: 'true,false,true,false,true,false' }] },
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
      {
        key: 'e',
        type: 'mcq',
        prompt: 'What happens when `show()` runs?\n\n' + fence(scE),
        choices: [
          'It prints 3, because `console.log` runs before the `const level` line, so the outer `level` is used',
          'It throws a ReferenceError, because the inner `const level` covers the whole function and cannot be used before its line',
          'It prints undefined, because the inner `level` is hoisted like a `var`',
          'It prints 5, because declarations are moved to the top together with their values',
        ],
        answerKey: { correct: 1 },
        difficulty: 4,
        hints: ['Ask which `level` the first line of `show` refers to, and whether that one has been set up yet.'],
        verify: {
          checks: [
            { code: scE.replace('show();', 'try { show(); } catch (e) { console.log(e.name); }'), output: 'ReferenceError' },
            { code: scE.replace('const level = 5', 'var level = 5'), output: 'undefined' },
          ],
        },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: 'What does the last line print? Answer with the two words separated by a single space.\n\n' + fence(scF),
        answerKey: { accept: ['number ReferenceError'], match: 'text' },
        difficulty: 4,
        hints: ['Only one of the two functions opts in to strict mode. What does a plain assignment to an undeclared name do in each mode?'],
        verify: { checks: [{ code: scF, output: 'number ReferenceError' }] },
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
      {
        key: 'e',
        type: 'mcq',
        prompt: 'Read the program line by line. Which description of what happens is correct?\n\n' + fence(fnE),
        choices: [
          'It prints 12 and then 12',
          'It throws a ReferenceError on the first line, because `perimeter` is declared further down',
          'It prints 12, then throws a TypeError, because `area` is still `undefined` when it is called',
          'It prints undefined and then 12, because only the second function is hoisted',
        ],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: ['One function is a declaration and the other is a function expression stored in a `var`.'],
        verify: {
          checks: [
            { code: 'const out = [];\ntry {\n  out.push(perimeter(2));\n  out.push(area(2));\n} catch (e) {\n  out.push(e.name);\n}\nconsole.log(out.join());\nfunction perimeter(r) { return 6 * r; }\nvar area = function (r) { return 3 * r * r; };', output: '12,TypeError' },
            { code: fnE.replace('console.log(area(2));\n', '').replace('var area', 'console.log(typeof area);\nvar area'), output: '12\nundefined' },
          ],
        },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: 'What does the last line print? Write the three results separated by single spaces.\n\n' + fence(fnF),
        answerKey: { accept: ['1/2/3 1/2/0 1/null/1'], match: 'text' },
        difficulty: 4,
        hints: ['A default may use earlier parameters. `undefined` triggers it; `null` does not.'],
        verify: { checks: [{ code: fnF, output: '1/2/3 1/2/0 1/null/1' }] },
      },
      {
        key: 'g',
        type: 'short_answer',
        prompt: 'What does the last line print? Write the two results separated by a single space.\n\n' + fence(fnG),
        answerKey: { accept: ['3:a:c 0:undefined:undefined'], match: 'text' },
        difficulty: 4,
        hints: ['`arguments` holds what the caller passed, not what the function declares.'],
        verify: { checks: [{ code: fnG, output: '3:a:c 0:undefined:undefined' }] },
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
      {
        key: 'e',
        type: 'short_answer',
        prompt: 'What does the last line print? Answer with a single number.\n\n' + fence(arE),
        answerKey: { accept: ['2'], match: 'number' },
        difficulty: 4,
        hints: ['An arrow function has no `arguments` of its own. Whose `arguments` does `inner` see?'],
        verify: { checks: [{ code: arE, output: '2' }] },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: 'What does the last line print? Write the three numbers separated by single spaces.\n\n' + fence(arF),
        answerKey: { accept: ['1 0 2'], match: 'text' },
        difficulty: 4,
        hints: ['`length` counts the parameters before the first default or rest parameter.'],
        verify: { checks: [{ code: arF, output: '1 0 2' }] },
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
          'Each handler should describe the button it was created for, so `handlers[0]()` should return `clicked save`. Instead every handler describes a button that does not exist. Click the line whose declaration makes every handler share one `i`.\n\n```js\nconst buttons = ["save", "share", "delete"];\nconst handlers = [];\nfor (var i = 0; i < buttons.length; i++) {\n  handlers.push(() => `clicked ${buttons[i]}`);\n}\nconsole.log(handlers[0]());\n```',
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
      {
        key: 'e',
        type: 'multi_select',
        prompt:
          'Two tallies are made by two calls of `makeTally`. Which of these expressions are true after the code runs? Select all that apply.\n\n```js\nfunction makeTally() {\n  let total = 0;\n  return {\n    add(n) { total += n; },\n    read() { return total; },\n    reset() { total = 0; },\n  };\n}\nconst a = makeTally();\nconst b = makeTally();\na.add(5);\nb.add(2);\na.reset();\na.add(1);\n```',
        choices: ['a.read() === 1', 'b.read() === 2', 'a.read() === 6', 'b.read() === 0', 'a.read() === b.read()', 'a.read() + b.read() === 3'],
        answerKey: { correct: [0, 1, 5] },
        difficulty: 4,
        hints: ['`add`, `read` and `reset` of one tally close over the same `total`; the other tally has a different one.'],
        verify: {
          checks: [
            {
              code: "function makeTally() {\n  let total = 0;\n  return {\n    add(n) { total += n; },\n    read() { return total; },\n    reset() { total = 0; },\n  };\n}\nconst a = makeTally();\nconst b = makeTally();\na.add(5);\nb.add(2);\na.reset();\na.add(1);\nconsole.log([a.read() === 1, b.read() === 2, a.read() === 6, b.read() === 0, a.read() === b.read(), a.read() + b.read() === 3].join());",
              output: 'true,true,false,false,false,true',
            },
          ],
        },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt:
          '`load` has returned and no other variable refers to `rows` (`new Array(1000).fill(0)` makes a list of 1000 zeros). Which statement about `rows` is true?\n\n```js\nfunction load() {\n  const rows = new Array(1000).fill(0);\n  return { size: () => rows.length, grow: () => rows.push(0) };\n}\nconst api = load();\n```',
        choices: [
          'It is freed as soon as `load` returns, because the function has finished',
          'It is copied into `api.size`, so `api.grow()` would not change what `api.size()` reports',
          'It stays in memory for the rest of the program, whatever happens to `api`',
          'It stays in memory while `api.size` or `api.grow` can still be reached, because they use it',
        ],
        answerKey: { correct: 3 },
        difficulty: 5,
        hints: ['A closure keeps a live link to the variable it uses, not a copy of its value.'],
        verify: { checks: [{ code: "function load() {\n  const rows = new Array(1000).fill(0);\n  return { size: () => rows.length, grow: () => rows.push(0) };\n}\nconst api = load();\napi.grow();\nconsole.log(api.size());", output: '1001' }] },
      },
    ],
  },
];
