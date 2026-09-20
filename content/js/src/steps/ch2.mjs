// JavaScript Chapter 2 · Functions and scope (scope B rework, 2026-10-14). Each lesson teaches everything its checks use
// (array helpers such as reduce and map are introduced where a check first reads them); quoted output is verified by
// build-stage1.mjs. Facts follow MDN and javascript.info (links in `sources`) and were run on Node.
const L = (...lines) => lines.join('\n');
const guess = (prompt, code, choices, correct, output, reveal) => ({ kind: 'guess', prompt, code, choices, correct, reveal, verify: { checks: [{ code, output }] } });
const explain = (title, text, code, output) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(output !== undefined ? { verify: { output } } : {}) });
const watch = (text) => ({ kind: 'watch', text });
const gotcha = { kind: 'gotcha' };
const recap = (...points) => ({ kind: 'recap', points });
const mdn = (path, title) => ({ title: `MDN: ${title}`, url: `https://developer.mozilla.org/en-US/docs/${path}` });
const jsinfo = (path, title) => ({ title: `javascript.info: ${title}`, url: `https://javascript.info/${path}` });

export const sources = {
  'js-scope': [jsinfo('var', 'The old "var"'), mdn('Glossary/Hoisting', 'Hoisting'), mdn('Web/JavaScript/Reference/Statements/let', 'let (temporal dead zone)'), mdn('Web/JavaScript/Reference/Strict_mode', 'Strict mode')],
  'js-functions': [mdn('Web/JavaScript/Reference/Functions/Default_parameters', 'Default parameters'), mdn('Web/JavaScript/Reference/Global_Objects/Array/reduce', 'Array.prototype.reduce()'), jsinfo('function-expressions', 'Function expressions'), mdn('Web/JavaScript/Reference/Functions/arguments', 'The arguments object')],
  'js-arrows': [mdn('Web/JavaScript/Reference/Functions/Arrow_functions', 'Arrow function expressions'), jsinfo('arrow-functions-basics', 'Arrow functions, the basics'), mdn('Web/JavaScript/Reference/Global_Objects/Array/map', 'Array.prototype.map()')],
  'js-closures': [jsinfo('closure', 'Variable scope, closure'), mdn('Web/JavaScript/Guide/Closures', 'Closures'), mdn('Web/JavaScript/Reference/Global_Objects/Map', 'Map')],
  'js-this': [jsinfo('object-methods', 'Object methods, "this"'), mdn('Web/JavaScript/Reference/Operators/this', 'this'), mdn('Web/JavaScript/Reference/Global_Objects/Function/bind', 'Function.prototype.bind()'), mdn('Web/JavaScript/Reference/Strict_mode', 'Strict mode')],
  'js-higher-order': [mdn('Glossary/First-class_Function', 'First-class function'), mdn('Glossary/Callback_function', 'Callback function'), mdn('Web/JavaScript/Reference/Global_Objects/Array/reduceRight', 'Array.prototype.reduceRight()'), jsinfo('currying-partials', 'Currying and partials')],
};

export default {
  'js-scope': [
    guess('What does this print?', L('if (true) {', '  let inner = 1;', '}', 'console.log(typeof inner);'), ['number', 'undefined', 'An error'], 1, 'undefined', '`let` lives only inside its block. Outside it, `inner` is undeclared, and `typeof` on an undeclared name gives "undefined".'),
    explain(
      'Scope: where a name exists',
      'The scope of a variable is the part of the code where its name can be used. A block, the code between `{` and `}` of an `if`, a loop or a function, makes a new scope. `let` and `const` belong to the block that declares them: inside it, and in blocks nested inside it, the name works; outside it, the name doesn\'t exist. Inner code can see outer names, never the other way round. Reading a name that doesn\'t exist is an error, but `typeof` on such a name gives "undefined" instead. Python has no block scopes (a name made inside an `if` stays visible after it); JavaScript, like Java, does.',
      L("const outer = 'o';", 'if (true) {', "  const inner = 'i';", '  console.log(outer, inner);', '}', 'console.log(typeof inner);'),
      'o i\nundefined',
    ),
    explain(
      'Shadowing',
      'Declaring a name again inside an inner block creates a second, separate variable that hides the outer one inside that block. This is called shadowing. Every assignment inside the block then goes to the inner variable, and it disappears when the block ends, so the outer variable never changes. Java refuses an inner local that repeats an outer local\'s name; JavaScript allows it, so a repeated `let` can hide a variable by accident. In the example, `let total` inside the `if` is a new variable: it becomes 90 and is then thrown away, and the function returns the outer `total`, still 100. Without the inner `let`, the assignment would change the outer variable.',
      L('function price(code) {', '  let total = 100;', "  if (code === 'HALF') {", '    let total = 90;', '  }', '  return total;', '}', "console.log(price('HALF'));"),
      '100',
    ),
    explain(
      'var belongs to the whole function',
      'Older code uses `var`. A `var` ignores blocks: it belongs to the whole function it is in (or to the whole script; in a classic browser script a top-level `var` also becomes a property of `globalThis`, which `let` and `const` do not). It is also hoisted: JavaScript sets it up when the function starts, holding `undefined` until its line runs. So a `var` declared anywhere in a function makes that name local everywhere in the function, even on lines above it. In the example, `mode = \'b\'` changes the function\'s own `mode`, not the outer one, because of the `var mode` below it; the outer `mode` stays a.',
      L("let mode = 'a';", 'function change() {', "  mode = 'b';", '  var mode;', '}', 'change();', 'console.log(mode);', 'if (true) { var seen = 1; }', 'console.log(seen);'),
      'a\n1',
    ),
    explain(
      'Hoisted declarations',
      'A function declaration, `function helper() {}`, is hoisted whole: the function exists from the start of its scope, so it can be called on a line above it. A `var` is hoisted too, but only as an empty name: until its line runs it holds `undefined`, even if a function will be assigned to it later (`var later = function () {...}` stores a function expression, which the functions lesson covers). In the example, the `return` runs before either declaration\'s line, yet `helper` is already a function, `later` is undefined, and `ghost`, which is never declared, also gives undefined through `typeof`.',
      L('function check() {', '  return [typeof helper, typeof later, typeof ghost];', '  function helper() {}', '  var later = function () { return 1; };', '}', "console.log(check().join(' '));"),
      'function undefined undefined',
    ),
    explain(
      'The temporal dead zone',
      '`let` and `const` are set up when their block starts, but can\'t be used until their line has run. The stretch before that line is the temporal dead zone. Using the name there, even with `typeof`, throws a ReferenceError (Chrome and Node word it: Cannot access \'x\' before initialization). The inner `const x` covers its whole block, so the earlier `console.log(x)` does not fall back to the outer `x`: it throws. `try { ... } catch (e) { ... }` runs the first block and, if it throws, runs the second with the error in `e`; `e.name` is the kind of error (Chapter 4). With `var` you would get a quiet `undefined`.',
      L("const x = 'outer';", 'try {', '  console.log(x);', "  const x = 'inner';", '} catch (e) {', '  console.log(e.name);', '}'),
      'ReferenceError',
    ),
    explain(
      'Strict mode',
      'Strict mode is a set of stricter rules you opt into with the directive `\'use strict\';`, a string statement placed first in a file or function. It changes three things. Assigning to a name that was never declared (`total = 5`) throws a ReferenceError instead of quietly creating a global variable. In a plain function call the special name `this` (a later lesson explains it) is `undefined`, not the global object. Some silent failures, such as writing to a read-only property, throw a TypeError. Modules, class bodies and the Stage 2 and 3 repo files are strict. The Run box is not, so type the directive on line 1 to see the change. The example prints 5, then ReferenceError.',
      L('function loose() {', '  retries = 5;', '  return retries;', '}', 'function strict() {', "  'use strict';", '  try {', '    cap = 5;', '  } catch (e) {', '    return e.name;', '  }', '}', 'console.log(loose(), strict());'),
      '5 ReferenceError',
    ),
    watch('Step into `inspect`: `legacy` was declared with `var` inside the `if`, but it belongs to the whole function, so the first log prints function. `local` was declared with `let` and is gone once the block ends, so `typeof local` prints undefined.'),
    gotcha,
    recap(
      '`let` and `const` belong to their block; `var` to the whole function. An inner declaration with the same name shadows the outer one.',
      'Function declarations are hoisted whole; `var` is hoisted as undefined.',
      '`let`/`const` throw if used before their line, even with `typeof`.',
      '`\'use strict\';` turns silent mistakes, such as assigning to an undeclared name, into errors; modules and classes are strict.',
    ),
  ],
  'js-functions': [
    guess('What does this print?', L('function greet(name = "guest") {', '  return "hi " + name;', '}', 'console.log(greet(""));'), ['hi guest', 'hi ', 'hi undefined'], 1, 'hi ', 'The default only applies when the argument is missing or `undefined`. An empty string is a real argument.'),
    explain(
      'Default values',
      'A parameter can have a default: `decimals = 2` means "use 2 when no value is given". The default applies only when the argument is missing or is `undefined`, so passing `undefined` on purpose is a way to skip a parameter and still give later ones. Any other value is used as given, even `0`, `\'\'` or `null`: `show(5, null)` calls `toFixed(null)`, which counts `null` as 0 and gives \'5\'. The example also uses `toFixed(d)`, which turns a number into a string with exactly d decimals: `(5).toFixed(2)` is \'5.00\' and `(5).toFixed(0)` is \'5\'.',
      L('function show(amount, decimals = 2) {', '  return amount.toFixed(decimals);', '}', 'console.log(show(5), show(5, 0), show(5, undefined));', 'console.log(show(5, null));'),
      '5.00 5 5.00\n5',
    ),
    explain(
      'Defaults are worked out at each call',
      'A default is an expression, worked out each time the function is called without that argument. (Python works a default out once, when `def` runs, so `def f(x=[])` shares one list; JavaScript does not.) It can use earlier parameters or outer variables. If it names an outer object or array, every call that uses the default gets that same object, so changes add up across calls. In the example, `add(\'a\')` and `add(\'c\')` both push into the outer `basket`, while `add(\'b\', [])` pushes into a fresh array of its own, so `basket` ends up with a and c. `join()` with no argument joins with commas, so the last line prints a,c.',
      L('const basket = [];', 'function add(item, list = basket) {', '  list.push(item);', '  return list.length;', '}', "add('a');", "add('b', []);", "add('c');", 'console.log(basket.join());'),
      'a,c',
    ),
    explain(
      'Reading reduce',
      '`values.reduce(fn, start)` walks through an array keeping one running result. It starts with `start`, then for each item calls `fn(resultSoFar, item)` and keeps what `fn` returns. With `(total, v) => total + v`, an arrow function that returns the sum of its two inputs (the next lesson explains arrows), it adds the items up. For [2, 3] starting at 1: 1 + 2 = 3, then 3 + 3 = 6. In arithmetic `null` counts as 0, so starting at `null` instead of 0 still gives 4 for [4].',
      L('const steps = [2, 3].reduce((total, v) => total + v, 1);', 'console.log(steps);', 'console.log([4].reduce((total, v) => total + v, null));'),
      '6\n4',
    ),
    explain(
      'Rest parameters and spread',
      '`...values` as the last parameter collects all remaining arguments into a new array, so `sum(1, 2, 3)` gives `values` the array [1, 2, 3]. When the numbers are already in an array, spread them into separate arguments at the call: `sum(...list)`. Passing the array itself, `sum(list)`, gives one argument, an array, so `values` is [[12, 8, 5]]. Adding an array to a number turns both into text: `0 + [12, 8, 5]` is the string 012,8,5, as the last line shows. Joining text with `null` or `undefined` writes their words: `\'a\' + null` is \'anull\'.',
      L('function sum(...values) {', '  return values.reduce((total, v) => total + v, 0);', '}', 'const list = [12, 8, 5];', 'console.log(sum(1, 2, 3), sum(...list));', "console.log('a' + null, 'a' + undefined);", 'console.log(sum(list));'),
      '6 25\nanull aundefined\n012,8,5',
    ),
    explain(
      'Three ways to write a function',
      'A declaration, `function twice(n) {...}`, is hoisted whole. A function expression is a function written where a value goes, usually stored: `var half = function (n) {...}`. It is only as early as its variable: a `var` holds `undefined` until its line runs, so calling `half` above that line is a TypeError, and a `const` is in its dead zone. A name after `function` in an expression exists only inside it, handy for recursion. In an object, `{ size() {...} }` is shorthand for `{ size: function () {...} }` (but cannot be used with `new`, Chapter 3), and `{ tag }` for `{ tag: tag }`. Above, `typeof half` is undefined on line 1 and `f` does not exist outside.',
      L('console.log(typeof twice, typeof half);', 'function twice(n) { return n * 2; }', 'var half = function (n) { return n / 2; };', 'const fact = function f(n) { return n <= 1 ? 1 : n * f(n - 1); };', 'console.log(fact(4), typeof f);', "const tag = 'x';", 'const obj = { tag, size() { return 3; } };', "const same = { tag: tag, size: function () { return 3; } };", 'console.log(obj.tag, obj.size(), same.size());'),
      'function undefined\n24 undefined\nx 3 3',
    ),
    explain(
      '`arguments` and calling at once',
      'Every ordinary function has `arguments`, an array-like object (indexes and `length`, but no `map`) holding every argument passed, named or not. JavaScript never checks the count: extra arguments are ignored and missing ones are `undefined`, where Java or Python would refuse the call. Older code, such as marked\'s helpers, loops over `arguments`; new code writes `...rest`, a real array. Arrow functions have no `arguments`. An IIFE (immediately invoked function expression), `(function () {...})()`, is defined and called at once, so its variables stay private; older code used it before `let` and modules. The loop body is one statement, so its braces are optional. `secret` stays inside.',
      L('function total() {', '  let sum = 0;', '  for (let i = 0; i < arguments.length; i++) sum += arguments[i];', '  return sum;', '}', 'console.log(total(1, 2, 3), total(), total(4, 5));', 'const result = (function () {', '  var secret = 42;', '  return secret + 1;', '})();', 'console.log(result, typeof secret);'),
      '6 0 9\n43 undefined',
    ),
    watch('Step through the three calls of `sumFrom` and watch `start` and `values`. `sumFrom(1, 2, 3)` gives 6. `sumFrom(undefined, 4)` uses the default 0 and gives 4. `sumFrom(null, 4)` keeps `null`, which counts as 0 when added, so it also gives 4.'),
    gotcha,
    recap(
      'Defaults apply only for missing or `undefined` arguments, and are worked out at each call.',
      '`...rest` gathers the remaining arguments into an array; `fn(...list)` spreads an array into arguments.',
      '`reduce(fn, start)` keeps a running result, one item at a time.',
      'A declaration is hoisted whole, an expression only as far as its variable; `arguments` is array-like, `...rest` a real array.',
    ),
  ],
  'js-arrows': [
    guess('What does this print?', L('const add = (a, b) => { a + b; };', 'console.log(add(2, 3));'), ['5', 'undefined', 'An error'], 1, 'undefined', 'With braces, an arrow function body needs `return`. Without braces, the expression is returned automatically.'),
    explain(
      'Short syntax',
      'An arrow function is a short way to write a function: the parameters in parentheses, then `=>`, then the body. When the body is a single expression, its value is returned automatically: `(n) => n * n` returns the square. With exactly one parameter the parentheses are optional; with none or several they are required. A function\'s `length` property is the number of parameters before the first default or rest parameter (its arity), so `scale.length` is 2. An arrow can be marked `async` (`async (x) => ...`); Chapter 4 explains it. In the example, `square(4)` prints 16 and `hello()` prints hi.',
      L('const square = (n) => n * n;', "const hello = () => 'hi';", 'const scale = (value, factor) => value * factor;', 'console.log(square(4), hello(), scale.length);'),
      '16 hi 2',
    ),
    explain(
      'Braces need return',
      'When the body needs several statements, wrap it in braces, and then write `return` yourself: without it the function returns `undefined`. This creates a trap with objects. In `() => { ok: true }` the braces are read as a function body, not an object (`ok:` is a label), so it returns `undefined`. To return an object, wrap it in parentheses: `() => ({ ok: true })`. Any expression that produces the object works too, such as `[{ ok: true }][0]`, the first item of an array; `({ ok: true }).ok` returns true, not the object.',
      L('const a = () => { ok: true };', 'const b = () => ({ ok: true });', 'const c = () => { return { ok: true }; };', 'console.log(a(), b(), c());', 'console.log((() => ({ ok: true }).ok)());'),
      'undefined { ok: true } { ok: true }\ntrue',
    ),
    explain(
      'Arrows with array methods',
      'Arrows are most often passed to array methods. `list.map(fn)` calls `fn` on each item and returns a new array of the results. `list.forEach(fn)` calls `fn` on each item and returns nothing (`undefined`), so it is used for its effects. `list.join(sep)` joins the items into one string, with a comma when no separator is given. A parameter written as `([left, right])` unpacks a two-item array into two names; Chapter 3 calls this destructuring. In the example, map multiplies each pair: 2 and 12.',
      L('const pairs = [[1, 2], [3, 4]];', 'const products = pairs.map(([left, right]) => left * right);', 'console.log(products.join(), products.join(\' + \'));', 'pairs.forEach((p) => console.log(p.length));'),
      '2,12 2 + 12\n2\n2',
    ),
    explain(
      'Arrows and this',
      'A method is a function stored in an object, and inside it `this` is the object the method was called on: `b.tag()` makes `this` be `b` (the next lessons explain why). An arrow function has no `this` of its own; it uses the `this` of the code around it. So an arrow passed to `forEach` inside a method still sees the method\'s object. In the example, `tag` is shared by both objects (the `{ tag }` shorthand from the functions lesson), yet each call fills the array of the object it was called on. `return this` returns that object.',
      L('function tag(items) {', '  items.forEach((i) => this.out.push(this.name + i));', '  return this;', '}', "const a = { name: 'a', out: [], tag };", "const b = { name: 'b', out: [], tag };", 'b.tag([1]);', 'a.tag([2, 3]);', 'console.log(a.out.join(), b.out.join());'),
      'a2,a3 b1',
    ),
    explain(
      'What arrows do not have',
      'An arrow has no `this` of its own (it uses the surrounding code\'s), no `arguments` of its own (inside an arrow, `arguments` is the enclosing function\'s, so write `...rest` to collect the arrow\'s own arguments), and it cannot be used with `new` to build objects (Chapter 3). `call`, `apply` and `bind` cannot give an arrow another `this` either (the `this` lesson shows it). So write methods and constructors with `name() {...}` or `function`, and keep arrows for short callbacks. In the example, `arrow(7, 7, 7)` reports the 2 arguments of `outer(1, 2)`, while `rest` counts its own 3.',
      L('function outer() {', '  const arrow = () => arguments.length;', '  const rest = (...args) => args.length;', '  return [arrow(7, 7, 7), rest(7, 7, 7)];', '}', 'console.log(outer(1, 2).join());'),
      '2,3',
    ),
    watch('Step through the snippet: `map` calls the arrow once per pair, and each call runs `scale`, giving 2 and 12, printed as 2,12. Then `scale.length` prints 2, its number of parameters.'),
    gotcha,
    recap(
      '`(x) => expr` returns `expr`; with `{ }`, write `return`.',
      'To return an object literal, wrap it: `() => ({ ... })`.',
      '`map` returns a new array, `forEach` returns undefined, `join` makes a string.',
      'Arrows use the `this` of the surrounding code, and have no `arguments` or `new` of their own.',
    ),
  ],
  'js-closures': [
    guess('What does this print?', L('function makeCounter() {', '  let count = 0;', '  return () => ++count;', '}', 'const next = makeCounter();', 'next();', 'console.log(next());'), ['1', '2', '0'], 1, '2', 'The returned function keeps using the same `count`, so the second call sees the value the first call left behind.'),
    explain(
      'Functions remember where they were made',
      'A function can use the variables around the place where it was created, and it keeps that access even after the outer function has returned. A function together with the variables it remembers is called a closure. In the example, `makeCounter` returns an arrow that uses `count`. `makeCounter` has finished, yet each call of `next` still reads and changes the same `count`. `++count` adds 1 and gives the new value (`count++` would give the old one). JavaScript works out call arguments from left to right, so `next()` runs twice in order and the line prints 1 and then 2.',
      L('function makeCounter() {', '  let count = 0;', '  return () => ++count;', '}', 'const next = makeCounter();', 'console.log(next(), next());'),
      '1 2',
    ),
    explain(
      'Each call, fresh variables',
      'Every call of the outer function creates new local variables, so every closure it returns has its own. Two counters made by two calls never share a count. `makeCounter(10)()` makes a counter and calls it at once: the first `()` calls `makeCounter`, the second calls the function it returned. It starts its own count at 10 and prints 11, without touching `a`. A closure keeps a live link to the variable, not a copy of its value: it always sees the current value. Java only lets a lambda capture variables that never change, and Python needs `nonlocal` to rebind; a JavaScript closure may simply change what it captured.',
      L('function makeCounter(start = 0) {', '  let count = start;', '  return () => ++count;', '}', 'const a = makeCounter();', 'a();', 'console.log(a(), makeCounter(10)());'),
      '2 11',
    ),
    explain(
      'Private state in objects',
      'A function can return an object whose methods are closures over the same local variables. Those variables are then private: only the methods can reach them, and the methods share them. In the example, `spend` and `left` are two closures over one `balance` (the `{ spend(n) {...} }` method shorthand), so `left` sees what `spend` changed. Each `makeWallet` call has its own `balance`. Here `mine` starts with 5, spends 3 (true), then can\'t spend 3 more (false), and `left()` gives 2, while `yours` is untouched and can spend (true).',
      L('function makeWallet(balance) {', '  return {', '    spend(n) {', '      if (n > balance) return false;', '      balance -= n;', '      return true;', '    },', '    left() { return balance; },', '  };', '}', 'const mine = makeWallet(5);', 'const yours = makeWallet(5);', 'console.log(mine.spend(3), mine.spend(3), yours.spend(3), mine.left());'),
      'true false true 2',
    ),
    explain(
      'Closures in loops: var or let',
      'With `for (let i = ...)`, each pass through the loop gets a new `i`, so a function made in that pass remembers that pass\'s value. With `var`, there is one `i` for the whole loop, shared by every function made in it; when they run later, the loop has finished and `i` holds its final value. In the example, the `var` loop ends at 3, so the first function returns 3, while the `let` version returns 0.',
      L('const viaVar = [];', 'for (var i = 0; i < 3; i++) viaVar.push(() => i);', 'const viaLet = [];', 'for (let j = 0; j < 3; j++) viaLet.push(() => j);', 'console.log(viaVar[0](), viaLet[0]());'),
      '3 0',
    ),
    explain(
      'A remembered cache',
      'A closure can keep a cache, results remembered so they aren\'t worked out twice. A `Map` (Chapter 3) stores values by key: `cache.set(k, v)` stores, `cache.has(k)` asks whether k is stored, and `cache.get(k)` reads it. In the example, `remember` wraps a function with its own cache, so `double(4)` runs the slow work once and the second call is answered from the cache: `runs` is 1. Another `remember(...)` call would get a separate cache.',
      L('let runs = 0;', 'function remember(fn) {', '  const cache = new Map();', '  return (n) => {', '    if (!cache.has(n)) cache.set(n, fn(n));', '    return cache.get(n);', '  };', '}', 'const double = remember((n) => { runs++; return n * 2; });', 'console.log(double(4), double(4), runs);'),
      '8 8 1',
    ),
    explain(
      'A closure keeps its variables alive',
      'The variables a closure uses stay in memory for as long as the closure itself can be reached, even after the function that made them has returned. Two closures made in one call share that one set of variables, so a variable either uses stays alive while either closure does. In the example, `rows` could not be read by anything but `count`, yet it lives as long as `api.count` does. This is useful for private state, but a closure over a large array keeps the whole array: drop the closure, for example by setting `api.count = null`, once it is no longer needed.',
      L('function load() {', '  const rows = [1, 2, 3];', '  return { count: () => rows.length };', '}', 'const api = load();', 'console.log(api.count());', 'api.count = null;', 'console.log(api.count);'),
      '3\nnull',
    ),
    watch('Step through the snippet and watch `count`: `first` starts at 2 and prints 3, then 4, keeping its own `count`. `makeCounter()()` makes a new counter starting at 0 and prints 1.'),
    gotcha,
    recap(
      'A closure keeps access to the variables where it was created.',
      'Each call of the outer function makes fresh variables; closures see their current value.',
      'In loops, `let` gives each pass its own variable; `var` shares one.',
      'Closures made in one call share its variables; the variables live as long as a closure can be reached.',
    ),
  ],
  'js-this': [
    guess('What does this print?', L("const pet = { name: 'Tom', hi() { return this.name; } };", 'console.log(pet.hi());'), ['Tom', 'undefined', 'hi'], 0, 'Tom', 'Called as `pet.hi()`, the method gets `pet` as `this`, so `this.name` is Tom.'),
    explain(
      'The object before the dot',
      'Inside an ordinary function, `this` is decided by how the function is called, not where it was written. In a call like `obj.method()`, `this` is the object before the dot. A method is just a function stored in a property, so the same function can be stored in two objects: called through `holder`, it gets `holder` as `this`. In the example, the one `label` function returns Ravi through `user` and Kai through `holder`.',
      L('const user = {', "  name: 'Ravi',", '  label() { return this.name; },', '};', "const holder = { name: 'Kai', label: user.label };", 'console.log(user.label(), holder.label());'),
      'Ravi Kai',
    ),
    explain(
      'Detached calls lose this',
      'Taking a method out of its object and calling it bare, `const fn = obj.method; fn();`, leaves no object before the dot. `const { add } = counter;` does the same: it copies the `add` property into a variable of that name (Chapter 3 calls this destructuring). What `this` is then depends on the mode. In strict mode it is `undefined` and `this.count` throws a TypeError. In non-strict mode, the default for classic scripts, CommonJS files and the Run box, it is the global object, `globalThis` (an ordinary object, so `typeof globalThis` is \'object\'): `this.count += 1` is `undefined + 1`, which is NaN, on a global, and `counter.count` stays 0. Stage 2 and 3 repo files are strict.',
      L('const counter = { count: 0, add() { this.count += 1; } };', 'const { add } = counter;', 'add();', 'console.log(counter.count, globalThis.count);'),
      '0 NaN',
    ),
    explain(
      'Methods as callbacks',
      'Passing a method to another function is a detached call in disguise: `list.map(logger.format)` hands over only the function, and `map` calls it without an object before the dot, so `this` is lost. Two fixes: wrap the call in an arrow, `(m) => logger.format(m)`, so the method is still called through `logger`; or pass `logger.format.bind(logger)` (below). In the example both fixes print [app] go, while the plain version would print undefined go in non-strict code.',
      L('const logger = {', "  prefix: '[app]',", '  format(m) { return `${this.prefix} ${m}`; },', '};', "console.log(['go'].map((m) => logger.format(m))[0]);", "console.log(['go'].map(logger.format.bind(logger))[0]);", "console.log(['go'].map(logger.format)[0]);"),
      '[app] go\n[app] go\nundefined go',
    ),
    explain(
      'A function inside a method',
      'A function written inside a method is not the method. If it is an ordinary function, such as the callback `function (n) {...}` below, it is called bare by `map`, so it gets its own `this` (the global object or `undefined`), not the method\'s. Three fixes are common in older code. Copy `this` into a variable first, `var that = this` (multer does this), and use `that` inside. Bind the callback: `function () {...}.bind(this)` makes a copy whose `this` is the method\'s. Or use an arrow, which has no `this` of its own. The example prints one result from each.',
      L("const team = {", "  name: 'dev-',", "  list: ['a', 'b'],", '  viaThat() {', '    var that = this;', '    return this.list.map(function (n) { return that.name + n; });', '  },', '  viaBind() {', '    return this.list.map(function (n) { return this.name + n; }.bind(this));', '  },', '  viaArrow() { return this.list.map((n) => this.name + n); },', '};', 'console.log(team.viaThat()[0], team.viaBind()[1], team.viaArrow()[0]);'),
      'dev-a dev-b dev-a',
    ),
    explain(
      'call, apply and bind',
      'You can choose `this` yourself. `fn.call(obj, a, b)` calls `fn` with `obj` as `this` and the arguments listed; `fn.apply(obj, [a, b])` does the same with the arguments in an array. Both run `fn` at once, so `.call(this)` on a callback passes its result, not a function; use `bind` there. `fn.bind(obj)` doesn\'t call anything: it returns a new function whose `this` is fixed to `obj` for good. Nothing can change it later: binding it again, `call`, or calling it as a method of another object all still use the first object (only `new`, Chapter 3, ignores it). In the example every call of `a` returns A.',
      L('function tagOf() { return this.tag; }', "console.log(tagOf.call({ tag: 'E' }), tagOf.apply({ tag: 'F' }, []));", "const a = tagOf.bind({ tag: 'A' });", "const holder = { tag: 'C', tagOf: a };", "console.log(a(), a.bind({ tag: 'B' })(), holder.tagOf(), a.call({ tag: 'D' }));"),
      'E F\nA A A A',
    ),
    explain(
      'Arrows as methods',
      'An arrow function never gets its own `this`, so an arrow written as a property is no method: in `{ arrow: () => this.v }`, `this` is whatever `this` was where the object was written, not the object. And `call`, `apply` and `bind` cannot give an arrow another `this`. When a property must use its object, write it as a method, `method() {...}`. In the example `make` is called with `this` set to `{ v: 7 }`: `o.arrow()` reads that 7 even when called through `o` or with `call`, while `o.method()` reads `o.v`, 1, and `call` can replace it.',
      L('function make() {', '  return { v: 1, arrow: () => this.v, method() { return this.v; } };', '}', 'const o = make.call({ v: 7 });', 'console.log(o.arrow(), o.method());', 'console.log(o.arrow.call({ v: 9 }), o.method.call({ v: 9 }));'),
      '7 1\n7 9',
    ),
    watch('Step through the three calls: the same `label` function returns Ravi through `user`, Kai through `holder`, and Nia when `call` supplies `{ name: "Nia" }` as `this`.'),
    gotcha,
    recap(
      'For ordinary functions, `this` is set by the call: `obj.m()` uses `obj`.',
      'A detached call (`const f = obj.m; f()`), a method passed as a callback or a function inside a method loses it.',
      '`call` and `apply` set `this` for one call; `bind` fixes it for good.',
      'Arrow functions use the surrounding `this`, and `call` cannot change it.',
    ),
  ],
  'js-higher-order': [
    guess('What does this print?', L('const twice = (fn) => (x) => fn(fn(x));', 'const addThree = (n) => n + 3;', 'console.log(twice(addThree)(1));'), ['4', '7', '6'], 1, '7', '`twice(addThree)` makes a function that applies `addThree` two times: 1 + 3 + 3 = 7.'),
    explain(
      'Functions as values',
      'In JavaScript a function is a value, like a number: it can be stored in a variable, put in an array, passed to another function, or returned from one. A function passed to another function, to be called by it, is a callback. A function that takes or returns functions is called higher-order. `map` is one: it calls your callback once per item. In the example, `applyTo` receives `square` as `fn` and calls it with 5, so it prints 25.',
      L('const square = (n) => n * n;', 'function applyTo(value, fn) {', '  return fn(value);', '}', 'console.log(applyTo(5, square), [1, 2].map(square));'),
      '25 [ 1, 4 ]',
    ),
    explain(
      'Functions that make functions',
      'A function can build and return a new function, configured by its arguments: `makeAdder(10)` returns a function that adds 10 (a closure over `amount`; the next part names this idea). The returned function can pass all of its own arguments on: `(...args) => fn(...args)` collects them with rest and spreads them back into the call, so it works whatever the number of arguments. In the example, `logged` wraps `Math.max` (the largest of its arguments), prints a note, and returns the same result, 9.',
      L('const makeAdder = (amount) => (n) => n + amount;', 'console.log(makeAdder(10)(5));', 'const logged = (fn) => (...args) => {', "  console.log('calling with', args.length);", '  return fn(...args);', '};', 'console.log(logged(Math.max)(3, 9, 4));'),
      '15\ncalling with 3\n9',
    ),
    explain(
      'Partial application',
      'Giving a function some of its arguments ahead of time, to get a function that waits for the rest, is called partial application; `makeAdder(10)` does it by hand. For an existing function, `fn.bind(thisValue, a, b)` returns a copy with `a` and `b` already filled in, followed by whatever arguments the copy is later called with. The first argument is the `this` for the copy; use `null` when the function ignores `this`. Binding a bound copy again adds more arguments after the earlier ones; its `this` stays the first. In the example, `slab(4)` calls `volume(2, 3, 4)` and `slab(5)` calls `volume(2, 3, 5)`. Callbacks that need a fixed extra value are often built this way.',
      L('function volume(w, h, d) {', '  return w * h * d;', '}', 'const slab = volume.bind(null, 2, 3);', 'console.log(slab(4), slab(5));'),
      '24 30',
    ),
    explain(
      'Compose: right to left',
      'Composing functions joins them into one: `compose(outer, inner)` returns a function that runs `inner` first and passes its result to `outer`, like `outer(inner(x))`. Read it from the right. For any number of functions, compose is written with `reduceRight`, which works like `reduce` but walks the array from the last item to the first, so the last function listed runs first. In the example, `compose(inc, double)(5)` doubles 5 to 10, then adds 1: 11; `compose(double, inc)(5)` adds 1 first, then doubles: 12.',
      L('const compose = (...fns) => (x) => fns.reduceRight((acc, fn) => fn(acc), x);', 'const double = (n) => n * 2;', 'const inc = (n) => n + 1;', 'console.log(compose(inc, double)(5), compose(double, inc)(5));'),
      '11 12',
    ),
    explain(
      'Pipe: left to right',
      'A pipe is a compose that reads left to right: `pipe(f, g, h)` runs `f` first, then `g`, then `h`. It is written with `reduce`: the running result starts as the input, and each function in turn replaces it with its own result. To predict a pipe, push the input through the list in order. In the example, `pipe(inc, double)` turns 3 into 4, then 8; `pipe(double, inc)` turns 3 into 6, then 7.',
      L('const pipe = (...fns) => (input) => fns.reduce((acc, fn) => fn(acc), input);', 'const double = (n) => n * 2;', 'const inc = (n) => n + 1;', 'console.log(pipe(inc, double)(3), pipe(double, inc)(3));'),
      '8 7',
    ),
    explain(
      'Wrapping a function: once',
      'A wrapper can change when the wrapped function runs. `once(fn)` returns a function that calls `fn` the first time only, remembers the result in its closure, and returns that same result on every later call. Each `once(...)` has its own memory. The same guard protects callbacks that must run at most once, as multer\'s `called` flag does. In the example, `start(\'a\')` runs the work (count 1) and returns ran a; `start(\'b\')` returns ran a again without running anything; a separate `once` wrapper runs once on its own, so `count` ends at 2.',
      L('const once = (fn) => {', '  let done = false;', '  let value;', '  return (...args) => {', '    if (!done) { done = true; value = fn(...args); }', '    return value;', '  };', '};', 'let count = 0;', "const work = (x) => { count++; return 'ran ' + x; };", 'const start = once(work);', 'const other = once(work);', "console.log(start('a'), start('b'), other('c'), count);"),
      'ran a ran a ran c 2',
    ),
    watch('Step through `price(3)`: `compose(double, addTax)` runs `addTax` first, giving 5, then `double` turns it into 10. Then `typeof compose` prints function.'),
    gotcha,
    recap(
      'Functions are values: pass them (callbacks) and return them.',
      '`(...args) => fn(...args)` forwards every argument.',
      'Compose runs right to left (`reduceRight`); pipe runs left to right (`reduce`).',
      '`bind(null, a)` and `makeAdder(a)` are partial application; `once` runs a function at most once.',
    ),
  ],
};
