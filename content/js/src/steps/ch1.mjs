// JavaScript Chapter 1 · Values and types (scope B rework, 2026-10-14). Each lesson teaches everything its checks use;
// every guess and code sample is run by build-stage1.mjs, and quoted output is verified. Facts follow MDN and
// javascript.info (links in `sources`, checked 2026-10-14) and were run on Node.
const L = (...lines) => lines.join('\n');
const guess = (prompt, code, choices, correct, output, reveal) => ({ kind: 'guess', prompt, code, choices, correct, reveal, verify: { checks: [{ code, output }] } });
const explain = (title, text, code, output) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(output !== undefined ? { verify: { output } } : {}) });
const watch = (text) => ({ kind: 'watch', text });
const gotchaText = (text) => ({ kind: 'gotcha', text });
const recap = (...points) => ({ kind: 'recap', points });
const mdn = (path, title) => ({ title: `MDN: ${title}`, url: `https://developer.mozilla.org/en-US/docs/${path}` });
const jsinfo = (path, title) => ({ title: `javascript.info: ${title}`, url: `https://javascript.info/${path}` });

export const sources = {
  'js-types': [mdn('Web/JavaScript/Reference/Operators/typeof', 'typeof'), mdn('Web/JavaScript/Guide/Data_structures', 'JavaScript data types and data structures'), mdn('Web/JavaScript/Reference/Global_Objects/undefined', 'undefined'), jsinfo('types', 'Data types')],
  'js-equality': [mdn('Web/JavaScript/Guide/Equality_comparisons_and_sameness', 'Equality comparisons and sameness'), mdn('Web/JavaScript/Reference/Operators/Equality', 'Equality (==)'), jsinfo('comparison', 'Comparisons'), mdn('Web/JavaScript/Reference/Global_Objects/Object/is', 'Object.is()')],
  'js-numbers': [jsinfo('number', 'Numbers'), mdn('Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER', 'Number.MAX_SAFE_INTEGER'), mdn('Web/JavaScript/Reference/Global_Objects/Number/EPSILON', 'Number.EPSILON'), mdn('Web/JavaScript/Reference/Global_Objects/parseInt', 'parseInt()')],
  'js-strings': [jsinfo('string', 'Strings'), mdn('Web/JavaScript/Reference/Template_literals', 'Template literals'), mdn('Web/JavaScript/Reference/Global_Objects/String/replace', 'String.prototype.replace()'), mdn('Web/JavaScript/Reference/Global_Objects/String/localeCompare', 'String.prototype.localeCompare()')],
  'js-values-copy': [jsinfo('object-copy', 'Object references and copying'), mdn('Web/JavaScript/Reference/Operators/Spread_syntax', 'Spread syntax (...)'), mdn('Web/API/Window/structuredClone', 'structuredClone()'), mdn('Web/API/Web_Workers_API/Structured_clone_algorithm', 'The structured clone algorithm')],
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
      'Among objects, `typeof` separates only functions from everything else. Arrays, plain objects and other built-in objects all give "object": that includes a `new Map()` (a collection, Chapter 3), a regular expression such as `/\\d+/` (a text pattern, Chapter 5) and `new Number(5)`, which wraps a number inside an object (`new` creates an object). Functions give "function", including an arrow function such as `() => 1` (a short way to write a function, Chapter 2), and so do classes (Chapter 3). `NaN`, the value meaning "not a number", is still of type "number".',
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
      'Two kinds of nothing',
      'JavaScript has two "no value" values. `undefined` is what the language gives you when something was never set: a variable declared without a value, a property that does not exist, an argument that was not passed, a function that ends without `return`. `null` is what you write yourself for "empty on purpose". `typeof` on a name that was never declared does not throw: it gives "undefined", so `typeof ghost === \'undefined\'` is a safe test. Only the bare name is exempt: reading `ghost`, `typeof ghost.name` or `Array.isArray(ghost)` is a ReferenceError. Test with `value === undefined` or `value === null`; the next lesson shows `value == null` for both.',
      L('let unset;', 'const box = { size: 2 };', 'function nothing() {}', 'console.log(unset, box.colour, nothing());', 'console.log(typeof ghost);', 'console.log(box.colour === undefined, box.size === null);'),
      'undefined undefined undefined\nundefined\ntrue false',
    ),
    explain(
      'Precise checks',
      'When the exact kind matters, use a check made for it. `Array.isArray(x)` is true only for arrays. `x === null` is true only for `null`. To accept any object except `null` and arrays, combine them: not `null`, of type "object", and not an array. A Date, a Map or a class instance also passes this test. A body of one statement may drop its braces, as in `if (v === null) return 0;`. In the example, `isRecord` gives true for `{ id: 1 }` and false for both an array and `null`. Read such a chain left to right: `&&` stops at the first false part, so for `null` the later checks never run.',
      L('function isRecord(v) {', "  return v !== null && typeof v === 'object' && !Array.isArray(v);", '}', 'console.log(isRecord({ id: 1 }), isRecord([1]), isRecord(null));'),
      'true false false',
    ),
    watch('Step through the loop: `value` takes each of the three values in turn and prints object, object, function. Then `typeof undefined` prints undefined, and `Array.isArray` confirms that the empty array is an array: true.'),
    gotchaText('`typeof null` returns `"object"` for historical reasons, and `typeof` cannot tell an array from an ordinary object. A missing property or argument is `undefined`, never `null`: `null` appears only where some code put it.'),
    recap(
      'Primitives: number, string, boolean, undefined, null, bigint, symbol; everything else is an object.',
      '`typeof` gives "object" for arrays, null and most built-in objects; "function" for functions and classes.',
      '`undefined` means never set; `null` means emptied on purpose; `typeof` on an undeclared name is "undefined", not an error.',
      'Use `Array.isArray(x)` and `x === null` when the difference matters.',
    ),
  ],
  'js-equality': [
    guess('What does this print?', L("console.log(1 == '1');", "console.log(1 === '1');"), ['true, then true', 'true, then false', 'false, then false'], 1, 'true\nfalse', '`==` converts the string to a number before comparing; `===` sees a number and a string and says false straight away.'),
    explain(
      'Strict equality',
      '`===` is true only when both sides have the same type and the same value; `!==` is its opposite. No conversion happens, so `0 === false` is false (a number and a boolean) and so is `null === undefined` (two different values). One value breaks the rule: `NaN` is not equal to anything, not even itself, so `NaN === NaN` is false; test for it with `Number.isNaN(x)`. Strict equality is predictable, which is why it is the one to use.',
      L("console.log(0 === false, '' === 0, 5 === 5);", 'console.log(null === undefined, NaN === NaN, Number.isNaN(NaN));'),
      'false false true\nfalse false true',
    ),
    explain(
      'How == converts',
      'Loose equality `==` (and its opposite `!=`) first converts values of different types, then compares. The main rules: a boolean becomes a number (false is 0, true is 1); a string compared with a number becomes a number (\'\' is 0, \'0\' is 0); an array compared with a primitive becomes text, its items joined by commas (`[]` is the empty string, `[1, 2]` is \'1,2\'). So `\'\' == 0` is true, `\'0\' == false` is true (false becomes 0, then \'0\' becomes 0), `[] == \'\'` is true and `[1, 2] == \'1,2\'` is true.',
      L("console.log('' == 0, '0' == false, [] == '');", "console.log('1' == 1, 0 != '', [1, 2] == '1,2');"),
      'true true true\ntrue false true',
    ),
    explain(
      'null and undefined are special',
      '`null` and `undefined` follow their own rule under `==`: they are equal to each other and to nothing else. So `null == undefined` is true, but `null == 0`, `undefined == 0` and `null == \'\'` are all false, even though 0 and \'\' look "empty". This makes `value == null` a handy test for "missing" that catches both null and undefined while letting 0 and \'\' through. It is the one common, deliberate use of `==`. `NaN == NaN` is false here too.',
      L('console.log(null == undefined, null == 0, undefined == 0);', "console.log(null == '', NaN == NaN);"),
      'true false false\nfalse false',
    ),
    explain(
      'Comparing with < and >',
      'The operators `<`, `>`, `<=` and `>=` have their own rule, which is not the `==` rule. If both sides are strings, they are compared character by character as text, so `\'10\' < \'9\'` is true: \'1\' comes before \'9\'. Otherwise both sides become numbers, so `\'10\' < 9` is false. `null` becomes 0, so `null >= 0` is true although `null == 0` is false. `undefined` becomes NaN, and every comparison with NaN is false. For sorting names and other human text, use `localeCompare` (the strings lesson).',
      L("console.log('10' < '9', '10' < 9);", 'console.log(null >= 0, null == 0);', "console.log(undefined >= 0, 'b' > 'a');"),
      'true false\ntrue false\nfalse true',
    ),
    explain(
      'Objects equal only themselves',
      'Two different objects are never equal, under `===` or `==`, even with the same contents: `[1, 2] === [1, 2]` is false. (In Python `[1, 2] == [1, 2]` is True; JavaScript has no built-in deep comparison.) `Object.is(a, b)` is like `===` except that `Object.is(NaN, NaN)` is true. An array\'s `includes(x)` says whether `x` is in it; `indexOf(x)` gives its position or -1. `includes` treats NaN like `Object.is` does, so `[NaN].includes(NaN)` is true, while `indexOf` uses `===` and gives -1.',
      L('console.log([1, 2] === [1, 2], [1, 2] == [1, 2]);', 'const a = [1, 2];', 'const b = a;', 'console.log(a === b);', 'console.log(Object.is(NaN, NaN), NaN === NaN);', 'console.log([NaN].includes(NaN), [NaN].indexOf(NaN));'),
      'false false\ntrue\ntrue false\ntrue -1',
    ),
    watch('Step through the four comparisons and compare each `==` line with the `===` line below it: `0 == false` is true but `0 === false` is false, and `null == undefined` is true but `null === undefined` is false.'),
    gotchaText('`==` is not simply "convert both sides to numbers": two strings are compared as they are, two objects by identity, and `null` and `undefined` follow their own rule. `<` and `>` follow a third rule: text against text, otherwise numbers. When in doubt, use `===`.'),
    recap(
      '`===` and `!==` compare type and value with no conversion; `NaN` equals nothing; two objects are equal only if they are the same object.',
      '`==` converts: booleans and strings become numbers, arrays become text; `null == undefined` is true and neither equals anything else, so `x == null` tests for both.',
      '`<` and `>` compare two strings as text and anything else as numbers: `\'10\' < \'9\'` is true, `null >= 0` is true.',
      'Prefer `===`; `Object.is` and `includes` treat NaN as equal to itself.',
    ),
  ],
  'js-numbers': [
    guess('What does this print?', 'console.log(0.1 + 0.2 === 0.3);', ['true', 'false', 'An error'], 1, 'false', '0.1 and 0.2 have no exact binary form, so their sum is 0.30000000000000004, not 0.3.'),
    explain(
      'One kind of number',
      'JavaScript has one number type for whole numbers and fractions alike: a 64-bit binary floating-point value, like Python\'s `float` and Java\'s `double`, with no separate integer type. Fractions that are sums of halves, quarters, eighths and so on fit exactly, so `0.5 + 0.25 === 0.75` is true. Most decimal fractions, such as 0.1, have no exact binary form and are stored as the nearest value that fits. So `0.1 + 0.2` prints 0.30000000000000004 (JavaScript prints enough digits to tell the stored value apart), `0.1 * 3` prints 0.30000000000000004 as well, and `1.1 * 3` prints 3.3000000000000003.',
      L('console.log(0.5 + 0.25 === 0.75);', 'console.log(0.1 + 0.2);', 'console.log(0.1 * 3, 1.1 * 3);'),
      'true\n0.30000000000000004\n0.30000000000000004 3.3000000000000003',
    ),
    explain(
      'Comparing computed fractions',
      'Because small errors build up, `===` on computed fractions is unreliable: `0.1 + 0.2 === 0.3` is false. Compare with a tolerance instead: if the difference is tiny, treat the numbers as equal. `Math.abs(x)` gives `x` without its sign. `Number.EPSILON` (about 2.2e-16) is the gap between 1 and the next number, so it only suits values near 1; for larger numbers pick a tolerance that fits, such as `1e-9`. The example adds a list with `reduce`, which starts from 0 and keeps a running total: `(sum, p) => sum + p` is a short function (Chapter 2) that adds each item to it.',
      L('const paid = [0.1, 0.2].reduce((sum, p) => sum + p, 0);', 'console.log(paid, paid === 0.3);', 'console.log(Math.abs(paid - 0.3) < Number.EPSILON);'),
      '0.30000000000000004 false\ntrue',
    ),
    explain(
      'Money in whole cents',
      'Whole numbers are stored exactly, so keep money in whole cents (or pence) and only divide at the end. Converting needs care: `19.99 * 100` is 1998.9999999999998, not 1999. `Math.round(x)` rounds to the nearest whole number, which fixes it: `Math.round(19.99 * 100)` is exactly 1999. After that, adding and multiplying whole cents is exact. Here `(cents * 3) / 100` is 59.97. To show a price, `x.toFixed(2)` gives a string with two decimals; it is text, not a number, so use it only for display.',
      L('console.log(19.99 * 100);', 'const cents = Math.round(19.99 * 100);', 'console.log(cents, cents === 1999);', 'const label = ((cents * 3) / 100).toFixed(2);', 'console.log(label, typeof label);'),
      '1998.9999999999998\n1999 true\n59.97 string',
    ),
    explain(
      'Safe integers',
      'Whole numbers are exact only up to `Number.MAX_SAFE_INTEGER`, which is `2 ** 53 - 1` (9007199254740991). Above it, numbers are spaced out, so `2 ** 53 + 1` is rounded to `2 ** 53` and the two compare equal. `Number.isSafeInteger(x)` is true for whole numbers within the limit; `Number.isInteger(x)` checks only for a whole number, so `5.0` (the same value as 5) gives true. For bigger whole numbers use BigInt (`9007199254740993n`), but it does not mix with ordinary numbers: `1n + 1` throws a TypeError.',
      L('console.log(Number.MAX_SAFE_INTEGER);', 'console.log(2 ** 53 + 1 === 2 ** 53);', 'console.log(Number.isSafeInteger(2 ** 53), Number.isSafeInteger(2 ** 53 - 1));', 'console.log(Number.isInteger(5.0), Number.isInteger(4.5));', 'console.log(9007199254740993n);'),
      '9007199254740991\ntrue\nfalse true\ntrue false\n9007199254740993n',
    ),
    explain(
      'Numbers from text',
      'Text that looks like a number is still text. `Number(text)` converts the whole string: `Number(\'42\')` is 42, `Number(\'\')` is 0 and `Number(\'12px\')` is NaN. `parseInt(text, 10)` reads digits from the start and stops at the first other character: `parseInt(\'12px\', 10)` is 12 (always pass 10, the base); with no digit to read, as in `parseInt(\'px\', 10)` or `parseInt(\'\', 10)`, it gives NaN, unlike `Number(\'\')`, which is 0. `String(x)` goes the other way and works on any value: `String(null)` is \'null\'. Operators differ too: `+` joins text, but `-` and `*` convert it, so `\'3\' + \'4\'` is \'34\' while `\'3\' * \'4\'` is 12.',
      L("console.log(Number('42'), Number(''), Number('12px'));", "console.log(parseInt('12px', 10), parseInt('px', 10), parseInt('', 10));", 'console.log(String(42), String(null), String(undefined));', "console.log('3' + '4', '3' * '4');"),
      '42 0 NaN\n12 NaN NaN\n42 null undefined\n34 12',
    ),
    explain(
      'NaN and Infinity',
      'Arithmetic never throws. `1 / 0` is `Infinity` (Python raises ZeroDivisionError), while `0 / 0` and a failed `Number(\'x\')` give `NaN`, and any arithmetic with NaN stays NaN. `Number.isNaN(x)` is true only for NaN itself, so `Number.isNaN(\'abc\')` and `Number.isNaN(null)` are false. `Number.isFinite(x)` is true only for a real number that is not NaN or Infinity, and false for anything that is not a number, even `\'5\'`. The older global `isNaN` and `isFinite` convert first (`isNaN(\'abc\')` is true), so prefer the `Number.` versions. To check text from outside, convert it, then test the result with `Number.isFinite`.',
      L('console.log(1 / 0, -1 / 0, 0 / 0, 10 % 0);', "console.log(Number.isNaN(0 / 0), Number.isNaN('abc'), Number.isNaN(null), isNaN('abc'));", "console.log(Number.isFinite(1 / 0), Number.isFinite('5'), Number.isFinite(5));"),
      'Infinity -Infinity NaN NaN\ntrue false false true\nfalse false true',
    ),
    watch('Step through the snippet and watch `total`: it holds 0.30000000000000004, so the comparison prints false. Then 4 is an integer (true), `2 ** 53` is just past the safe limit (false), and `2 ** 53 - 1` is the largest safe integer (true).'),
    gotchaText('`0.1 + 0.2 === 0.3` is false, so compare computed fractions with a tolerance that suits the size of your numbers. A number read from text may be NaN or Infinity, and NaN spreads through later arithmetic: test it with `Number.isFinite` before you use it.'),
    recap(
      'Numbers are 64-bit binary floating point (Python `float`, Java `double`): many decimal fractions are approximations, so compare with a tolerance sized to the numbers, not `===`.',
      'Keep money in whole cents; `Math.round` fixes the conversion and `toFixed` gives display text.',
      'Whole numbers are exact up to `2 ** 53 - 1`; BigInt goes beyond but does not mix with numbers.',
      '`Number(text)` and `parseInt(text, 10)` read text; division by zero gives Infinity and a failed conversion NaN, so check with `Number.isFinite`.',
    ),
  ],
  'js-strings': [
    guess('What does this print?', L("const word = 'ink';", 'word.toUpperCase();', 'console.log(word);'), ['INK', 'ink', 'An error'], 1, 'ink', 'Strings never change. `toUpperCase()` returned a new string, which this code threw away.'),
    explain(
      'Strings never change',
      'A string cannot be changed once it exists: it is immutable, as in Python and Java. Every string method, such as `toUpperCase()`, gives back a new string and leaves the original as it was, so a call on its own line, like `word.toUpperCase();`, makes a new string and throws it away. Keep the result in a variable, or assign it back to a `let` variable: `word = word.toUpperCase()`. Even `word[0] = \'X\'` changes nothing: it is silently ignored (in strict mode, Chapter 2, it throws a TypeError). In the example, `word` stays ink and `loud` holds INK.',
      L("let word = 'ink';", 'word.toUpperCase();', "word[0] = 'X';", 'const loud = word.toUpperCase();', 'console.log(word, loud);'),
      'ink INK',
    ),
    explain(
      'Common string methods',
      '`length` (a property, no parentheses) counts UTF-16 code units, the 16-bit pieces JavaScript stores text in: letters, spaces and most symbols count 1 each, but a character above U+FFFF, such as the emoji in `\'😀\'.length`, counts 2. `trim()` removes spaces and line breaks from both ends. `concat(\'!\')` joins text on the end, like `+`. `replace(a, b)` replaces only the first place where `a` appears (Python and Java replace all); `replaceAll` replaces every one. Each returns a new string. In the example, `\'  note  \'` has length 8 and its trimmed copy 4, and replacing a in a-b-a gives x-b-a.',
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
    explain(
      'Finding and cutting',
      'Positions count from 0. `s[0]` is the first character (a string of length 1; there is no separate character type) and `s.at(-1)` is the last: a negative number counts from the end, whereas `s[-1]` is `undefined`. `s.indexOf(\'=\')` gives the position of the first match, or -1 when there is none. `s.includes(\'x\')` and `s.startsWith(\'ab\')` give true or false. `s.slice(start, end)` returns the piece from `start` up to, but not including, `end`; with one argument it runs to the end, and a negative number counts from the end. Together these read most small text formats.',
      L("const pair = 'limit=25';", "const cut = pair.indexOf('=');", 'console.log(cut, pair.slice(0, cut), pair.slice(cut + 1));', 'console.log(pair[0], pair.at(-1), pair[-1], pair.indexOf(\'?\'));', "console.log(pair.includes('it'), pair.startsWith('lim'), pair.slice(-2));"),
      '5 limit 25\nl 5 undefined -1\ntrue true 25',
    ),
    explain(
      'Splitting, case and order',
      '`s.split(\',\')` cuts a string into an array at every separator (`\'a,b,\'.split(\',\')` has three pieces, the last empty), and `list.join(\'-\')` glues an array back together. `toLowerCase()` changes case, `repeat(n)` repeats, and `padStart(3, \'0\')` pads on the left to a length. To sort human text use `a.localeCompare(b)`: it returns a negative number, 0 or a positive number by the language\'s alphabet (the order depends on the locale), while `<` compares raw character codes, so `\'Zebra\' < \'apple\'` is true. A `for...of` loop walks a string by whole characters, so an emoji counts once there.',
      L("const parts = 'Ann,Bo,'.split(',');", "console.log(parts.length, parts.join('-'));", "console.log('ABC'.toLowerCase(), '7'.padStart(3, '0'), 'ha'.repeat(2));", "console.log('Zebra' < 'apple', 'apple'.localeCompare('Zebra') < 0);", 'let count = 0;', "for (const ch of '😀x') count++;", "console.log(count, '😀x'.length);"),
      '3 Ann-Bo-\nabc 007 haha\ntrue true\n2 3',
    ),
    watch('Step through the snippet: `greeting` is built from `name` and is Hello, Mira!. `trimmed` is a new string, so `padded` keeps its spaces: the lengths print as 8 and 4.'),
    gotchaText('`\'a-b-a\'.replace(\'a\', \'x\')` changes only the first match, unlike Python and Java: use `replaceAll`. And `length` counts UTF-16 units, not characters: an emoji counts 2, and an accented letter may be a letter plus a separate accent mark, which `normalize()` merges before you compare typed text.'),
    recap(
      'Strings are immutable: methods return new strings, so store the result; `replace` changes the first match, `replaceAll` every one.',
      '`length` counts UTF-16 units; `s[i]`, `at(-1)`, `indexOf`, `includes`, `startsWith` and `slice(start, end)` find and cut.',
      '`split` and `join` turn text into an array and back; `localeCompare` orders human text, `<` compares character codes.',
      'Backtick strings fill in `${...}`; line breaks and indentation inside backticks are part of the string.',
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
      'Passing objects to functions',
      'A function call works like an assignment: the parameter starts out holding the same reference as the variable you passed (Java passes object references by value; Python passes by assignment). So changing a property through the parameter changes the caller\'s object. Assigning a new object to the parameter only points the parameter somewhere else: the caller\'s variable still holds the original. In the example, `rename` changes the name of the object `ann` points at, then replaces its own `person` with a new object and returns that one\'s name.',
      L('function rename(person) {', "  person.name = 'Bo';", "  person = { name: 'Cy' };", '  return person.name;', '}', "const ann = { name: 'Ann' };", 'console.log(rename(ann), ann.name);'),
      'Cy Bo',
    ),
    explain(
      'Spread makes a shallow copy',
      'Spread syntax builds a new object or array and copies each property or item into it: `{ ...source }` for an object, `[...list]` for an array (`Object.assign({}, source)` and `list.slice()` do the same). The copy is shallow: its own properties are new, but a value that is itself an object is still the same object, so nested objects and arrays are shared. Changing `draft.owner` leaves `cart.owner` alone, but `push` changes the one shared `items` array. A copied array is a new array, yet its first item is still the same object as the original\'s.',
      L("const cart = { owner: 'ana', items: ['pen'] };", 'const draft = { ...cart };', "draft.owner = 'bo';", "draft.items.push('ink');", 'console.log(cart.owner, cart.items.length);', 'console.log(Object.assign({}, cart).items === cart.items);', 'const rows = [{ n: 1 }];', 'const rowsCopy = [...rows];', 'console.log(rowsCopy !== rows, rowsCopy[0] === rows[0]);'),
      'ana 2\ntrue\ntrue true',
    ),
    explain(
      'Deep copies',
      'A deep copy copies nested objects too. `structuredClone(obj)` makes one in a single call. `JSON.parse(JSON.stringify(obj))` also does, by turning the object into text and back (Chapter 5); it only works for data that JSON can hold, such as text, numbers, arrays and plain objects. Or copy the nested part yourself: in `{ ...user, address: { ...user.address } }` the later `address` replaces the copied one with a fresh copy. In the example, all three leave `user.address.city` as Oslo.',
      L("const user = { id: 7, address: { city: 'Oslo' } };", 'const copies = [structuredClone(user), JSON.parse(JSON.stringify(user)), { ...user, address: { ...user.address } }];', "for (const c of copies) c.address.city = 'Rome';", 'console.log(user.address.city);'),
      'Oslo',
    ),
    explain(
      'What each deep copy loses',
      'The JSON route changes values that JSON cannot hold: a Date becomes text, a property set to `undefined` or a function is dropped, and NaN becomes `null`. `structuredClone` keeps a Date, a Map and NaN as they are, but it throws an error when the object holds a function. In the example, `viaJson.when` is text (a string) while `viaClone.when` is still a Date (an object), and NaN survives only in the clone. Pick the route by what your data contains.',
      L('const data = { when: new Date(0), score: NaN };', 'const viaJson = JSON.parse(JSON.stringify(data));', 'const viaClone = structuredClone(data);', 'console.log(typeof viaJson.when, typeof viaClone.when);', 'console.log(viaJson.score, viaClone.score);'),
      'string object\nnull NaN',
    ),
    watch('Step through the snippet and watch `source` and `copy`: `copy.score` changes alone, so `source.score` stays 10 and `copy.score` is 12. But `nested` is shared, so `source.nested.active` changes to false too.'),
    gotchaText('`{ ...obj }` copies one level: `copy.nested` and `source.nested` are the same object, so changing it through either name changes both. The same holds for `[...list]` and for the object a function receives: copy first when you must not change the caller\'s data.'),
    recap(
      'Assigning an object, or passing it to a function, copies a reference: both names share one object, so changes to its properties are seen by both.',
      'Spread `{ ...obj }` and `[...list]`, `Object.assign({}, obj)` and `slice()` copy one level; nested objects stay shared.',
      '`structuredClone`, a JSON round trip, or copying the nested parts yourself makes a deep copy.',
      'A JSON round trip turns a Date into text and drops `undefined` and functions; `structuredClone` keeps a Date but throws on a function.',
    ),
  ],
};
