import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../js/pack.json', import.meta.url);
const pack = JSON.parse(readFileSync(file, 'utf8'));
const expectedResults = { 'js-values-copy': ['10', '12', 'false'] };
const records = [
  {
    id: 'js-types', title: 'Primitive types and typeof', prerequisites: ['js-values-copy'],
    mentalModel: '`typeof` reports a category for a value, but its categories are intentionally coarse. In particular, `typeof null` is `"object"`, arrays are objects, and functions report `"function"`. Use a more specific check when the distinction matters.',
    snippet: 'const values = [null, [], () => 1];\nfor (const value of values) {\n  console.log(typeof value);\n}\nconsole.log(typeof undefined);\nconsole.log(Array.isArray(values[1]));\n',
    expected: ['object', 'object', 'function', 'undefined', 'true'],
    gotcha: '`typeof null` returns `"object"` for historical reasons, and `typeof` cannot tell an array from an ordinary object.',
    mcq: { prompt: 'Why does the loop print `object` for both `null` and the empty array?', choices: ['Both values are arrays with no elements.', '`typeof` has a historical null result and groups arrays under object.', 'The loop converts every value to an object first.', 'An empty array is treated as null by `typeof`.'], correct: 1 },
    multi: { prompt: 'Which `typeof` results match the values in this lesson?', choices: ['`typeof null` is `"object"`.', '`typeof []` is `"object"`.', '`typeof (() => 1)` is `"function"`.', '`typeof undefined` is `"null"`.'], correct: [0, 1, 2] },
    short: { prompt: 'What exact string does `typeof undefined` produce?', accept: ['undefined'], match: 'exact' },
    fill: { prompt: 'Fill the expression that distinguishes an array from a plain object.\n\n```js\nconst isList = Array.___(value);\n```', blanks: [['isArray']] },
    spot: { prompt: 'This branch should run only for arrays. Click the line with the unreliable check.\n\n```js\nfunction label(value) {\n  if (typeof value === "object") {\n    return "list";\n  }\n  return "other";\n}\n```', lines: [2] },
  },
  {
    id: 'js-equality', title: 'Equality and coercion', prerequisites: ['js-types'],
    mentalModel: '`===` compares without converting operand types first. `==` applies a set of coercion rules before comparing, which can make values of different types compare equal. When reading code, identify both the operator and the actual operand types.',
    snippet: 'const count = 0;\nconst enabled = false;\nconsole.log(count == enabled);\nconsole.log(count === enabled);\nconsole.log(null == undefined);\nconsole.log(null === undefined);\n',
    expected: ['true', 'false', 'true', 'false'],
    gotcha: 'Loose equality has special cases such as `null == undefined`; it is not simply “convert both sides to numbers.”',
    mcq: { prompt: 'Why do the first two comparisons print different results?', choices: ['`==` permits a coercion between the number and boolean; `===` does not.', '`===` compares only object identity.', '`==` always treats false as zero, even for strict equality.', 'The first comparison changes `count` before the second runs.'], correct: 0 },
    multi: { prompt: 'Which statements are true for the comparisons shown?', choices: ['`0 == false` is true.', '`0 === false` is true.', '`null == undefined` is true.', '`null === undefined` is true.'], correct: [0, 2] },
    short: { prompt: 'What boolean value does `0 === false` produce?', accept: ['false'], match: 'text' },
    fill: { prompt: 'Complete the comparison that does not coerce operand types.\n\n```js\nconst sameTypeAndValue = left ___ right;\n```', blanks: [['===']] },
    spot: { prompt: 'The condition should accept only the number zero, not other coercible values. Click the line to review.\n\n```js\nfunction isZero(value) {\n  return value == 0;\n}\n```', lines: [2] },
  },
  {
    id: 'js-numbers', title: 'Numbers and floating-point arithmetic', prerequisites: ['js-types'],
    mentalModel: 'JavaScript uses binary floating-point for ordinary `Number` values. Many decimal fractions have no exact binary representation, so arithmetic can produce a nearby value rather than the decimal result a person expects. For currency, store integer minor units or use a decimal representation.',
    snippet: 'const total = 0.1 + 0.2;\nconsole.log(total === 0.3);\nconsole.log(total);\nconsole.log(Number.isInteger(4));\nconsole.log(Number.isSafeInteger(2 ** 53));\nconsole.log(Number.isSafeInteger(2 ** 53 - 1));\n',
    expected: ['false', '0.30000000000000004', 'true', 'false', 'true'],
    gotcha: 'Rounding the displayed value can hide the stored approximation; exact equality is often the wrong test for computed fractions.',
    mcq: { prompt: 'Why is `0.1 + 0.2 === 0.3` false?', choices: ['Addition rounds every result down to two decimal places.', 'The decimal inputs are approximated in binary floating-point.', '`0.3` is parsed as a string during comparison.', 'The equality operator changes the precision of the sum.'], correct: 1 },
    multi: { prompt: 'Which statements fit JavaScript `Number` behavior?', choices: ['Some decimal fractions are approximate in binary floating-point.', '`Number.isInteger(4)` returns true.', '`2 ** 53` is a safe integer.', '`Number.isSafeInteger(2 ** 53 - 1)` returns true.'], correct: [0, 1, 3] },
    short: { prompt: 'What does `Number.isSafeInteger(2 ** 53)` return?', accept: ['false'], match: 'text' },
    fill: { prompt: 'Complete the predicate used in this lesson to check for safe integer precision.\n\n```js\nconst safe = Number.___(amount);\n```', blanks: [['isSafeInteger']] },
    spot: { prompt: 'A money total should use exact cents. Click the line that introduces a binary fraction.\n\n```js\nfunction totalDollars(price, quantity) {\n  return price * quantity + 0.1;\n}\n```', lines: [2] },
  },
  {
    id: 'js-strings', title: 'Strings and template literals', prerequisites: ['js-types'],
    mentalModel: 'Strings are immutable primitive values. Concatenation and template literals produce new strings; they do not alter their inputs. A template literal interpolates expressions inside `${...}` and preserves ordinary whitespace and line breaks in its source.',
    snippet: 'const name = "Mira";\nconst greeting = `Hello, ${name}!`;\nconst padded = "  note  ";\nconst trimmed = padded.trim();\nconsole.log(greeting);\nconsole.log(padded.length, trimmed.length);\n',
    expected: ['Hello, Mira!', '8 4'],
    gotcha: '`trim()` returns a new string; it does not remove whitespace from the original string variable.',
    mcq: { prompt: 'After `const trimmed = padded.trim()`, what happens to `padded`?', choices: ['It now contains the trimmed text.', 'It still contains its original spaces; `trim` returned another string.', 'It becomes an array of the remaining characters.', 'It is set to `undefined` after the method call.'], correct: 1 },
    multi: { prompt: 'Which statements about this lesson are true?', choices: ['The template literal inserts the value of `name`.', '`trim()` mutates the original string.', 'The original `padded` string has length 8.', 'The trimmed result has length 4.'], correct: [0, 2, 3] },
    short: { prompt: 'How many characters are in `trimmed`?', accept: ['4'], match: 'number' },
    fill: { prompt: 'Fill the interpolation so the variable value appears in the string.\n\n```js\nconst greeting = `Hello, ___{name}!`;\n```', blanks: [['$']] },
    spot: { prompt: 'The code expects `padded` itself to lose its spaces. Click the line that makes that assumption.\n\n```js\nconst padded = "  note  ";\npadded.trim();\nconsole.log(padded.length);\n```', lines: [2] },
  },
  {
    id: 'js-scope', title: 'Bindings, scope, and hoisting', prerequisites: ['js-types'],
    mentalModel: 'A binding is visible only in the scope where it is declared and any nested scopes. `var` is function-scoped and initialized to `undefined` before its declaration runs; `let` and `const` are block-scoped and cannot be read before their declaration is initialized. Function declarations are available throughout their scope.',
    snippet: 'function inspect(flag) {\n  if (flag) {\n    var legacy = "function";\n    let local = "block";\n  }\n  console.log(legacy);\n  console.log(typeof local);\n}\ninspect(true);\n',
    expected: ['function', 'undefined'],
    gotcha: '`typeof` is safe for an undeclared identifier, but it still throws for a lexical binding in its temporal dead zone.',
    mcq: { prompt: 'Why does the final `typeof local` print `undefined` instead of throwing?', choices: ['`local` exists but is initialized to undefined.', '`local` is outside the `if` block, so that identifier is unresolvable there.', '`typeof` suppresses every scope error.', '`let` declarations are moved to the top of the function.'], correct: 1 },
    multi: { prompt: 'Which statements match the function shown?', choices: ['`legacy` is visible after the `if` block.', '`local` is visible after the `if` block.', '`var` is scoped to the containing function.', '`let` is scoped to the containing function.'], correct: [0, 2] },
    short: { prompt: 'What string does `console.log(legacy)` print?', accept: ['function'], match: 'exact' },
    fill: { prompt: 'Choose the declaration that limits a binding to the `if` block.\n\n```js\nif (ready) {\n  ___ message = "go";\n}\n```', blanks: [['let', 'const']] },
    spot: { prompt: 'The value is needed after the conditional block. Click its declaration, which gives it a narrower scope than the caller expects.\n\n```js\nfunction getMessage(ready) {\n  if (ready) {\n    let message = "go";\n  }\n  return message;\n}\n```', lines: [3] },
  },
  {
    id: 'js-functions', title: 'Function parameters, defaults, and rest', prerequisites: ['js-scope'],
    mentalModel: 'A default parameter is used when the argument is omitted or `undefined`, not for every falsy value. A rest parameter gathers remaining arguments into a new array and must be last. Functions return `undefined` when execution reaches the end without a return value.',
    snippet: 'function sumFrom(start = 0, ...values) {\n  return values.reduce((total, value) => total + value, start);\n}\nconsole.log(sumFrom(1, 2, 3));\nconsole.log(sumFrom(undefined, 4));\nconsole.log(sumFrom(null, 4));\n',
    expected: ['6', '4', '4'],
    gotcha: "`null` is an explicit argument, so it does not activate the default. In this example it becomes the reducer's initial value and numeric addition coerces it to zero.",
    mcq: { prompt: 'Why does `sumFrom(null, 4)` use `null` as the initial accumulator instead of the default `0`?', choices: ['Defaults apply only when the argument is omitted or undefined.', 'Rest parameters always replace the first argument.', '`null` is treated as an omitted argument in JavaScript.', 'The reducer ignores its initial accumulator.'], correct: 0 },
    multi: { prompt: 'Which statements are true for `sumFrom`?', choices: ['The default is used for `undefined`.', 'The default is used for `null`.', '`values` is an array of the arguments after `start`.', 'A rest parameter may appear before another required parameter.'], correct: [0, 2] },
    short: { prompt: 'What number does `sumFrom(1, 2, 3)` return?', accept: ['6'], match: 'number' },
    fill: { prompt: 'Complete the parameter that gathers remaining arguments into an array.\n\n```js\nfunction collect(...___) { return values; }\n```', blanks: [['values']] },
    spot: { prompt: 'This function is intended to return the computed total. Click the line where execution finishes without returning it.\n\n```js\nfunction total(values) {\n  values.reduce((sum, value) => sum + value, 0);\n}\n```', lines: [2] },
  },
  {
    id: 'js-arrows', title: 'Arrow functions', prerequisites: ['js-functions'],
    mentalModel: 'Arrow functions are expressions with concise syntax, and a single-expression body returns that expression implicitly. They do not create their own `this`, `arguments`, or constructible function behavior; they use the surrounding lexical context for `this`.',
    snippet: 'const scale = (value, factor) => value * factor;\nconst pairs = [[1, 2], [3, 4]];\nconst products = pairs.map(([left, right]) =>\n  scale(left, right)\n);\nconsole.log(products.join(","));\nconsole.log(scale.length);\n',
    expected: ['2,12', '2'],
    gotcha: 'Changing an expression-bodied arrow to a brace-bodied arrow requires an explicit `return` if its value should be returned.',
    mcq: { prompt: 'Why does the callback passed to `map` produce numbers without a `return` keyword?', choices: ['Arrow functions always return their last statement.', 'Its body is an expression, which is returned implicitly.', '`map` adds a return to every callback.', 'Array destructuring returns the product automatically.'], correct: 1 },
    multi: { prompt: 'Which statements about arrow functions are true?', choices: ['An expression body returns its value implicitly.', 'An arrow function has its own `this` binding.', 'An arrow function can be called with `new`.', 'An arrow uses the surrounding lexical `this`.'], correct: [0, 3] },
    short: { prompt: 'What is the value of `scale.length`?', accept: ['2'], match: 'number' },
    fill: { prompt: 'Complete the arrow so its expression is returned implicitly.\n\n```js\nconst double = value ___ value * 2;\n```', blanks: [['=>']] },
    spot: { prompt: 'The callback should return each doubled value. Click the line where the brace body omits that return.\n\n```js\nconst doubled = [1, 2, 3].map((value) => {\n  value * 2;\n});\n```', lines: [2] },
  },
  {
    id: 'js-closures', title: 'Closures', prerequisites: ['js-scope', 'js-functions'],
    mentalModel: 'A closure is a function together with access to the lexical bindings where it was created. Those bindings remain available after the outer call returns. Each invocation of a factory creates a fresh set of local bindings, while functions returned from the same invocation share those bindings.',
    snippet: 'function makeCounter(start = 0) {\n  let count = start;\n  return () => ++count;\n}\nconst first = makeCounter(2);\nconsole.log(first(), first());\nconsole.log(makeCounter()());\n',
    expected: ['3 4', '1'],
    gotcha: 'A closure preserves access to a binding, not a frozen snapshot of its current value.',
    mcq: { prompt: 'Why do the two calls to `first()` return successive values?', choices: ['The returned function shares `makeCounter`\'s local `count` binding.', 'The number 2 is stored in the function name.', 'Every arrow function shares one global counter.', '`console.log` increments the first argument.'], correct: 0 },
    multi: { prompt: 'Which statements are true about these counters?', choices: ['The first counter starts at 2.', 'Each call to `first` uses the same closed-over binding.', 'The separately created counter shares the first counter\'s binding.', 'The returned function increments before returning.'], correct: [0, 1, 3] },
    short: { prompt: 'What number does the first call to `first()` return?', accept: ['3'], match: 'number' },
    fill: { prompt: 'Complete the declaration so the returned function can update this binding.\n\n```js\nfunction makeCounter() {\n  ___ count = 0;\n  return () => ++count;\n}\n```', blanks: [['let', 'var']] },
    spot: { prompt: 'Each counter should keep an independent count. Click the declaration placed at a scope shared by all calls.\n\n```js\nlet count = 0;\nfunction makeCounter() {\n  return () => ++count;\n}\n```', lines: [1] },
  },
  {
    id: 'js-this', title: '`this`, methods, and binding', prerequisites: ['js-functions', 'js-arrows'],
    mentalModel: 'For an ordinary function, `this` is determined by how the function is called. A method call such as `object.method()` supplies `object` as `this`; extracting the method loses that receiver. `call`, `apply`, and `bind` can provide a receiver explicitly, while arrow functions capture `this` lexically.',
    snippet: 'const user = {\n  name: "Ravi",\n  label() { return this.name; },\n};\nconst detached = user.label;\nconsole.log(user.label());\nconsole.log(user.label.call({ name: "Nia" }));\n',
    expected: ['Ravi', 'Nia'],
    gotcha: 'A method is not permanently attached to its object; the call expression supplies its receiver.',
    mcq: { prompt: 'Why does the second call return `Nia`?', choices: ['`call` invokes `label` with the supplied object as its receiver.', '`call` changes the `name` property on `user`.', 'Methods always read the last object created.', '`this` is always the object containing the function source.'], correct: 0 },
    multi: { prompt: 'Which statements about the code are true?', choices: ['`user.label()` supplies `user` as `this`.', '`user.label.call(x)` supplies `x` as `this`.', 'Assigning `user.label` to `detached` permanently binds `user`.', 'An arrow function creates its own dynamic `this`.'], correct: [0, 1] },
    short: { prompt: 'What string does the first `console.log` print?', accept: ['Ravi'], match: 'exact' },
    fill: { prompt: 'Complete the method invocation that supplies `receiver` as `this`.\n\n```js\nconst result = method.___(receiver);\n```', blanks: [['call']] },
    spot: { prompt: 'The callback should keep `user` as its receiver after extraction. Click the line where it loses the method-call form.\n\n```js\nconst user = { name: "Ravi", label() { return this.name; } };\nconst show = user.label;\nconsole.log(show());\n```', lines: [2] },
  },
  {
    id: 'js-objects', title: 'Objects, descriptors, and accessors', prerequisites: ['js-values-copy', 'js-this'],
    mentalModel: 'An object property has a descriptor that controls whether it is writable, enumerable, or configurable. Accessor properties run getter or setter functions when read or assigned. A getter computes a value at access time, so it can reflect current state without storing a separate copy.',
    snippet: 'const meter = { _value: 3 };\nObject.defineProperty(meter, "value", {\n  get() { return this._value; },\n  set(next) { this._value = next; },\n  enumerable: true,\n});\nmeter.value = 5;\nconsole.log(meter.value);\nconsole.log(Object.keys(meter).join(","));\n',
    expected: ['5', '_value,value'],
    gotcha: 'Defining a property with `Object.defineProperty` defaults omitted descriptor flags to false; the literal getter above is explicitly enumerable.',
    mcq: { prompt: 'Why does reading `meter.value` produce 5 after `_value` changes?', choices: ['The getter reads the current `_value` when the property is accessed.', 'The getter stored 3 permanently when the object was created.', '`Object.keys` updates every numeric property.', 'Property reads automatically add five to the backing value.'], correct: 0 },
    multi: { prompt: 'Which statements match the object in the snippet?', choices: ['Reading `value` invokes its getter.', '`value` is enumerable in this descriptor.', '`value` is a data property that stores its own number.', 'The getter reads `_value` through `this`.'], correct: [0, 1, 3] },
    short: { prompt: 'What number does `meter.value` return after the increment?', accept: ['5'], match: 'number' },
    fill: { prompt: 'Complete the descriptor field that makes `value` appear in `Object.keys`.\n\n```js\nObject.defineProperty(meter, "value", {\n  enumerable: ___,\n});\n```', blanks: [['true']] },
    spot: { prompt: 'The property should be read-only by assignment. Click the descriptor setting that currently permits writes.\n\n```js\nObject.defineProperty(config, "mode", {\n  value: "safe",\n  writable: true,\n});\n```', lines: [3] },
  },
  {
    id: 'js-prototypes', title: 'Prototypes and classes', prerequisites: ['js-objects'],
    mentalModel: 'An object can inherit property lookup from another object through its prototype chain. Class methods are placed on the class prototype and shared by instances; constructors initialize each instance. `extends` links the subclass prototype to the parent prototype, while `super` calls the parent constructor or method. Private fields such as `#name` are accessible only inside the declaring class, and static members belong to the class itself rather than each instance.',
    snippet: 'class Animal {\n  static kind = "animal";\n  #name;\n  constructor(name) { this.#name = name; }\n  speak() { return `${this.#name} sound`; }\n}\nclass Dog extends Animal {\n  speak() { return super.speak() + " bark"; }\n}\nconst pet = new Dog("Milo");\nconsole.log(pet.speak());\nconsole.log(Object.getPrototypeOf(Dog.prototype) === Animal.prototype);\nconsole.log(Animal.kind);\n',
    expected: ['Milo sound bark', 'true', 'animal'],
    gotcha: 'A method found through the prototype is still called with the instance as `this` when invoked as `pet.method()`.',
    mcq: { prompt: 'Where does the inherited `Animal` method lookup continue from `Dog.prototype`?', choices: ['Directly on every `Dog` instance as an own property.', 'On `Animal.prototype` through the prototype chain.', 'On the global object after each call.', 'In the constructor source text only.'], correct: 1 },
    multi: { prompt: 'Which statements about `Dog` and `Animal` are true?', choices: ['`Dog` instances inherit from `Dog.prototype`.', '`Dog.prototype` inherits from `Animal.prototype`.', 'Code outside `Animal` can read `pet.#name` directly.', '`Animal.kind` is a static property on the class.'], correct: [0, 1, 3] },
    short: { prompt: 'What string does `pet.speak()` return?', accept: ['Milo sound bark'], match: 'exact' },
    fill: { prompt: 'Complete the class declaration to inherit from `Animal`.\n\n```js\nclass Dog ___ Animal {}\n```', blanks: [['extends']] },
    spot: { prompt: 'The subclass should preserve the parent initialization. Click the constructor line that omits it.\n\n```js\nclass NamedDog extends Animal {\n  constructor(name) {\n    this.name = name;\n  }\n}\n```', lines: [3] },
  },
  {
    id: 'js-arrays', title: 'Arrays and iteration methods', prerequisites: ['js-functions', 'js-values-copy'],
    mentalModel: '`map` transforms each element into a new array, `filter` keeps matching elements, and `reduce` accumulates a result. These methods do not mutate the source array by themselves, but callbacks can mutate shared values. A numeric sort needs a comparator because the default order is based on string representations.',
    snippet: 'const scores = [8, 2, 11];\nconst doubled = scores.map((score) => score * 2);\nconst passing = doubled.filter((score) => score >= 10);\nconst total = passing.reduce((sum, score) => sum + score, 0);\nconsole.log(scores.join(","));\nconsole.log(passing.join(","), total);\n',
    expected: ['8,2,11', '16,22 38'],
    gotcha: 'Calling `sort()` without a comparator sorts values as strings, so numeric arrays can end up in an unexpected order.',
    mcq: { prompt: 'Why does `scores` still contain `8,2,11` after the pipeline?', choices: ['`map` and `filter` produce new arrays and do not mutate their receiver.', '`reduce` restores the original array after each pass.', 'Arrays are immutable in JavaScript.', 'The callbacks ran on a copy made by `console.log`.'], correct: 0 },
    multi: { prompt: 'Which statements about this pipeline are true?', choices: ['`doubled` is a new array.', '`passing` keeps values at least 10.', '`total` is the sum of the values in `passing`.', '`scores` is sorted in place.'], correct: [0, 1, 2] },
    short: { prompt: 'What number is stored in `total`?', accept: ['38'], match: 'number' },
    fill: { prompt: 'Complete the callback method that retains elements meeting a condition.\n\n```js\nconst passing = doubled.___((score) => score >= 10);\n```', blanks: [['filter']] },
    spot: { prompt: 'The numbers should sort in ascending numeric order. Click the line that uses the default string ordering.\n\n```js\nconst values = [2, 10, 3];\nvalues.sort();\n```', lines: [2] },
  },
  {
    id: 'js-collections', title: 'Map, Set, and WeakMap', prerequisites: ['js-objects', 'js-arrays'],
    mentalModel: '`Map` stores key-value pairs with keys of any type and preserves insertion order. `Set` stores unique values. `WeakMap` keys must be objects and are weakly held, so entries do not keep their keys alive; it is not iterable and has no `size` property.',
    snippet: 'const key = { id: 1 };\nconst map = new Map([[key, "first"]]);\nmap.set(key, "updated");\nconst tags = new Set(["new", "new", "used"]);\nconst weak = new WeakMap([[key, true]]);\nconsole.log(map.size, map.get(key));\nconsole.log(tags.size, weak.get(key));\n',
    expected: ['1 updated', '2 true'],
    gotcha: 'A `Map` compares object keys by identity, not by matching their property contents.',
    mcq: { prompt: 'Why does `map.size` remain 1 after the second `set` call?', choices: ['The same object key updates its existing entry.', '`Map` rejects all repeated calls to `set`.', 'The second call deletes the first key.', 'Object keys are converted to their `id` values.'], correct: 0 },
    multi: { prompt: 'Which statements about these collections are true?', choices: ['The `Set` contains two unique strings.', '`Map` can use an object as a key.', '`WeakMap` can be iterated with `for...of`.', '`WeakMap` keys must be objects.'], correct: [0, 1, 3] },
    short: { prompt: 'How many unique values are in `tags`?', accept: ['2'], match: 'number' },
    fill: { prompt: 'Complete the collection constructor that stores unique values.\n\n```js\nconst unique = new ___([1, 1, 2]);\n```', blanks: [['Set']] },
    spot: { prompt: 'The caller expects the lookup to find the entry because the objects have matching fields. Click the line where identity differs.\n\n```js\nconst first = { id: 1 };\nconst second = { id: 1 };\nconst values = new Map([[first, "a"]]);\nconsole.log(values.get(second));\n```', lines: [4] },
  },
  {
    id: 'js-destructuring', title: 'Destructuring, spread, and nullish operators', prerequisites: ['js-objects', 'js-arrays'],
    mentalModel: 'Destructuring reads values from arrays or objects into bindings; rest collects remaining properties or elements. Optional chaining stops property access when its left side is nullish, and `??` uses its fallback only for `null` or `undefined`, unlike `||`, which also falls back for other falsy values.',
    snippet: 'const settings = { retries: 0, theme: null, extra: true };\nconst { retries, ...rest } = settings;\nconst theme = settings.theme ?? "light";\nconst retryLimit = retries || 3;\nconsole.log(theme, retryLimit);\nconsole.log(rest.extra, settings.missing?.value);\n',
    expected: ['light 3', 'true undefined'],
    gotcha: '`||` treats zero as missing, while `??` preserves zero and falls back only for nullish values.',
    mcq: { prompt: 'Why is `retryLimit` 3 even though `retries` is 0?', choices: ['`||` treats 0 as falsy and selects its right operand.', '`??` replaces all numbers with the fallback.', 'Destructuring converts 0 to undefined.', '`settings` has no `retries` property.'], correct: 0 },
    multi: { prompt: 'Which statements are true for the code?', choices: ['`rest` contains the `extra` property.', '`theme` becomes `"light"`.', '`settings.missing?.value` throws when `missing` is undefined.', '`retries` remains the number 0.'], correct: [0, 1, 3] },
    short: { prompt: 'What string does the first `console.log` print?', accept: ['light 3'], match: 'exact' },
    fill: { prompt: 'Complete the operator that falls back only for null or undefined.\n\n```js\nconst theme = settings.theme ___ "light";\n```', blanks: [['??']] },
    spot: { prompt: 'This access should safely produce undefined when `user.profile` is missing. Click the line that can throw.\n\n```js\nfunction city(user) {\n  return user.profile.city;\n}\n```', lines: [2] },
  },
  {
    id: 'js-modules', title: 'Modules and live bindings', prerequisites: ['js-scope', 'js-closures'],
    mentalModel: 'An ES module has its own top-level scope. An exported binding is live: importers observe the current value of that binding rather than a one-time copied snapshot. Imports are read-only views, and cyclic imports can expose bindings before their initialization is complete.',
    snippet: 'function createModule() {\n  let current = 1;\n  return {\n    read: () => current,\n    advance: () => { current += 1; },\n  };\n}\nconst counterModule = createModule();\nconsole.log(counterModule.read());\ncounterModule.advance();\nconsole.log(counterModule.read());\n',
    expected: ['1', '2'],
    gotcha: 'An exported `let` binding is live, but an importing module cannot assign to the imported name.',
    mcq: { prompt: 'What aspect of the returned module-like object mirrors a live binding?', choices: ['`read` retrieves the current value from the same closed-over binding.', '`read` stores a copy of `current` when the object is created.', '`advance` changes the function object instead of the binding.', 'The module object causes every number to be shared globally.'], correct: 0 },
    multi: { prompt: 'Which statements about ES modules are true?', choices: ['Each module has its own top-level scope.', 'An import is a writable local copy of the exported binding.', 'An importer observes later updates to a live exported binding.', 'Circular dependencies can expose not-yet-initialized bindings.'], correct: [0, 2, 3] },
    short: { prompt: 'What number does the second `read()` return?', accept: ['2'], match: 'number' },
    fill: { prompt: 'Complete the declaration form that exposes a binding to another module.\n\n```js\n___ const answer = 42;\n```', blanks: [['export']] },
    spot: { prompt: 'The importer should only read this binding. Click the line that attempts to assign to an imported name.\n\n```js\nimport { status } from "./state.js";\nstatus = "ready";\nconsole.log(status);\n```', lines: [2] },
  },
  {
    id: 'js-errors', title: 'Errors, exceptions, and finally', prerequisites: ['js-functions'],
    mentalModel: '`throw` transfers control to the nearest matching `catch`, skipping the rest of the current `try` block. A `finally` block runs whether the try succeeds or throws, unless execution is terminated in an unusual way. Throwing a meaningful `Error` subtype lets callers distinguish failure categories.',
    snippet: 'function parseCount(text) {\n  try {\n    if (text === "") throw new RangeError("empty");\n    return Number(text);\n  } catch (error) {\n    console.log(error.name);\n  } finally {\n    console.log("checked");\n  }\n}\nparseCount("");\n',
    expected: ['RangeError', 'checked'],
    gotcha: 'A `return` from `finally` can override a pending return or suppress a thrown error, so avoid control flow there.',
    mcq: { prompt: 'Why does `checked` print after the `RangeError` is caught?', choices: ['The `finally` block runs after the catch handler completes.', 'The `throw` statement skips all remaining blocks.', '`console.log` automatically prints every `Error` twice.', 'The `catch` block rethrows the error after logging.'], correct: 0 },
    multi: { prompt: 'Which statements match the function?', choices: ['The thrown value is an instance of `RangeError`.', 'The `return Number(text)` runs for the empty string.', '`finally` runs after the catch handler.', 'The catch handler logs the error name.'], correct: [0, 2, 3] },
    short: { prompt: 'What error name is printed?', accept: ['RangeError'], match: 'exact' },
    fill: { prompt: 'Complete the block that runs whether the try succeeds or throws.\n\n```js\ntry { work(); } ___ { cleanup(); }\n```', blanks: [['finally']] },
    spot: { prompt: 'The caller needs the validation error to propagate. Click the line that returns instead of rethrowing it.\n\n```js\ntry {\n  validate(input);\n} catch (error) {\n  return null;\n}\n```', lines: [4] },
  },
  {
    id: 'js-iterators', title: 'Iterators and generators', prerequisites: ['js-functions', 'js-arrays'],
    mentalModel: 'An iterator returns an object with a `next()` method; each call yields an object with `value` and `done`. A generator function creates an iterator whose execution pauses at each `yield` and resumes on the next call. The sequence is produced lazily rather than all at once.',
    snippet: 'function* ids() {\n  yield 4;\n  yield 7;\n}\nconst sequence = ids();\nconsole.log(sequence.next().value);\nconsole.log(sequence.next().done);\nconsole.log(sequence.next().done);\n',
    expected: ['4', 'false', 'true'],
    gotcha: 'Calling a generator function creates an iterator; its body does not run through all yields immediately.',
    mcq: { prompt: 'Why is `done` false on the second call but true on the third?', choices: ['The second call yields the final value; the next call has exhausted the sequence.', 'A generator permits only two calls to `next`.', '`done` is based on whether the yielded value is a number.', 'The first call permanently sets `done` to false.'], correct: 0 },
    multi: { prompt: 'Which statements about `sequence` are true?', choices: ['The generator body starts when `next()` is called.', 'The first `next()` yields value 4.', 'The second `next()` has `done: true`.', 'The iterator can resume after a `yield`.'], correct: [0, 1, 3] },
    short: { prompt: 'What number is yielded by the first `next()` call?', accept: ['4'], match: 'number' },
    fill: { prompt: 'Complete the keyword that pauses a generator and provides its next value.\n\n```js\nfunction* values() {\n  ___ 9;\n}\n```', blanks: [['yield']] },
    spot: { prompt: 'This generator should provide a value before it is exhausted. Click the line that reports completion immediately.\n\n```js\nfunction* values() {\n  return 9;\n}\n```', lines: [2] },
  },
  {
    id: 'js-event-loop', title: 'Event loop, tasks, and microtasks', prerequisites: ['js-promises'],
    mentalModel: 'Synchronous code on the current call stack runs first. Promise reactions are queued as microtasks and are drained after the current stack empties. Timer callbacks are tasks, which run in a later event-loop turn after the microtask queue has been processed.',
    snippet: 'console.log("sync");\nsetTimeout(() => console.log("task"), 0);\nPromise.resolve().then(() => console.log("microtask"));\nconsole.log("end");\n',
    expected: ['sync', 'end', 'microtask', 'task'],
    gotcha: 'A zero-delay timer does not run inline; it schedules a task after the current stack and queued microtasks.',
    mcq: { prompt: 'Why does `microtask` print before `task`?', choices: ['Promise reactions drain before the timer task runs.', 'Timers always have a positive delay of exactly one second.', '`then` runs synchronously inside `Promise.resolve`.', 'The task callback is canceled by the second log.'], correct: 0 },
    multi: { prompt: 'Which ordering claims match the event loop?', choices: ['Both synchronous logs occur before the microtask.', 'The promise callback is a microtask.', 'The timer callback is a task.', 'The timer callback runs before the current stack finishes.'], correct: [0, 1, 2] },
    short: { prompt: 'Which word is printed third?', accept: ['microtask'], match: 'exact' },
    fill: { prompt: 'Complete the scheduling method that queues a promise reaction.\n\n```js\nPromise.resolve().___(() => work());\n```', blanks: [['then']] },
    spot: { prompt: 'The developer expects this callback to run before the next synchronous statement. Click the line that schedules it for later.\n\n```js\nsetTimeout(() => console.log("later"), 0);\nconsole.log("now");\n```', lines: [1] },
  },
  {
    id: 'js-promises', title: 'Promises and error propagation', prerequisites: ['js-functions', 'js-errors'],
    mentalModel: 'A promise represents a result that may become fulfilled or rejected. A `then` handler returns a new promise, and its return value becomes the next fulfillment value; a thrown error or rejected promise moves the chain to rejection. `all`, `allSettled`, and `race` differ in how they combine input outcomes.',
    snippet: 'const result = Promise.resolve(2)\n  .then((value) => value + 3)\n  .then((value) => value * 2);\nresult.then((value) => console.log(value));\nconsole.log("scheduled");\n',
    expected: ['scheduled', '10'],
    gotcha: 'Forgetting to return a value from a `then` handler makes the next handler receive `undefined`.',
    mcq: { prompt: 'Why does the final handler receive 10?', choices: ['Each handler returns the value used as the next handler input.', '`then` reruns the original promise until its value is 10.', 'The promise automatically adds 3 and then doubles every result.', 'The last handler reads a global variable named `value`.'], correct: 0 },
    multi: { prompt: 'Which statements about the chain are true?', choices: ['The first handler returns 5.', 'The second handler returns 10.', 'The `result` promise is already fulfilled synchronously before the handlers run.', '`scheduled` prints before the promise reactions.'], correct: [0, 1, 3] },
    short: { prompt: 'What number is printed by the final promise handler?', accept: ['10'], match: 'number' },
    fill: { prompt: 'Complete the combinator that rejects as soon as one input rejects.\n\n```js\nconst combined = Promise.___([first, second]);\n```', blanks: [['all']] },
    spot: { prompt: 'The caller expects the error to reach its catch handler. Click the handler that swallows it by returning a normal value.\n\n```js\nloadData()\n  .then((data) => render(data))\n  .catch((error) => {\n    console.log(error);\n    return null;\n  })\n  .then(showSuccess);\n```', lines: [5] },
  },
  {
    id: 'js-async', title: 'Async/await and concurrency', prerequisites: ['js-promises', 'js-event-loop'],
    mentalModel: 'An `async` function always returns a promise. `await` pauses only that async function until the awaited value settles; it does not block the entire event loop. Sequential awaits wait one after another, while starting multiple promises before awaiting them can run independent work concurrently.',
    snippet: 'async function readPair() {\n  const first = await Promise.resolve("A");\n  const second = await Promise.resolve("B");\n  return first + second;\n}\nreadPair().then(console.log);\nconsole.log("started");\n',
    expected: ['started', 'AB'],
    gotcha: 'Calling an async function without awaiting or handling its returned promise can leave rejection unobserved by the caller.',
    mcq: { prompt: 'Why does `started` print before `AB`?', choices: ['The async function yields at `await`, letting synchronous code continue.', '`await` blocks until all JavaScript code has finished.', '`then` runs before the async function starts.', '`console.log` sorts outputs alphabetically.'], correct: 0 },
    multi: { prompt: 'Which statements about `readPair` are true?', choices: ['Calling it returns a promise.', 'The two awaits are sequential.', 'The function returns the string `AB` synchronously.', 'The outer synchronous code continues while it is suspended.'], correct: [0, 1, 3] },
    short: { prompt: 'What string is passed to the final `console.log`?', accept: ['AB'], match: 'exact' },
    fill: { prompt: 'Complete the keyword that waits for a promise inside an async function.\n\n```js\nconst value = ___ Promise.resolve(4);\n```', blanks: [['await']] },
    spot: { prompt: 'The function intends to return the fetched value, not a promise that has not been resolved by it. Click the line missing the wait.\n\n```js\nasync function getValue() {\n  const value = loadValue();\n  return value;\n}\n```', lines: [2] },
  },
  {
    id: 'js-higher-order', title: 'Higher-order functions and composition', prerequisites: ['js-functions', 'js-arrows'],
    mentalModel: 'A higher-order function accepts a function, returns one, or both. Composition connects small functions so the output of one becomes the input of another. Callbacks are values: they can be stored, passed, and invoked later by the receiving function.',
    snippet: 'const addTax = (amount) => amount + 2;\nconst double = (amount) => amount * 2;\nconst compose = (outer, inner) => (value) => outer(inner(value));\nconst price = compose(double, addTax);\nconsole.log(price(3));\nconsole.log(typeof compose);\n',
    expected: ['10', 'function'],
    gotcha: 'Composition order matters: `compose(outer, inner)` runs `inner` first, then passes its result to `outer`.',
    mcq: { prompt: 'Why does `price(3)` produce 10?', choices: ['Composition applies `addTax` first, then doubles that result.', 'Composition doubles first, then adds tax twice.', '`compose` adds both function source strings.', 'The input is ignored and the outer function receives 10.'], correct: 0 },
    multi: { prompt: 'Which statements about `compose` are true?', choices: ['It returns a function.', 'It accepts two function arguments.', 'The inner function receives the final output.', 'The returned function passes its input through both functions.'], correct: [0, 1, 3] },
    short: { prompt: 'What number does `price(3)` return?', accept: ['10'], match: 'number' },
    fill: { prompt: 'Complete the call so `outer` receives the result of `inner(value)`.\n\n```js\nouter(___(value));\n```', blanks: [['inner']] },
    spot: { prompt: 'The composed function should return the computed result. Click the line that omits a return.\n\n```js\nconst compose = (outer, inner) => (value) => {\n  outer(inner(value));\n};\n```', lines: [2] },
  },
  {
    id: 'js-immutability', title: 'Immutability patterns', prerequisites: ['js-values-copy', 'js-arrays', 'js-destructuring'],
    mentalModel: 'An immutable update creates new containers along the path to changed data while retaining unchanged values. This makes the state transition visible by identity and avoids surprising changes through shared references. A shallow copy still shares any nested objects that were not copied.',
    snippet: 'const state = { user: { name: "Ari" }, count: 1 };\nconst next = { ...state, count: state.count + 1 };\nconsole.log(state.count, next.count);\nconsole.log(state === next);\nconsole.log(state.user === next.user);\n',
    expected: ['1 2', 'false', 'true'],
    gotcha: 'A shallow immutable update can safely replace a top-level property while still sharing nested objects.',
    mcq: { prompt: 'Why is `state.user === next.user` true?', choices: ['The spread copies the outer object but reuses the unchanged nested reference.', 'The update assigns the same outer object to both variables.', 'Nested properties are always deep-cloned and then compared equal.', 'Strict equality compares object properties instead of identity.'], correct: 0 },
    multi: { prompt: 'Which statements match this update?', choices: ['`next` is a different outer object from `state`.', '`state.count` remains 1.', '`next.count` is 2.', '`state.user` and `next.user` are separate objects.'], correct: [0, 1, 2] },
    short: { prompt: 'What number is stored in `next.count`?', accept: ['2'], match: 'number' },
    fill: { prompt: 'Complete the immutable update that preserves the other state properties.\n\n```js\nconst next = { ___state, count: 2 };\n```', blanks: [['...']] },
    spot: { prompt: 'The update should leave the original count unchanged. Click the line that mutates the original object.\n\n```js\nfunction increment(state) {\n  state.count += 1;\n  return state;\n}\n```', lines: [2] },
  },
  {
    id: 'js-json', title: 'JSON and serialization pitfalls', prerequisites: ['js-objects', 'js-types'],
    mentalModel: '`JSON.stringify` serializes JSON-compatible data, not arbitrary JavaScript state. Object properties whose values are `undefined` are omitted, `NaN` becomes `null`, and dates serialize as ISO strings. Parsing JSON creates data values but does not restore custom prototypes, methods, or special numeric values.',
    snippet: 'const record = { score: NaN, hidden: undefined, when: new Date("2024-01-02T00:00:00Z") };\nconst text = JSON.stringify(record);\nconst restored = JSON.parse(text);\nconsole.log(text);\nconsole.log(Object.hasOwn(restored, "hidden"));\nconsole.log(restored.score);\n',
    expected: ['{"score":null,"when":"2024-01-02T00:00:00.000Z"}', 'false', 'null'],
    gotcha: 'A JSON round trip is lossy for values such as `undefined`, `NaN`, functions, and class instances.',
    mcq: { prompt: 'Why is `hidden` absent after parsing the serialized text?', choices: ['`undefined` object properties are omitted by `JSON.stringify`.', '`JSON.parse` removes every property named hidden.', '`Object.hasOwn` ignores string keys.', 'Dates prevent the rest of the object from serializing.'], correct: 0 },
    multi: { prompt: 'Which transformations occur during this serialization?', choices: ['The `hidden` property is omitted.', '`NaN` is serialized as `null`.', 'The date becomes an ISO string.', 'The parsed `score` becomes `NaN` again.'], correct: [0, 1, 2] },
    short: { prompt: 'What value does `restored.score` contain?', accept: ['null'], match: 'text' },
    fill: { prompt: 'Complete the standard method that converts a value to JSON text.\n\n```js\nconst text = JSON.___(record);\n```', blanks: [['stringify']] },
    spot: { prompt: 'The consumer expects the function to survive the JSON round trip. Click the serialization line that drops it.\n\n```js\nconst payload = { run() { return 1; }, id: 7 };\nconst text = JSON.stringify(payload);\nconst restored = JSON.parse(text);\nrestored.run();\n```', lines: [2] },
  },
  {
    id: 'js-regex', title: 'Reading regular expressions', prerequisites: ['js-strings'],
    mentalModel: 'A regular expression pattern describes text structure. Anchors such as `^` and `$` constrain a match to the start and end; groups capture portions of a match; quantifiers such as `+` require one or more repetitions. Flags change matching behavior, and `g`/`y` expressions carry mutable `lastIndex` state.',
    snippet: 'const pattern = /^item-(\\d+)$/;\nconst match = pattern.exec("item-42");\nconsole.log(match[0]);\nconsole.log(match[1]);\nconsole.log(pattern.test("item-x"));\n',
    expected: ['item-42', '42', 'false'],
    gotcha: 'Global and sticky regular expressions are stateful across repeated `test` or `exec` calls because of `lastIndex`.',
    mcq: { prompt: 'What does the capture group `\\d+` contribute to `match[1]`?', choices: ['The full string including its prefix.', 'The one-or-more digit sequence after `item-`.', 'Only the final dollar-sign anchor.', 'The text before the start anchor.'], correct: 1 },
    multi: { prompt: 'Which statements about this pattern are true?', choices: ['`^` anchors the match at the start.', '`$` anchors the match at the end.', '`\\d+` captures one or more digits.', 'The pattern accepts `item-x`.'], correct: [0, 1, 2] },
    short: { prompt: 'What string is captured in `match[1]`?', accept: ['42'], match: 'exact' },
    fill: { prompt: 'Complete the regular expression token that means one or more digits.\n\n```js\nconst pattern = /^(\\d___)$/;\n```', blanks: [['+']] },
    spot: { prompt: 'The validation should require the whole string to match. Click the line missing the end anchor.\n\n```js\nconst pattern = /^item-\\d+/;\npattern.test("item-4-extra");\n```', lines: [1] },
  },
  {
    id: 'js-dates', title: 'Dates, time zones, and instants', prerequisites: ['js-types', 'js-numbers'],
    mentalModel: 'A JavaScript `Date` represents an instant as milliseconds from the Unix epoch; local-time getters interpret that instant in the host time zone. ISO strings with `Z` or an explicit offset identify an instant, while date-only strings have their own parsing rules. Store instants consistently and format for a named time zone at the presentation boundary.',
    snippet: 'const instant = new Date("2024-01-02T00:00:00+05:30");\nconsole.log(instant.toISOString());\nconsole.log(instant.getTime());\nconst sameInstant = new Date("2024-01-01T18:30:00Z");\nconsole.log(instant.getTime() === sameInstant.getTime());\n',
    expected: ['2024-01-01T18:30:00.000Z', '1704133800000', 'true'],
    gotcha: 'Local-time getters depend on the machine time zone, so their output is unsuitable for deterministic cross-zone checks.',
    mcq: { prompt: 'Why do the two differently written timestamps compare as the same instant?', choices: ['Their explicit offsets resolve to the same UTC time.', 'JavaScript ignores all time-zone offsets.', 'Date equality compares the original input strings.', 'The first date is rounded to the nearest day.'], correct: 0 },
    multi: { prompt: 'Which statements about these timestamps are true?', choices: ['The first string includes an explicit UTC offset.', '`toISOString()` formats the instant in UTC.', 'The date stores the original time-zone name.', 'Both dates have the same millisecond timestamp.'], correct: [0, 1, 3] },
    short: { prompt: 'What is the final comparison result?', accept: ['true'], match: 'text' },
    fill: { prompt: 'Complete the method that emits a date as an ISO UTC string.\n\n```js\nconst text = instant.___();\n```', blanks: [['toISOString']] },
    spot: { prompt: 'The application needs a UTC representation independent of the machine zone. Click the line that uses local-time output.\n\n```js\nconst instant = new Date("2024-01-02T00:00:00Z");\nconst label = instant.toString();\n```', lines: [2] },
  },
  {
    id: 'js-bug-patterns', title: 'Common bugs in real code', prerequisites: ['js-numbers', 'js-arrays', 'js-closures', 'js-async'],
    mentalModel: 'Many bugs come from a small mismatch between the programmer’s mental model and actual execution: inclusive bounds that visit one extra index, shared mutable state, stale captured values, floating-point currency, accidental string concatenation, or a missing return. Trace the concrete value through the exact path before proposing a fix.',
    snippet: 'const prices = [125, 250];\nlet total = 0;\nfor (let index = 0; index <= prices.length; index++) {\n  total += prices[index];\n}\nconsole.log(total);\nconsole.log(Number.isNaN(total));\n',
    expected: ['NaN', 'true'],
    gotcha: 'An out-of-range array read returns `undefined`; adding it to a number produces `NaN`, which can contaminate later calculations.',
    mcq: { prompt: 'Why does the loop total become `NaN`?', choices: ['The final iteration reads beyond the last array element and adds undefined.', 'The array values are too large for JavaScript integers.', '`console.log` changes the total during output.', 'The loop executes only for indexes present in the array.'], correct: 0 },
    multi: { prompt: 'Which statements about the loop are true?', choices: ['The last valid index is 1.', 'The loop runs with index 2.', 'Reading `prices[2]` returns `undefined`.', 'The `<=` condition stops before index 2.'], correct: [0, 1, 2] },
    short: { prompt: 'What boolean value does `Number.isNaN(total)` return?', accept: ['true'], match: 'text' },
    fill: { prompt: 'Complete the loop condition so it stops before the length index.\n\n```js\nfor (let index = 0; index ___ prices.length; index++) {}\n```', blanks: [['<']] },
    spot: { prompt: 'The loop should visit each array element exactly once. Click the condition that permits an extra iteration.\n\n```js\nfor (let index = 0; index <= prices.length; index++) {\n  total += prices[index];\n}\n```', lines: [1] },
  },
];

for (const record of records) {
  expectedResults[record.id] = record.expected;
  const lessonId = `js-lesson-${record.id.slice(3)}`;
  const questionIds = Array.from({ length: 6 }, (_, index) => `js-s1-${record.id.slice(3)}-q${String(index + 1).padStart(2, '0')}`);
  const concept = pack.concepts.find((item) => item.id === record.id);
  const nextConcept = { id: record.id, language: 'js', title: record.title, prerequisites: record.prerequisites, stage: 1 };
  if (concept) Object.assign(concept, nextConcept);
  else pack.concepts.push(nextConcept);
  const lesson = pack.lessons.find((item) => item.id === lessonId);
  const nextLesson = { id: lessonId, conceptId: record.id, mentalModel: record.mentalModel, snippet: record.snippet, gotcha: record.gotcha, questionIds };
  if (lesson) Object.assign(lesson, nextLesson);
  else pack.lessons.push(nextLesson);
  pack.questions = pack.questions.filter((question) => !questionIds.includes(question.id));
  const [q1, q2, q3, q4, q5, q6] = questionIds;
  pack.questions.push(
    { id: q1, conceptIds: [record.id], stage: 1, type: 'predict_output', prompt: 'Predict each line printed by the lesson snippet, in order.', answerKey: null, hints: ['Track the value and its type at the first operation.', 'Follow each statement in order.'], difficulty: 1 },
    { id: q2, conceptIds: [record.id], stage: 1, type: 'mcq', prompt: record.mcq.prompt, choices: record.mcq.choices, answerKey: { correct: record.mcq.correct }, hints: ['Identify what operation or rule the prompt is testing.', 'Trace the relevant values before choosing.'], difficulty: 1 },
    { id: q3, conceptIds: [record.id], stage: 1, type: 'multi_select', prompt: record.multi.prompt, choices: record.multi.choices, answerKey: { correct: record.multi.correct }, hints: ['Check each statement independently against JavaScript behavior.', 'Pay attention to the exact value and operator in each choice.'], difficulty: 2 },
    { id: q4, conceptIds: [record.id], stage: 1, type: 'short_answer', prompt: record.short.prompt, answerKey: { accept: record.short.accept, match: record.short.match }, hints: ['Evaluate the expression before answering.', 'Use the value produced by the named operation.'], difficulty: 2 },
    { id: q5, conceptIds: [record.id], stage: 1, type: 'fill_blank', prompt: record.fill.prompt, answerKey: { blanks: record.fill.blanks }, hints: ['Recall the operation used for this purpose.', 'Check the spelling and punctuation of the expression.'], difficulty: 2 },
    { id: q6, conceptIds: [record.id], stage: 1, type: 'spot_error', prompt: record.spot.prompt, answerKey: { lines: record.spot.lines }, hints: ['Compare the stated expectation with what the code actually does.', 'Inspect the operation most directly related to that difference.'], difficulty: 3 },
  );
}

for (const lesson of pack.lessons) {
  lesson.questionIds.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}
const conceptOrder = new Map(pack.concepts.map((concept, index) => [concept.id, index]));
const mcqs = pack.questions.filter((question) => question.type === 'mcq').sort((a, b) =>
  (conceptOrder.get(a.conceptIds[0]) ?? 0) - (conceptOrder.get(b.conceptIds[0]) ?? 0),
);
mcqs.forEach((question, index) => {
  const desired = index % question.choices.length;
  const shift = (desired - question.answerKey.correct + question.choices.length) % question.choices.length;
  if (shift) question.choices = [...question.choices.slice(-shift), ...question.choices.slice(0, -shift)];
  question.answerKey.correct = desired;
});
writeFileSync(file, `${JSON.stringify(pack, null, 2)}\n`);
writeFileSync(new URL('./js_expected.json', import.meta.url), `${JSON.stringify(expectedResults, null, 2)}\n`);
const manifestRows = pack.concepts.map((concept) => {
  const atStage = (stage) => pack.questions.filter((question) => question.stage === stage && question.conceptIds.includes(concept.id));
  const s1 = atStage(1);
  const s2 = atStage(2);
  const s3 = atStage(3);
  const types = [...new Set(s1.map((question) => question.type))].join(', ');
  const reviewable = s1.filter((question) => !['click_line', 'click_function', 'ordered_trace', 'free_text'].includes(question.type)).length;
  return `| ${concept.title} | ${concept.prerequisites.join(', ') || '—'} | 1 | ${s1.length} | ${types} | ${reviewable} | ${s2.length} / ${new Set(s2.map((q) => q.type)).size} | ${s3.length} / ${new Set(s3.map((q) => q.type)).size} |`;
});
const stageCounts = [1, 2, 3, 4].map((stage) => `${stage}: ${pack.questions.filter((q) => q.stage === stage).length}`).join(', ');
const repoCounts = ['file', 'small', 'medium'].map((tier) => `${tier}: ${pack.repoIds.filter((id) => JSON.parse(readFileSync(new URL(`../js/repos/${id}/repo.json`, import.meta.url), 'utf8')).sizeTier === tier).length}`).join(', ');
writeFileSync(new URL('../js/MANIFEST.md', import.meta.url), [
  '# JavaScript curriculum manifest',
  '',
  '## Status',
  '',
  `The pack has ${pack.concepts.length} concepts, ${pack.lessons.length} lessons, and ${pack.questions.length} questions (${stageCounts}). Repo tiers: ${repoCounts}. Three issue-backed Stage 4 bosses are not yet authored; this track is incomplete.`,
  '',
  '## Concept order and Stage 1 progress evidence',
  '',
  '| Concept | Prerequisites | Introduced | S1 questions | S1 types | Review-ready | S2 questions / types | S3 questions / types |',
  '|---|---|---:|---:|---|---:|---:|---:|',
  ...manifestRows,
  '',
  'The sequence starts with reference identity, primitive categories, equality, numeric representation, and strings. It then introduces binding lifetime, callable values, closures, and receiver behavior before object descriptors, inheritance, collections, and syntax for composing data. Modules and error/control-flow concepts precede async execution; higher-order functions, immutable updates, serialization, regex, dates, and combined bug patterns finish the stage. Prerequisites form the data-level DAG.',
  '',
  'All 27 concepts have six Stage 1 questions, six deterministic types, and six editor-free review questions. Stage 2 and Stage 3 evidence is shown per concept above; every concept with evidence in a stage has at least three questions and two deterministic types. The source manifests and runtime checks cover repo files, answer locations, indexed symbols, rubrics, and sample flows.',
  '',
].join('\n'));
