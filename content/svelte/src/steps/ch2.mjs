// Svelte Chapter 2 · Reactivity (scope B rework, 2026-10-14). Assumes JavaScript Chapters 0–3 and Svelte Chapters 0–1.
// Each lesson teaches everything its checks use; every guess and example is mounted in jsdom by build-stage1.mjs and
// what the text says is checked (logs, text). Facts follow svelte.dev (Svelte 5 runes docs).
const L = (...lines) => lines.join('\n');
const app = (code, extra = {}) => ({ 'App.svelte': code, ...extra });
const guess = (prompt, code, choices, correct, expect, reveal) => ({ kind: 'guess', prompt, code, choices, correct, reveal, verify: { checks: [{ files: app(code), ...expect }] } });
const explain = (title, text, code, expect) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(expect ? { verify: expect } : {}) });
const watch = (text, code) => ({ kind: 'watch', text, ...(code ? { code } : {}) });
const gotcha = { kind: 'gotcha' };
const gotchaText = (text) => ({ kind: 'gotcha', text });
const recap = (...points) => ({ kind: 'recap', points });
const clicks = (n, sel = 'button') => Array.from({ length: n }, () => ({ click: sel }));
const tut = (path, title) => ({ title: `Svelte tutorial: ${title}`, url: `https://svelte.dev/tutorial/svelte/${path}` });
const docs = (path, title) => ({ title: `Svelte docs: ${title}`, url: `https://svelte.dev/docs/svelte/${path}` });

export const sources = {
  'svelte-state-proxies': [docs('$state', '$state (deep state, raw, snapshot, classes)'), docs('svelte-reactivity', 'svelte/reactivity (SvelteMap)'), tut('deep-state', 'Deep state'), tut('raw-state', 'Raw state')],
  'svelte-derived': [docs('$derived', '$derived (overriding, not deep, update propagation)'), tut('derived-state', 'Derived state')],
  'svelte-derived-by': [docs('$derived', '$derived and $derived.by'), tut('derived-state', 'Derived state')],
  'svelte-effects': [docs('$effect', '$effect (what is tracked)'), tut('effects', 'Effects'), { title: 'MDN: setTimeout()', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout' }],
  'svelte-effect-phases': [docs('$effect', '$effect (teardown, $effect.pre, when effects run)'), docs('svelte#untrack', 'untrack, flushSync and tick'), docs('bind#bind:this', 'bind:this'), { title: 'MDN: setInterval()', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/setInterval' }],
  'svelte-pitfalls': [docs('$effect', 'When not to use $effect'), docs('$derived', '$derived'), docs('$inspect', '$inspect'), docs('runtime-errors', 'Runtime errors (effect_update_depth_exceeded)')],
};

export default {
  'svelte-state-proxies': [
    guess('The button is clicked once. What does it show?', L('<script>', '  let user = $state.raw({ name: "Mo" });', '</script>', '', '<button onclick={() => (user.name = "Li")}>{user.name}</button>'), ['Li', 'Mo', 'An error'], 1, { actions: clicks(1), text: 'Mo' }, '`$state.raw` is not deeply reactive: changing a property does nothing visible. Only reassigning `user` would.'),
    explain(
      'State is a proxy',
      'When you give `$state` an object or array, Svelte wraps it in a proxy: a stand-in object that notices every read and write and tells the page what changed. That is how `profile.user.name = \'Nia\'` deep inside the object updates the page. A key you add later is noticed too, and an object or array you assign into the state later is wrapped the same way. Treat the object you pass in as handed over: the state keeps its own tracked values, so a later change to your original (`draft` here) is never noticed and the page keeps the old value, and a change through the state does not reach the original either. In the example, Via draft leaves false; Via list shows true.',
      L('<script>', "  const draft = { title: 'Pay rent', done: false };", '  let todos = $state([draft]);', '</script>', '', '<button onclick={() => (draft.done = true)}>Via draft</button>', '<button onclick={() => (todos[0].done = true)}>Via list</button>', '<p>{todos[0].done}</p>'),
      { actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], texts: ['Via draft Via list false', 'Via draft Via list false', 'Via draft Via list true'] },
    ),
    explain(
      'An object read back out is the same proxy',
      'An object you take out of state, with `find`, an index or a loop, is the same live proxy that is stored there, not a copy. Changing it updates the page, and so does every other variable holding it: `const t = tasks.find(...)` then `t.done = true` marks the row. Numbers and strings behave differently, because they are copied. If you later replace the list item with a new object, the old variable keeps pointing at the old object. In the example, Edit changes the held object, and Swap replaces the list item: the page shows 7 7, then 0 7.',
      L('<script>', '  let rows = $state([{ n: 1 }, { n: 2 }]);', '  const first = rows[0];', '</script>', '', '<button onclick={() => (first.n = 7)}>Edit</button>', '<button onclick={() => (rows[0] = { n: 0 })}>Swap</button>', '<p>{rows[0].n} {first.n}</p>'),
      { actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], texts: ['Edit Swap 1 1', 'Edit Swap 7 7', 'Edit Swap 0 7'] },
    ),
    explain(
      'Raw state: replace, don\'t change',
      '`$state.raw(value)` makes state that is not a proxy. Only assigning a whole new value to the variable updates the page; changing a property inside it is ignored, because nothing watches the inside. Raw state is cheaper for large objects that you always replace, such as data loaded from a server. In the example, Change (a property change) leaves draft on screen, while Replace (a new object) shows published. Use plain `$state` when you want to change things in place.',
      L('<script>', "  let post = $state.raw({ status: 'draft' });", '</script>', '', "<button onclick={() => (post.status = 'published')}>Change</button>", "<button onclick={() => (post = { status: 'published' })}>Replace</button>", '<p>{post.status}</p>'),
      { actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], texts: ['Change Replace draft', 'Change Replace draft', 'Change Replace published'] },
    ),
    explain(
      'Snapshots',
      '`$state.snapshot(x)` takes a plain, non-reactive copy of state as it is at that moment, nested objects included. Use it when handing state to code outside Svelte, such as `console.log`, saving, or `structuredClone` (which can\'t copy a proxy and throws). A snapshot doesn\'t follow later changes, and changing it doesn\'t touch the state. In the example, `saved` keeps qty 1 after the state becomes 5, and the copy gets an extra tag while the live list keeps its two.',
      L('<script>', '  let cart = $state({ lines: [{ qty: 1 }], tags: [\'a\', \'b\'] });', '  const saved = $state.snapshot(cart);', '  cart.lines[0].qty = 5;', '  const copy = structuredClone($state.snapshot(cart));', "  copy.tags.push('c');", '</script>', '', '<p>{saved.lines[0].qty} {cart.lines[0].qty} {copy.tags.length} {cart.tags.length}</p>'),
      { text: '1 5 3 2' },
    ),
    explain(
      'Not everything is proxied',
      'Only plain objects and arrays become proxies. A class instance, a `Map` or a `Set` is kept as it is (`n = 0;` in a class body declares a field: each new instance gets its own `n`, starting at 0), so changing it inside `$state` tells the page nothing: after `s.n++` on `$state(new Counter())`, the page still shows the old number. For a `Map` or `Set`, import `SvelteMap` or `SvelteSet` from \'svelte/reactivity\': they work like the built-ins, but the page is told about each change. In the example, Map makes the size 1. Class changes `s.n`, but the page keeps showing 0 until something else redraws it.',
      L('<script>', "  import { SvelteMap } from 'svelte/reactivity';", '  class Counter { n = 0; }', '  let s = $state(new Counter());', '  const seen = new SvelteMap();', '</script>', '', '<button onclick={() => s.n++}>Class</button>', "<button onclick={() => seen.set('a', 1)}>Map</button>", '<p>{s.n} {seen.size}</p>'),
      { actions: [{ click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(1)' }], texts: ['Class Map 0 0', 'Class Map 0 1', 'Class Map 0 1'] },
    ),
    explain(
      'State inside a class',
      'To make a class reactive, put the rune on its fields: `n = $state(0);`. Each such field is state, and the class\'s methods can change it through `this`, which means the instance the method belongs to. A method passed as a handler (`onclick={c.inc}`) loses its `this`, so the click fails and nothing changes. Write it as an arrow-function field instead, `inc = () => { this.n++; };` (a field whose value is a function), which keeps `this` fixed to the instance (a wrapper such as `onclick={() => c.inc()}` also works). In the example, two clicks show 2.',
      L('<script>', '  class Counter {', '    n = $state(0);', '    inc = () => {', '      this.n++;', '    };', '  }', '  const c = new Counter();', '</script>', '', '<button onclick={c.inc}>+</button>', '<p>{c.n}</p>'),
      { actions: clicks(2), texts: ['+ 0', '+ 1', '+ 2'] },
    ),
    watch('Press "Render the snippet" and click each button: the deep change to `profile.user.name` shows, the raw `logo` updates because it is replaced whole, and Save logs a plain snapshot under the preview.'),
    gotchaText('Only plain objects and arrays are proxied. `$state(new Counter())` or `$state(new Map())` does not notice changes inside: put `$state` on the class fields, or use `SvelteMap`.'),
    recap(
      '`$state` wraps plain objects and arrays in a proxy; change them through the state, not your original object. An object read back out is the same proxy.',
      '`$state.raw` updates only when the variable is reassigned; `$state.snapshot` gives a plain copy.',
      'Class instances, `Map` and `Set` are not proxied: use `$state` fields or `SvelteMap`.',
      'Use an arrow-function field for a method you pass as a handler, so `this` stays the instance.',
    ),
  ],
  'svelte-derived': [
    guess('The button is clicked twice. What does the paragraph show?', L('<script>', '  let n = $state(1);', '  let double = $derived(n * 2);', '</script>', '', '<button onclick={() => n++}>+</button>', '<p>{double}</p>'), ['2', '6', '4'], 1, { actions: clicks(2), text: '+ 6' }, '`double` is recomputed from `n` whenever `n` changes: 3 × 2 = 6.'),
    explain(
      'Values worked out from state',
      '`let total = $derived(price * qty);` declares a value that is always worked out from other state. Svelte notes which state the expression reads (`price` and `qty`) and recomputes it whenever one of them changes. The expression can be anything, such as a `reduce` over an array of objects, and it follows deep changes too. A plain `let total = price * qty;` is computed once, when the script runs, and never again. In the example, one click makes the derived total 10 while the plain one stays 5.',
      L('<script>', '  let price = $state(5);', '  let qty = $state(1);', '  let total = $derived(price * qty);', '  let once = price * qty;', '</script>', '', '<button onclick={() => qty++}>+</button>', '<p>{total} {once}</p>'),
      { actions: clicks(1), texts: ['+ 5 5', '+ 10 5'] },
    ),
    explain(
      'Chains of derived values',
      'A derived value can use other derived values, and Svelte updates the whole chain in the right order. In the example, `tax` comes from `net`, `gross` from `net` and `tax`, and `shown` picks one of them depending on `mode`. After Raise, `net` is 200, so `tax` is 50 and `gross` 250; after Gross, `shown` follows `gross`: 250. A `const` works as well as a `let` for a derived value.',
      L('<script>', "  let mode = $state('net');", '  let net = $state(100);', '  const tax = $derived(net * 0.25);', '  const gross = $derived(net + tax);', "  let shown = $derived(mode === 'net' ? net : gross);", '</script>', '', '<button onclick={() => (net = 200)}>Raise</button>', "<button onclick={() => (mode = 'gross')}>Gross</button>", '<p>{shown}</p>'),
      { actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], texts: ['Raise Gross 100', 'Raise Gross 200', 'Raise Gross 250'] },
    ),
    explain(
      'Other ways that do or don\'t follow',
      'Markup reads state whenever it is drawn, so a function called in the markup follows changes too: `const area = () => w * h;` shown as `{area()}` is recomputed each time `w` or `h` changes, because the call reads them. `$derived` is still the better choice: it computes once per change, however many places use it. `let area = $state(w * h);` does not follow: `$state` only takes a starting value. In the example, after one click the derived and the function show 9, while the state copy stays 6.',
      L('<script>', '  let w = $state(2);', '  let h = $state(3);', '  const area = $derived(w * h);', '  const areaFn = () => w * h;', '  let start = $state(w * h);', '</script>', '', '<button onclick={() => w++}>wider</button>', '<p>{area} {areaFn()} {start}</p>'),
      { actions: clicks(1), texts: ['wider 6 6 6', 'wider 9 9 6'] },
    ),
    explain(
      'Assigning to a derived value',
      'You normally change the state a derived value comes from. A `let` derived can also be assigned to (Svelte 5.25 and later): the new value stays until one of its dependencies next changes, then the value is worked out again. This suits a quick guess: show the result of a click at once, and let the real value take over when it arrives. A derived declared with `const` cannot be assigned; that is a compile error. In the example, two Likes show 11, then 12, and Sync (the saved count becomes 20) makes the derived value follow it again.',
      L('<script>', '  let saved = $state(10);', '  let likes = $derived(saved);', '</script>', '', '<button onclick={() => likes++}>Like</button>', '<button onclick={() => (saved = 20)}>Sync</button>', '<p>{likes}</p>'),
      { actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], texts: ['Like Sync 10', 'Like Sync 11', 'Like Sync 12', 'Like Sync 20'] },
    ),
    explain(
      'What a derived value is not',
      'A derived value is lazy: it is worked out when something reads it, so one that nothing reads is never computed. It skips needless updates: when the new result equals the old one, as `n > 5` does while `n` climbs from 1 to 4, whatever uses it is not updated. And it is not deep: an object made by `$derived({ a: n })` is not a proxy, so changing `d.a` is not noticed by the page. `$derived.by(() => { ... return value; })` is `$derived` with a function body (the next lesson). In the example, `label` logs once at the start and once when `big` flips: two logs in all after six clicks. `unused` never logs.',
      L('<script>', '  let n = $state(1);', '  let big = $derived(n > 5);', '  let label = $derived.by(() => {', "    console.log('label');", "    return big ? 'big' : 'small';", '  });', "  let unused = $derived.by(() => console.log('unused'));", '</script>', '', '<button onclick={() => n++}>+</button>', '<p>{label}</p>'),
      { actions: clicks(6), logs: 'label\nlabel' },
    ),
    watch('Press "Render the snippet" and click Add in the preview: `quantity` changes, and `total` follows on its own: 10, then 15, and so on.'),
    gotchaText('Keep side effects out of `$derived`: it is worked out when something reads it, so a log inside may run later than you expect, or never. And a `let` derived can be assigned over until its inputs next change.'),
    recap(
      '`$derived(expr)` recomputes whenever the state it reads changes.',
      'A plain `let` from state, or `$state(expr)`, is computed only once.',
      'Derived values build on each other; change their sources. A `let` derived can be assigned over until a dependency changes.',
      'They are lazy, skip updates when the result is equal, and are not deep.',
    ),
  ],
  'svelte-derived-by': [
    guess('What does the paragraph show?', L('<script>', '  let words = $state(["a", "bb", "ccc"]);', '  let longest = $derived.by(() => {', '    let best = "";', '    for (const w of words) if (w.length > best.length) best = w;', '  });', '</script>', '', '<p>[{longest}]</p>'), ['[ccc]', '[]', '[a]'], 1, { text: '[]' }, 'The block never returns `best`, so the derived value is `undefined`, which renders as nothing.'),
    explain(
      'Derivations that need statements',
      '`$derived(...)` takes one expression. When working out the value needs loops, `if`s or temporary variables, use `$derived.by(() => { ... return value; })`: Svelte runs the function and uses what it returns, again whenever the state it read changes. Forgetting `return` gives `undefined`. In the example, the readings over the limit are collected and joined: after Lower limit (10) and Add reading (11), they are 12+30+18+11.',
      L('<script>', '  let readings = $state([12, 7, 30, 18]);', '  let limit = $state(15);', '  let alerts = $derived.by(() => {', '    const over = [];', '    for (const r of readings) if (r > limit) over.push(r);', "    return over.join('+');", '  });', '</script>', '', '<button onclick={() => (limit = 10)}>Lower</button>', '<button onclick={() => readings.push(11)}>Add</button>', '<p>{alerts}</p>'),
      { actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], texts: ['Lower Add 30+18', 'Lower Add 12+30+18', 'Lower Add 12+30+18+11'] },
    ),
    explain(
      '$derived with a function is a trap',
      'Passing a function to plain `$derived`, as in `$derived(() => { ... })`, doesn\'t run it: the arrow function is itself the expression, so the derived value is the function. Shown in the markup, a function turns into the text of its source code. Use `$derived.by` whenever you write a function body. In the example, `best` from `$derived.by` shows 91.',
      L('<script>', '  let scores = $state([62, 91, 75]);', '  let best = $derived.by(() => {', '    let top = 0;', '    for (const s of scores) top = Math.max(top, s);', '    return top;', '  });', '  let wrong = $derived(() => 1);', '</script>', '', '<p>Best: {best} ({typeof wrong})</p>'),
      { text: 'Best: 91 (function)' },
    ),
    explain(
      'Dependencies are what the last run read',
      'A derivation depends on exactly the state it read the last time it ran. If an `if` returns early, the state after it was not read and is not a dependency until a run reaches it. In the example, while `member` is false the function returns `base` without reading `rate`, so changing `rate` doesn\'t re-run it (no new log); changing `member` does, and after that `rate` counts too. Changing state to the value it already holds is not a change and re-runs nothing.',
      L('<script>', '  let member = $state(false);', '  let base = $state(50);', '  let rate = $state(0.9);', '  let price = $derived.by(() => {', "    console.log('price');", '    if (!member) return base;', '    return base * rate;', '  });', '</script>', '', '<button onclick={() => (rate = 0.8)}>Rate</button>', '<button onclick={() => (member = true)}>Join</button>', '<p>{price}</p>'),
      { actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], logs: 'price\nprice' },
    ),
    explain(
      'Derivations must not change state',
      'A derivation should only compute a value. Changing state inside one is forbidden: Svelte stops with an error (`state_unsafe_mutation`) instead of showing the page, because a value that changes other values while being worked out could loop or show inconsistent data. So `calls += 1` inside `$derived.by` makes the component fail to render. To react to a change with side effects, such as logging or saving, use `$effect` (next lesson); `console.log` alone is allowed, since it changes no state.',
    ),
    explain(
      'Filtering and sorting in a derivation',
      'A derivation often chains array methods: `filter` keeps the rows that pass, `map` turns each row into something else, `toSorted` returns a sorted copy. Read the chain from left to right to see where a row drops out. `sort()`, `reverse()` and `push()` change the array they are called on, so on a state array inside a derivation they throw `state_unsafe_mutation`, the error above; `toSorted()` and `toReversed()` return copies and are safe. In the example, three rows are open, two are younger than 5, and they are sorted by age: kiwi pear. Close kiwi leaves pear.',
      L('<script>', '  let rows = $state([', "    { name: 'pear', open: true, age: 3 },", "    { name: 'fig', open: false, age: 9 },", "    { name: 'kiwi', open: true, age: 1 },", "    { name: 'date', open: true, age: 8 },", '  ]);', '  let shown = $derived.by(() =>', "    rows.filter((r) => r.open).filter((r) => r.age < 5).toSorted((a, b) => a.age - b.age).map((r) => r.name).join(' '));", '</script>', '', '<button onclick={() => (rows[2].open = false)}>Close kiwi</button>', '<p>{shown}</p>'),
      { actions: clicks(1), texts: ['Close kiwi kiwi pear', 'Close kiwi pear'] },
    ),
    explain(
      'Push, then pull',
      'A write recomputes nothing by itself. It pushes a mark: effects reading the state are scheduled, and derived values downstream are marked possibly stale. The pull comes later: when an effect (`$effect(() => ...)` runs after the page updates, and again when a `$state` it read changes; see the Effects lesson) reads a derived value, Svelte brings the derived values it depends on up to date, once each. So an effect never sees `a` new and `b` old. If a recomputed value equals the old one (`===`), nothing after it runs. Writes pass the same gate: `n = 2` when `n` is 2 changes nothing, but `\'2\'` is not `2`, and a new object never equals the old one. Each click logs a, b, c once, then the effect.',
      L('<script>', "  const log = (name, v) => (console.log(name), v);", '  let n = $state(1);', "  const a = $derived(log('a', n + 1));", "  const b = $derived(log('b', n * 2));", "  const c = $derived(log('c', a + b));", "  $effect(() => console.log('effect', c));", '</script>', '', '<button onclick={() => n++}>Go</button>'),
      { actions: clicks(1), logs: 'a\nb\nc\neffect 4\na\nb\nc\neffect 7' },
    ),
    watch('Press "Render the snippet" and click Add: `values` gets a 2, and the sum is recomputed from 16 to 18.'),
    gotcha,
    recap(
      '`$derived.by(() => { ...; return v; })` for derivations that need statements.',
      '`$derived(() => ...)` makes the value a function: a bug.',
      'Dependencies are the state the last run read; a write pushes marks and a read pulls fresh values, and equal (`===`) values stop the update.',
      'Changing state inside a derivation throws: use `toSorted`, not `sort`, on a state array.',
    ),
  ],
  'svelte-effects': [
    guess('How many lines does the effect log after the button is clicked once?', L('<script>', '  let n = $state(0);', '  $effect(() => {', '    console.log("n is", n);', '  });', '</script>', '', '<button onclick={() => n++}>+</button>'), ['1', '2', '0'], 1, { actions: clicks(1), logs: 'n is 0\nn is 1' }, 'The effect runs once after mounting, then again whenever `n`, which it read, changes.'),
    explain(
      'Effects run after the page updates',
      '`$effect(() => { ... })` runs a function for its side effects: logging, saving, talking to code outside Svelte. It runs once after the component is first shown, and again after any state it read changes. It doesn\'t run for state it didn\'t read. In the example, the effect reads `count` but not `theme`, so clicking Count, Theme, Count, Theme, Theme logs saved three times in all: 0 on first render, then 1 and 2.',
      L('<script>', '  let count = $state(0);', "  let theme = $state('light');", "  $effect(() => console.log('saved', count));", '</script>', '', '<button onclick={() => count++}>Count</button>', "<button onclick={() => (theme = theme === 'light' ? 'dark' : 'light')}>Theme</button>"),
      { actions: [1, 2, 1, 2, 2].map((n) => ({ click: `button:nth-of-type(${n})` })), logs: 'saved 0\nsaved 1\nsaved 2' },
    ),
    explain(
      'Only reads during the run count',
      'Svelte records the state an effect reads while its function runs. `setTimeout(fn, ms)` calls `fn` once after `ms` milliseconds and returns an id; `clearTimeout(id)` cancels it. A read inside that later callback happens after the effect has finished, so it isn\'t recorded, and neither is a read after an `await` in an `async` effect. (An `Infinity` delay does not mean never: it runs at once.) In the example, the first effect reads `query` only inside the timer, so typing never re-runs it. The second reads `query` first and keeps it in `q`, so each change re-runs it.',
      L('<script>', "  let query = $state('ink');", "  $effect(() => { setTimeout(() => console.log('late', query), 0); });", '  $effect(() => {', '    const q = query;', "    setTimeout(() => console.log('now', q), 0);", '  });', '</script>', '', '<input bind:value={query} />'),
      { actions: [{ wait: 20 }, { input: 'input', value: 'pen' }, { wait: 20 }], logs: 'late ink\nnow ink\nnow pen' },
    ),
    explain(
      'Fine-grained tracking',
      'With deep state, an effect depends on the exact properties it read. Reading `profile.name` makes it depend on `name`, so changing `profile.age` doesn\'t re-run it. Setting `name` to the value it already has is no change either. Replacing the whole object with a new one does re-run it, because the effect also read `profile` itself. In the example, Birthday and Same name log nothing; Rename and Reset each log once more.',
      L('<script>', "  let profile = $state({ name: 'Ann', age: 30 });", "  $effect(() => console.log('profile', profile.name));", '</script>', '', '<button onclick={() => profile.age++}>Birthday</button>', "<button onclick={() => (profile.name = 'Ann')}>Same</button>", "<button onclick={() => (profile.name = 'Bo')}>Rename</button>", "<button onclick={() => (profile = { name: 'Ann', age: 30 })}>Reset</button>"),
      { actions: [1, 2, 3, 4].map((n) => ({ click: `button:nth-of-type(${n})` })), logs: 'profile Ann\nprofile Bo\nprofile Ann' },
    ),
    explain(
      'What counts as a read',
      'On a state array or object, an effect depends on exactly what it touches. `arr.length`, a loop, `map`, `at(-1)` (the last item), `includes(x)` (is `x` in the array?) and `JSON.stringify(arr)` re-run when items are added, even when written as a bare statement like `arr.length;`; `arr[0]` ignores a `push` but re-runs when `arr[0]` is assigned. `Object.keys(o)` and `\'k\' in o` re-run when a key is added, not when a value changes. `push` itself reads `length` before it writes. A `$state.raw` array re-runs the effect only when it is reassigned. In the example, Push re-runs the length effect but not the first-item effect; Set first re-runs only the second.',
      L('<script>', '  let arr = $state([1, 2, 3]);', "  $effect(() => console.log('length', arr.length));", "  $effect(() => console.log('first', arr[0]));", '</script>', '', '<button onclick={() => arr.push(4)}>Push</button>', '<button onclick={() => (arr[0] = 9)}>Set first</button>'),
      { actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], logs: 'length 3\nfirst 1\nlength 4\nfirst 9' },
    ),
    explain(
      'Several effects',
      'Effects that depend on the same change run in the order they are written, one after the other, in the same update. If one effect writes state that an earlier effect read, the earlier one runs again afterwards, so it can log a value and then the corrected one. In the example, the first effect shows `a` and `b`; the second sets `b`. On mount it logs `show 1 0` and then `show 1 10`. Each click logs two lines too: `show 2 10`, then `show 2 20`. Writing the setter first would avoid the extra line.',
      L('<script>', '  let a = $state(1);', '  let b = $state(0);', "  $effect(() => console.log('show', a, b));", '  $effect(() => {', '    b = a * 10;', '  });', '</script>', '', '<button onclick={() => a++}>+</button>'),
      { actions: clicks(1), logs: 'show 1 0\nshow 1 10\nshow 2 10\nshow 2 20' },
    ),
    explain(
      'Effects only run in the browser',
      'A Svelte page can first be rendered to HTML on a server (SvelteKit does this, Chapter 5), so the visitor sees content before any JavaScript loads. Effects never run during that server rendering; they run only in the browser, after the component is shown there. So a value that an effect sets is not in the server\'s HTML: the HTML shows the starting state, and the effect\'s change appears once the browser runs it. Code that must decide the first HTML belongs in the script or in `$derived`, not in an effect.',
    ),
    watch('Press "Render the snippet", then type in the box: each change to `query` logs a line from the effect under the preview, starting with query is now ink.'),
    gotcha,
    recap(
      '`$effect` runs after the first render and after any state it read changes.',
      'Only reads made while the function runs count, not reads in later callbacks or after an `await`.',
      'It tracks exact properties, such as `arr[0]` or `arr.length`; equal values and unread properties don\'t re-run it.',
      'Effects run in written order, and one that writes state another read makes it run again. They don\'t run during server rendering.',
    ),
  ],
  'svelte-effect-phases': [
    guess('The button is clicked once, then the component is removed. What is logged in total?', L('<script>', '  let n = $state(0);', '  $effect(() => {', '    const v = n;', '    console.log("run", v);', '    return () => console.log("cleanup", v);', '  });', '</script>', '', '<button onclick={() => n++}>+</button>'), ['run 0, run 1, cleanup 1', 'run 0, cleanup 0, run 1, cleanup 1', 'run 0, cleanup 0, run 1'], 1, { actions: clicks(1), logs: 'run 0\ncleanup 0\nrun 1\ncleanup 1' }, 'Before the effect runs again, its previous cleanup runs; it logs the `v` that run saved, 0. Removing the component runs the last cleanup.'),
    explain(
      'Cleanup',
      'An effect can return a function: its cleanup. Svelte calls it just before the effect runs again, and when the component is removed. It undoes what the last run set up: leaving a room, stopping a timer. Each run makes its own cleanup, which can use what that run saved in a variable such as `current`. In the example, clicking Switch logs leave lobby (the old run\'s cleanup) and then join billing (the new run); removing the component later logs leave billing.',
      L('<script>', "  let room = $state('lobby');", '  $effect(() => {', '    const current = room;', "    console.log('join', current);", "    return () => console.log('leave', current);", '  });', '</script>', '', "<button onclick={() => (room = 'billing')}>Switch</button>"),
      { actions: clicks(1), logs: 'join lobby\nleave lobby\njoin billing\nleave billing' },
    ),
    explain(
      'Return the function, not its result',
      'The cleanup must be a function. `return () => clearTimeout(timer);` returns one, for Svelte to call later. `return clearTimeout(timer);` calls `clearTimeout` immediately, which cancels the timer the moment it is created, and returns `undefined`. So the delayed save never happens. In the example, the correct version saves the text after a short pause; each new keystroke cancels the previous timer first, so only the last text is saved.',
      L('<script>', "  let draft = $state('');", '  $effect(() => {', '    const text = draft;', "    const timer = setTimeout(() => console.log('saved', text), 30);", '    return () => clearTimeout(timer);', '  });', '</script>', '', '<input bind:value={draft} />'),
      { actions: [{ input: 'input', value: 'H' }, { input: 'input', value: 'Hi' }, { wait: 80 }], logs: 'saved Hi' },
    ),
    explain(
      'Reading without tracking: untrack',
      'Sometimes an effect needs a value without re-running when that value changes. `untrack(() => pageSize)`, imported from \'svelte\', reads inside the function without recording the read. In the example, the effect re-runs when `page` changes, but changing `pageSize` alone logs nothing; when it next runs, it still reads the current `pageSize`. Clicking Bigger then Next logs load 1 20 (first render), then load 2 50.',
      L('<script>', "  import { untrack } from 'svelte';", '  let page = $state(1);', '  let pageSize = $state(20);', "  $effect(() => console.log('load', page, untrack(() => pageSize)));", '</script>', '', '<button onclick={() => page++}>Next</button>', '<button onclick={() => (pageSize = 50)}>Bigger</button>'),
      { actions: [{ click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(1)' }], logs: 'load 1 20\nload 2 50' },
    ),
    explain(
      'Repeating timers',
      '`setInterval(fn, ms)` calls `fn` again and again, every `ms` milliseconds, and returns an id; `clearInterval(id)` stops it. An effect that starts one must stop it: otherwise each re-run adds another timer on top of the old ones, and the old ones keep ticking even after the component is removed. Return a cleanup that clears it. In the example, the effect reads `gap` for the pause length; Slower re-runs the effect, and the cleanup stops the 40 ms timer first, so after the click only the early tick was ever logged.',
      L('<script>', '  let gap = $state(40);', '  $effect(() => {', "    const id = setInterval(() => console.log('tick', gap), gap);", '    return () => clearInterval(id);', '  });', '</script>', '', '<button onclick={() => (gap = 100000)}>Slower</button>'),
      { actions: [{ wait: 60 }, { click: 'button' }, { wait: 100 }], logs: 'tick 40' },
    ),
    explain(
      '$effect.pre runs before the page updates',
      '`bind:this={box}` stores the element itself in `box` once it exists, so code can read it. `box` stays a plain `let` here because the effects only read it after the element is made; Chapter 3 shows when it needs `$state`. `$effect` runs after the page has been updated, so it sees the new text. `$effect.pre` runs just before the update, so it sees the old text: useful for measuring something before it changes. On the first render it runs before the element exists, so `box` is undefined. One click logs pre 1 0, then post 1 1.',
      L('<script>', '  let count = $state(0);', '  let box;', "  $effect.pre(() => console.log('pre', count, box?.textContent));", "  $effect(() => console.log('post', count, box?.textContent));", '</script>', '', '<button onclick={() => count++}>Add</button>', '<p bind:this={box}>{count}</p>'),
      { actions: clicks(1), logs: 'pre 0 undefined\npost 0 0\npre 1 0\npost 1 1' },
    ),
    explain(
      'Updates are batched',
      'Writing state does not run effects at once. Svelte marks what is affected and queues one update, a promise callback that runs after your handler. Several writes cost one update, and effects see the final value: the example logs `effect 2` once, never 1. In the update the page changes first, then each `$effect` runs, a child\'s before its parent\'s (also when it arrives as a prop). Until then the page is stale (`page 0`). In an `async` function, `await tick()` waits for the update; `flushSync()` from \'svelte\' runs it now (`now 2`). The update is queued at the first write, so a promise callback you queue after it sees the new page. No dependency list is needed: an effect tracks what it read.',
      L('<script>', "  import { flushSync } from 'svelte';", '  let n = $state(0);', '  let out;', "  $effect(() => console.log('effect', n));", '</script>', '<button onclick={() => {', '  n = 1;', '  n = 2;', "  console.log('page', out.textContent);", '  flushSync();', "  console.log('now', out.textContent);", '}}>Go</button>', '<p bind:this={out}>{n}</p>'),
      { actions: clicks(1), logs: 'effect 0\npage 0\neffect 2\nnow 2' },
    ),
    watch('Press "Render the snippet" and click Next: the cleanup logs first, then the effect logs again with the new `source`. `label` is read with `untrack`, so changing it would never re-run the effect.'),
    gotchaText('Cleanup runs before the effect re-runs and when the component is removed; it is not a success callback after the next run. An `async` effect always returns a promise, so any function it seems to return is ignored: do the cleanup in a normal effect.'),
    recap(
      'An effect\'s returned function cleans up before the next run and on removal.',
      'Return `() => clearTimeout(t)`, not `clearTimeout(t)`; stop a repeating timer with `clearInterval`.',
      '`untrack(() => x)` reads without making `x` a dependency.',
      '`$effect.pre` runs before the page updates, `$effect` after it (children first). Writes batch into one update: `tick()` waits for it, `flushSync()` forces it.',
    ),
  ],
  'svelte-pitfalls': [
    guess('The button is clicked twice. What does the paragraph show?', L('<script>', '  let n = $state(1);', '  let triple = n * 3;', '</script>', '', '<button onclick={() => n++}>+</button>', '<p>{n} {triple}</p>'), ['3 9', '3 3', '1 3'], 1, { actions: clicks(2), text: '+ 3 3' }, '`triple` was computed once, from the starting `n`. It is a plain copy, not a live relationship.'),
    explain(
      'Values copied out of state stay put',
      'Reading state gives you its current value, an ordinary number or string. Anything that keeps that value, a plain variable, a destructured `const { qty } = cart`, or an argument passed to a function, has a copy that never changes. A getter that returns its function\'s parameter `n` keeps returning the number it was given. In the example, `makeLabel(count)` received 0, so the button keeps saying Count: 0. Read the state itself where the value is shown, or use `$derived`.',
      L('<script>', '  let count = $state(0);', '  function makeLabel(n) {', '    return { get text() { return `Count: ${n}`; } };', '  }', '  const label = makeLabel(count);', '</script>', '', '<button onclick={() => count++}>{label.text} / {count}</button>'),
      { actions: clicks(1), texts: ['Count: 0 / 0', 'Count: 0 / 1'] },
    ),
    explain(
      'Props copied into state',
      'Props are reactive, but `let copy = $state(plan.toUpperCase());` only uses the prop for the starting value: when the parent later passes a new `plan`, `copy` keeps the old text. The same goes for a plain `let` computed from a prop. Use `let label = $derived(plan.toUpperCase());` so it follows the prop. Badge.svelte, sketched in the comment, shows both in an `<h2>`. After Upgrade the derived `label` says PRO, while `copy` still says BASIC.',
      L('<script>', "  import Badge from './Badge.svelte';", "  let plan = $state('Basic');", '</script>', '', "<button onclick={() => (plan = 'Pro')}>Upgrade</button>", '<!-- Badge.svelte: let { plan } = $props();', '     let copy = $state(plan.toUpperCase());', '     let label = $derived(plan.toUpperCase());', '     <h2>{label} {copy}</h2> -->', '<Badge {plan} />'),
      { files: { 'Badge.svelte': L('<script>', '  let { plan } = $props();', '  let copy = $state(plan.toUpperCase());', '  let label = $derived(plan.toUpperCase());', '</script>', '', '<h2>{label} {copy}</h2>') }, actions: clicks(1), texts: ['Upgrade BASIC BASIC', 'Upgrade PRO BASIC'] },
    ),
    explain(
      'Effects that feed themselves',
      'An effect re-runs when state it read changes. If it also writes that same state, every run changes what it depends on and triggers another run. Svelte stops such a loop with an error (`effect_update_depth_exceeded`). `count = count + 1` reads and writes `count`. So do `history = [...history, x]` and `history.push(x)`, which reads the array\'s length before adding. Writing other state is fine (`latest = count`), and so is a write that settles, such as `if (count > 5) count = 5`, which stops changing anything once count is 5.',
      L('<script>', '  let count = $state(7);', '  let latest = $state(0);', '  $effect(() => {', '    latest = count;', '    if (count > 5) count = 5;', '  });', '</script>', '', '<p>{count} {latest}</p>'),
      { text: '5 5' },
    ),
    explain(
      'Breaking a loop with untrack',
      'When an effect has to write to state it also reads, wrap that work in `untrack` (from \'svelte\'): reads inside it are not recorded, so the effect no longer depends on them. The read can hide inside a function the effect calls: `record(x)` that pushes onto state loops just like a `push` written in the effect, because reads inside called functions count. So the fix wraps the call: `untrack(() => record(x))`. Copy the tracked value first (`const x = a`), so the effect still reacts to `a`. In the example, two clicks log 0, then 0,1, then 0,1,2.',
      L('<script>', "  import { untrack } from 'svelte';", '  let a = $state(0);', '  let seen = $state([]);', '  function record(v) {', '    seen.push(v);', '  }', '  $effect(() => {', '    const x = a;', '    untrack(() => record(x));', '  });', '</script>', '<button onclick={() => a++}>+</button>', '<p>{seen.join(",")}</p>'),
      { actions: clicks(2), texts: ['+ 0', '+ 0,1', '+ 0,1,2'] },
    ),
    explain(
      'Derive, don\'t synchronise',
      'A common mistake is keeping a second variable in step with an effect: `$effect(() => { total = items.length * price; })`. It does not loop, since it reads `items` and `price` and writes `total`, but it is the wrong tool: the value lags until the effect has run. When a value can be computed from other state, use `$derived`. When a click causes a change, do the work in the event handler. Effects are for talking to the outside world: logging, saving, timers. In the example, `total` follows both changes with no effect at all.',
      L('<script>', '  let items = $state([1, 2]);', '  let price = $state(3);', '  let total = $derived(items.length * price);', '</script>', '', '<button onclick={() => items.push(3)}>Add</button>', '<button onclick={() => price++}>Raise</button>', '<p>{total}</p>'),
      { actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], texts: ['Add Raise 6', 'Add Raise 9', 'Add Raise 12'] },
    ),
    explain(
      'Debugging reactivity',
      'When the page does not update, read the compiler\'s warnings first. `state_referenced_locally` says "this reference only captures the initial value": you copied state into a plain variable, like `double` below. `non_reactive_update` says a plain `let` is changed by a handler (Chapter 1). To watch a value change, write `$inspect(count)`: it logs `count` now and whenever it changes. It works only in development builds and does nothing in a production build, and the lesson runner here does not print it either. In the example, `double` stays 0.',
      L('<script>', '  let count = $state(0);', '  $inspect(count);', '  let double = count * 2;', '</script>', '', '<button onclick={() => count++}>+</button>', '<p>{count} {double}</p>'),
      { actions: clicks(1), texts: ['+ 0 0', '+ 1 0'] },
    ),
    watch('Press "Render the snippet" and click Add: `total` follows `qty` (8, 12, …), while `snapshot` keeps its first value, 4.', L('<script>', '  let price = 4;', '  let qty = $state(1);', '  let snapshot = price * qty;', '  let total = $derived(price * qty);', '</script>', '', '<button onclick={() => qty++}>Add</button>', '<p>{snapshot} vs {total}</p>')),
    gotcha,
    recap(
      'Plain variables, destructured values and arguments hold copies, not live state.',
      'Use `$derived`, not `$state(prop...)`, for values computed from props.',
      'An effect that writes state it reads loops until Svelte aborts; `untrack` breaks the loop, even when the read hides in a called function.',
      'Prefer `$derived` or an event handler to an effect that keeps a variable in sync; `state_referenced_locally` flags one-time copies.',
    ),
  ],
};
