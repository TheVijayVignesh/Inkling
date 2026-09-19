// JavaScript Chapter 1 · Values and types (scope B rework, 2026-10-14). Each lesson teaches everything its checks use;
// every guess and code sample is run by build-stage1.mjs, and quoted output is verified. Facts follow MDN and
// javascript.info (links in `sources`, checked 2026-10-14) and were run on Node.
const L = (...lines) => lines.join('\n');
const guess = (prompt, code, choices, correct, output, reveal) => ({ kind: 'guess', prompt, code, choices, correct, reveal, verify: { checks: [{ code, output }] } });
const explain = (title, text, code, output) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(output !== undefined ? { verify: { output } } : {}) });
const watch = (text) => ({ kind: 'watch', text });
const gotcha = { kind: 'gotcha' };
const recap = (...points) => ({ kind: 'recap', points });
const mdn = (path, title) => ({ title: `MDN: ${title}`, url: `https://developer.mozilla.org/en-US/docs/${path}` });
const jsinfo = (path, title) => ({ title: `javascript.info: ${title}`, url: `https://javascript.info/${path}` });

export const sources = {
  'js-types': [mdn('Web/JavaScript/Reference/Operators/typeof', 'typeof'), mdn('Web/JavaScript/Guide/Data_structures', 'JavaScript data types and data structures'), jsinfo('types', 'Data types')],
  'js-equality': [mdn('Web/JavaScript/Guide/Equality_comparisons_and_sameness', 'Equality comparisons and sameness'), mdn('Web/JavaScript/Reference/Operators/Equality', 'Equality (==)'), jsinfo('comparison', 'Comparisons')],
  'js-numbers': [jsinfo('number', 'Numbers'), mdn('Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER', 'Number.MAX_SAFE_INTEGER'), mdn('Web/JavaScript/Reference/Global_Objects/Number/EPSILON', 'Number.EPSILON')],
  'js-strings': [jsinfo('string', 'Strings'), mdn('Web/JavaScript/Reference/Template_literals', 'Template literals'), mdn('Web/JavaScript/Reference/Global_Objects/String/replace', 'String.prototype.replace()')],
  'js-values-copy': [jsinfo('object-copy', 'Object references and copying'), mdn('Web/JavaScript/Reference/Operators/Spread_syntax', 'Spread syntax (...)'), mdn('Web/API/Window/structuredClone', 'structuredClone()')],
};

export default {
  'js-types': [
    guess('What does this print?', 'console.log(typeof null);', ['"null"', 'object', 'undefined'], 1, 'object', '`typeof null` is "object": a historical mistake in JavaScript that can never be fixed without breaking old code.'),
    explain(
      'Primitives and objects',
      'Every value in JavaScript is either a primitive or an object. The primitives are simple, single values: numbers, strings, booleans, `undefined`, `null`, and two rarer ones, BigInt (whole numbers of any size, written with an `n`, as in `10n`) and Symbol (a unique label, made with `Symbol(\'id\')`). Everything else is an object: arrays, plain `{ }` objects, functions, dates and more. `typeof value` gives the category of a value as a string. The example prints number string boolean undefined, then bigint symbol.',
      L("console.log(typeof 42, typeof 'hi', typeof true, typeof undefined);", "console.log(typeof 10n, typeof Symbol('id'));"),
      'number string boolean undefined\nbigint symbol',
    ),
    explain(
      'What typeof says about objects',
      '`typeof` only tells objects apart from functions. Arrays, plain objects and other built-in objects all give "object": that includes a `new Map()` (a collection, Chapter 3), a regular expression such as `/\\d+/` (a text pattern, Chapter 5) and `new Number(5)`, which wraps a number inside an object (`new` creates an object; you will rarely need it). Functions give "function", and so do classes, which are a special kind of function (Chapter 3). `NaN`, the value meaning "not a number", is still of type "number".',
      L('console.log(typeof [], typeof {}, typeof new Map());', 'console.log(typeof /\\d+/, typeof new Number(5));', 'console.log(typeof (() => 1), typeof class Cart {}, typeof NaN);'),
      'object object object\nobject object\nfunction function number',
    ),
    explain(
      'The null mistake',
      '`null` is a primitive meaning "deliberately empty", yet `typeof null` gives "object". This was a mistake in the first version of JavaScript, and fixing it would break existing websites, so it stays. The consequence: a test such as `typeof value === \'object\'` is also true for `null`. In the example, `looksLikeObject(null)` prints true, which is almost never what you want. Whenever `null` is possible, rule it out first with `value === null` or `value !== null`.',
      L('function looksLikeObject(value) {', "  return typeof value === 'object';", '}', 'console.log(looksLikeObject({}), looksLikeObject(null));'),
      'true true',
    ),
    explain(
      'Precise checks',
      'When the exact kind matters, use a check made for it. `Array.isArray(x)` is true only for arrays. `x === null` is true only for `null`. To accept any object except `null` and arrays, combine them: not `null`, of type "object", and not an array. A Date, a Map or a class instance also passes this test. In the example, `isRecord` gives true for `{ id: 1 }` and false for both an array and `null`. Read such a chain left to right: `&&` stops at the first false part, so for `null` the later checks never run.',
      L('function isRecord(v) {', "  return v !== null && typeof v === 'object' && !Array.isArray(v);", '}', 'console.log(isRecord({ id: 1 }), isRecord([1]), isRecord(null));'),
      'true false false',
    ),
    watch('Step through the loop: `value` takes each of the three values in turn and prints object, object, function. Then `typeof undefined` prints undefined, and `Array.isArray` confirms that the empty array is an array: true.'),
    gotcha,
    recap(
      'Primitives: number, string, boolean, undefined, null, bigint, symbol; everything else is an object.',
      '`typeof` gives "object" for arrays, null and most built-in objects; "function" for functions and classes.',
      'Use `Array.isArray(x)` and `x === null` when the difference matters.',
    ),
  ],
  'js-equality': [
    guess('What does this print?', L("console.log(1 == '1');", "console.log(1 === '1');"), ['true, then true', 'true, then false', 'false, then false'], 1, 'true\nfalse', '`==` converts the string to a number before comparing; `===` sees a number and a string and says false straight away.'),
    explain(
      'Strict equality',
      '`===` is true only when both sides have the same type and the same value; `!==` is its opposite. No conversion happens, so `0 === false` is false: a number and a boolean are never strictly equal. One value breaks the rule: `NaN` is not equal to anything, not even itself, so `NaN === NaN` is false; test for it with `Number.isNaN(x)`. Strict equality is predictable, which is why it is the one to use.',
      L("console.log(0 === false, '' === 0, 5 === 5);", 'console.log(NaN === NaN, Number.isNaN(NaN));'),
      'false false true\nfalse true',
    ),
    explain(
      'How == converts',
      'Loose equality `==` (and its opposite `!=`) first converts values of different types, then compares. The main rules: a boolean becomes a number (false is 0, true is 1); a string compared with a number becomes a number (\'\' is 0, \'0\' is 0); an object such as an array compared with a primitive becomes a primitive (`[]` becomes the empty string). So `\'\' == 0` is true, `\'0\' == false` is true (false becomes 0, then \'0\' becomes 0), and `[] == \'\'` is true.',
      L("console.log('' == 0, '0' == false, [] == '');", "console.log('1' == 1, 0 != '');"),
      'true true true\ntrue false',
    ),
    explain(
      'null and undefined are special',
      '`null` and `undefined` follow their own rule under `==`: they are equal to each other and to nothing else. So `null == undefined` is true, but `null == 0`, `undefined == 0` and `null == \'\'` are all false, even though 0 and \'\' look "empty". This makes `value == null` a handy test for "missing" that catches both null and undefined while letting 0 and \'\' through. It is the one common, deliberate use of `==`. `NaN == NaN` is false here too.',
      L('console.log(null == undefined, null == 0, undefined == 0);', "console.log(null == '', NaN == NaN);"),
      'true false false\nfalse false',
    ),
    explain(
      'Counting true results',
      'Code that tests several comparisons often keeps the results in an array and counts the true ones. `list.filter(Boolean)` keeps only the items that are truthy, and `.length` then counts them (Chapter 3 covers `filter` properly). In the example the array holds true, false and true, so 2 is printed. To answer such a question by hand, work out each comparison on its own with the rules above, then count the trues.',
      L("const results = [1 == '1', null == 0, '' == 0];", 'console.log(results);', 'console.log(results.filter(Boolean).length);'),
      '[ true, false, true ]\n2',
    ),
    watch('Step through the four comparisons and compare each `==` line with the `===` line below it: `0 == false` is true but `0 === false` is false, and `null == undefined` is true but `null === undefined` is false.'),
    gotcha,
    recap(
      '`===` and `!==` compare type and value with no conversion; `NaN` equals nothing.',
      '`==` converts: booleans and strings become numbers, arrays become strings.',
      '`null == undefined` is true, and neither is `==` anything else; `x == null` tests for both.',
      'Prefer `===`; when reading `==`, convert each side by the rules first.',
    ),
  ],
  'js-numbers': [
    guess('What does this print?', 'console.log(0.1 + 0.2 === 0.3);', ['true', 'false', 'An error'], 1, 'false', '0.1 and 0.2 have no exact binary form, so their sum is 0.30000000000000004, not 0.3.'),
    explain(
      'One kind of number',
      'JavaScript has one number type for whole numbers and fractions alike. Each number is stored in a fixed amount of memory, in binary floating point: roughly, a set of binary digits plus a position for the point, like scientific notation in base 2. Fractions that are sums of halves, quarters, eighths and so on fit exactly, so `0.5 + 0.25 === 0.75` is true. Most decimal fractions, such as 0.1, have no exact binary form and are stored as the nearest value that fits.',
      L('console.log(0.5 + 0.25 === 0.75);', 'console.log(0.1 + 0.2);', 'console.log(0.1 * 3, 1.1 * 3);'),
      'true\n0.30000000000000004\n0.30000000000000004 3.3000000000000003',
    ),
    explain(
      'Comparing computed fractions',
      'Because the small errors build up, `===` on computed fractions is unreliable: `0.1 + 0.2 === 0.3` is false. Compare with a tolerance instead: if the difference is tiny, treat the numbers as equal. `Math.abs(x)` gives the size of `x` without its sign, and `Number.EPSILON` is a very small number (about 2.2e-16). In code you may see a list added up with `payments.reduce((sum, p) => sum + p, 0)`, which adds every item (Chapter 2 explains how); the sum carries the same tiny errors.',
      L('const paid = [0.1, 0.2].reduce((sum, p) => sum + p, 0);', 'console.log(paid, paid === 0.3);', 'console.log(Math.abs(paid - 0.3) < Number.EPSILON);'),
      '0.30000000000000004 false\ntrue',
    ),
    explain(
      'Money in whole cents',
      'Whole numbers are stored exactly, so keep money in whole cents (or pence) and only divide at the end. Converting needs care: `19.99 * 100` is 1998.9999999999998, not 1999. `Math.round(x)` rounds to the nearest whole number, which fixes it: `Math.round(19.99 * 100)` is exactly 1999. After that, adding and multiplying whole cents is exact, and `(1999 * 3) / 100` prints 59.97.',
      L('console.log(19.99 * 100);', 'const cents = Math.round(19.99 * 100);', 'console.log(cents, cents === 1999);', 'console.log((cents * 3) / 100);'),
      '1998.9999999999998\n1999 true\n59.97',
    ),
    explain(
      'Safe integers',
      'Whole numbers are exact only up to a limit, `Number.MAX_SAFE_INTEGER`, which is `2 ** 53 - 1` (9007199254740991). Above it, numbers are spaced out, so some whole numbers can\'t be stored: `2 ** 53 + 1` is rounded to `2 ** 53`, and the two compare equal. `Number.isSafeInteger(x)` is true for whole numbers within the limit, so it gives false for `2 ** 53`. `Number.isInteger(x)` checks only for a whole number: `5.0` is the same value as 5, so it is true.',
      L('console.log(Number.MAX_SAFE_INTEGER);', 'console.log(2 ** 53 + 1 === 2 ** 53);', 'console.log(Number.isSafeInteger(2 ** 53), Number.isSafeInteger(2 ** 53 - 1));', 'console.log(Number.isInteger(5.0), Number.isInteger(4.5));'),
      '9007199254740991\ntrue\nfalse true\ntrue false',
    ),
    watch('Step through the snippet and watch `total`: it holds 0.30000000000000004, so the comparison prints false. Then 4 is an integer (true), `2 ** 53` is just past the safe limit (false), and `2 ** 53 - 1` is the largest safe integer (true).'),
    gotcha,
    recap(
      'Numbers are binary floating point: many decimal fractions are approximations.',
      'Compare computed fractions with a tolerance, not `===`.',
      'Keep money in whole cents; `Math.round` fixes the conversion.',
      'Whole numbers are exact up to `2 ** 53 - 1`; `Number.isSafeInteger` checks that.',
    ),
  ],
  'js-strings': [
    guess('What does this print?', L("const word = 'ink';", 'word.toUpperCase();', 'console.log(word);'), ['INK', 'ink', 'An error'], 1, 'ink', 'Strings never change. `toUpperCase()` returned a new string, which this code threw away.'),
    explain(
      'Strings never change',
      'A string can\'t be changed once it exists: it is immutable. Every string method, such as `toUpperCase()`, gives back a new string and leaves the original as it was. A call on its own line, like `word.toUpperCase();`, makes the new string and throws it away. To keep the result, store it in a variable, or assign it back to the same `let` variable: `word = word.toUpperCase()` makes `word` point at the new string. In the example, `word` stays ink and `loud` holds INK.',
      L("let word = 'ink';", 'word.toUpperCase();', 'const loud = word.toUpperCase();', 'console.log(word, loud);'),
      'ink INK',
    ),
    explain(
      'Common string methods',
      '`length` (a property, no parentheses) counts UTF-16 code units, the 16-bit pieces JavaScript stores text in: letters and spaces count 1 each, but an emoji counts 2, so `\'😀\'.length` is 2. `trim()` removes spaces and line breaks from both ends. `concat(\'!\')` joins text on the end, like `+`. `replace(a, b)` replaces only the first place where `a` appears; `replaceAll` replaces every one. Each returns a new string. In the example, `\'  note  \'` has length 8 and its trimmed copy 4, and replacing a in a-b-a gives x-b-a: only the first a changes.',
      L("const padded = '  note  ';", 'console.log(padded.length, padded.trim().length);', "console.log('pen'.concat('!'), 'a-b-a'.replace('a', 'x'));", "console.log('a-b-a'.replaceAll('a', 'x'));", "console.log('😀'.length);"),
      '8 4\npen! x-b-a\nx-b-x\n2',
    ),
    explain(
      'Template literals',
      'A template literal is a string written between backticks `` ` `` instead of quotes. Inside it, `${expression}` is a placeholder: JavaScript works out the expression and puts its value into the text. So `` `${item}: ${price * 3} EUR` `` gives pen: 6 EUR. Only backticks do this. In a string in single or double quotes, `${...}` is ordinary text and is printed exactly as written, dollar sign and braces included, as the last line shows.',
      L("const item = 'pen';", 'const price = 2;', 'console.log(`${item}: ${price * 3} EUR`);', "console.log('${item} costs ${price}');"),
      'pen: 6 EUR\n${item} costs ${price}',
    ),
    explain(
      'Line breaks and spaces are kept',
      'A template literal can run over several lines, and everything between the backticks is kept exactly: the line break, and every space of indentation on the next line. A line break counts as one character. In the example, the text is Hi: (3 characters), a line break (1), two spaces of indentation (2) and Bo (2), so its length is 8. This catches people out when they indent template text to line it up with the code around it.',
      L('const note = `Hi:', '  ${\'Bo\'}`;', 'console.log(note);', 'console.log(note.length);'),
      'Hi:\n  Bo\n8',
    ),
    watch('Step through the snippet: `greeting` is built from `name` and is Hello, Mira!. `trimmed` is a new string, so `padded` keeps its spaces: the lengths print as 8 and 4.'),
    gotcha,
    recap(
      'Strings are immutable: methods return new strings, so store the result.',
      '`replace` changes only the first match; `replaceAll` changes every one.',
      'Backtick strings fill in `${...}`; quoted strings print it as text.',
      'Line breaks and indentation inside backticks are part of the string.',
    ),
  ],
  'js-values-copy': [
    explain(
      'Copies and shared objects',
      'Assigning a primitive, such as a number or a string, copies the value: change one variable and the other is unaffected. Objects behave differently. An object (and an array, which is a kind of object) lives in one place in memory, and a variable holds a reference to it: a pointer to where the object is. Copying the variable copies the pointer, not the object. This lesson shows what that means, and how to make a real copy when you need one.',
      L('let a = 1;', 'let b = a;', 'b = 2;', 'console.log(a, b);'),
      '1 2',
    ),
    guess('What does this print?', L('const a = { n: 1 };', 'const b = a;', 'b.n = 2;', 'console.log(a.n);'), ['1', '2', 'undefined'], 1, '2', '`b = a` copies the reference, not the object: both names point at the same object.'),
    explain(
      'Two names, one object',
      'After `const alias = team;`, both names refer to the same object, so a change made through one name is visible through the other: `alias.size = 4` changes the object that `team` points at too. `const` doesn\'t prevent this: it only stops the variable from being pointed at a different object, while the object\'s contents can still change. `===` on objects asks "is this the same object?", so `team === alias` is true. Two separate objects with the same contents are not `===`.',
      L('const team = { size: 3 };', 'const alias = team;', 'alias.size = 4;', 'console.log(team.size, team === alias);', 'console.log({ n: 1 } === { n: 1 });'),
      '4 true\nfalse',
    ),
    explain(
      'Spread makes a shallow copy',
      'Spread syntax, `{ ...source }`, builds a new object and copies each property of `source` into it. `Object.assign({}, source)` does the same. The copy is shallow: its own properties are new, but a property that holds an object still holds the same object, so nested objects and arrays are shared. In the example, changing `draft.owner` leaves `cart.owner` alone, but `push` changes the one shared `items` array, so `cart.items` has 2 items.',
      L("const cart = { owner: 'ana', items: ['pen'] };", 'const draft = { ...cart };', "draft.owner = 'bo';", "draft.items.push('ink');", 'console.log(cart.owner, cart.items.length);', 'console.log(Object.assign({}, cart).items === cart.items);'),
      'ana 2\ntrue',
    ),
    explain(
      'Deep copies',
      'A deep copy copies nested objects too. `structuredClone(obj)` makes one in a single call. `JSON.parse(JSON.stringify(obj))` also does, by turning the object into text and back (Chapter 5); it only works for data that JSON can hold, such as text, numbers, arrays and plain objects. Or copy the nested part yourself: in `{ ...user, address: { ...user.address } }` the later `address` replaces the copied one with a fresh copy. In the example, all three leave `user.address.city` as Oslo.',
      L("const user = { id: 7, address: { city: 'Oslo' } };", 'const copies = [structuredClone(user), JSON.parse(JSON.stringify(user)), { ...user, address: { ...user.address } }];', "for (const c of copies) c.address.city = 'Rome';", 'console.log(user.address.city);'),
      'Oslo',
    ),
    watch('Step through the snippet and watch `source` and `copy`: `copy.score` changes alone, so `source.score` stays 10 and `copy.score` is 12. But `nested` is shared, so `source.nested.active` changes to false too.'),
    gotcha,
    recap(
      'Assigning an object copies a reference: both names share one object.',
      'Spread `{ ...obj }` and `Object.assign({}, obj)` copy one level; nested objects stay shared.',
      '`structuredClone`, a JSON round trip, or copying the nested parts yourself makes a deep copy.',
    ),
  ],
};
