// Svelte Chapter 4 · Sharing and lifecycle (scope B rework, 2026-10-14). Assumes JavaScript Chapters 0–4 and Svelte
// Chapters 0–3. Each lesson teaches everything its checks use; examples are mounted in jsdom by build-stage1.mjs and
// what the text says is checked where jsdom can show it (transition timing is from the docs). Facts follow svelte.dev.
const L = (...lines) => lines.join('\n');
const app = (code, extra = {}) => ({ 'App.svelte': code, ...extra });
const guess = (prompt, code, choices, correct, expect, reveal, extra) => ({ kind: 'guess', prompt, code, choices, correct, reveal, verify: { checks: [{ files: app(code, extra), ...expect }] } });
const explain = (title, text, code, expect) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(expect ? { verify: expect } : {}) });
const watch = (text, code) => ({ kind: 'watch', text, ...(code ? { code } : {}) });
const gotcha = { kind: 'gotcha' };
const recap = (...points) => ({ kind: 'recap', points });
const clicks = (n, sel = 'button') => Array.from({ length: n }, () => ({ click: sel }));
const tut = (path, title) => ({ title: `Svelte tutorial: ${title}`, url: `https://svelte.dev/tutorial/svelte/${path}` });
const docs = (path, title) => ({ title: `Svelte docs: ${title}`, url: `https://svelte.dev/docs/svelte/${path}` });

// jsdom has no Element.animate: transition examples are mounted under the same small stub the checks use.
const ANIM = `Element.prototype.animate = function (keyframes, options) {
  const a = { playState: 'running', currentTime: 0, onfinish: null, cancel() { this.playState = 'idle'; } };
  setTimeout(() => { if (a.playState === 'running') { a.playState = 'finished'; a.onfinish && a.onfinish(); } }, options.duration);
  return a;
};`;
const animated = (expect) => ({ files: { 'App.svelte': "<script>import './anim.js'; import Child from './Child.svelte';</script><Child />", 'anim.js': ANIM }, entry: 'App.svelte', as: 'Child.svelte', ...expect });
// A stub that also reports the first and last offset a custom css() function asks for (read from its translate value).
const ANIMK = `Element.prototype.animate = function (keyframes, options) {
  const a = { playState: 'running', currentTime: 0, onfinish: null, cancel() { this.playState = 'idle'; } };
  const px = (f) => /translate[XY]\\(([\\d.]+)px/.exec(f.transform)[1];
  if (options.duration > 0) console.log(px(keyframes[0]) + ' ' + px(keyframes[keyframes.length - 1]));
  setTimeout(() => { if (a.playState === 'running') { a.playState = 'finished'; a.onfinish && a.onfinish(); } }, options.duration);
  return a;
};`;
const animatedK = (expect) => ({ files: { 'App.svelte': "<script>import './anim.js'; import Child from './Child.svelte';</script><Child />", 'anim.js': ANIMK }, entry: 'App.svelte', as: 'Child.svelte', ...expect });
const leaf = L('<script>', "  import { getContext } from 'svelte';", "  const theme = getContext('theme');", '</script>', '', '<p>{theme}</p>');

export const sources = {
  'svelte-context': [docs('context', 'Context'), tut('context-api', 'Context API'), docs('svelte-js-files', '.svelte.js and .svelte.ts files')],
  'svelte-lifecycle': [docs('lifecycle-hooks', 'Lifecycle hooks'), docs('svelte', 'The svelte module: onMount, tick')],
  'svelte-stores': [docs('stores', 'Stores'), docs('svelte-store', 'svelte/store'), docs('svelte-reactivity#createSubscriber', 'createSubscriber'), docs('$effect#$effect.root', '$effect.root')],
  'svelte-transitions': [docs('transition', 'transition:'), docs('in-and-out', 'in: and out:'), docs('animate', 'animate:'), docs('svelte-transition', 'svelte/transition')],
};

export default {
  'svelte-context': [
    guess('The parent calls `setContext("lang", "fr")`. A child calls `getContext("lang")` and shows it. What does the child show?', L('<script>', "  import { setContext } from 'svelte';", "  import Child from './Child.svelte';", '  setContext("lang", "fr");', '</script>', '', '<Child />'), ['lang', 'fr', 'undefined'], 1, { text: 'fr' }, 'Context set by an ancestor is available to every component below it, with no props in between.', { 'Child.svelte': L('<script>', "  import { getContext } from 'svelte';", '  const lang = getContext("lang");', '</script>', '', '<p>{lang}</p>') }),
    explain(
      'Context: data for everything below',
      'Passing a value through many layers of props is tedious. Context lets a component make a value available to every component inside it, at any depth. `setContext(key, value)`, imported from \'svelte\', stores it under a key; any descendant reads it with `getContext(key)`. Both must be called while the component is being created, at the top level of its script, not later in a handler. In the example, Badge reads the cart its parent provided and shows 2 items, with no props passed.',
      L('<script>', "  import { setContext } from 'svelte';", "  import Badge from './Badge.svelte';", "  setContext('cart', { items: ['Tea', 'Cake'] });", '</script>', '', '<Badge />'),
      { files: { 'Badge.svelte': L('<script>', "  import { getContext } from 'svelte';", "  const cart = getContext('cart');", '</script>', '', '<p>{cart.items.length} items</p>') }, text: '2 items' },
    ),
    explain(
      'The nearest provider wins',
      'Context follows the component tree. A component that calls `setContext` with a key already set above it overrides that key, but only for itself and the components inside it; components elsewhere still see the outer value. `getContext` returns the value from the nearest ancestor that set the key. In the example, App provides dark; Light provides light for its own child only, so the three paragraphs show dark, light, dark.',
      L('<script>', "  import { setContext } from 'svelte';", "  import Leaf from './Leaf.svelte';", "  import Light from './Light.svelte';", "  setContext('theme', 'dark');", '</script>', '', '<Leaf />', '<Light />', '<Leaf />'),
      { files: { 'Leaf.svelte': leaf, 'Light.svelte': L('<script>', "  import { setContext } from 'svelte';", "  import Leaf from './Leaf.svelte';", "  setContext('theme', 'light');", '</script>', '', '<Leaf />') }, text: 'dark light dark' },
    ),
    explain(
      'Keys must be the same value',
      'Context keys are compared like `===`. To avoid clashes, libraries use symbols: `export const CART = Symbol(\'cart\')` in a shared file, imported by both sides. Each `Symbol(...)` call makes a new, unique symbol, so `getContext(Symbol(\'cart\'))` returns `undefined`, and reading `.items` of it throws a TypeError. Newer code avoids keys: `createContext()` (from \'svelte\') returns a `[get, set]` pair with its own private key, so two pairs never clash. Call `set` while the component is created; `get` returns the nearest ancestor\'s value, and throws if none called `set`. In the example, the shared key finds 0 items, the fresh symbol nothing, and the pair 1.',
      L('<script>', "  import { setContext, getContext, createContext } from 'svelte';", "  const CART = Symbol('cart');", '  setContext(CART, { items: [] });', '  const found = getContext(CART);', "  const missed = getContext(Symbol('cart'));", '  const [getBag, setBag] = createContext();', "  setBag({ items: ['Tea'] });", '</script>', '', '<p>{found.items.length} {missed === undefined} {getBag().items.length}</p>'),
      { text: '0 true 1' },
    ),
    explain(
      'Context that changes',
      'Context hands over exactly what you give it and adds no reactivity: a plain object changed by a child redraws nothing. To share changing data, put rune state in context: `const cart = $state({ items: [] }); setContext(\'cart\', cart);`, and let descendants change its properties. Never reassign `cart` afterwards: context keeps the old object. A copy goes stale too: `const first = cart.items.length` runs once. For one changing value store a getter, `{ get mode() { return mode; } }`; `{ mode }` (shorthand for `{ mode: mode }`) stores today\'s value instead. The example shows Badge; its parent, sketched in the comment, provides the `$state` cart. After two clicks: 2 in cart, 0 at the start.',
      L('<script>', "  import { getContext } from 'svelte';", "  const cart = getContext('cart');", '  const first = cart.items.length;', '</script>', '', "<button onclick={() => cart.items.push('Tea')}>Add</button>", '<p>{cart.items.length} in cart, {first} at the start</p>', '<!-- the parent, not shown, runs:', '  const cart = $state({ items: [] });', "  setContext('cart', cart); -->"),
      { as: 'Badge.svelte', entry: 'App.svelte', files: { 'App.svelte': L('<script>', "  import { setContext } from 'svelte';", "  import Badge from './Badge.svelte';", '  const cart = $state({ items: [] });', "  setContext('cart', cart);", '</script>', '', '<Badge />') }, actions: clicks(2), texts: ['Add 0 in cart, 0 at the start', 'Add 1 in cart, 0 at the start', 'Add 2 in cart, 0 at the start'] },
    ),
    explain(
      'Shared state in .svelte.js modules',
      'Runes also work in `.svelte.js` and `.svelte.ts` files. A file is evaluated once, and every file that imports it gets the same exports. `export` makes a name available to other files; `import { shared } from \'./votes.svelte.js\'` takes it. So `export const shared = $state({ n: 0 })` is one reactive object for every importer, while state declared inside a component stays per instance. Export an object you change, not a `let` you reassign: with `export let n = $state(0)`, the reassignment `n++` in a function is the compile error (`state_invalid_export`); change a property, as in `shared.n++`, instead. In the example, the two tallies share `shared.n` but keep their own `own` counts, 1 and 2.',
      L('<script>', "  import Tally from './Tally.svelte';", '</script>', '', '<Tally />', '<Tally />'),
      { files: { 'votes.svelte.js': 'export const shared = $state({ n: 0 });', 'Tally.svelte': L('<script>', "  import { shared } from './votes.svelte.js';", '  let own = $state(0);', '</script>', '', '<button onclick={() => { shared.n++; own++; }}>Vote</button>', '<p>{shared.n} / {own}</p>') }, actions: [{ click: 'button:nth-of-type(1)' }, { click: 'p + button' }, { click: 'p + button' }], text: 'Vote 3 / 1 Vote 3 / 2' },
    ),
    explain(
      'Classes as shared state',
      'Put `$state` on the fields (as in Chapter 2), write handlers as arrow fields, and export one instance: every importer gets that same object, so `toasts.add(\'Saved\')` from any component shows in all of them. A name starting with `#`, like `#next`, is private to the class. `static create()` is called on the class itself, as `Toasts.create()`. An `$effect` in a constructor works only when the class is built while a component is being created; at the top of a module it throws `effect_orphan`. The example is the module `toasts.svelte.js`. Two Send buttons and two counters (small components, not shown) import `toasts`: three clicks on Send make `toasts.items.length` 3 in both counters.',
      L('// toasts.svelte.js', 'class Toasts {', '  items = $state([]);', '  #next = 1;', '  add = (text) => {', '    this.items.push({ id: this.#next++, text });', '  };', '  static create() {', '    return new Toasts();', '  }', '}', '', 'export const toasts = Toasts.create();'),
      { as: 'toasts.svelte.js', entry: 'App.svelte', files: { 'App.svelte': L('<script>', "  import Send from './Send.svelte';", "  import Count from './Count.svelte';", '</script>', '', '<Send />', '<Send />', '<Count />', '<Count />'), 'Send.svelte': L('<script>', "  import { toasts } from './toasts.svelte.js';", '</script>', '', "<button onclick={() => toasts.add('Saved')}>Send</button>"), 'Count.svelte': L('<script>', "  import { toasts } from './toasts.svelte.js';", '</script>', '', '<p>{toasts.items.length}</p>') }, actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(2)' }], text: 'Send Send 3 3' },
    ),
    watch(
      'Press "Render the snippet": this example provides a theme through context and reads it in the same component, so the heading Settings appears inside a dark panel.',
      L('<script>', "  import { setContext, getContext } from 'svelte';", '  setContext("theme", { name: "dark", title: "Settings" });', '  const theme = getContext("theme");', '</script>', '', '<div data-theme={theme.name}><h2>{theme.title}</h2></div>'),
    ),
    { kind: 'gotcha', text: 'A module is one copy for the whole server process. If a server renders pages for many users, a `$state` object in a module that you fill with one user\'s data can show up in the next user\'s page. Keep per-user data in context, which belongs to one rendered app, and use modules for what is the same for everyone.' },
    recap(
      '`setContext(key, value)` shares a value with every descendant and `getContext(key)` reads it, at the top level of the script; the nearest ancestor wins, and `createContext()` gives a matching pair with no key.',
      'Context is not reactive by itself: put `$state` in it, change its properties, never reassign the variable or copy a value out.',
      'A `.svelte.js` module is evaluated once, so an exported `$state` object or class instance is shared by every importer; export an object you change, not a reassigned `let`.',
      'On a server, module state is shared by every request: keep per-user data in context.',
    ),
  ],
  'svelte-lifecycle': [
    guess('In what order are the lines logged?', L('<script>', "  import { onMount } from 'svelte';", '  console.log("script");', '  onMount(() => console.log("mounted"));', '</script>', '', '<p>Hi</p>'), ['mounted, script', 'script, mounted', 'only script'], 1, { logs: 'script\nmounted' }, 'The script runs while the component is created; `onMount` runs after it is in the page.'),
    explain(
      'onMount and teardown',
      'A component\'s life has three moments: created (its script runs), mounted (its elements are on the page) and destroyed (removed). Components are created parent first, siblings in the order written, and all of them are created before any is mounted. `onMount(fn)`, from \'svelte\', runs `fn` once, after the component is mounted: siblings in written order, children before their parent. If `fn` returns a function, Svelte calls it when the component is destroyed, to undo setup such as timers. In the example, the child mounts first, then the app; pressing Hide destroys the child and logs child cleanup.',
      L('<script>', "  import { onMount } from 'svelte';", "  import Child from './Child.svelte';", '  let show = $state(true);', "  onMount(() => console.log('app mounted'));", '</script>', '', '<button onclick={() => (show = false)}>Hide</button>', '{#if show}<Child />{/if}'),
      { files: { 'Child.svelte': L('<script>', "  import { onMount } from 'svelte';", '  onMount(() => {', "    console.log('child mounted');", "    return () => console.log('child cleanup');", '  });', '</script>', '', '<p>Child</p>') }, actions: clicks(1), logs: 'child mounted\napp mounted\nchild cleanup' },
    ),
    explain(
      'async onMount loses the cleanup',
      'An `async` function always returns a promise (JavaScript Chapter 4), even when its body says `return () => ...`. So `onMount(async () => { ...; return cleanup; })` hands Svelte a promise, not a function, and the cleanup is never called. Keep the `onMount` function itself synchronous: start async work inside it without `await`, and return the cleanup directly. In the example, only the synchronous version logs its cleanup when the component is removed.',
      L('<script>', "  import { onMount } from 'svelte';", '  onMount(async () => {', "    return () => console.log('async cleanup');", '  });', '  onMount(() => {', "    return () => console.log('sync cleanup');", '  });', '</script>', '', '<p>Feed</p>'),
      { logs: 'sync cleanup' },
    ),
    explain(
      'onDestroy and the older hooks',
      '`onDestroy(fn)` is a second way to run code just before a component is removed. Unlike `onMount` and its returned cleanup, it also runs when the component is rendered on a server, so use it for cleanup that must happen there too. Older code also uses `beforeUpdate` and `afterUpdate`, which run before and after each page update. A component that uses runes cannot import them (`runes_mode_invalid_import`); use `$effect.pre` for the first and `$effect` for the second. In the example, the child logs open when it is created, and pressing Hide logs closed.',
      L('<script>', "  import { onDestroy } from 'svelte';", "  console.log('open');", "  onDestroy(() => console.log('closed'));", '</script>', '', '<p>Connected</p>'),
      { as: 'Child.svelte', entry: 'App.svelte', files: { 'App.svelte': L('<script>', "  import Child from './Child.svelte';", '  let show = $state(true);', '</script>', '', '<button onclick={() => (show = false)}>Hide</button>', '{#if show}<Child />{/if}') }, actions: clicks(1), logs: 'open\nclosed' },
    ),
    explain(
      'tick: wait for the page to update',
      'Changing state doesn\'t update the page at that instant: Svelte collects changes and updates the page a moment later, all at once. So code right after `items.push(\'Jam\')` still sees the old page. `await tick()`, with `tick` from \'svelte\', waits until pending updates have been applied. It resumes as a promise callback, which runs before any timer callback; `requestAnimationFrame(fn)` runs `fn` just before the browser next paints. In the example, the list has 2 children before the `await` and 3 after it, and the timer, though set before the `await`, logs last.',
      L('<script>', "  import { tick } from 'svelte';", '  let list = $state();', "  let items = $state(['Tea', 'Cake']);", '  async function add() {', "    items.push('Jam');", "    setTimeout(() => console.log('timer'), 0);", '    console.log(list.children.length);', '    await tick();', '    console.log(list.children.length);', '  }', '</script>', '<button onclick={add}>Add</button>', '<ul bind:this={list}>{#each items as item}<li>{item}</li>{/each}</ul>'),
      { actions: [{ click: 'button' }, { wait: 30 }], logs: '2\n3\ntimer' },
    ),
    explain(
      'What runs on the server',
      'When a page is rendered to HTML on a server first (as SvelteKit does), each component\'s script runs and the markup is turned into text, so the script\'s values and `$derived` values read in the markup are in that HTML. Nothing that needs a real page runs there: `onMount` callbacks, `$effect`s and `bind:this` happen only later, in the browser. So code that uses browser features, such as `window` or `localStorage`, belongs in `onMount` or an effect, not at the top of the script. In the browser, Svelte then hydrates: it walks that HTML and attaches to it. It assumes `{@html}` and `<img src>` values match the server\'s and does not repair them if they differ.',
    ),
    explain(
      'Guarding browser-only code',
      'Code at the top of a script, or in a shared module, runs on the server too, where `window`, `document` and `localStorage` do not exist: `window.innerWidth` there throws `window is not defined`. Move such code into `onMount` or an `$effect`, which never run on a server. For a helper that must run outside them, add a guard: `typeof window === \'undefined\'` is true on a server (`typeof` on a missing name gives \'undefined\' instead of throwing), so `if (typeof window === \'undefined\') return 0;` stops early. In the example, the guard returns 0 on a server; in the browser preview it returns the real width, so the paragraph reads "in a browser".',
      L('<script>', '  function viewportWidth() {', "    if (typeof window === 'undefined') return 0;", '    return window.innerWidth;', '  }', '  const width = viewportWidth();', '</script>', '', "<p>{width > 0 ? 'in a browser' : 'on a server'}</p>"),
      { text: 'in a browser' },
    ),
    watch('Press "Render the snippet": the number counts up once a second from the timer started in `onMount`, and each click adds one more. The timer is cleared when the component is removed.'),
    { kind: 'gotcha', text: 'Browser-only code at the top of a script or module also runs on the server, and throws there (`window is not defined`). Put it in `onMount` or an `$effect`, or guard it with `typeof window === \'undefined\'`. `onMount` itself never runs on the server.' },
    recap(
      'Script runs at creation, `onMount` after mounting (children first), its returned function on destroy; `onDestroy` also runs on a server.',
      'An `async` onMount can\'t return a cleanup.',
      '`await tick()` waits until state changes have reached the page; it resumes before any timer callback.',
      'On the server only the script, markup and `onDestroy` run; keep browser-only code in `onMount`, an effect, or behind a `typeof window` guard.',
    ),
  ],
  'svelte-stores': [
    guess('The button is clicked once. What does it show?', L('<script>', "  import { writable } from 'svelte/store';", '  const n = writable(1);', '</script>', '', '<button onclick={() => n.update((v) => v * 10)}>{$n}</button>'), ['1', '10', 'n'], 1, { actions: clicks(1), text: '10' }, '`$n` subscribes to the store, so the button shows its new value after `update`.'),
    explain(
      'Stores',
      'Before runes, Svelte shared changing values through stores, and many libraries still use them. A store is an object that holds a value and tells subscribers when it changes. `writable(1)` from \'svelte/store\' makes one: `count.set(5)` replaces the value and `count.update((n) => n * 2)` computes the new value from the old. Inside a component, `$count` reads the store\'s current value and keeps the markup up to date; assigning to it, as in `$count += 2`, calls `set`. In new code prefer runes; reach for a store to work with a library that already uses one, or for async data streams. In the example, Add, Double, Add gives 3, 6, 8.',
      L('<script>', "  import { writable } from 'svelte/store';", '  const count = writable(1);', '</script>', '', '<button onclick={() => ($count += 2)}>Add</button>', '<button onclick={() => count.update((n) => n * 2)}>Double</button>', '<p>{$count}</p>'),
      { actions: [1, 2, 1].map((n) => ({ click: `button:nth-of-type(${n})` })), texts: ['Add Double 1', 'Add Double 3', 'Add Double 6', 'Add Double 8'] },
    ),
    explain(
      'Stores and runes together',
      '`$store` works in a component\'s script and markup, so it can sit inside `$derived`, and it counts as a dependency like rune state. So `$derived($price * qty)` follows both the store and `qty`. The store must be declared at the top level of the component, not inside a function. In the other direction, an `$effect` can copy rune state into a store: `$effect(() => total.set(sum))` re-runs when `sum` changes. In the example, Raise and More make the total 10 × 3 = 30, and the store `total` mirrors it.',
      L('<script>', "  import { writable } from 'svelte/store';", '  const price = writable(4);', '  const total = writable(0);', '  let qty = $state(2);', '  let sum = $derived($price * qty);', '  $effect(() => total.set(sum));', '</script>', '', '<button onclick={() => price.set(10)}>Raise</button>', '<button onclick={() => qty++}>More</button>', '<p>{sum} {$total}</p>'),
      { actions: [1, 2].map((n) => ({ click: `button:nth-of-type(${n})` })), texts: ['Raise More 8 8', 'Raise More 20 20', 'Raise More 30 30'] },
    ),
    explain(
      'What counts as a store',
      'Anything with a `subscribe(run)` method that calls `run` with the current value (and again on each change), and returns a function to unsubscribe, is a store, and works with `$`. `readable(5)` makes a store only its own setup code can change, and `derived(source, fn)` makes one computed from another store. An object without `subscribe`, such as `{ value: 5 }` or a promise, makes `$thing` throw. A component that reads `$level` subscribes once, Svelte unsubscribes when it is destroyed, and a later `set` calls the existing `run` without subscribing again. A wrapper store can reuse `inner.set` as its own `set`, since `writable`\'s `set` does not use `this`. All four stores here show 5.',
      L('<script>', "  import { readable, derived, writable } from 'svelte/store';", '  const a = { subscribe(run) { run(5); return () => {}; } };', '  const b = readable(5);', '  const c = derived(writable(2), (n) => n + 3);', '  const inner = writable(5);', '  const d = { subscribe: inner.subscribe, set: inner.set };', '</script>', '', '<p>{$a} {$b} {$c} {$d}</p>'),
      { text: '5 5 5 5' },
    ),
    explain(
      'Stores outside components',
      'The `$` prefix is compiler syntax for `.svelte` files only. In a `.svelte.js` module, `$count` is a compile error (`store_invalid_subscription_module`), and so is `$count` for a store declared inside a function (`store_invalid_scoped_subscription`). There, read the current value with `get(count)` from \'svelte/store\': it subscribes, reads and unsubscribes at once, so it is a snapshot the page does not follow. For a live view, call `count.subscribe(fn)` and keep the function it returns. In the example, `doubled()` returns 6 while the store holds 3.',
      L("import { writable, get } from 'svelte/store';", '', 'export const count = writable(3);', '', 'export function doubled() {', '  return get(count) * 2;', '}'),
      { as: 'counter.svelte.js', entry: 'App.svelte', files: { 'App.svelte': L('<script>', "  import { doubled } from './counter.svelte.js';", '</script>', '', '<p>{doubled()}</p>') }, text: '6' },
    ),
    explain(
      'Outside sources: createSubscriber',
      'A store can start work when the first component listens and stop it when the last one leaves. `createSubscriber` from \'svelte/reactivity\' does this for any outside source, such as a timer or an event listener. You give it `start(update)`, which sets the source up and returns its cleanup; you get back a `subscribe` function. Call `subscribe()` when reading the value. If the read happens in an effect or the template (`$effect.tracking()` is true there, not in a click handler), Svelte runs `start` once however many readers there are, and the cleanup after the last reader is gone. `update()` makes readers run again. In the example, two readers share one `start`, and Hide logs `stop`.',
      L('<script>', "  import { createSubscriber } from 'svelte/reactivity';", '  const subscribe = createSubscriber((update) => {', "    console.log('start');", "    return () => console.log('stop');", '  });', "  const live = () => (subscribe(), 'live');", '  let show = $state(true);', '</script>', '', '<button onclick={() => (show = false)}>Hide</button>', '{#if show}<p>{live()}</p><p>{live()}</p>{/if}'),
      { actions: clicks(1), logs: 'start\nstop', texts: ['Hide livelive', 'Hide'] },
    ),
    explain(
      'Effects outside components: $effect.root',
      'An effect needs an owner that can stop it: a component, or the effect that created it. At the top of a module there is none, so `$effect` there throws `effect_orphan`. `$effect.root(fn)` is an owner: effects created inside run normally, and the function it returns stops them all and runs the cleanup that `fn` returned. A root never cleans itself up: call that stop function, or the effects live as long as the page. In a component, an effect dies with the component, and a child effect is destroyed and made again whenever its parent effect re-runs. In the example, `flushSync()` runs each update at once: count 0, count 1, stopped; count 2 logs nothing.',
      L('// ticker.svelte.js', "import { flushSync } from 'svelte';", 'let count = $state(0);', 'const stop = $effect.root(() => {', "  $effect(() => console.log('count', count));", "  return () => console.log('stopped');", '});', 'flushSync();', 'count = 1;', 'flushSync();', 'stop();', 'count = 2;', 'flushSync();'),
      { as: 'module', output: 'count 0\ncount 1\nstopped' },
    ),
    watch('Press "Render the snippet" and click the button: `status` is set to running, and `$status` updates the label to Worker: running.'),
    gotcha,
    recap(
      '`writable(v)` has `set` and `update`; `$store` reads it in a component and assigning to `$store` calls `set`. Prefer runes in new code.',
      '`$store` works in `$derived` and markup like rune state, but only in `.svelte` files and for stores declared at the top level; elsewhere use `get(store)` or `store.subscribe`.',
      'Any object with a proper `subscribe` is a store; `readable` and `derived` make others.',
      '`createSubscriber` starts an outside source when the first effect reads it and stops it after the last; `$effect.root` owns effects outside components, and its stop function must be called.',
    ),
  ],
  'svelte-transitions': [
    {
      kind: 'guess',
      prompt: 'An `{#if}` block holding `<p transition:fade>` turns false. When does the paragraph leave the DOM?',
      choices: ['Immediately', 'After the fade-out finishes', 'Never: it is only hidden'],
      correct: 1,
      reveal: 'Svelte keeps the element until its out-transition ends, then removes it.',
      verify: { reasoning: 'Svelte docs (transition:): when the block is destroyed the element stays in the DOM until the outro completes.' },
    },
    explain(
      'Animating in and out',
      '`transition:fade` on an element animates it as it enters and leaves the page; `fade` (opacity), `slide`, `fly` and others come from \'svelte/transition\' and take options such as `{{ duration: 400 }}`: the outer braces hold an expression, the inner ones an object, here a duration in milliseconds. `in:fade` animates only the entry and `out:fade` only the exit. The state changes at once: right after a click, `visible` is already false. But the leaving element stays in the page, fading, until its out-transition ends, and only then is it removed.',
      L('<script>', "  import { fade } from 'svelte/transition';", '  let visible = $state(true);', '</script>', '', '<button onclick={() => (visible = !visible)}>Toggle</button>', '<span>visible={visible}</span>', '{#if visible}', '  <p transition:fade={{ duration: 400 }}>Autosaved</p>', '{/if}'),
      animated({ actions: [{ click: 'button' }, { wait: 100 }, { wait: 500 }], texts: ['Toggle visible=true Autosaved', 'Toggle visible=false Autosaved', 'Toggle visible=false Autosaved', 'Toggle visible=false'] }),
    ),
    explain(
      'Transitions are local',
      'By default a transition plays only when the block it belongs to adds or removes its element. A `<li out:fade>` inside an `{#each}` fades when its item leaves the list; if an outer `{#if}` removes the whole list, the `{#each}` itself didn\'t change, so the items vanish at once. A component boundary is not a block: if `<Panel />` sits in an `{#if}` and Panel\'s root element has `transition:fade`, that `{#if}` triggers it. Add `|global`, as in `out:fade|global`, to play the transition whenever the element leaves for any reason. Also, a block created along with its page doesn\'t play a local in-transition when the page first appears.',
      L('<script>', "  import { fade } from 'svelte/transition';", '  let open = $state(true);', "  let results = ['Invoice 104', 'Invoice 105'];", '</script>', '', '<button onclick={() => (open = !open)}>Toggle</button>', '{#if open}', '  <ul>', '    {#each results as result}', '      <li out:fade|global={{ duration: 300 }}>{result}</li>', '    {/each}', '  </ul>', '{/if}'),
      animated({ actions: [{ click: 'button' }, { wait: 400 }], texts: ['Toggle Invoice 104Invoice 105', 'Toggle Invoice 104Invoice 105', 'Toggle'] }),
    ),
    explain(
      'When a transition function runs',
      'A transition is a function that Svelte calls with the element (`node`) when it enters or leaves; it returns an object of settings. Counting its calls shows when transitions play. In the example, the custom `chime` is an `in:` transition that returns only a `duration` (the next part covers the rest). When the page first loads, the `{#if}` block is created along with the component, so `chime` doesn\'t run. Hiding the paragraph doesn\'t run it either: it is only an in-transition. Showing it again runs it once.',
      L('<script>', '  let open = $state(true);', '  let plays = 0;', '  function chime(node) {', "    console.log('chime run ' + ++plays);", '    return { duration: 40 };', '  }', '</script>', '', '<button onclick={() => (open = !open)}>Toggle</button>', '{#if open}<p in:chime>Saved</p>{/if}'),
      animated({ actions: [{ wait: 100 }, { click: 'button' }, { wait: 100 }, { click: 'button' }, { wait: 100 }], logs: 'chime run 1' }),
    ),
    explain(
      'Writing your own transition',
      'A custom transition is a function Svelte calls with the element (`node`) and the parameters you pass, as in `out:drop={{ distance: 40 }}`. It returns an object: `duration` in milliseconds, optionally `delay` and `easing`, and `css(t, u)`, a function that returns CSS declarations for each moment of the animation. `t` runs from 0 to 1 when an element enters (first frame `t = 0`, last `t = 1`) and from 1 to 0 when it leaves; `u` is `1 - t`. Prefer `css` to `tick(t, u)`, which runs your JavaScript every frame. In the example, as the paragraph leaves, the first frame has `t = 1`, `u = 0` (0px) and the last `t = 0`, `u = 1`, which is `translateY(40px)`, a shift of 40 pixels down.',
      L('<script>', '  let open = $state(true);', '  function drop(node, { distance }) {', "    return { duration: 200, css: (t, u) => 'transform: translateY(' + u * distance + 'px)' };", '  }', '</script>', '', '<button onclick={() => (open = false)}>Close</button>', '{#if open}<p out:drop={{ distance: 40 }}>Bye</p>{/if}'),
      animatedK({ actions: [{ click: 'button' }, { wait: 300 }], logs: '0 40' }),
    ),
    explain(
      'Keys decide which row leaves',
      'In an `{#each}` without a key, rows are matched to items by position (Chapter 3). Removing the first item then removes the last row and changes the text of the others, so the transition plays on the wrong row: the visible effect is "Ship" sliding away while the list text shifts. With a key, `{#each tasks as task (task.id)}`, the row that belonged to the removed item is the one that leaves, so its `slide` plays on the right row.',
      L('<script>', "  import { slide } from 'svelte/transition';", "  let tasks = $state([{ id: 1, title: 'Write' }, { id: 2, title: 'Test' }, { id: 3, title: 'Ship' }]);", '</script>', '', '<button onclick={() => tasks.shift()}>Done first</button>', '<ul>', '  {#each tasks as task (task.id)}', '    <li transition:slide={{ duration: 300 }}>{task.title}</li>', '  {/each}', '</ul>'),
      animated({ actions: [{ click: 'button' }, { wait: 400 }], texts: ['Done first WriteTestShip', 'Done first WriteTestShip', 'Done first TestShip'] }),
    ),
    explain(
      'Options, reversal and moving lists',
      'Built-in transitions accept `delay` (milliseconds before they start), `duration` and `easing` (a function that shapes the speed). If the state flips again while a `transition:` is running, it reverses smoothly from where it is. When a keyed list is reordered, `animate:flip` (from \'svelte/animate\') slides each row to its new place. It must sit on the only element directly inside a keyed `{#each}` (without a key it is a compile error) and does not play for rows that are added or removed. To move an element between two lists, `crossfade()` from \'svelte/transition\' returns a `[send, receive]` pair. In the example, Reverse turns Tea, Cake, Jam into Jam, Cake, Tea over 200 ms.',
      L('<script>', "  import { flip } from 'svelte/animate';", "  let items = $state(['Tea', 'Cake', 'Jam']);", '</script>', '', '<button onclick={() => items.reverse()}>Reverse</button>', '<ul>', '  {#each items as item (item)}', '    <li animate:flip={{ duration: 200 }}>{item}</li>', '  {/each}', '</ul>'),
      animated({ actions: [{ click: 'button' }, { wait: 300 }], texts: ['Reverse TeaCakeJam', 'Reverse JamCakeTea', 'Reverse JamCakeTea'] }),
    ),
    watch('Press "Render the snippet" and click Toggle in the preview: the paragraph fades out and is then removed; click again and it fades back in.'),
    gotcha,
    recap(
      '`transition:` animates entry and exit; `in:` and `out:` only one of them. State changes at once; the leaving element stays until its out-transition ends.',
      'Transitions are local to the block that holds the element (a component boundary does not count): add `|global` to play them when an outer block removes it.',
      'A custom transition is a function of `(node, params)` that returns `duration` and `css(t, u)`; `t` runs 0 to 1 on entry and 1 to 0 on exit.',
      'Key each blocks so the transition plays on the row that was removed, and use `animate:flip` on keyed rows that move.',
    ),
  ],
};
