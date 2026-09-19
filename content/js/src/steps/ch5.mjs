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

export const sources = {
  'js-modules': [jsinfo('modules-intro', 'Modules, introduction'), jsinfo('import-export', 'Export and Import'), mdn('Web/JavaScript/Guide/Modules', 'JavaScript modules')],
  'js-json': [jsinfo('json', 'JSON methods, toJSON'), mdn('Web/JavaScript/Reference/Global_Objects/JSON/stringify', 'JSON.stringify()'), mdn('Web/JavaScript/Reference/Global_Objects/JSON/parse', 'JSON.parse()')],
  'js-regex': [jsinfo('regexp-introduction', 'Patterns and flags'), jsinfo('regexp-quantifiers', 'Quantifiers'), jsinfo('regexp-greedy-and-lazy', 'Greedy and lazy quantifiers'), mdn('Web/JavaScript/Reference/Global_Objects/RegExp/lastIndex', 'RegExp: lastIndex')],
  'js-dates': [jsinfo('date', 'Date and time'), mdn('Web/JavaScript/Reference/Global_Objects/Date', 'Date'), mdn('Web/JavaScript/Reference/Global_Objects/Date/UTC', 'Date.UTC()')],
  'js-bug-patterns': [mdn('Learn_web_development/Core/Scripting/What_went_wrong', 'What went wrong? Troubleshooting JavaScript'), mdn('Web/JavaScript/Reference/Global_Objects/Number/Number', 'Number() constructor'), mdn('Web/JavaScript/Reference/Global_Objects/Array/slice', 'Array.prototype.slice()')],
};

export default {
  'js-modules': [
    modules(
      'Programs in many files',
      'Real programs are split into many files. In JavaScript each such file can be a module. A module has its own top-level scope: its variables are private to it. `export` in front of a declaration makes that name available to other modules, and `import { name } from \'./file.js\'` brings it into another one. Code in modules always runs in strict mode. In the example, `main.js` can use `total` and `add`, but `secret` is never visible outside `ledger.js`, so its type there is undefined.',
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
      'An import is not a copy: it is a live view of the exporting module\'s variable, so after `increment()` the imported `count` reads 1. A `const before = count` taken earlier is an ordinary copy and keeps 0. The importer may read the name but not assign to it: `count += 1` throws a TypeError. `import * as counter` gives an object whose properties are all the exports, equally live and equally read-only. Declaring your own variable with the name of an import, such as `let count`, is a SyntaxError.',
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
      'Two modules may import each other. Then one of them must run first while the other is still unfinished. When `main.js` imports `a.js`, which imports `b.js`, the imports run first: `b.js` runs before `a.js` has run any of its own code. If `b.js` reads `a`\'s `const` or `let` export at that moment, the variable is in its temporal dead zone (Chapter 2) and a ReferenceError is thrown. In the example, the error is caught and printed. Functions called later, after both have finished, see both values.',
      { 'a.js': L("import { b } from './b.js';", "export const a = 'A';"), 'b.js': L("import { a } from './a.js';", "export const b = 'B';", 'try { console.log(a); } catch (e) { console.log(e.name); }'), 'main.js': "import './a.js';" },
      'ReferenceError',
    ),
    gotcha,
    recap(
      'A module has its own scope; `export` shares names, `import` brings them in.',
      'Imports are live and read-only: assigning to one throws a TypeError.',
      'A module runs once, its imports first; importers share its objects.',
      'In circular imports, reading an unfinished `const` throws a ReferenceError.',
    ),
  ],
  'js-json': [
    guess('What does this print?', 'console.log(JSON.stringify({ a: undefined, b: 1 }));', ['{"a":undefined,"b":1}', '{"b":1}', '{"a":null,"b":1}'], 1, '{"b":1}', 'JSON has no `undefined`, so `JSON.stringify` leaves out properties holding it.'),
    explain(
      'JSON: data as text',
      'JSON is a text format for data, used to save it or send it over the network. It looks like JavaScript but is stricter: property names and strings must use double quotes, and there are no functions, comments or trailing commas. `JSON.stringify(value)` turns a value into JSON text; `JSON.parse(text)` turns JSON text back into a value, and throws a SyntaxError if the text isn\'t valid JSON, as with single quotes in the example. A third argument to `stringify`, such as 2, indents the text for reading.',
      L("const text = JSON.stringify({ name: 'Ari', tags: ['a'] });", 'console.log(text);', 'console.log(JSON.parse(text).tags[0]);', 'try { JSON.parse("{\'a\':1}"); } catch (e) { console.log(e.name); }'),
      '{"name":"Ari","tags":["a"]}\na\nSyntaxError',
    ),
    explain(
      'What stringify changes or drops',
      'JSON can only hold strings, numbers, true/false, null, arrays and plain objects, so `stringify` converts or drops everything else. In an object, properties holding `undefined` or a function are left out. In an array they can\'t be left out without shifting positions, so they become `null`. `NaN` and `Infinity` become `null` too. A Date becomes its ISO text (`toISOString`). A Map or Set becomes `{}`, losing its contents: convert it first, for example with `[...set]`.',
      L('const data = { f: () => 1, gone: undefined, n: NaN, big: Infinity, list: [1, undefined, 3] };', 'console.log(JSON.stringify(data));', "console.log(JSON.stringify({ when: new Date(0), s: new Set([1, 2]) }));", 'console.log(JSON.stringify({ ids: [...new Set([1, 2])] }));'),
      '{"n":null,"big":null,"list":[1,null,3]}\n{"when":"1970-01-01T00:00:00.000Z","s":{}}\n{"ids":[1,2]}',
    ),
    explain(
      'Parse gives back plain data',
      'Whatever went in, `JSON.parse` gives back only plain data: a saved Date comes back as a string, and a dropped property is simply missing. `Object.hasOwn(obj, key)` checks whether an object has its own property of that name. To rebuild richer values, pass a reviver, a function `(key, value) => ...` that `parse` calls for every property; whatever it returns is used instead. Returning `new Date(value)` for the date field turns the text back into a Date, so `getUTCFullYear()` works.',
      L('const text = \'{"id":9,"due":"2024-05-01T10:00:00.000Z"}\';', 'console.log(typeof JSON.parse(text).due);', "const inv = JSON.parse(text, (key, value) => (key === 'due' ? new Date(value) : value));", "console.log(inv.due.getUTCFullYear(), Object.hasOwn(inv, 'id'), Object.hasOwn(inv, 'note'));"),
      'string\n2024 true false',
    ),
    watch('Step through the snippet: `hidden` (undefined) disappears from `text`, `score` (NaN) becomes null, and `when` becomes a string. So `hasOwn` reports false for hidden, and the restored score is null.'),
    gotcha,
    recap(
      '`stringify` makes JSON text; `parse` reads it and throws SyntaxError on bad text.',
      'undefined and functions are dropped from objects and become null in arrays; NaN and Infinity become null.',
      'Dates become strings and Maps/Sets become `{}`: convert before, rebuild with a reviver after.',
    ),
  ],
  'js-regex': [
    guess('What does this print?', L("console.log(/cat/.test('concat'));", "console.log(/^cat/.test('concat'));"), ['true, then true', 'true, then false', 'false, then false'], 1, 'true\nfalse', 'Without anchors a pattern can match anywhere; `^` requires the match to start at the beginning.'),
    explain(
      'Patterns',
      'A regular expression is a pattern for text, written between slashes: `/cat/`. `pattern.test(text)` returns true if the pattern matches somewhere in the text. Ordinary characters match themselves, case sensitively unless the pattern ends with the `i` flag. Special pieces match kinds of characters: `\\d` a digit, `\\w` a letter, digit or underscore, `\\s` a space or other whitespace, `.` any character except a line break (`[\\s\\S]` or the `s` flag also covers line breaks). Square brackets list allowed characters: `[A-Z]` is one capital letter, `[a-z0-9]` a lower-case letter or digit. In the example, the last line shows `.` failing on a line break and `[\\s\\S]` matching it.',
      L("console.log(/cat/.test('concat'), /cat/i.test('CAT'));", "console.log(/\\d/.test('room 5'), /[A-Z]/.test('abc'));", "console.log(/a.c/.test('a\\nc'), /a[\\s\\S]c/.test('a\\nc'));"),
      'true true\ntrue false\nfalse true',
    ),
    explain(
      'Anchors and counts',
      '`^` matches only at the start of the text and `$` only at the end, so `/^...$/` must match the whole text, with nothing before or after, not even a space. Counts follow the piece they repeat: `+` one or more, `*` zero or more, `?` optional, `{2}` exactly two, `{3,4}` three or four. So `/^[A-Z]{2}-\\d{3,4}$/` means: two capitals, a dash, then three or four digits, and nothing else. In the example, AB-123 and XY-9999 match; AB-12345 has too many digits and ab-123 is lower case.',
      L('const code = /^[A-Z]{2}-\\d{3,4}$/;', "console.log(['AB-123', 'XY-9999', 'AB-12345', 'ab-123', 'AB-123 '].map((s) => code.test(s)).join());"),
      'true,true,false,false,false',
    ),
    explain(
      'Capture groups',
      'Parentheses in a pattern capture the part of the text they match. `pattern.exec(text)` returns an array for the first match, or `null` when there is none: item 0 is the whole match, item 1 the first group, item 2 the second, and so on. `text.match(pattern)` gives the same result for a pattern without the `g` flag. In the example, the whole match is item-42 and the group captured just the digits, 42. Captured parts are always strings.',
      L('const m = /^item-(\\d+)$/.exec(\'item-42\');', 'console.log(m[0], m[1], typeof m[1]);', "console.log(/^item-(\\d+)$/.exec('item-x'));"),
      'item-42 42 string\nnull',
    ),
    explain(
      'Greedy and lazy',
      'Counts are greedy: they match as much text as they can while the rest of the pattern still matches. So in `<li>apple</li><li>pear</li>`, the pattern `<li>(.+)<\\/li>` lets `.+` run on to the last `</li>`, capturing apple</li><li>pear. (`\\/` is a slash inside a pattern.) Adding `?` after a count makes it lazy, matching as little as possible: `(.+?)` stops at the first `</li>` and captures apple.',
      L("const html = '<li>apple</li><li>pear</li>';", 'console.log(html.match(/<li>(.+)<\\/li>/)[1]);', 'console.log(html.match(/<li>(.+?)<\\/li>/)[1]);'),
      'apple</li><li>pear\napple',
    ),
    explain(
      'The g flag remembers its place',
      'The `g` (global) flag means "all matches": `text.match(/\\d+/g)` returns every match, and `replace(/l/g, ...)` replaces every one. But a pattern with `g` keeps a `lastIndex`, the position where its next search starts. After a successful `test`, `lastIndex` moves past the match, so testing the same pattern on the next string starts in the wrong place and can fail; after a failure it resets to 0. So results alternate, as in the example. Don\'t use `g` on a pattern you only `test` with.',
      L('const isId = /^[A-Z]\\d+$/g;', "console.log(['A1', 'B2', 'C3'].map((id) => isId.test(id)).join());", "console.log('a1b22'.match(/\\d+/g), 'Hello'.replace(/l/g, 'L'));"),
      "true,false,true\n[ '1', '22' ] HeLLo",
    ),
    watch('Step through the snippet: `match` holds the whole string, item-42, and the captured digits, 42. "item-x" has no digits after the dash, so the pattern fails: false.'),
    gotcha,
    recap(
      '`\\d`, `\\w`, `\\s`, `.` (any character except a line break) and `[A-Z]` match kinds of characters; `+ * ? {n,m}` count them.',
      '`^` and `$` pin the match to the start and end.',
      '`exec`/`match` give [whole, group1, ...] or null; counts are greedy unless followed by `?`.',
      'A `g` pattern keeps `lastIndex`, so repeated `test` calls can alternate.',
    ),
  ],
  'js-dates': [
    guess('What does this print?', L("const a = new Date('2024-01-01T00:00:00Z');", "const b = new Date('2024-01-01T01:00:00+01:00');", 'console.log(a.getTime() === b.getTime());'), ['true', 'false', 'An error'], 0, 'true', 'Midnight in UTC and 01:00 at one hour ahead of UTC are the same moment, so both give the same milliseconds.'),
    explain(
      'A Date is one instant',
      'A `Date` object holds a single instant in time, stored as the number of milliseconds since the start of 1 January 1970 in UTC (Coordinated Universal Time, the world reference time). `date.getTime()` gives that number. `toISOString()` writes the instant as text in UTC, ending in Z, the marker for UTC. `new Date(0)` is that starting moment itself. Whatever time zone a date was written in, the stored instant is just this one number.',
      L('const d = new Date(0);', 'console.log(d.getTime(), d.toISOString());'),
      '0 1970-01-01T00:00:00.000Z',
    ),
    explain(
      'Offsets in date strings',
      'A date string like `2024-01-02T00:00:00+05:30` names a local time and its offset from UTC: +05:30 means 5½ hours ahead of UTC, so this is 18:30 UTC on 1 January. `Z` means the offset is zero. Two strings with different local times and offsets can name the same instant, and then their `getTime()` values are equal. A date-only string such as `2024-05-01` is read as midnight UTC. A date-time without any offset is read as local time on the machine running it, so it differs between machines.',
      L("const india = new Date('2024-01-02T00:00:00+05:30');", 'console.log(india.toISOString());', "console.log(india.getTime() === new Date('2024-01-01T18:30:00Z').getTime());"),
      '2024-01-01T18:30:00.000Z\ntrue',
    ),
    explain(
      'Comparing dates',
      'Dates are objects, so `===` asks "the same object?", not "the same instant?": two separate Date objects are never `===`, even for the same moment. Compare their numbers instead: `a.getTime() === b.getTime()`. For before and after, `<` and `>` work directly on dates, because they convert both sides to numbers. In the example, 09:00 at +02:00 and 07:00Z are the same instant, so only the `===` test says false.',
      L("const cutoff = new Date('2024-06-01T09:00:00+02:00');", "const received = new Date('2024-06-01T07:00:00Z');", 'console.log(received === cutoff, received.getTime() === cutoff.getTime());', "console.log(received < new Date('2024-06-02T00:00:00Z'));"),
      'false true\ntrue',
    ),
    explain(
      'UTC parts and months from 0',
      '`Date.UTC(year, month, day)` gives the milliseconds for a UTC date, and months count from 0: January is 0, February 1, December 11. `getUTCMonth()` and `setUTCMonth()` read and change the month in UTC (`getMonth()` and friends use the machine\'s time zone instead). Setting a day that doesn\'t exist rolls over: 31 January plus one month asks for 31 February, and 2024\'s February has 29 days, so it becomes 2 March. `toISOString().slice(0, 10)` keeps the YYYY-MM-DD part.',
      L('const due = new Date(Date.UTC(2024, 0, 31));', 'due.setUTCMonth(due.getUTCMonth() + 1);', 'console.log(due.toISOString().slice(0, 10));', "console.log(new Date('2024-05-01').getTime() === Date.UTC(2024, 4, 1));"),
      '2024-03-02\ntrue',
    ),
    watch('Step through the snippet: the +05:30 time is printed in UTC as 2024-01-01T18:30:00.000Z, its millisecond count is printed, and the Z time names the same instant, so the comparison prints true.'),
    gotcha,
    recap(
      'A Date is one instant: milliseconds since 1970 in UTC.',
      'Offsets (`+05:30`, `Z`) say how a local time relates to UTC; date-only strings are UTC.',
      'Compare with `getTime()`, never `===`.',
      'Months count from 0, and out-of-range days roll over.',
    ),
  ],
  'js-bug-patterns': [
    guess('What does this print?', L('const list = [1, 2];', 'let sum = 0;', 'for (let i = 0; i <= list.length; i++) sum += list[i];', 'console.log(sum);'), ['3', 'NaN', 'An error'], 1, 'NaN', 'The loop reads `list[2]`, which is undefined, and adding undefined to a number gives NaN.'),
    explain(
      'Off by one',
      'An array of length n has indexes 0 to n - 1, so a loop over it runs while `i < list.length`. Writing `<=` runs one extra time and reads `list[list.length]`, which doesn\'t exist. That is not an error in JavaScript: it gives `undefined`, and `undefined` added to a number gives `NaN`. NaN then spreads, since any arithmetic with NaN gives NaN, so the mistake shows up far from where it happened. `Number.isNaN(x)` checks for it.',
      L('const prices = [125, 250];', 'console.log(prices[2], 5 + undefined);', 'let total = 0;', 'for (let i = 0; i < prices.length; i++) total += prices[i];', 'console.log(total, Number.isNaN(total));'),
      'undefined NaN\n375 false',
    ),
    explain(
      'Numbers that are really text',
      'Values from forms, URLs and files arrive as strings. `+` with a string on either side joins text, so `2000 + \'500\'` is the string 2000500. Convert first. `Number(text)` converts the whole text and gives NaN if any of it isn\'t a number (and 0 for an empty string). `parseInt(text, 10)` and `parseFloat(text)` read a number from the start of the text and ignore what follows, so `parseFloat(\'5.5kg\')` is 5.5.',
      L("console.log(2000 + '500', 2000 + Number('500'));", "console.log(Number('5 0'), Number(''), parseFloat('5.5kg'), parseInt('500', 10));"),
      '2000500 2500\nNaN 0 5.5 500',
    ),
    explain(
      'map needs a return for every item',
      '`map` always returns an array of the same length, with whatever the callback returned for each item. A callback that returns only inside an `if` returns `undefined` for every item that skips it, so those places hold `undefined`. To keep an item unchanged, return it: `return line;` after the `if`. To drop items, use `filter` instead. In the example, the first item has no return, so the result is [ undefined, 4 ] and its length is still 2.',
      L('const doubled = [1, 2].map((x) => {', '  if (x > 1) return x * 2;', '});', 'console.log(doubled, doubled.length);', 'console.log([1, 2].map((x) => (x > 1 ? x * 2 : x)));'),
      '[ undefined, 4 ] 2\n[ 1, 4 ]',
    ),
    explain(
      'Counting windows',
      '`list.slice(start, end)` copies the items from `start` up to, but not including, `end`. A window of `size` items starting at `start` is `slice(start, start + size)`. The last window must end at the end of the list, so the last start is `length - size`, and the loop must include it: `start <= length - size`, giving `length - size + 1` windows. Writing `<` misses the last one. In the example, 4 readings give 3 windows of 2.',
      L('const readings = [4, 8, 6, 10];', 'const size = 2;', 'const windows = [];', 'for (let start = 0; start <= readings.length - size; start++) {', '  windows.push(readings.slice(start, start + size));', '}', 'console.log(windows.length, windows[2]);'),
      '3 [ 6, 10 ]',
    ),
    watch('Step through the loop and watch `total`: 125, then 375, but the last round adds `prices[2]`, which is undefined, so `total` turns into NaN. The second line confirms it: true.'),
    gotcha,
    recap(
      'Loop while `i < length`; reading past the end gives undefined, and arithmetic with it gives NaN.',
      'Convert form strings with `Number`, `parseInt` or `parseFloat` before adding.',
      'A `map` callback must return for every item; use `filter` to drop items.',
      '`slice(start, end)` excludes `end`; n items hold n - size + 1 windows.',
    ),
  ],
};
