// JavaScript Chapter 3 · Objects and collections (scope B rework, 2026-10-14). Each lesson teaches everything its checks
// use; quoted output is verified by build-stage1.mjs. Facts follow MDN and javascript.info (links in `sources`) and were
// run on Node.
const L = (...lines) => lines.join('\n');
const guess = (prompt, code, choices, correct, output, reveal) => ({ kind: 'guess', prompt, code, choices, correct, reveal, verify: { checks: [{ code, output }] } });
const explain = (title, text, code, output) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(output !== undefined ? { verify: { output } } : {}) });
const watch = (text) => ({ kind: 'watch', text });
const gotcha = { kind: 'gotcha' };
const recap = (...points) => ({ kind: 'recap', points });
const mdn = (path, title) => ({ title: `MDN: ${title}`, url: `https://developer.mozilla.org/en-US/docs/${path}` });
const jsinfo = (path, title) => ({ title: `javascript.info: ${title}`, url: `https://javascript.info/${path}` });

export const sources = {
  'js-objects': [jsinfo('property-descriptors', 'Property flags and descriptors'), jsinfo('property-accessors', 'Property getters and setters'), mdn('Web/JavaScript/Reference/Global_Objects/Object/defineProperty', 'Object.defineProperty()'), mdn('Web/JavaScript/Guide/Enumerability_and_ownership_of_properties', 'Enumerability and ownership of properties')],
  'js-prototypes': [jsinfo('class', 'Class basic syntax'), jsinfo('class-inheritance', 'Class inheritance'), mdn('Web/JavaScript/Guide/Inheritance_and_the_prototype_chain', 'Inheritance and the prototype chain'), mdn('Web/JavaScript/Reference/Classes/Public_class_fields', 'Public class fields')],
  'js-arrays': [jsinfo('array-methods', 'Array methods'), mdn('Web/JavaScript/Reference/Global_Objects/Array', 'Array (sparse arrays, copying and mutating methods)'), mdn('Web/JavaScript/Reference/Global_Objects/Array/concat', 'Array.prototype.concat()'), mdn('Web/JavaScript/Reference/Global_Objects/Array/sort', 'Array.prototype.sort()')],
  'js-collections': [jsinfo('map-set', 'Map and Set'), jsinfo('weakmap-weakset', 'WeakMap and WeakSet'), mdn('Web/JavaScript/Reference/Global_Objects/Map', 'Map'), mdn('Web/JavaScript/Guide/Keyed_collections', 'Keyed collections')],
  'js-destructuring': [jsinfo('destructuring-assignment', 'Destructuring assignment'), mdn('Web/JavaScript/Reference/Operators/Destructuring', 'Destructuring'), mdn('Web/JavaScript/Reference/Operators/Spread_syntax', 'Spread syntax'), mdn('Web/JavaScript/Reference/Operators/Nullish_coalescing_assignment', 'Nullish coalescing assignment (??=)')],
  'js-immutability': [mdn('Web/JavaScript/Reference/Global_Objects/Object/freeze', 'Object.freeze()'), mdn('Web/JavaScript/Reference/Global_Objects/Array/toSorted', 'Array.prototype.toSorted()'), mdn('Web/JavaScript/Reference/Global_Objects/Array#copying_methods_and_mutating_methods', 'Array: copying and mutating methods'), mdn('Web/JavaScript/Reference/Strict_mode', 'Strict mode')],
  'js-iterators': [jsinfo('generators', 'Generators'), jsinfo('iterable', 'Iterables'), mdn('Web/JavaScript/Reference/Iteration_protocols', 'Iteration protocols'), mdn('Web/JavaScript/Reference/Statements/try...catch', 'try...catch (finally)')],
  'js-memory-and-shapes': [mdn('Web/JavaScript/Guide/Memory_management', 'Memory management'), { title: 'V8: Elements kinds', url: 'https://v8.dev/blog/elements-kinds' }, mdn('Web/JavaScript/Reference/Global_Objects/Object/proto', 'Object.prototype.__proto__'), mdn('Web/JavaScript/Reference/Global_Objects/Proxy', 'Proxy')],
};

// ---- js-memory-and-shapes (WP-JS-S): examples shared by the lesson and its checks ----
const mbCache = String.raw`const cache = new Map();
function load(id, limit) {
  if (!cache.has(id)) cache.set(id, { id, rows: new Array(1000).fill(id) });
  while (cache.size > limit) cache.delete(cache.keys().next().value);
  return cache.get(id);
}
for (let i = 0; i < 6; i++) load(i, Infinity);
console.log(cache.size);
for (let i = 6; i < 12; i++) load(i, 3);
console.log(cache.size, [...cache.keys()].join());`;
const mbWeak = L(
  "let big = { name: 'report' };",
  'const ref = new WeakRef(big);',
  'const freed = [];',
  'new FinalizationRegistry((tag) => freed.push(tag)).register(big, \'report\');',
  "const lookup = () => ref.deref()?.name ?? 'rebuilt';",
  'console.log(lookup(), ref.deref() === big);',
  'big = null;',
  'console.log(lookup());',
);
const mbProto = L(
  "const base = { kind: 'base' };",
  'const lit = { __proto__: base };',
  'const viaSet = {};',
  'viaSet.__proto__ = base;',
  "const parsed = JSON.parse('{\"__proto__\": {\"admin\": true}}');",
  'console.log(Object.getPrototypeOf(lit) === base, Object.getPrototypeOf(viaSet) === base);',
  "console.log(Object.hasOwn(parsed, '__proto__'), parsed.admin, Object.getPrototypeOf(parsed) === Object.prototype);",
);
const mbHoles = L(
  'const a = [1, 2, 3];',
  'delete a[1];',
  'const b = new Array(3);',
  'const c = Array.from({ length: 3 }, (_, i) => i);',
  'console.log(a, 1 in a, a.length);',
  'console.log(b.map(() => 0), c.map((x) => x * 2));',
  'console.log(Object.keys(a), a.flat(), a.indexOf(undefined), a.includes(undefined));',
);
const mbPollute = L(
  'function merge(target, source) {',
  '  for (const key of Object.keys(source)) {',
  "    if (source[key] && typeof source[key] === 'object') merge((target[key] ??= {}), source[key]);",
  '    else target[key] = source[key];',
  '  }',
  '  return target;',
  '}',
  "merge({}, JSON.parse('{\"__proto__\": {\"admin\": true}}'));",
  'console.log(({}).admin);',
  'delete Object.prototype.admin;',
  'console.log(({}).admin);',
);
const mbProxy = L(
  'const calls = [];',
  'const target = { n: 1 };',
  'const watched = new Proxy(target, {',
  "  get(t, key, receiver) { calls.push('get ' + String(key)); return Reflect.get(t, key, receiver); },",
  "  set(t, key, value, receiver) { calls.push('set ' + key); return Reflect.set(t, key, value, receiver); },",
  "  has(t, key) { calls.push('has ' + key); return Reflect.has(t, key); },",
  '});',
  'watched.n += 1;',
  "'n' in watched;",
  "console.log(calls.join(', '), target.n, watched === target);",
  'try { new Proxy(new Map(), {}).size; } catch (e) { console.log(e.name); }',
);
const mbGotcha = L(
  'function merge(target, source) {',
  '  for (const key of Object.keys(source)) {',
  "    if (key === '__proto__') continue;",
  "    if (source[key] && typeof source[key] === 'object') merge((target[key] ??= {}), source[key]);",
  '    else target[key] = source[key];',
  '  }',
  '  return target;',
  '}',
  "merge({}, JSON.parse('{\"constructor\": {\"prototype\": {\"admin\": true}}}'));",
  'console.log(({}).admin);',
  'delete Object.prototype.admin;',
  'console.log(({}).admin);',
);

export default {
  'js-objects': [
    guess('What does this print?', L('const box = {', '  width: 3,', '  get area() { return this.width * 5; },', '};', 'console.log(box.area);'), ['3', '15', 'undefined'], 1, '15', '`area` is a getter: reading `box.area` runs its function, which returns 3 × 5.'),
    explain(
      'Listing and removing keys',
      '`Object.keys(obj)` returns an array of the object\'s own keys, `Object.values(obj)` its values, and `Object.entries(obj)` its `[key, value]` pairs. They list only properties whose enumerable flag is true (a flag that marks a property as listed; every normal property has it, and the Property flags part explains it). Keys that look like whole numbers come first, in ascending order, then the others in the order they were added: unlike a Python dict, a JavaScript object does not keep pure insertion order. `delete obj.k` removes an own property. `for (const k in obj)` visits the same enumerable keys, and also inherited ones (next lesson).',
      L("const o = { b: 1, 2: 'x', a: 2, 1: 'y' };", 'delete o.a;', "console.log(Object.keys(o).join(), Object.values(o).join());", 'console.log(Object.entries(o));', 'for (const k in o) console.log(k);'),
      "1,2,b y,x,1\n[ [ '1', 'y' ], [ '2', 'x' ], [ 'b', 1 ] ]\n1\n2\nb",
    ),
    explain(
      'Getters and setters',
      'A property can be backed by functions instead of a stored value. In an object, `get name() { ... }` defines a getter: reading `obj.name` runs it and gives its return value, with no parentheses at the call. `set name(x) { ... }` defines a setter: assigning `obj.name = 5` runs it with 5. The real value often sits in another property with a leading `_`; that is only a habit, not privacy. A getter with no setter ignores assignment in non-strict code and throws a TypeError in strict code. In the example, the setter doubles what it is given, so after `m.v = 5`, reading `m.v` gives 10.',
      L('const m = {', '  _v: 3,', '  get v() { return this._v; },', '  set v(x) { this._v = x * 2; },', '};', 'm.v = 5;', 'console.log(m.v, Object.keys(m).join());'),
      '10 _v,v',
    ),
    explain(
      'Property flags',
      'Every property carries three flags besides its value. writable: can the value be changed? enumerable: is it listed by `Object.keys`, `for...in`, `JSON.stringify` and spread? configurable: can it be deleted or redefined? Properties made the usual way (`obj.x = 1` or in `{ }`) have all three set to true. `Object.getOwnPropertyDescriptor(obj, \'x\')` shows a property\'s value and flags, as the example prints. `JSON.stringify(value)` turns an object into JSON text, such as `{"b":1,"a":2}`: its own enumerable properties, in the same order as `Object.keys`.',
      L('const o = { x: 1 };', "console.log(Object.getOwnPropertyDescriptor(o, 'x'));", 'console.log(JSON.stringify({ b: 1, a: 2 }));'),
      '{ value: 1, writable: true, enumerable: true, configurable: true }\n{"b":1,"a":2}',
    ),
    explain(
      'defineProperty and its defaults',
      '`Object.defineProperty(obj, name, descriptor)` creates a new property with exactly the flags you give, and every flag you leave out defaults to false. So `{ value: 42 }` makes a property that is read-only, hidden and undeletable. On a property that already exists, a flag you leave out keeps its current value. In non-strict code, assigning to it or deleting it is silently ignored (strict code, such as classes and modules, throws a TypeError instead). In the example, `id` keeps 42 through both and, not being enumerable, is missing from the keys and the JSON text: it prints `42 [ \'n\' ] {"n":2}`. Redefining the existing `n` with only a value leaves it enumerable.',
      L('const o = { n: 1 };', "Object.defineProperty(o, 'id', { value: 42 });", "Object.defineProperty(o, 'n', { value: 2 });", 'o.id = 99;', 'delete o.id;', 'console.log(o.id, Object.keys(o), JSON.stringify(o));'),
      '42 [ \'n\' ] {"n":2}',
    ),
    explain(
      'Accessors with defineProperty',
      'A descriptor can hold `get` and `set` functions instead of a value, making an accessor property. The other flags still default to false, so add `enumerable: true` if the property should be listed. In the example, `token` is defined with only `value` and `writable`, so it is readable but hidden from `JSON.stringify`; `label` is an accessor with `enumerable: true`, so it appears: `{"theme":"dark","label":"dark!"}`. Reading `label` runs its getter.',
      L("const s = { theme: 'dark' };", "Object.defineProperty(s, 'token', { value: 'k-1', writable: true });", "Object.defineProperty(s, 'label', { get() { return this.theme + '!'; }, enumerable: true });", 'console.log(s.token, JSON.stringify(s));'),
      'k-1 {"theme":"dark","label":"dark!"}',
    ),
    explain(
      'Spread copies values, not getters',
      'Copying an object with spread (or `Object.assign`) reads each own enumerable property once and stores what it read as a plain value; inherited and hidden properties are not copied. A getter on the source is run during the copy, and the copy gets its result, not the getter. In the example, `copy.next` is the plain value 2, worked out when the copy was made; changing `base._n` afterwards only affects `base.next`, which runs its getter again and gives 11.',
      L('const base = {', '  _n: 1,', '  get next() { return this._n + 1; },', '};', 'const copy = { ...base };', 'base._n = 10;', 'console.log(copy.next, base.next);'),
      '2 11',
    ),
    watch('Step through the snippet: assigning `meter.value = 5` runs the setter, which stores 5 in `_value`, and reading `meter.value` runs the getter, so 5 is printed. `value` was defined with `enumerable: true`, so the keys are _value,value.'),
    gotcha,
    recap(
      '`get`/`set` run functions on read and assignment; with no setter, assignment is ignored (non-strict) or throws (strict).',
      'Properties have writable, enumerable and configurable flags; `Object.keys`, `values` and `entries` list the enumerable own ones, whole-number keys first.',
      '`defineProperty` on a new property sets omitted flags to false: read-only, hidden, undeletable.',
      'Spread runs getters and copies own enumerable properties as plain values.',
    ),
  ],
  'js-prototypes': [
    guess('What does this print?', L('class Pet {', '  constructor(name) { this.name = name; }', "  hi() { return 'hi ' + this.name; }", '}', "console.log(new Pet('Rex').hi());"), ['hi Rex', 'hi undefined', 'An error'], 0, 'hi Rex', '`new Pet(\'Rex\')` runs the constructor, which stores the name on the new object; `hi` then reads it through `this`.'),
    explain(
      'Classes build objects',
      'A class is a blueprint for objects. `new Invoice(7)` creates a new object and runs the class\'s `constructor` with 7, where `this` is the new object. Methods such as `total()` are shared by all instances, and `x instanceof Invoice` checks that a class made `x`. A field written in the body, `count = 0;`, gives each instance its own copy. A field holding an arrow function, `show = () => this.number;`, keeps its `this`, so it still works when passed on as a callback; a method passed on that way loses its `this`. In the example, `detached()` still finds 7.',
      L('class Invoice {', '  count = 0;', '  constructor(number) { this.number = number; }', '  total() { return 100; }', '  show = () => this.number;', '}', 'const inv = new Invoice(7);', 'const other = new Invoice(8);', 'const detached = inv.show;', 'console.log(inv.number, other.number, inv.total(), inv instanceof Invoice);', 'console.log(detached(), inv.count, Object.keys(inv).join());'),
      '7 8 100 true\n7 0 count,show,number',
    ),
    explain(
      'Methods live on the prototype',
      'Methods aren\'t copied into each instance. They are stored once on `Invoice.prototype`, and every instance is linked to that prototype. Reading a property first looks at the object\'s own properties, then follows the link. Assigning `inv.total = ...` creates an own property on `inv` that is found first and hides the prototype method for `inv` only; `other` still finds the shared one. `delete inv.total` removes the own property, so `inv.total()` finds the prototype method again. `other.hasOwnProperty(\'total\')` asks whether `total` is an own property of `other` (it is not: false).',
      L('class Invoice { total() { return 100; } }', 'const inv = new Invoice();', 'const other = new Invoice();', 'inv.total = () => 5;', "console.log(inv.total(), other.total(), other.hasOwnProperty('total'));", 'delete inv.total;', 'console.log(inv.total(), Invoice.prototype.total());'),
      '5 100 false\n100 100',
    ),
    explain(
      'Before class: constructor functions',
      'Older code, such as the multer and qs libraries, builds objects with a plain function. `new Counter(5)` creates an object, runs the function with `this` set to it, and links the object to `Counter.prototype`, where methods are added with `Counter.prototype.inc = function () {...}`. A `class` is this same mechanism with nicer syntax (`typeof` a class is \'function\'). Inheritance by hand: `Named.prototype = Object.create(Counter.prototype)` makes a new object linked to the parent\'s prototype, `Counter.call(this, start)` runs the parent\'s setup on the new object, and the replaced prototype lost `constructor`, so set it again. Node\'s `util.inherits(Named, Counter)` links them for you.',
      L('function Counter(start) { this.n = start; }', 'Counter.prototype.inc = function () { this.n += 1; return this.n; };', 'const c = new Counter(5);', 'console.log(c.inc(), c instanceof Counter, typeof Counter);', 'function Named(start, label) { Counter.call(this, start); this.label = label; }', 'Named.prototype = Object.create(Counter.prototype);', 'Named.prototype.constructor = Named;', "const nm = new Named(1, 'x');", 'console.log(nm.inc(), nm instanceof Counter, nm.constructor === Named);'),
      '6 true function\n2 true true',
    ),
    explain(
      'Own or inherited?',
      'The prototype chain ends at `Object.prototype`, which holds `toString` and `hasOwnProperty`, so those are inherited too. `\'kind\' in obj` is true for own and inherited names. `Object.hasOwn(obj, \'kind\')` (older: `obj.hasOwnProperty(\'kind\')`) is true only for own ones. `Object.keys` lists only own enumerable keys, while `for...in` also visits inherited enumerable ones. `Object.create(null)` makes an object with no prototype, a safe dictionary where \'toString\' is not already present. On ordinary objects, names such as `constructor` and `__proto__` are inherited, which is why they can collide with keys you store.',
      L("const base = { kind: 'base' };", 'const item = Object.create(base);', 'item.id = 7;', "console.log('kind' in item, Object.hasOwn(item, 'kind'), Object.keys(item).join());", 'for (const k in item) console.log(k);', 'const dict = Object.create(null);', "console.log('toString' in dict, 'toString' in {}, typeof item.hasOwnProperty);"),
      'true false id\nid\nkind\nfalse true function',
    ),
    explain(
      'extends and super',
      '`class Dog extends Animal` links Dog\'s prototype to Animal\'s, so dogs get Animal\'s methods unless Dog defines its own with the same name (an override). Inside an override, `super.speak()` calls the parent\'s version with the same `this`; `this.speak()` would call the override itself until the stack overflows with a RangeError (a built-in error type, Chapter 4). A subclass with no constructor passes all its arguments to the parent\'s, so `new Dog(\'Milo\')` reaches `Animal` (unlike Java). One with its own constructor must call `super(...)` before using `this`, or a ReferenceError follows. `class AppError extends Error { constructor(m) { super(m); } }` is how error types are made.',
      L('class Animal {', '  constructor(name) { this.name = name; }', "  speak() { return this.name + ' sound'; }", '}', 'class Dog extends Animal {', "  speak() { return super.speak() + ' bark'; }", '}', 'class Puppy extends Dog {', '  constructor(name, age) { super(name); this.age = age; }', '}', "const pet = new Dog('Milo');", "const young = new Puppy('Rex', 1);", 'console.log(pet.speak(), young.age);', 'console.log(Object.getPrototypeOf(Dog.prototype) === Animal.prototype);'),
      'Milo sound bark 1\ntrue',
    ),
    explain(
      'Static and private members',
      '`static issued = 0` puts a property on the class itself, not on instances: you read it as `Ticket.issued`, and an instance has no `issued`. A `static` method, such as `static make()`, is called on the class, `Ticket.make()`, and `this` inside it is the class; a static and an instance method may share a name. A subclass inherits its parent\'s statics (`Sub.issued` reads `Ticket.issued`), but `Sub.issued += 1` makes an own copy on `Sub`; so use the class name for shared state. A name starting with `#`, such as `#id`, is a private field, usable only by code inside the class; a getter, `get id()`, lets outside code read it.',
      L('class Ticket {', '  static issued = 0;', '  #id;', '  constructor() {', '    Ticket.issued += 1;', '    this.#id = Ticket.issued;', '  }', '  get id() { return this.#id; }', '  static make() { return new Ticket(); }', '}', 'const a = new Ticket();', 'const b = Ticket.make();', 'console.log(a.id, b.id, Ticket.issued, a.issued);'),
      '1 2 2 undefined',
    ),
    watch('Step through `pet.speak()`: `Dog`\'s method runs first, then `super.speak()` runs `Animal`\'s method with the same `this`, giving Milo sound bark. The prototype check prints true, and `Animal.kind`, a static property, prints animal.'),
    gotcha,
    recap(
      '`new C(...)` runs the constructor with `this` as the new instance; a plain function used with `new` works the same way.',
      'Methods live once on the prototype; own properties are found first. `in` sees inherited names, `Object.hasOwn` only own ones.',
      '`extends` links prototypes; a subclass constructor calls `super(...)` before `this`; `super.m()` calls the parent version.',
      '`static` belongs to the class; `#private` fields only to code inside it.',
    ),
  ],
  'js-arrays': [
    guess('What does this print?', 'console.log([10, 9, 1].sort().join());', ['1,9,10', '1,10,9', '10,9,1'], 1, '1,10,9', 'Without a comparison function, `sort` compares items as text: "10" comes before "9" because "1" comes before "9".'),
    explain(
      'map, filter and reduce',
      'Three methods cover most work on arrays, and none of them changes the original. `map(fn)` returns a new array of `fn(item)` for every item. `filter(fn)` returns a new array of the items for which `fn` returns true. `reduce(fn, start)` combines all items into one value (see the Functions lesson). They are often chained, each step working on the previous result. In the example: doubled is 16, 4, 22; the filter keeps 16 and 22; their sum is 38; and `scores` is unchanged. The last line shows how `console.log` prints an array: `[ 16, 4, 22 ] [ undefined, \'\' ]`, with `undefined` as the word and an empty string as two quotes.',
      L('const scores = [8, 2, 11];', 'const doubled = scores.map((s) => s * 2);', 'const passing = doubled.filter((s) => s >= 10);', 'const total = passing.reduce((sum, s) => sum + s, 0);', 'console.log(doubled.join(), passing.join(), total, scores.join());', "console.log(doubled, [undefined, '']);"),
      "16,4,22 16,22 38 8,2,11\n[ 16, 4, 22 ] [ undefined, '' ]",
    ),
    explain(
      'Reducing into an object',
      '`reduce` can build an object: start with `{}` and let each item add to it. The callback must return the accumulator, or the next step receives `undefined`. `acc[o.c]` uses brackets because the property name is in a variable. `a ?? b` gives `b` when `a` is `null` or `undefined` (the Destructuring lesson covers it). The start value is optional: without it the first item becomes the accumulator, and an empty array with no start throws a TypeError. The start can also be an object that already exists, which the callback fills in. In the example, Ann\'s orders add up to 9.',
      L("const orders = [{ c: 'ann', t: 5 }, { c: 'bo', t: 3 }, { c: 'ann', t: 4 }];", 'const add = (acc, o) => {', '  acc[o.c] = (acc[o.c] ?? 0) + o.t;', '  return acc;', '};', 'console.log(JSON.stringify(orders.reduce(add, {})));', 'const target = { ann: 100 };', 'orders.reduce(add, target);', 'console.log(JSON.stringify(target), [4, 6].reduce((a, b) => a + b));', 'try { [].reduce((a, b) => a + b); } catch (e) { console.log(e.name); }'),
      '{"ann":9,"bo":3}\n{"ann":109,"bo":3} 10\nTypeError',
    ),
    explain(
      'sort changes the array',
      '`sort()` sorts the array in place, changing the original, and returns that same array, not a copy. Without arguments it compares items as text, so 12 comes before 3. To sort numbers, pass a comparison function: `(a, b) => a - b` gives smallest first, because a negative result puts `a` first. For text, `a.localeCompare(b)` returns negative, zero or positive the same way. `sort` is stable: items that compare equal keep their order. `toSorted()` or `[...list].sort(cmp)` sorts a copy and leaves the original alone. In the example, `ordered` and `ranks` are the same array.',
      L('const ranks = [3, 12, 5];', 'const ordered = ranks.sort();', 'console.log(ordered.join(), ranks.join(), ordered === ranks);', 'console.log([3, 12, 5].sort((a, b) => a - b).join());', 'const fixed = [3, 12, 5];', 'console.log(fixed.toSorted((a, b) => a - b).join(), fixed.join());', "console.log(['b', 'a', 'C'].sort().join(), ['b', 'a', 'C'].sort((x, y) => x.localeCompare(y)).join());"),
      '12,3,5 12,3,5 true\n3,5,12\n3,5,12 3,12,5\nC,a,b a,b,C',
    ),
    explain(
      'Callbacks receive more than the item',
      'Array methods call your function with three arguments: the item, its index and the whole array. A function with an optional second parameter will use the index by accident. `parseInt(text, base)` reads text as a whole number in the given base. `[\'10\', \'20\', \'30\'].map(parseInt)` calls `parseInt(\'10\', 0)` (base 0 means the default, so 10), `parseInt(\'20\', 1)` (base 1 is impossible, so `NaN`) and `parseInt(\'30\', 2)` (3 is not a binary digit, so `NaN`). Pass exactly what you mean: `map(Number)` or `map((s) => parseInt(s, 10))`.',
      L("const raw = ['10', '20', '30'];", 'console.log(raw.map(parseInt));', 'console.log(raw.map(Number), raw.map((s) => parseInt(s, 10)));'),
      '[ 10, NaN, NaN ]\n[ 10, 20, 30 ] [ 10, 20, 30 ]',
    ),
    explain(
      'Searching and testing',
      '`find(fn)` returns the first item for which `fn` is true, or `undefined`; `findIndex(fn)` returns its position, or -1. `some(fn)` is true if any item passes and `every(fn)` if all do (true for an empty array). `includes(x)` and `indexOf(x)` look for a value; `includes` finds `NaN`, `indexOf` does not and gives -1 for a missing item. `at(-1)` is the last item (`list[-1]` is `undefined`, unlike Python). `Array.isArray(x)` tells arrays from other objects, and `Array.from(x)` makes an array from any iterable (anything `for...of` can walk through; Iterators explains). `push` and `pop` work at the end, `unshift` and `shift` at the front: push with shift makes a queue.',
      L("const jobs = [{ id: 1, done: true }, { id: 2, done: false }, { id: 3, done: false }];", 'console.log(jobs.find((j) => !j.done).id, jobs.findIndex((j) => j.id === 9));', 'console.log(jobs.some((j) => j.done), jobs.every((j) => j.done), jobs.at(-1).id);', "console.log([NaN].includes(NaN), [NaN].indexOf(NaN), Array.isArray(jobs), Array.from('ab'));", 'const queue = [];', "queue.push('a', 'b');", "queue.unshift('first');", 'console.log(queue.shift(), queue.shift(), queue.length);'),
      '2 -1\ntrue false 3\ntrue -1 true [ \'a\', \'b\' ]\nfirst a 1',
    ),
    explain(
      'Length, holes, concat and slice',
      '`length` is one more than the highest index. Assigning past the end leaves holes: empty slots with no key, which `Object.keys` and `forEach` skip. `concat(...)` returns a new array, keeps holes, and spreads array arguments by one level: `[].concat(\'p\', [\'q\'], [[\'r\']])` holds p, q and the inner array [\'r\']. `slice(from, to)` copies a range (`to` is excluded; negative counts from the end). `splice(i, n, ...items)` changes the array in place: it removes n items at i, inserts the items, and returns the removed ones. `reverse()` also changes in place, and `flat()` flattens nested arrays one level.',
      L("const a = ['x'];", "a[3] = 'w';", "console.log(a.length, Object.keys(a).join(), a);", 'const list = [1, 2, 3, 4, 5];', 'console.log(list.slice(1, 3), list.slice(-2));', "console.log(list.splice(1, 2, 'a'), list);", "console.log([].concat('p', ['q'], [['r']]), [1, [2, [3]]].flat());"),
      "4 0,3 [ 'x', <2 empty items>, 'w' ]\n[ 2, 3 ] [ 4, 5 ]\n[ 2, 3 ] [ 1, 'a', 4, 5 ]\n[ 'p', 'q', [ 'r' ] ] [ 1, 2, [ 3 ] ]",
    ),
    watch('Step through the chain: `doubled` is 16,4,22, `passing` keeps 16,22, and `total` is 38. Each is a new value, and `scores` never changes, so the first line prints 8,2,11.'),
    gotcha,
    recap(
      '`map`, `filter` and `reduce` return new values; a reducer returns the accumulator and needs a start value for possibly empty arrays.',
      '`find`, `findIndex`, `some`, `every` and `includes` search; `at(-1)` is the last item; `push` with `shift` makes a queue.',
      '`sort` changes the array and compares as text unless given `(a, b) => a - b` or `localeCompare`; it is stable; `toSorted` copies.',
      'Callbacks get (item, index, array), so `map(parseInt)` misuses the index. `slice` copies, `splice` changes in place, `concat` spreads arrays one level, and assigning past `length` leaves holes.',
    ),
  ],
  'js-collections': [
    guess('What does this print?', L('const m = new Map();', "m.set({ id: 1 }, 'a');", 'console.log(m.get({ id: 1 }));'), ['a', 'undefined', 'An error'], 1, 'undefined', 'Object keys are compared by identity: the second `{ id: 1 }` is a different object, so nothing is stored under it.'),
    explain(
      'Map: a key-value store',
      'A `Map` stores values under keys, like a Python dict or Java `HashMap`, and unlike a plain object any value can be a key: strings, numbers, even objects. `map.set(key, value)` stores (replacing any value already under that key) and returns the Map itself, `map.get(key)` reads (undefined if absent), `map.has(key)` checks, `map.delete(key)` removes, and `map.size` counts the entries. `new Map([[k1, v1], [k2, v2]])` starts with entries. In the example, setting \'A\' twice keeps one entry with the later value.',
      L("const m = new Map([['A', 1]]);", "m.set('A', 2);", "m.set('B', 3);", "console.log(m.get('A'), m.has('C'), m.size);", "m.delete('B');", 'console.log(m.size);'),
      '2 false 2\n1',
    ),
    explain(
      'How keys are compared',
      'Map keys are compared like `===`, with one exception: `NaN` counts as equal to itself, so it can be found again. Strings and numbers match by value. Objects match only by identity, the same object, so two object literals with the same contents are two different keys (there is no `equals` or `hashCode` as in Java). In the example, the two `{ sku: \'A\' }` objects make two entries, \'A\' set twice makes one, and `NaN` set twice makes one, and `0` with `-0` (minus zero, equal to 0 under `===`) makes one: 5 entries.',
      L('const lookup = new Map();', "lookup.set({ sku: 'A' }, 5);", "lookup.set({ sku: 'A' }, 5);", "lookup.set('A', 1);", "lookup.set('A', 2);", 'lookup.set(NaN, 1);', 'lookup.set(NaN, 2);', 'lookup.set(0, 1);', 'lookup.set(-0, 2);', 'console.log(lookup.size, lookup.get(NaN));'),
      '5 2',
    ),
    explain(
      'Set: unique values',
      'A `Set` holds values without duplicates: adding a value it already has does nothing. `new Set(list)` builds one from an array, `set.size` counts the distinct values, `set.has(x)` checks, and `[...set]` turns it back into an array. Uniqueness uses the same comparison as Map keys, so objects are only duplicates if they are the same object. To count distinct users in a list of objects, first `map` to the user ids (numbers), then make the Set.',
      L('const visits = [{ user: 1 }, { user: 2 }, { user: 1 }];', 'console.log(new Set(visits).size);', 'console.log(new Set(visits.map((v) => v.user)).size);', 'console.log([...new Set([3, 3, 1])]);'),
      '3\n2\n[ 3, 1 ]',
    ),
    explain(
      'Order and iteration',
      'A Map and a Set remember insertion order. `keys()`, `values()` and `entries()` return iterables you can spread or loop over, and a Map itself loops as `[key, value]` pairs. Setting an existing key keeps its place; deleting a key and setting it again moves it to the end. Because `set` returns the Map, it can end a `reduce` callback: the accumulator is a Map. In the example, `pen` keeps its place, `ink` moves to the end, and `[...counts]` lists b and a in the order they were first set.',
      L("const stock = new Map([['pen', 3], ['ink', 1]]);", "const same = stock.set('cap', 7);", "stock.set('pen', 5);", "stock.delete('ink');", "stock.set('ink', 2);", 'console.log(same === stock, [...stock.keys()].join(), [...stock.values()]);', 'for (const [name, qty] of stock) console.log(name, qty);', "const counts = ['b', 'a', 'b'].reduce((m, w) => m.set(w, (m.get(w) ?? 0) + 1), new Map());", "console.log([...counts].join(' '));"),
      'true pen,cap,ink [ 5, 7, 2 ]\npen 5\ncap 7\nink 2\nb,2 a,1',
    ),
    explain(
      'Map or plain object?',
      'A plain object suits a record with fixed, known names. A Map suits a collection that grows and shrinks: keys can be any value (an object turns every key into a string and lists whole-number keys first), `size` counts entries, and no names are already present, as `constructor` is on every object. A common use is a grouping bucket: if the key is missing create an empty array, then push. In the example, \'pear\', \'plum\' and \'kiwi\' land in the bucket for length 4, and the Map has no `constructor` key.',
      L('const groups = new Map();', "for (const w of ['pear', 'fig', 'plum', 'kiwi']) {", '  if (!groups.has(w.length)) groups.set(w.length, []);', '  groups.get(w.length).push(w);', '}', 'console.log([...groups]);', 'const plain = {};', "console.log(typeof plain['constructor'], new Map().get('constructor'));"),
      "[ [ 4, [ 'pear', 'plum', 'kiwi' ] ], [ 3, [ 'fig' ] ] ]\nfunction undefined",
    ),
    explain(
      'WeakMap and WeakSet',
      'A `WeakMap` is a Map whose keys must be objects (or non-registered symbols); a string key throws a TypeError. It holds its keys weakly: when nothing else refers to a key object, the entry can be removed automatically. Because entries can disappear at any time, a WeakMap can\'t be listed: it has no `size`, no `keys()`, and `[...weak]` throws a TypeError, as the example shows. A `WeakSet` is the same idea for a set of objects, with `add`, `has` and `delete` only. Use them to attach data to, or mark, objects you don\'t own.',
      L('const el = { id: 1 };', 'const meta = new WeakMap();', "meta.set(el, 'x');", 'console.log(meta.get(el), meta.get({ id: 1 }), meta.has(el), meta.size);', 'try { [...meta]; } catch (e) { console.log(e.name); }', 'const seen = new WeakSet([el]);', 'console.log(seen.has(el), seen.has({ id: 1 }));'),
      'x undefined true undefined\nTypeError\ntrue false',
    ),
    watch('Step through the snippet: `set` on the existing `key` replaces "first" with "updated", so the Map has 1 entry. The duplicate "new" is stored once, so the Set has 2 values, and the WeakMap finds `key`: true.'),
    gotcha,
    recap(
      'Map: any key; `set` replaces and returns the Map; `size` counts entries; it iterates in insertion order.',
      'Keys and Set values are compared by identity for objects; `NaN` matches itself.',
      'Set keeps unique values: map objects to ids before counting. Use a Map, not `{}`, for a growing dictionary or grouping bucket.',
      'WeakMap and WeakSet: object keys only, not listable, no size.',
    ),
  ],
  'js-destructuring': [
    guess('What does this print?', L('const count = 0;', 'console.log(count || 10, count ?? 10);'), ['10 10', '10 0', '0 0'], 1, '10 0', '`||` replaces every falsy value, including 0; `??` only replaces `null` and `undefined`.'),
    explain(
      'Object destructuring',
      '`const { a, b } = obj;` copies `obj.a` and `obj.b` into variables of the same names. A default, `{ port = 8080 } = obj`, is used only when the property is `undefined` (missing counts as undefined); `null` is a real value and is kept. `...rest` at the end collects all remaining properties into a new object. In the example, `port` keeps null, `host` gets its default, and `rest` holds the leftovers.',
      L("const { port = 8080, host = 'local', ...rest } = { port: null, host: undefined, tls: true };", 'console.log(port, host, rest);'),
      'null local { tls: true }',
    ),
    explain(
      'Array destructuring and swapping',
      'Square brackets destructure by position: `const [first, second] = list;`. A gap skips an item, and defaults work the same way. Destructuring also works in an assignment without `let` or `const`, which gives a neat swap: `[low, high] = [high, low]` builds a new array from the current values, then unpacks it, so the two variables trade values. In the example, `third` takes its default because the array has no third item, and the swap prints 3 10.',
      L("const [first, , third = 'z'] = ['a', 'b'];", 'console.log(first, third);', 'let low = 10;', 'let high = 3;', 'if (low > high) [low, high] = [high, low];', 'console.log(low, high);'),
      'a z\n3 10',
    ),
    explain(
      'Patterns in parameters, renaming and nesting',
      'A pattern can stand in a parameter list: `function area({ w, h })` takes one object and pulls out `w` and `h`, and arrow callbacks do the same: `({ n }) => n`. Add `= {}` after the pattern so a missing argument gives defaults instead of an error. Rename with a colon: `{ v: value }` creates `value`. Patterns nest: `{ owner: { city } }` or `{ tags: [first] }`. Destructuring `null` or `undefined` throws a TypeError, because there is nothing to read from (`try`/`catch`, Chapter 4, shows the error name here).',
      L("function label({ id, tags: [first = 'none'] = [], owner: { city } = {} } = {}) {", "  return id + ':' + first + ':' + city;", '}', "console.log(label({ id: 7, tags: ['a', 'b'], owner: { city: 'Pune' } }));", 'console.log(label({ id: 8 }), label());', "const rows = [{ n: 'x', v: 1 }, { n: 'y', v: 2 }];", "console.log(rows.map(({ n, v: value }) => n + value).join());", 'try { const { z } = null; } catch (e) { console.log(e.name); }'),
      '7:a:Pune\n8:none:undefined undefined:none:undefined\nx1,y2\nTypeError',
    ),
    explain(
      'Spread and rest',
      'Three dots spread or collect. In an array literal, `[...a, 4]` copies the items of any iterable; in a call, `max(...list)` passes them as arguments; in an object literal, `{ ...defaults, ...opts }` copies own enumerable properties, and a later one wins. In a parameter list or pattern, `...rest` collects the leftovers into a real array (use it instead of `arguments`): `function sum(first, ...others)`, `const [head, ...tail] = list`. A rest element must be last. The shorthand `{ head, tail }` builds an object with those names as keys.',
      L('const base = [1, 2];', 'const more = [0, ...base, 3];', 'const defaults = { retries: 3, tls: false };', 'const opts = { ...defaults, tls: true };', 'function sum(first, ...others) { return first + others.length; }', 'const [head, ...tail] = more;', 'console.log(more, opts, Math.max(...more), sum(...base, 9), { head, tail });'),
      '[ 0, 1, 2, 3 ] { retries: 3, tls: true } 3 3 { head: 0, tail: [ 1, 2, 3 ] }',
    ),
    explain(
      'Fallbacks: || or ??',
      'Both give a fallback, but for different values. `a || b` gives `b` whenever `a` is falsy: false, 0, \'\', `null`, `undefined` or `NaN`. `a ?? b`, the nullish operator, gives `b` only when `a` is `null` or `undefined` (together called nullish). So with `retries = 0`, `retries || 3` is 3, throwing away a real zero, while `retries ?? 3` keeps 0. The assignment form `x ??= 5` assigns only when `x` is nullish (`||=` when falsy), so it fills in a missing setting without touching a real one.',
      L('const retries = 0;', 'const theme = null;', "console.log(retries || 3, retries ?? 3, theme ?? 'light');", 'const opts = { retries: 0 };', 'opts.retries ??= 3;', "opts.name ??= 'anon';", 'console.log(opts);'),
      "3 0 light\n{ retries: 0, name: 'anon' }",
    ),
    explain(
      'Optional chaining',
      'Reading a property of `undefined` throws a TypeError: `user.profile.city` fails when `profile` is missing. Optional chaining, `?.`, stops instead: if the part to its left is `null` or `undefined`, the whole chain gives `undefined`. Put it right after the part that may be missing: `u.profile?.city`. Writing `u?.profile.city` only protects against `u` itself being missing. It also guards calls and brackets: `cb?.()` calls only if `cb` exists, `list?.[0]` reads only if `list` exists. Combine it with `??` for a fallback.',
      L("const users = [{ profile: { city: 'Pune' } }, {}];", "console.log(users.map((u) => u.profile?.city ?? 'unknown').join());", 'console.log(users[1].missing?.value);', 'const cb = undefined;', 'console.log(cb?.(), users?.[0].profile.city);'),
      'Pune,unknown\nundefined\nundefined Pune',
    ),
    watch('Step through the snippet and watch `theme`, `retryLimit` and `rest`: `theme` is null, so `??` gives light; `retries` is 0, so `||` replaces it with 3; `rest` holds theme and extra, so `rest.extra` is true; and `settings.missing?.value` is undefined.'),
    gotcha,
    recap(
      '`{ a, b = default, ...rest } = obj` works in declarations and parameters; defaults apply only for undefined, and `null` throws.',
      '`[a, b] = [b, a]` swaps; `...` spreads in literals and calls and collects the rest in patterns; a later spread wins.',
      '`??` falls back only for null/undefined, `||` for every falsy value; `x ??= y` assigns only when `x` is nullish.',
      'Put `?.` right after the part that may be missing; it also guards `fn?.()` and `list?.[i]`.',
    ),
  ],
  'js-immutability': [
    guess('What does this print?', L('const a = { n: 1 };', 'const b = { ...a, n: 2 };', 'console.log(a.n, b.n);'), ['2 2', '1 2', '1 1'], 1, '1 2', 'The spread makes a new object, and the later `n: 2` overrides the copied value in that new object only.'),
    explain(
      'Update by copying',
      'Changing an object in place (mutating it) affects every part of the program holding a reference to it. That breaks features such as undo, which need the old state kept, and makes changes hard to detect: the old and new "versions" are the same object. The immutable style never changes existing objects; it makes a new object with the change: `{ ...state, count: state.count + 1 }`. Later properties override copied ones. Then `state === next` is false, and unchanged parts are still shared.',
      L("const state = { user: { name: 'Ari' }, count: 1 };", 'const next = { ...state, count: state.count + 1 };', 'console.log(state.count, next.count, state === next, state.user === next.user);'),
      '1 2 false true',
    ),
    explain(
      'Array methods: copy or change',
      'Some array methods change the array they are called on: `push`, `pop`, `shift`, `unshift`, `sort`, `reverse` and `splice`. Others leave it alone and return a new array: `concat`, `slice`, `map`, `filter`, and the copying versions `toSorted`, `toReversed` (a reversed copy) and `toSpliced` (a copy with items removed or added); spread, `[...list, 4]`, copies too. `Object.assign(target, extra)` changes `target`. In the example, only `reverse()` and `Object.assign` change `list` and `meta`.',
      L('const list = [3, 1, 2];', 'const meta = { page: 1 };', 'list.concat(4); [...list, 4]; list.toSorted((a, b) => a - b);', 'console.log(list.join(), meta.page, list.toReversed().join(), list.toSpliced(0, 1).join());', 'list.reverse();', 'Object.assign(meta, { page: 2 });', 'console.log(list.join(), meta.page);'),
      '3,1,2 1 2,1,3 1,2\n2,1,3 2',
    ),
    explain(
      'Copy every level you change',
      'A spread copy is shallow, so to change something nested you copy each level on the way down. Changing one item in a list means a new list (`map`) with a new object for that item. The trap: `map` returns a new array, but if the callback changes the item it receives, `t.done = true`, it changes the shared original object. Return a new object instead: `t.id === 2 ? { ...t, done: true } : t`. In the example, `prev` keeps false and `next` has true.',
      L('const prev = { todos: [{ id: 1, done: false }, { id: 2, done: false }] };', 'const next = {', '  ...prev,', '  todos: prev.todos.map((t) => (t.id === 2 ? { ...t, done: true } : t)),', '};', 'console.log(prev.todos[1].done, next.todos[1].done, prev.todos[0] === next.todos[0]);'),
      'false true true',
    ),
    explain(
      'Object.freeze is shallow',
      '`Object.freeze(obj)` stops an object\'s own properties from being changed, added or removed. Writes to a frozen object are silently ignored in non-strict code and throw a TypeError in strict code. Freezing is shallow: a nested object is not frozen, so it can still change. In the example, adding `mode` is ignored, so it stays undefined, but `cfg.debug` changes to true because `cfg` itself was never frozen. `Object.isFrozen` reports which is which.',
      L('const frozen = Object.freeze({ cfg: { debug: false } });', "frozen.mode = 'x';", 'frozen.cfg.debug = true;', 'console.log(frozen.mode, frozen.cfg.debug);', 'console.log(Object.isFrozen(frozen), Object.isFrozen(frozen.cfg));'),
      'undefined true\ntrue false',
    ),
    explain(
      'const is not freeze',
      '`const` fixes the variable, not the value: `box.n = 2` on a `const box = { n: 1 }` is fine, unlike Java\'s `final` on a field of a mutable object. `freeze` locks the object itself. Array methods that change a frozen array, such as `push`, throw a TypeError even in non-strict code, because they report failure. Plain property writes only throw in strict code, which includes classes and modules, so in the repos you will read, writing to a frozen object throws. In the example, the strict function throws; the same write at the top level is ignored.',
      L('const box = { n: 1 };', 'box.n = 2;', 'const locked = Object.freeze({ n: 1 });', 'locked.n = 2;', 'const list = Object.freeze([1, 2]);', 'try { list.push(3); } catch (e) { console.log(e.name); }', "function strict() { 'use strict'; locked.n = 3; }", 'try { strict(); } catch (e) { console.log(e.name); }', 'console.log(box.n, locked.n, list.length);'),
      'TypeError\nTypeError\n2 1 2',
    ),
    explain(
      'Three levels: preventExtensions, seal, freeze',
      '`freeze` has two weaker levels, and all three are shallow. `Object.preventExtensions(obj)` only stops new properties. `Object.seal(obj)` also makes every property non-configurable (none can be deleted or become an accessor), but values can still change. `Object.freeze(obj)` also makes them read-only. `isExtensible`, `isSealed` and `isFrozen` report the level; `isFrozen` needs every property read-only too, so a sealed object with writable values is not frozen. A refused change is ignored in non-strict code and throws in strict code; `defineProperty` always throws. A non-configurable property can still be made read-only, but never writable again. In the example, `b` is sealed, not frozen.',
      L("const a = Object.preventExtensions({ x: 1 });", "const b = Object.seal({ x: 1 });", "const c = Object.freeze({ x: 1 });", "for (const o of [a, b, c]) {", "  o.y = 2;", "  o.x += 10;", "  delete o.x;", "}", "console.log(a, b, c);", "console.log(Object.isExtensible(b), Object.isSealed(b), Object.isFrozen(b), Object.isFrozen(c));", "try { Object.defineProperty(b, 'x', { get() { return 1; } }); } catch (e) { console.log(e.name); }"),
      "{} { x: 11 } { x: 1 }\nfalse true false true\nTypeError",
    ),
    watch('Step through the snippet: `next` is a new object with `count` 2 while `state.count` stays 1, so the first line prints 1 2; `state === next` is false; but `next.user` is the very same object as `state.user`, so the last line prints true.'),
    gotcha,
    recap(
      'Update by making new objects: `{ ...obj, changed: value }`.',
      '`push`, `sort`, `reverse`, `splice` and `Object.assign(target)` change things in place; `concat`, `slice`, `map`, `filter`, `toSorted` copy.',
      'Copy every nested level you change; never change the item inside `map`.',
      '`Object.freeze` is shallow and `const` is not `freeze`; frozen-array methods throw, property writes are ignored (non-strict) or throw (strict). `seal` and `preventExtensions` are weaker levels that never undo.',
    ),
  ],
  'js-iterators': [
    guess('What does this print first?', L('function* g() {', "  console.log('start');", '  yield 1;', '}', 'const it = g();', "console.log('made');", 'it.next();'), ['start, then made', 'made, then start', 'made only'], 1, 'made\nstart', 'Calling a generator function only creates an iterator; its body starts running at the first `next()`.'),
    explain(
      'Iterables and for...of',
      'An iterable is any value that `for...of` can walk through, one item at a time: arrays, strings (one character at a time), Maps (as [key, value] pairs) and Sets. Spread, `[...x]`, works on any iterable too. Under the hood, an iterable has a method under the special key `Symbol.iterator` that returns an iterator, an object whose `next()` returns `{ value, done }` each time it is called, until `done` is true. In the example, the string prints h and i, and the Map spreads into one pair.',
      L("for (const ch of 'hi') console.log(ch);", "console.log([...new Map([['a', 1]])]);", 'const it = [7][Symbol.iterator]();', 'console.log(it.next(), it.next());'),
      "h\ni\n[ [ 'a', 1 ] ]\n{ value: 7, done: false } { value: undefined, done: true }",
    ),
    explain(
      'Generators pause at yield',
      'A generator function, written `function*`, makes iterators easily. Calling it runs none of its body: it returns an iterator. Each `next()` runs the body until the next `yield`, pauses there, and returns `{ value: yieldedValue, done: false }`. When the body finishes, `next()` returns `{ value: undefined, done: true }`. In the example, made prints before start, because the body only begins at the first `next()`.',
      L('function* ids() {', "  console.log('start');", '  yield 4;', '  yield 7;', '}', 'const seq = ids();', "console.log('made');", 'console.log(seq.next().value, seq.next().value, seq.next().done);'),
      'made\nstart\n4 7 true',
    ),
    explain(
      'Making an object iterable',
      'An object becomes iterable when it has a method under the key `Symbol.iterator` that returns an iterator. Writing it as a generator method is the easy way: `*[Symbol.iterator]() { ... }`, where the square brackets let a computed value be the method name and `*` makes it a generator. Inside, `yield* list` yields every item of another iterable in turn. In the example, the object then spreads into an array and works in `for...of`.',
      L('const roster = {', "  names: ['Ana', 'Bo'],", '  *[Symbol.iterator]() { yield* this.names; },', '};', "console.log([...roster].join('-'));", 'for (const n of roster) console.log(n);'),
      'Ana-Bo\nAna\nBo',
    ),
    explain(
      'Stopping early runs finally',
      '`try { ... } finally { ... }` runs the `finally` block whenever the `try` block is left, however that happens (Chapter 4 covers `try` fully). When a `for...of` loop ends early with `break`, it tells the generator to stop, which leaves the generator\'s `try` block, so its `finally` runs at that moment: before the code after the loop. In the example, 3 and 2 are printed, the loop breaks at 1, cleanup is printed, and then done.',
      L('function* count(n) {', '  try {', '    while (n > 0) yield n--;', '  } finally {', "    console.log('cleanup');", '  }', '}', 'for (const n of count(3)) {', '  if (n < 2) break;', '  console.log(n);', '}', "console.log('done');"),
      '3\n2\ncleanup\ndone',
    ),
    explain(
      'Lazy, endless and single-use',
      'A generator produces a value only when asked, so it can describe an endless sequence: `while (true) yield n++` is fine while the consumer stops. Array destructuring takes only what it needs and then closes the iterator, like `break`, so a `finally` runs at that point. An iterator is single-use: after it is consumed or closed it gives nothing more, so spreading it again gives `[]`. `Array.from(iterable)` and `[...iterable]` collect everything, so never use them on an endless one; `Array.from(iterable, mapFn)` also maps each item, so `Array.from(\'hi\', (c) => c + c)` is [\'hh\', \'ii\']. In the example, `stop` prints twice and the second spread is empty.',
      L('function* naturals() {', '  let n = 0;', '  try {', '    while (true) yield n++;', '  } finally {', "    console.log('stop');", '  }', '}', 'const [a, b, c] = naturals();', 'console.log(a, b, c);', 'const gen = naturals();', 'for (const n of gen) if (n === 1) break;', "console.log([...gen], Array.from('hi', (c) => c + c));"),
      "stop\n0 1 2\nstop\n[] [ 'hh', 'ii' ]",
    ),
    explain(
      'Sending values in: next(value), throw, return',
      'Values can go in too. `next(value)` resumes it and makes `value` the result of the `yield` it was paused at, so `const name = yield \'name?\'` receives \'Ana\'; the first `next()` has no paused `yield`, so its argument is ignored. `throw(err)` raises `err` at the paused `yield`, where the generator\'s own `try/catch` can handle it; what the `catch` yields or returns becomes the `value` of the result. `return(v)` ends the generator there (`finally` blocks run first) with `{ value: v, done: true }`. `break` calls `return()`; a hand-written iterator can have its own. Python\'s `send`, `throw` and `close` match. In the example, `closed` prints while the last line\'s arguments are worked out.',
      L('function* chat() {', '  try {', "    const name = yield 'name?';", "    yield 'hi ' + name;", '  } catch (e) {', "    yield 'caught ' + e;", '  } finally {', "    console.log('closed');", '  }', '}', 'const g = chat();', 'console.log(g.next(\'x\').value, g.next(\'Ana\').value);', 'console.log(g.throw(\'boom\').value, g.return(9), g.next());'),
      "name? hi Ana\nclosed\ncaught boom { value: 9, done: true } { value: undefined, done: true }",
    ),
    watch('Step through the snippet: each `next()` resumes `ids` exactly as far as the next `yield`. The first gives value 4; the second pauses at 7, so `done` is false; the third finishes the body, so `done` is true.'),
    gotcha,
    recap(
      '`for...of` and spread work on iterables: arrays, strings, Maps, Sets.',
      'Calling a `function*` runs nothing; each `next()` runs to the next `yield`.',
      '`*[Symbol.iterator]() { yield* list; }` makes an object iterable.',
      '`break` or destructuring closes a generator through `return()`, which runs its `finally`; `next(value)` sends a value in and `throw(err)` raises at the `yield`. Iterators are single-use.',
    ),
  ],
  // ---- js-memory-and-shapes (WP-JS-S) ----
  'js-memory-and-shapes': [
    guess('What does this print?', L('const a = [1, 2, 3];', 'delete a[1];', 'console.log(a.length, a[1]);'), ['2 undefined', '3 undefined', '3 2'], 1, '3 undefined', '`delete` removes the property but leaves a gap, called a hole: the length stays 3, and reading the gap gives `undefined`. Holes are one of the things this lesson looks at.'),
    explain(
      'Reachability and leaks',
      'Memory is freed for objects that can no longer be reached: the engine follows references from the roots (globals, running functions\' variables) and frees the rest (mark-and-sweep), cycles included. A leak is memory that stays reachable but is never used again. Typical causes: a cache `Map` that only grows, a timer or listener never removed (its callback and closure stay reachable), and a long-lived object holding references to short-lived ones. The first loop keeps all 6 entries; the second keeps 3, deleting the oldest key first (a Map remembers insertion order; `cache.keys()` is an iterator, so `.next().value` is its first key). Find leaks by comparing heap snapshots in DevTools.',
      mbCache,
      '6\n3 9,10,11',
    ),
    explain(
      'WeakRef and FinalizationRegistry',
      'A `WeakRef` points at an object without keeping it alive: `ref.deref()` gives the object, or `undefined` once it was freed. After you create the ref or call `deref()`, the object stays alive until the current run of code (the job) ends, so `lookup()` still finds `report` after `big = null`. When it is freed later is the engine\'s choice and it may never happen, so a `WeakRef` fits a cache of values you can rebuild, as `?? \'rebuilt\'` shows. A `FinalizationRegistry` calls a function with a value you chose some time after an object was freed; the call is never immediate and not guaranteed, so use it only for optional cleanup. For data that belongs to an object, a `WeakMap` is simpler.',
      mbWeak,
      'report true\nreport',
    ),
    explain(
      'Shapes and the prototype',
      'Objects built the same way (the same properties added in the same order) share one internal layout, a shape or hidden class, so the engine can cache reads. Set every property in the constructor, in one order. Avoid `delete` on hot objects (assign `undefined`, or use a `Map`) and avoid `Object.setPrototypeOf` or `obj.__proto__ = p` on an existing object: MDN calls it very slow, for any code that touches the object. Choose the prototype at creation: `Object.create(p)`, `class ... extends`, or `{ __proto__: p }` in a literal. `JSON.parse` (JSON text to a value, Chapter 5) and `Object.create(null)` objects treat `__proto__` as an ordinary key: in the example `parsed.admin` is undefined.',
      mbProto,
      'true true\ntrue undefined true',
    ),
    explain(
      'Packed, holey and sparse arrays',
      'V8 gives every array an elements kind. `[1, 2, 3]` is packed. An array with a hole (an empty slot, from `delete a[1]`, `new Array(3)` or `a[9] = 1` past the end) is holey, and V8 never converts it back, even after you fill it. Holes need extra checks, and a very sparse array moves to a slow dictionary layout. In the language, `in`, `forEach`, `map` and `Object.keys` skip holes (`map` keeps them), `flat()` removes them, and `includes(undefined)` finds one but `indexOf(undefined)` does not. Build arrays with a literal, `push`, or `Array.from({ length: n }, fn)` (n items made by `fn`). The speed difference is usually too small to measure: care only when a profile points at a hot loop.',
      mbHoles,
      "[ 1, <1 empty item>, 3 ] false 3\n[ <3 empty items> ] [ 0, 2, 4 ]\n[ '0', '2' ] [ 1, 3 ] -1 true",
    ),
    explain(
      'Prototype pollution',
      'Code that copies keys from outside data can be tricked into writing to `Object.prototype`, so every object gains a property. `JSON.parse` makes `__proto__` an own key, `Object.keys` lists it, and `target[\'__proto__\']` reads `Object.prototype`, so the recursive merge in the example writes `admin` into it and `({}).admin` is true. `constructor.prototype` works too. Defences: skip `__proto__`, `constructor` and `prototype`; descend only into own properties (`Object.hasOwn`); merge into `Object.create(null)` objects; or use a `Map`. The qs library skips any key already on `Object.prototype` unless `allowPrototypes` is set. The example deletes the key at the end.',
      mbPollute,
      'true\nundefined',
    ),
    explain(
      'Proxy and Reflect',
      'A `Proxy` wraps a target object and runs a trap (a handler function) when code reads, writes, tests or deletes a property: `get`, `set`, `has`, `deleteProperty`, `ownKeys`, and `apply` for functions. A missing trap forwards to the target. Inside a trap, forward with the `Reflect` function of the same name; `set` returns true on success. The proxy is a different object (`watched !== target`); Svelte\'s `$state` and Vue use this to notice changes. Behind a proxy, a `Map` or a class with `#private` fields throws a TypeError, because its methods run with the proxy as `this`. A trap may not contradict non-configurable properties (TypeError), and `Proxy.revocable` gives a proxy you can switch off.',
      mbProxy,
      'get n, set n, has n 2 false\nTypeError',
    ),
    watch('Step through the snippet: the first loop never removes anything, so `cache` holds 6 entries. In the second loop each `load` adds an entry, and the `while` loop deletes the oldest one until only 3 remain: ids 9, 10 and 11.'),
    { kind: 'gotcha', text: 'Guarding only `__proto__` is not enough: a key `constructor` with a `prototype` inside it reaches `Object.prototype` as well. Skip all three names, copy only own properties, or merge into null-prototype objects. The example blocks `__proto__` and is still polluted.', code: mbGotcha, verify: { output: 'true\nundefined' } },
    recap(
      'Memory is freed when nothing reachable refers to an object; leaks are unbounded caches and timers, listeners or closures never removed. `WeakRef` and `FinalizationRegistry` are for rebuildable caches and optional cleanup only.',
      'Engines like objects with one property order and arrays without holes; choose the prototype at creation, not with `setPrototypeOf`. Measure before you optimise.',
      'Merging outside keys can pollute `Object.prototype` (`__proto__`, `constructor.prototype`): skip those keys, use own properties, or null-prototype objects.',
      '`new Proxy(target, handlers)` intercepts operations; forward with `Reflect`; Maps and private fields break behind a proxy.',
    ),
  ],
};
