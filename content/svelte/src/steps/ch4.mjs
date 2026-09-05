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
const leaf = L('<script>', "  import { getContext } from 'svelte';", "  const theme = getContext('theme');", '</script>', '', '<p>{theme}</p>');

export const sources = {
  'svelte-context': [docs('context', 'Context'), tut('context-api', 'Context API'), docs('svelte-js-files', '.svelte.js and .svelte.ts files')],
  'svelte-lifecycle': [docs('lifecycle-hooks', 'Lifecycle hooks'), docs('svelte', 'The svelte module: onMount, tick')],
  'svelte-stores': [docs('stores', 'Stores'), docs('svelte-store', 'svelte/store'), tut('stores', 'Stores')],
  'svelte-transitions': [docs('transition', 'transition:'), docs('in-and-out', 'in: and out:'), tut('global-transitions', 'Global transitions'), tut('transition', 'The transition directive')],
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
      'Context keys are compared like `===`. A string key matches the same string. To avoid clashes between libraries, keys are often symbols: `export const CART = Symbol(\'cart\')` in a shared file, imported by both sides. Every call of `Symbol(...)` makes a new, unique symbol, even with the same description, so `getContext(Symbol(\'cart\'))` finds nothing and returns `undefined`; reading `.items` of it then throws a TypeError. Import the one shared key. In the example, the shared key finds the cart and the fresh symbol doesn\'t.',
      L('<script>', "  import { setContext, getContext } from 'svelte';", "  const CART = Symbol('cart');", '  setContext(CART, { items: [] });', '  const found = getContext(CART);', "  const missed = getContext(Symbol('cart'));", '</script>', '', '<p>{found.items.length} {missed === undefined}</p>'),
      { text: '0 true' },
    ),
    explain(
      'Shared state in .svelte.js modules',
      'Runes also work in files ending in `.svelte.js` (or `.svelte.ts`). `export const shared = $state({ n: 0 });` in such a module creates one reactive object, and every component that imports it gets the same object, because a module runs only once (JavaScript Chapter 5). Changes made anywhere show everywhere. State declared inside a component is still per instance. In the example, the two tallies share `shared.n` (3 votes in all) but keep their own `own` counts, 1 and 2.',
      L('<script>', "  import Tally from './Tally.svelte';", '</script>', '', '<Tally />', '<Tally />'),
      { files: { 'votes.svelte.js': 'export const shared = $state({ n: 0 });', 'Tally.svelte': L('<script>', "  import { shared } from './votes.svelte.js';", '  let own = $state(0);', '</script>', '', '<button onclick={() => { shared.n++; own++; }}>Vote</button>', '<p>{shared.n} / {own}</p>') }, actions: [{ click: 'button:nth-of-type(1)' }, { click: 'p + button' }, { click: 'p + button' }], text: 'Vote 3 / 1 Vote 3 / 2' },
    ),
    watch(
      'Press "Render the snippet": this example provides a theme through context and reads it in the same component, so the heading Settings appears inside a dark panel.',
      L('<script>', "  import { setContext, getContext } from 'svelte';", '  setContext("theme", { name: "dark", title: "Settings" });', '  const theme = getContext("theme");', '</script>', '', '<div data-theme={theme.name}><h2>{theme.title}</h2></div>'),
    ),
    gotcha,
    recap(
      '`setContext(key, value)` shares a value with every descendant; `getContext(key)` reads it.',
      'Call both at the top level of the script, while the component is created.',
      'The nearest ancestor that set the key wins; keys are compared with `===`.',
      '`$state` exported from a `.svelte.js` module is one object shared by all importers.',
    ),
  ],
  'svelte-lifecycle': [
    guess('In what order are the lines logged?', L('<script>', "  import { onMount } from 'svelte';", '  console.log("script");', '  onMount(() => console.log("mounted"));', '</script>', '', '<p>Hi</p>'), ['mounted, script', 'script, mounted', 'only script'], 1, { logs: 'script\nmounted' }, 'The script runs while the component is created; `onMount` runs after it is in the page.'),
    explain(
      'onMount and teardown',
      'A component\'s life has three moments: created (its script runs), mounted (its elements are on the page) and destroyed (removed). `onMount(fn)`, from \'svelte\', runs `fn` once, after the component is mounted; children mount before their parents. If `fn` returns a function, Svelte calls it when the component is destroyed, to undo setup such as timers. In the example, the child mounts first, then the app; pressing Hide destroys the child and logs child cleanup.',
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
      'tick: wait for the page to update',
      'Changing state doesn\'t update the page at that instant: Svelte collects changes and updates the page a moment later, all at once. So code right after `items.push(\'Jam\')` still sees the old page. `await tick()`, with `tick` from \'svelte\', waits until pending updates have been applied. In the example, the list element has 2 children before the `await` and 3 after it.',
      L('<script>', "  import { tick } from 'svelte';", '  let list = $state();', "  let items = $state(['Tea', 'Cake']);", '  async function add() {', "    items.push('Jam');", '    console.log(list.children.length);', '    await tick();', '    console.log(list.children.length);', '  }', '</script>', '', '<button onclick={add}>Add</button>', '<ul bind:this={list}>{#each items as item}<li>{item}</li>{/each}</ul>'),
      { actions: clicks(1), logs: '2\n3' },
    ),
    explain(
      'What runs on the server',
      'When a page is rendered to HTML on a server first (as SvelteKit does), each component\'s script runs and the markup is turned into text, so the script\'s values and `$derived` values read in the markup are in that HTML. Nothing that needs a real page runs there: `onMount` callbacks, `$effect`s and `bind:this` happen only later, in the browser. So code that uses browser features, such as `window` or `localStorage`, belongs in `onMount` or an effect, not at the top of the script.',
    ),
    watch('Press "Render the snippet": the number counts up once a second from the timer started in `onMount`, and each click adds one more. The timer is cleared when the component is removed.'),
    gotcha,
    recap(
      'Script runs at creation, `onMount` after mounting (children first), its returned function on destroy.',
      'An `async` onMount can\'t return a cleanup.',
      '`await tick()` waits until state changes have reached the page.',
      'On the server only the script and markup run; `onMount`, effects and `bind:this` wait for the browser.',
    ),
  ],
  'svelte-stores': [
    guess('The button is clicked once. What does it show?', L('<script>', "  import { writable } from 'svelte/store';", '  const n = writable(1);', '</script>', '', '<button onclick={() => n.update((v) => v * 10)}>{$n}</button>'), ['1', '10', 'n'], 1, { actions: clicks(1), text: '10' }, '`$n` subscribes to the store, so the button shows its new value after `update`.'),
    explain(
      'Stores',
      'Before runes, Svelte shared changing values through stores, and many libraries still use them. A store is an object that holds a value and tells subscribers when it changes. `writable(1)` from \'svelte/store\' makes one: `count.set(5)` replaces the value and `count.update((n) => n * 2)` computes the new value from the old. Inside a component, `$count` reads the store\'s current value and keeps the markup up to date; assigning to it, as in `$count += 2`, calls `set`. In the example, Add, Double, Add gives 3, 6, 8.',
      L('<script>', "  import { writable } from 'svelte/store';", '  const count = writable(1);', '</script>', '', '<button onclick={() => ($count += 2)}>Add</button>', '<button onclick={() => count.update((n) => n * 2)}>Double</button>', '<p>{$count}</p>'),
      { actions: [1, 2, 1].map((n) => ({ click: `button:nth-of-type(${n})` })), texts: ['Add Double 1', 'Add Double 3', 'Add Double 6', 'Add Double 8'] },
    ),
    explain(
      'Stores and runes together',
      '`$store` can be used anywhere a value can, including inside `$derived`, and it counts as a dependency like rune state. So `$derived($price * qty)` follows both the store and `qty`. In the other direction, an `$effect` can copy rune state into a store: `$effect(() => total.set(n))` re-runs when `n` changes. In the example, Raise price and More make the total 10 × 3 = 30, and the store `total` mirrors it.',
      L('<script>', "  import { writable } from 'svelte/store';", '  const price = writable(4);', '  const total = writable(0);', '  let qty = $state(2);', '  let sum = $derived($price * qty);', '  $effect(() => total.set(sum));', '</script>', '', '<button onclick={() => price.set(10)}>Raise</button>', '<button onclick={() => qty++}>More</button>', '<p>{sum} {$total}</p>'),
      { actions: [1, 2].map((n) => ({ click: `button:nth-of-type(${n})` })), texts: ['Raise More 8 8', 'Raise More 20 20', 'Raise More 30 30'] },
    ),
    explain(
      'What counts as a store',
      'Anything with a `subscribe(run)` method that calls `run` with the current value (and again on each change), and returns a function to unsubscribe, is a store, and works with `$`. That is the store contract. `readable(5)` makes a store whose value only its own setup code can change, and `derived(source, fn)` makes one computed from another store. A plain object such as `{ value: 5 }` or a promise has no `subscribe`, so `$thing` throws an error. In the example, all three stores show 5.',
      L('<script>', "  import { readable, derived, writable } from 'svelte/store';", '  const a = { subscribe(run) { run(5); return () => {}; } };', '  const b = readable(5);', '  const c = derived(writable(2), (n) => n + 3);', '</script>', '', '<p>{$a} {$b} {$c}</p>'),
      { text: '5 5 5' },
    ),
    watch('Press "Render the snippet" and click the button: `status` is set to running, and `$status` updates the label to Worker: running.'),
    gotcha,
    recap(
      '`writable(v)` has `set` and `update`; `$store` reads it in a component and assigning to `$store` calls `set`.',
      '`$store` works in `$derived` and markup like rune state.',
      'Any object with a proper `subscribe` is a store; `readable` and `derived` make others.',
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
      '`transition:fade` on an element animates it as it enters and leaves the page; `fade`, `slide`, `fly` and others come from \'svelte/transition\', and take options such as `{{ duration: 400 }}` (milliseconds). `in:fade` animates only the entry and `out:fade` only the exit. The state changes at once: right after a click, `visible` is already false. But the leaving element stays in the page, fading, until its out-transition ends, and only then is it removed.',
      L('<script>', "  import { fade } from 'svelte/transition';", '  let visible = $state(true);', '</script>', '', '<button onclick={() => (visible = !visible)}>Toggle</button>', '<span>visible={visible}</span>', '{#if visible}', '  <p transition:fade={{ duration: 400 }}>Autosaved</p>', '{/if}'),
      animated({ actions: [{ click: 'button' }, { wait: 100 }, { wait: 500 }], texts: ['Toggle visible=true Autosaved', 'Toggle visible=false Autosaved', 'Toggle visible=false Autosaved', 'Toggle visible=false'] }),
    ),
    explain(
      'Transitions are local',
      'By default a transition plays only when the block it belongs to adds or removes its element. A `<li out:fade>` inside an `{#each}` fades when its item leaves the list; if an outer `{#if}` removes the whole list, the `{#each}` itself didn\'t change, so the items vanish at once. Add `|global`, as in `out:fade|global`, to play the transition whenever the element leaves for any reason. For the same reason, when the page first appears, a block created as part of it doesn\'t play its in-transition.',
      L('<script>', "  import { fade } from 'svelte/transition';", '  let open = $state(true);', "  let results = ['Invoice 104', 'Invoice 105'];", '</script>', '', '<button onclick={() => (open = !open)}>Toggle</button>', '{#if open}', '  <ul>', '    {#each results as result}', '      <li out:fade|global={{ duration: 300 }}>{result}</li>', '    {/each}', '  </ul>', '{/if}'),
      animated({ actions: [{ click: 'button' }, { wait: 400 }], texts: ['Toggle Invoice 104Invoice 105', 'Toggle Invoice 104Invoice 105', 'Toggle'] }),
    ),
    explain(
      'When a transition function runs',
      'A transition is a function that Svelte calls when the element enters or leaves, returning the animation\'s settings. Counting its calls shows when transitions play. In the example, the custom `chime` is an `in:` transition. When the page first loads, the `{#if}` block is created along with the component, so `chime` doesn\'t run. Hiding the paragraph doesn\'t run it either: it is only an in-transition. Showing it again runs it once.',
      L('<script>', '  let open = $state(true);', '  let plays = 0;', '  function chime(node) {', "    console.log('chime run ' + ++plays);", '    return { duration: 40, tick() {} };', '  }', '</script>', '', '<button onclick={() => (open = !open)}>Toggle</button>', '{#if open}<p in:chime>Saved</p>{/if}'),
      animated({ actions: [{ wait: 100 }, { click: 'button' }, { wait: 100 }, { click: 'button' }, { wait: 100 }], logs: 'chime run 1' }),
    ),
    explain(
      'Keys decide which row leaves',
      'In an `{#each}` without a key, rows are matched to items by position (Chapter 3). Removing the first item then removes the last row and changes the text of the others, so the transition plays on the wrong row: the visible effect is "Ship" sliding away while the list text shifts. With a key, `{#each tasks as task (task.id)}`, the row that belonged to the removed item is the one that leaves, so its `slide` plays on the right row.',
      L('<script>', "  import { slide } from 'svelte/transition';", "  let tasks = $state([{ id: 1, title: 'Write' }, { id: 2, title: 'Test' }]);", '</script>', '', '<button onclick={() => tasks.shift()}>Done first</button>', '<ul>', '  {#each tasks as task (task.id)}', '    <li transition:slide={{ duration: 300 }}>{task.title}</li>', '  {/each}', '</ul>'),
      animated({ actions: [{ click: 'button' }, { wait: 400 }], texts: ['Done first WriteTest', 'Done first WriteTest', 'Done first Test'] }),
    ),
    watch('Press "Render the snippet" and click Toggle in the preview: the paragraph fades out and is then removed; click again and it fades back in.'),
    gotcha,
    recap(
      '`transition:` animates entry and exit; `in:` and `out:` only one of them.',
      'State changes at once; the leaving element stays until its out-transition ends.',
      'Transitions are local: add `|global` to play them when an outer block removes the element.',
      'Key each blocks so the transition plays on the row that was removed.',
    ),
  ],
};
