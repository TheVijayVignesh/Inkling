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
  'js-objects': [jsinfo('property-descriptors', 'Property flags and descriptors'), jsinfo('property-accessors', 'Property getters and setters'), mdn('Web/JavaScript/Reference/Global_Objects/Object/defineProperty', 'Object.defineProperty()')],
  'js-prototypes': [jsinfo('class', 'Class basic syntax'), jsinfo('class-inheritance', 'Class inheritance'), jsinfo('prototype-inheritance', 'Prototypal inheritance'), mdn('Web/JavaScript/Reference/Classes/Private_elements', 'Private elements')],
  'js-arrays': [jsinfo('array-methods', 'Array methods'), mdn('Web/JavaScript/Reference/Global_Objects/Array/sort', 'Array.prototype.sort()'), mdn('Web/JavaScript/Reference/Global_Objects/parseInt', 'parseInt()')],
  'js-collections': [jsinfo('map-set', 'Map and Set'), jsinfo('weakmap-weakset', 'WeakMap and WeakSet'), mdn('Web/JavaScript/Reference/Global_Objects/Map', 'Map')],
  'js-destructuring': [jsinfo('destructuring-assignment', 'Destructuring assignment'), mdn('Web/JavaScript/Reference/Operators/Nullish_coalescing', 'Nullish coalescing (??)'), mdn('Web/JavaScript/Reference/Operators/Optional_chaining', 'Optional chaining (?.)')],
  'js-immutability': [mdn('Web/JavaScript/Reference/Global_Objects/Object/freeze', 'Object.freeze()'), mdn('Web/JavaScript/Reference/Global_Objects/Array/toSorted', 'Array.prototype.toSorted()'), mdn('Web/JavaScript/Reference/Global_Objects/Array#copying_methods_and_mutating_methods', 'Array: copying and mutating methods')],
  'js-iterators': [jsinfo('generators', 'Generators'), jsinfo('iterable', 'Iterables'), mdn('Web/JavaScript/Reference/Iteration_protocols', 'Iteration protocols'), mdn('Web/JavaScript/Reference/Statements/try...catch', 'try...catch (finally)')],
};

export default {
  'js-objects': [
    guess('What does this print?', L('const box = {', '  width: 3,', '  get area() { return this.width * 5; },', '};', 'console.log(box.area);'), ['3', '15', 'undefined'], 1, '15', '`area` is a getter: reading `box.area` runs its function, which returns 3 × 5.'),
    explain(
      'Getters and setters',
      'A property can be backed by functions instead of a stored value. In an object, `get name() { ... }` defines a getter: reading `obj.name` runs it and gives its return value, with no parentheses at the call. `set name(x) { ... }` defines a setter: assigning `obj.name = 5` runs it with 5. A common pattern keeps the real value in another property, often named with a leading `_`. In the example, the setter doubles what it is given, so after `m.v = 5`, reading `m.v` gives 10.',
      L('const m = {', '  _v: 3,', '  get v() { return this._v; },', '  set v(x) { this._v = x * 2; },', '};', 'm.v = 5;', 'console.log(m.v, Object.keys(m).join());'),
      '10 _v,v',
    ),
    explain(
      'Property flags',
      'Every property carries three flags besides its value. writable: can the value be changed? enumerable: is it listed by `Object.keys`, `for...in`, `JSON.stringify` and spread? configurable: can it be deleted or redefined? Properties made the usual way (`obj.x = 1` or in `{ }`) have all three set to true. `Object.getOwnPropertyDescriptor(obj, \'x\')` shows a property\'s value and flags, as the example prints.',
      L('const o = { x: 1 };', "console.log(Object.getOwnPropertyDescriptor(o, 'x'));"),
      '{ value: 1, writable: true, enumerable: true, configurable: true }',
    ),
    explain(
      'defineProperty and its defaults',
      '`Object.defineProperty(obj, name, descriptor)` creates a new property with exactly the flags you give, and every flag you leave out defaults to false. So `{ value: 42 }` makes a property that is read-only, hidden and undeletable. On a property that already exists, a flag you leave out keeps its current value. In non-strict code, assigning to it or deleting it is silently ignored (strict code, such as classes and modules, throws a TypeError instead). In the example, `id` keeps 42 through both, and it is missing from the keys and the JSON text because it isn\'t enumerable. Redefining the existing `n` with only a value leaves it enumerable.',
      L('const o = { n: 1 };', "Object.defineProperty(o, 'id', { value: 42 });", "Object.defineProperty(o, 'n', { value: 2 });", 'o.id = 99;', 'delete o.id;', 'console.log(o.id, Object.keys(o), JSON.stringify(o));'),
      '42 [ \'n\' ] {"n":2}',
    ),
    explain(
      'Accessors with defineProperty',
      'A descriptor can hold `get` and `set` functions instead of a value, making an accessor property. The other flags still default to false, so add `enumerable: true` if the property should be listed. In the example, `token` is defined with only `value` and `writable`, so it is readable but hidden from `JSON.stringify`; `label` is an accessor with `enumerable: true`, so it appears. Reading `label` runs its getter.',
      L("const s = { theme: 'dark' };", "Object.defineProperty(s, 'token', { value: 'k-1', writable: true });", "Object.defineProperty(s, 'label', { get() { return this.theme + '!'; }, enumerable: true });", 'console.log(s.token, JSON.stringify(s));'),
      'k-1 {"theme":"dark","label":"dark!"}',
    ),
    explain(
      'Spread copies values, not getters',
      'Copying an object with spread (or `Object.assign`) reads each enumerable property once and stores what it read as a plain value. A getter on the source is run during the copy, and the copy gets its result, not the getter. In the example, `copy.next` is the plain value 2, worked out when the copy was made; changing `base._n` afterwards only affects `base.next`, which runs its getter again and gives 11.',
      L('const base = {', '  _n: 1,', '  get next() { return this._n + 1; },', '};', 'const copy = { ...base };', 'base._n = 10;', 'console.log(copy.next, base.next);'),
      '2 11',
    ),
    watch('Step through the snippet: assigning `meter.value = 5` runs the setter, which stores 5 in `_value`, and reading `meter.value` runs the getter, so 5 is printed. `value` was defined with `enumerable: true`, so the keys are _value,value.'),
    gotcha,
    recap(
      '`get`/`set` run functions when a property is read or assigned.',
      'Properties have writable, enumerable and configurable flags; normal ones are all true.',
      '`defineProperty` on a new property sets omitted flags to false: read-only, hidden, undeletable.',
      'Spread runs getters and copies their results as plain values.',
    ),
  ],
  'js-prototypes': [
    guess('What does this print?', L('class Pet {', '  constructor(name) { this.name = name; }', "  hi() { return 'hi ' + this.name; }", '}', "console.log(new Pet('Rex').hi());"), ['hi Rex', 'hi undefined', 'An error'], 0, 'hi Rex', '`new Pet(\'Rex\')` runs the constructor, which stores the name on the new object; `hi` then reads it through `this`.'),
    explain(
      'Classes build objects',
      'A class is a blueprint for objects. `new Invoice(7)` creates a new object and runs the class\'s `constructor` with 7, where `this` is the new object, so `this.number = number` stores 7 on it. The methods written in the class, such as `total()`, can be called on every object it creates. Each object made by a class is called an instance of it, and `x instanceof Invoice` checks that. In the example, two instances hold their own numbers and share one `total` method.',
      L('class Invoice {', '  constructor(number) { this.number = number; }', '  total() { return 100; }', '}', 'const inv = new Invoice(7);', 'const other = new Invoice(8);', 'console.log(inv.number, other.number, inv.total(), inv instanceof Invoice);'),
      '7 8 100 true',
    ),
    explain(
      'Methods live on the prototype',
      'Methods aren\'t copied into each instance. They are stored once on `Invoice.prototype`, and every instance is linked to that prototype. Reading a property first looks at the object\'s own properties, then follows the link. Assigning `inv.total = ...` creates an own property on `inv` that is found first and hides the prototype method for `inv` only; `other` still finds the shared one. `delete inv.total` removes the own property, so `inv.total()` finds the prototype method again. `hasOwnProperty` tells own properties apart.',
      L('class Invoice { total() { return 100; } }', 'const inv = new Invoice();', 'const other = new Invoice();', 'inv.total = () => 5;', "console.log(inv.total(), other.total(), other.hasOwnProperty('total'));", 'delete inv.total;', 'console.log(inv.total(), Invoice.prototype.total());'),
      '5 100 false\n100 100',
    ),
    explain(
      'extends and super',
      '`class Dog extends Animal` makes Dog a subclass: Dog\'s prototype is linked to Animal\'s, so dogs get Animal\'s methods unless Dog defines its own with the same name (an override). Inside an override, `super.speak()` calls the parent\'s version with the same `this`. Calling `this.speak()` there would call the override itself, again and again, until the program stops with RangeError: Maximum call stack size exceeded. In the example, `Object.getPrototypeOf(Dog.prototype) === Animal.prototype` confirms the link.',
      L("class Animal { speak() { return this.name + ' sound'; } }", 'class Dog extends Animal {', "  speak() { return super.speak() + ' bark'; }", '}', 'const pet = new Dog();', "pet.name = 'Milo';", 'console.log(pet.speak());', 'console.log(Object.getPrototypeOf(Dog.prototype) === Animal.prototype);'),
      'Milo sound bark\ntrue',
    ),
    explain(
      'Static and private members',
      '`static issued = 0` puts a property on the class itself, not on instances: you read it as `Ticket.issued`, and an instance has no `issued`. Inside a constructor, reach it through the class name or `this.constructor`, which is the class that made the object. A name starting with `#`, such as `#id`, is a private field: declared in the class body and usable only by code inside the class. A getter, `get id()`, can let outside code read it. In the example, each ticket gets the next number.',
      L('class Ticket {', '  static issued = 0;', '  #id;', '  constructor() {', '    this.constructor.issued += 1;', '    this.#id = Ticket.issued;', '  }', '  get id() { return this.#id; }', '}', 'const a = new Ticket();', 'const b = new Ticket();', 'console.log(a.id, b.id, Ticket.issued, a.issued);'),
      '1 2 2 undefined',
    ),
    watch('Step through `pet.speak()`: `Dog`\'s method runs first, then `super.speak()` runs `Animal`\'s method with the same `this`, giving Milo sound bark. The prototype check prints true, and `Animal.kind`, a static property, prints animal.'),
    gotcha,
    recap(
      '`new C(...)` runs the constructor with `this` as the new instance.',
      'Methods live once on the prototype; own properties are found first and can shadow them.',
      '`extends` links prototypes; `super.m()` calls the parent version.',
      '`static` belongs to the class; `#private` fields only to code inside it.',
    ),
  ],
  'js-arrays': [
    guess('What does this print?', 'console.log([10, 9, 1].sort().join());', ['1,9,10', '1,10,9', '10,9,1'], 1, '1,10,9', 'Without a comparison function, `sort` compares items as text: "10" comes before "9" because "1" comes before "9".'),
    explain(
      'map, filter and reduce',
      'Three methods cover most work on arrays, and none of them changes the original. `map(fn)` returns a new array of `fn(item)` for every item. `filter(fn)` returns a new array of the items for which `fn` returns true. `reduce(fn, start)` combines all items into one value (see the Functions lesson). They are often chained, each step working on the previous result. In the example: doubled is 16, 4, 22; the filter keeps 16 and 22; their sum is 38; and `scores` is unchanged.',
      L('const scores = [8, 2, 11];', 'const doubled = scores.map((s) => s * 2);', 'const passing = doubled.filter((s) => s >= 10);', 'const total = passing.reduce((sum, s) => sum + s, 0);', 'console.log(doubled.join(), passing.join(), total, scores.join());'),
      '16,4,22 16,22 38 8,2,11',
    ),
    explain(
      'Reducing into an object',
      '`reduce` can build an object: start with `{}` and let each item add to it. The callback must return the accumulator, or the next step receives `undefined`. `acc[o.c]` uses brackets because the property name is in a variable. `a ?? b` gives `b` when `a` is `null` or `undefined` (the Destructuring lesson covers it), so `(acc[o.c] ?? 0)` starts each new customer at 0. In the example, Ann\'s orders add up to 9.',
      L("const orders = [{ c: 'ann', t: 5 }, { c: 'bo', t: 3 }, { c: 'ann', t: 4 }];", 'const byCustomer = orders.reduce((acc, o) => {', '  acc[o.c] = (acc[o.c] ?? 0) + o.t;', '  return acc;', '}, {});', 'console.log(JSON.stringify(byCustomer));'),
      '{"ann":9,"bo":3}',
    ),
    explain(
      'sort changes the array',
      '`sort()` sorts the array in place, changing the original, and returns that same array, not a copy. Without arguments it compares items as text, so 12 comes before 3 (the character 1 is before 3). To sort numbers, pass a comparison function: `(a, b) => a - b` gives smallest first, because a negative result puts `a` first. `toSorted()` takes the same argument but returns a sorted copy and leaves the original alone. In the example, `ordered` and `ranks` are the same array.',
      L('const ranks = [3, 12, 5];', 'const ordered = ranks.sort();', 'console.log(ordered.join(), ranks.join(), ordered === ranks);', 'console.log([3, 12, 5].sort((a, b) => a - b).join());', 'const fixed = [3, 12, 5];', 'console.log(fixed.toSorted((a, b) => a - b).join(), fixed.join());'),
      '12,3,5 12,3,5 true\n3,5,12\n3,5,12 3,12,5',
    ),
    explain(
      'Callbacks receive more than the item',
      'Array methods call your function with three arguments: the item, its index, and the whole array. A function that ignores the extras is fine, but one that takes an optional second parameter will use the index by accident. `parseInt(text, base)` turns text into a whole number, reading it in the given base. `[\'10\', \'20\', \'30\'].map(parseInt)` calls `parseInt(\'20\', 1)`, an impossible base, which gives `NaN`. Pass exactly what you mean: `map(Number)` or `map((s) => parseInt(s, 10))`.',
      L("const raw = ['10', '20', '30'];", 'console.log(raw.map(parseInt));', 'console.log(raw.map(Number), raw.map((s) => parseInt(s, 10)));'),
      '[ 10, NaN, NaN ]\n[ 10, 20, 30 ] [ 10, 20, 30 ]',
    ),
    watch('Step through the chain: `doubled` is 16,4,22, `passing` keeps 16,22, and `total` is 38. Each is a new value, and `scores` never changes, so the first line prints 8,2,11.'),
    gotcha,
    recap(
      '`map`, `filter` and `reduce` return new values and leave the array alone.',
      'A reducer must return the accumulator; start with `{}` to build an object.',
      '`sort` changes the array and compares as text unless given `(a, b) => a - b`; `toSorted` copies.',
      'Callbacks get (item, index, array): `map(parseInt)` misuses the index.',
    ),
  ],
  'js-collections': [
    guess('What does this print?', L('const m = new Map();', "m.set({ id: 1 }, 'a');", 'console.log(m.get({ id: 1 }));'), ['a', 'undefined', 'An error'], 1, 'undefined', 'Object keys are compared by identity: the second `{ id: 1 }` is a different object, so nothing is stored under it.'),
    explain(
      'Map: a key-value store',
      'A `Map` stores values under keys, and unlike a plain object any value can be a key: strings, numbers, even objects. `map.set(key, value)` stores (replacing any value already under that key), `map.get(key)` reads (undefined if absent), `map.has(key)` checks, `map.delete(key)` removes, and `map.size` counts the entries. `new Map([[k1, v1], [k2, v2]])` starts with entries. In the example, setting \'A\' twice keeps one entry with the later value.',
      L("const m = new Map([['A', 1]]);", "m.set('A', 2);", "m.set('B', 3);", "console.log(m.get('A'), m.has('C'), m.size);", "m.delete('B');", 'console.log(m.size);'),
      '2 false 2\n1',
    ),
    explain(
      'How keys are compared',
      'Map keys are compared like `===`, with one exception: `NaN` counts as equal to itself, so it can be found again. Strings and numbers match by value. Objects match only by identity, the same object, so two object literals with the same contents are two different keys. In the example, the two `{ sku: \'A\' }` objects make two entries, \'A\' set twice makes one, and `NaN` set twice makes one: 4 entries.',
      L('const lookup = new Map();', "lookup.set({ sku: 'A' }, 5);", "lookup.set({ sku: 'A' }, 5);", "lookup.set('A', 1);", "lookup.set('A', 2);", 'lookup.set(NaN, 1);', 'lookup.set(NaN, 2);', 'console.log(lookup.size, lookup.get(NaN));'),
      '4 2',
    ),
    explain(
      'Set: unique values',
      'A `Set` holds values without duplicates: adding a value it already has does nothing. `new Set(list)` builds one from an array, `set.size` counts the distinct values, `set.has(x)` checks, and `[...set]` turns it back into an array. Uniqueness uses the same comparison as Map keys, so objects are only duplicates if they are the same object. To count distinct users in a list of objects, first `map` to the user ids (numbers), then make the Set.',
      L('const visits = [{ user: 1 }, { user: 2 }, { user: 1 }];', 'console.log(new Set(visits).size);', 'console.log(new Set(visits.map((v) => v.user)).size);', 'console.log([...new Set([3, 3, 1])]);'),
      '3\n2\n[ 3, 1 ]',
    ),
    explain(
      'WeakMap: data attached to objects',
      'A `WeakMap` is a Map whose keys must be objects; any other key, such as a string, throws a TypeError. It holds its keys weakly: when nothing else in the program refers to a key object, the entry can be removed automatically. Because entries can disappear at any time, a WeakMap can\'t be listed: it has no `size`, no `keys()`, and `[...weak]` throws a TypeError, as the example shows. Use it to attach extra data to objects you don\'t own.',
      L('const el = { id: 1 };', 'const meta = new WeakMap();', "meta.set(el, 'x');", 'console.log(meta.get(el), meta.get({ id: 1 }), meta.has(el), meta.size);'),
      'x undefined true undefined',
    ),
    watch('Step through the snippet: `set` on the existing `key` replaces "first" with "updated", so the Map has 1 entry. The duplicate "new" is stored once, so the Set has 2 values, and the WeakMap finds `key`: true.'),
    gotcha,
    recap(
      'Map: any key; `set` replaces; `size` counts entries.',
      'Keys and Set values are compared by identity for objects; `NaN` matches itself.',
      'Set keeps unique values: map objects to ids before counting.',
      'WeakMap: object keys only, not listable, no size.',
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
      L("const [first, , third = 'z'] = ['a', 'b'];", 'console.log(first, third);', 'let low = 10, high = 3;', 'if (low > high) [low, high] = [high, low];', 'console.log(low, high);'),
      'a z\n3 10',
    ),
    explain(
      'Fallbacks: || or ??',
      'Both give a fallback, but for different values. `a || b` gives `b` whenever `a` is falsy: false, 0, \'\', `null`, `undefined` or `NaN`. `a ?? b`, the nullish operator, gives `b` only when `a` is `null` or `undefined` (together called nullish). So with `retries = 0`, `retries || 3` is 3, throwing away a real zero, while `retries ?? 3` keeps 0. Use `??` for "use this if missing" and `||` only when every falsy value should be replaced.',
      L('const retries = 0;', 'const theme = null;', "console.log(retries || 3, retries ?? 3, theme ?? 'light');"),
      '3 0 light',
    ),
    explain(
      'Optional chaining',
      'Reading a property of `undefined` throws a TypeError: `user.profile.city` fails when `profile` is missing. Optional chaining, `?.`, stops instead: if the part to its left is `null` or `undefined`, the whole chain gives `undefined`. Put it right after the part that may be missing: `u.profile?.city`. Writing `u?.profile.city` only protects against `u` itself being missing, so it still throws for a user without a profile. Combine it with `??` to give a fallback.',
      L("const users = [{ profile: { city: 'Pune' } }, {}];", "console.log(users.map((u) => u.profile?.city ?? 'unknown').join());", 'console.log(users[1].missing?.value);'),
      'Pune,unknown\nundefined',
    ),
    watch('Step through the snippet and watch `theme`, `retryLimit` and `rest`: `theme` is null, so `??` gives light; `retries` is 0, so `||` replaces it with 3; `rest` holds theme and extra, so `rest.extra` is true; and `settings.missing?.value` is undefined.'),
    gotcha,
    recap(
      '`{ a, b = default, ...rest } = obj`: defaults only for undefined.',
      '`[a, b] = [b, a]` swaps two variables.',
      '`??` falls back only for null/undefined; `||` for every falsy value.',
      'Put `?.` right after the part that may be missing.',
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
      'Some array methods change the array they are called on: `push`, `pop`, `sort`, `reverse` and `splice`. Others leave it alone and return a new array: `concat`, `slice`, `map`, `filter`, and the copying versions `toSorted`, `toReversed` and `toSpliced`; spread, `[...list, 4]`, copies too. `Object.assign(target, extra)` changes `target`. In the example, only the last two lines change `list` and `meta`.',
      L('const list = [3, 1, 2];', 'const meta = { page: 1 };', 'list.concat(4); [...list, 4]; list.toSorted((a, b) => a - b);', 'console.log(list.join(), meta.page);', 'list.reverse();', 'Object.assign(meta, { page: 2 });', 'console.log(list.join(), meta.page);'),
      '3,1,2 1\n2,1,3 2',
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
    watch('Step through the snippet: `next` is a new object with `count` 2 while `state.count` stays 1, so the first line prints 1 2; `state === next` is false; but `next.user` is the very same object as `state.user`, so the last line prints true.'),
    gotcha,
    recap(
      'Update by making new objects: `{ ...obj, changed: value }`.',
      '`push`, `sort`, `reverse`, `splice` and `Object.assign(target)` change things in place; `concat`, `slice`, `map`, `filter`, `toSorted` copy.',
      'Copy every nested level you change; never change the item inside `map`.',
      '`Object.freeze` is shallow; writes are ignored (non-strict) or throw (strict).',
    ),
  ],
  'js-iterators': [
    guess('What does this print first?', L('function* g() {', "  console.log('start');", '  yield 1;', '}', 'const it = g();', "console.log('made');", 'it.next();'), ['start, then made', 'made, then start', 'made only'], 1, 'made\nstart', 'Calling a generator function only creates an iterator; its body starts running at the first `next()`.'),
    explain(
      'Iterables and for...of',
      'An iterable is any value that `for...of` can walk through, one item at a time: arrays, strings (character by character), Maps (as [key, value] pairs) and Sets. Spread, `[...x]`, works on any iterable too. Under the hood, the loop asks the value for an iterator, an object whose `next()` method returns `{ value, done }` each time it is called, until `done` is true. In the example, the string prints h and i, and the Map spreads into one pair.',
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
      'An object becomes iterable when it has a method under the special key `Symbol.iterator` that returns an iterator. Writing it as a generator method is the easy way: `*[Symbol.iterator]() { ... }`, where the square brackets let a computed value be the method name and `*` makes it a generator. Inside, `yield* list` yields every item of another iterable in turn. In the example, the object then spreads into an array and works in `for...of`.',
      L('const roster = {', "  names: ['Ana', 'Bo'],", '  *[Symbol.iterator]() { yield* this.names; },', '};', "console.log([...roster].join('-'));", 'for (const n of roster) console.log(n);'),
      'Ana-Bo\nAna\nBo',
    ),
    explain(
      'Stopping early runs finally',
      '`try { ... } finally { ... }` runs the `finally` block whenever the `try` block is left, however that happens (Chapter 4 covers `try` fully). When a `for...of` loop ends early with `break`, it tells the generator to stop, which leaves the generator\'s `try` block, so its `finally` runs at that moment: before the code after the loop. In the example, 3 and 2 are printed, the loop breaks at 1, cleanup is printed, and then done.',
      L('function* count(n) {', '  try {', '    while (n > 0) yield n--;', '  } finally {', "    console.log('cleanup');", '  }', '}', 'for (const n of count(3)) {', '  if (n < 2) break;', '  console.log(n);', '}', "console.log('done');"),
      '3\n2\ncleanup\ndone',
    ),
    watch('Step through the snippet: each `next()` resumes `ids` exactly as far as the next `yield`. The first gives value 4; the second pauses at 7, so `done` is false; the third finishes the body, so `done` is true.'),
    gotcha,
    recap(
      '`for...of` and spread work on iterables: arrays, strings, Maps, Sets.',
      'Calling a `function*` runs nothing; each `next()` runs to the next `yield`.',
      '`*[Symbol.iterator]() { yield* list; }` makes an object iterable.',
      '`break` in `for...of` stops the generator and runs its `finally`.',
    ),
  ],
};
