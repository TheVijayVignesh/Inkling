// ---------- svelte-events ----------
const stepper = `<script>
  let count = $state(0);
  let step = $state(3);
</script>

<button onclick={() => (count += step)}>Add</button>
<button onclick={() => (step = 7)}>Bigger steps</button>
<p>{count}</p>`;

const searchBug = `<script>
  let query = $state('');
</script>

<input oninput={() => (query = e.target.value)} />
<h2>Results for {query}</h2>`;

const stepperChild = `<script>
  let { value, onchange } = $props();
</script>

<button onclick={() => onchange(value + 1)}>+</button>
<span>{value}</span>`;
const stepperApp = `<script>
  import Stepper from './Stepper.svelte';
  let qty = $state(1);
</script>

<Stepper value={qty} onchange={(next) => (qty = next * 3)} />
<p>Quantity: {qty}</p>`;

const removeList = `<script>
  let { items, onremove } = $props();
</script>

{#each items as item (item.id)}
  <span>{item.name}</span>
  <button onclick={() => onremove(item.id)}>Remove</button>
{/each}`;
const removeApp = (attr) => `<script>
  import List from './List.svelte';
  let items = $state([{ id: 7, name: 'Pen' }, { id: 9, name: 'Ink' }]);
  function remove(id) {
    items = items.filter((i) => i.id !== id);
  }
</script>

<List {items} onremove={${attr}} />`;
const removeAttrs = ['remove', '(id) => remove(id)', '() => remove', '() => remove()', '(item) => remove(item.id)'];
const removeCheck = (attr, removed) => ({
  files: { 'App.svelte': removeApp(attr), 'List.svelte': removeList },
  actions: [{ click: 'button:nth-of-type(2)' }],
  text: removed ? 'Pen Remove' : 'Pen RemoveInk Remove',
});

const itemList = `<script>
  let { items, onpick } = $props();
</script>

{#each items as item (item.id)}
  <button onclick={() => onpick(item.title)}>{item.title}</button>
{/each}`;
const itemApp = `<script>
  import ItemList from './ItemList.svelte';
  const items = [{ id: 1, title: 'Tea' }, { id: 2, title: 'Cake' }];
  let picked = $state(null);
</script>

<ItemList {items} onpick={(v) => (picked = v)} />
<p>{items.find((i) => i.id === picked)?.title ?? 'nothing'}</p>`;

// The build's jsdom runner has no HTMLMediaElement, which Svelte checks when it attaches a non-delegated listener such as
// `onclickcapture` (real browsers have it). This harness App defines it before the component under test is mounted.
const capHarness = (name) => `<script>
  import ${name} from './${name}.svelte';
  globalThis.HTMLMediaElement ??= class {};
</script>

<${name} />`;

const likeBug = `<script>
  let likes = $state(0);
</script>

<button onClick={() => likes++}>Likes: {likes}</button>`;

const saveChild = `<script>
  let { onclick, ...rest } = $props();
</script>

<button {...rest}>Save</button>`;
const saveApp = `<script>
  import Save from './Save.svelte';
  let saved = $state(0);
</script>

<Save onclick={() => saved++} title="Save" />
<p>Saved: {saved}</p>`;

const nestedClicks = `<section
  onclickcapture={() => console.log('section capture')}
  onclick={() => console.log('section')}
>
  <div
    onclick={() => console.log('div')}
    onclickcapture={() => console.log('div capture')}
  >
    <button onclick={() => console.log('button')}>Go</button>
  </div>
</section>`;

// ---------- svelte-bindings ----------
const qtyInput = `<script>
  let qty = $state(0);
</script>

<input type="number" bind:value={qty} />
<p>Next: {qty + 1}</p>`;

const daysGroup = `<script>
  let days = $state([]);
</script>

<label><input type="checkbox" value="Mon" bind:___={days} /> Mon</label>
<label><input type="checkbox" value="Tue" bind:___={days} /> Tue</label>
<p>Chosen: {days.join(', ')}</p>`;

const panelRef = `<script>
  let panel = $state();
  let open = $state(false);
  $effect(() => {
    console.log(panel ? panel.tagName : 'no panel');
  });
</script>

<button onclick={() => (open = !open)}>Toggle</button>
{#if open}<section bind:this={panel}>Details</section>{/if}`;

const fieldBug = `<script>
  let { label, value } = $props();
</script>

<label>{label} <input bind:value={value} /></label>`;
const fieldApp = `<script>
  import Field from './Field.svelte';
  let name = $state('Ada');
</script>

<Field label="Name" bind:value={name} />
<p>Hello {name}</p>`;

const sizeSelect = (attrs) => `<script>
  let size = $state('S');
</script>

<select ${attrs}>
  <option>S</option>
  <option>M</option>
</select>
<p>Size: {size}</p>`;
const pickM = [{ input: 'select', value: 'M' }, { check: 'select', checked: true }];

const costField = `<script>
  let qty = $state(2);
</script>

<input type="number" bind:value={qty} />
<p>Cost: {qty * 5}</p>`;

const eachBindBug = `<script>
  let names = $state(['Ada', 'Bo']);
</script>

{#each names as name, i}
  <label>{i + 1}. <input bind:value={name} /></label>
{/each}
<p>{names.join(', ')}</p>`;

const trimBug = `<script>
  let code = $state('');
  let ok = $derived(code === 'go');
</script>

<input bind:value={code} />
<p>{ok ? 'Welcome' : 'Try again'}</p>`;

// ---------- svelte-control ----------
const shiftList = `<script>
  let items = $state(['Tea', 'Cake']);
</script>

<button onclick={() => items.shift()}>Next</button>
<ul>
  {#each items as item}
    <li>{item}</li>
  {:else}
    <li>Nothing left</li>
  {/each}
</ul>`;

const rowChild = `<script>
  let { name } = $props();
  let clicks = $state(0);
</script>

<button onclick={() => clicks++}>{name}: {clicks}</button>`;

const keyedBlank = `<script>
  import Row from './Row.svelte';
  let rows = $state([{ id: 1, name: 'Latte' }, { id: 2, name: 'Mocha' }, { id: 3, name: 'Latte' }]);
</script>

<button class="drop" onclick={() => rows.shift()}>Drop first</button>
{#each rows as row (___)}
  <Row name={row.name} />
{/each}`;

const keyedApp = (action) => `<script>
  import Row from './Row.svelte';
  let rows = $state([{ id: 1, name: 'Tea' }, { id: 2, name: 'Cake' }, { id: 3, name: 'Jam' }]);
</script>

<button class="go" onclick={() => ${action}}>Go</button>
{#each rows as row (row.id)}
  <Row name={row.name} />
{/each}`;
const rowActions = [
  ['rows.reverse()', 'Go Jam: 0Cake: 3Tea: 0'],
  ['rows = rows.filter((r) => r.id !== 1)', 'Go Cake: 3Jam: 0'],
  ["rows[1] = { id: 2, name: 'Cake' }", 'Go Tea: 0Cake: 3Jam: 0'],
  ["rows[1] = { id: 4, name: 'Cake' }", 'Go Tea: 0Cake: 0Jam: 0'],
  ['rows = rows.map((r) => ({ ...r, id: r.id + 10 }))', 'Go Tea: 0Cake: 0Jam: 0'],
];
const threeCakeClicks = [{ click: 'button:nth-of-type(3)' }, { click: 'button:nth-of-type(3)' }, { click: 'button:nth-of-type(3)' }];

const counterChild = `<script>
  let n = $state(0);
</script>

<button onclick={() => n++}>Count {n}</button>`;
const counterApp = `<script>
  import Counter from './Counter.svelte';
  let show = $state(true);
</script>

<button class="toggle" onclick={() => (show = !show)}>Toggle</button>
{#if show}
  <Counter />
{/if}`;

const dupKeys = `<script>
  let tags = $state(['sale', 'new', 'sale']);
</script>

{#each tags as tag (tag)}
  <p>{tag}</p>
{/each}`;

const peopleList = `<script>
  import Row from './Row.svelte';
  let people = $state(['Ann', 'Bo', 'Cy']);
</script>

<button class="drop" onclick={() => people.shift()}>Remove first</button>
{#each people as person}
  <Row name={person} />
{/each}`;

const marksChild = `<script>
  let marks = $state(0);
</script>

<button class="marks" onclick={() => marks++}>Marks {marks}</button>`;
const marksApp = `<script>
  import Tally from './Tally.svelte';
  let open = $state(true);
  let score = $state(0);
</script>

<button class="toggle" onclick={() => (open = !open)}>Toggle</button>
{#if open}
  <button class="score" onclick={() => score++}>Score {score}</button>
  <Tally />
{/if}`;
const marksActions = [{ click: '.score' }, { click: '.score' }, { click: '.marks' }, { click: '.marks' }, { click: '.marks' }, { click: '.toggle' }, { click: '.toggle' }];

const constFrame = (open, close) => `<script>
  let items = [{ price: 3, qty: 2 }];
</script>

{#each items as item}
  ${open}
    {@const total = item.price * item.qty}
    <b>{total}</b>
  ${close}
{/each}`;
const constWraps = [
  ['{#if item.qty > 0}', '{/if}', '6'],
  ['<li>', '</li>', 'const_tag_invalid_placement'],
  ['{#each [1, 2] as n}', '{/each}', '66'],
  ['<div class="row">', '</div>', 'const_tag_invalid_placement'],
  ['{#key item}', '{/key}', '6'],
];

// ---------- svelte-await ----------
const offline = `<script>
  const report = new Promise((_, reject) => setTimeout(() => reject(new Error('Offline')), 20));
</script>

{#await report}
  <p>Loading</p>
{:then rows}
  <p>{rows.length} rows</p>
{:catch err}
  <p>Failed: {err.message}</p>
{/await}`;

const priceBug = `<script>
  async function loadPrice() {
    await new Promise((resolve) => setTimeout(resolve, 10));
    return 12;
  }
  let price = loadPrice;
</script>

{#await price}
  <p>Loading</p>
{:then amount}
  <p>Price: {amount}</p>
{/await}`;

const staleApp = `<script>
  let id = $state(1);
  function load(id) {
    const delay = id === 1 ? 60 : 10;
    return new Promise((resolve) => setTimeout(() => resolve('Report ' + id), delay));
  }
</script>

<button onclick={() => (id = 2)}>Switch</button>
{#await load(id)}
  <p>Loading</p>
{:then text}
  <p>{text}</p>
{/await}`;

const sourceApp = (expr) => `<script>
  const source = ${expr};
</script>

{#await source}
  <p>Pending</p>
{:then value}
  <p>Got {value}</p>
{:catch error}
  <p>Failed {error.message}</p>
{/await}`;
const sources = [
  ['Promise.resolve(0)', 'Got 0'],
  ['42', 'Got 42'],
  ["Promise.reject(new Error('x'))", 'Failed x'],
  ['new Promise(() => {})', 'Pending'],
  ["Promise.resolve().then(() => { throw new Error('late'); })", 'Failed late'],
];

const noCatch = `<script>
  const price = new Promise((_, reject) => setTimeout(() => reject(new Error('Offline')), 20));
</script>

{#await price}
  <p>Loading</p>
{:then amount}
  <p>Price: {amount}</p>
{/await}`;
// The build's Node process would stop on an unhandled rejection; this hidden host reports it to the console instead.
const guardHost = `<script>
  import App from './App.svelte';
  process.on('unhandledRejection', (e) => console.log('Uncaught ' + e.message));
</script>

<App />`;

// ---------- svelte-snippets ----------
const rowSnippets = `<script>
  let { items } = $props();
</script>

{#snippet full(item)}
  <li>{item.name}: {item.qty}</li>
{/snippet}

{#snippet short(item)}
  <li>{item.name}</li>
{/snippet}

<ul>
  {#each items as item}
    {@render ___(item)}
  {/each}
</ul>`;

const panelChild = `<script>
  let { header, children } = $props();
</script>

<section>
  <h2>{@render header()}</h2>
  {@render children?.()}
</section>`;
const panelApp = `<script>
  import Panel from './Panel.svelte';
</script>

<Panel>
  {#snippet header()}Inbox{/snippet}
  <p>3 new</p>
</Panel>`;

const moneyBug = `<script>
  let lines = $state([{ item: 'Tea', price: 4.5 }, { item: 'Cake', price: 6 }]);
</script>

{#snippet money(amount)}
  <b>{amount.toFixed(2)} EUR</b>
{/snippet}

{#each lines as line}
  <p>{line.item}: {@render money()}</p>
{/each}`;

const meterChild = `<script>
  let { hours, price } = $props();
  let rate = 5;
</script>

<p>Hours: {hours}</p>
<p>Cost: {@render price(hours)}</p>`;
const meterApp = `<script>
  import Meter from './Meter.svelte';
  let rate = $state(20);
</script>

{#snippet price(h)}{h * rate}{/snippet}

<button onclick={() => (rate = 30)}>Raise</button>
<Meter hours={2} {price} />`;

const menuUse = `<script>
  import Menu from './Menu.svelte';
</script>

<Menu>
  {#snippet child({ ___, open })}
    <button {...___}>Save ({open ? 'open' : 'closed'})</button>
  {/snippet}
</Menu>`;
const menuChild = `<script>
  let { child } = $props();
  const attrs = { class: 'menu' };
</script>

{@render child({ props: attrs, open: true })}`;

const tagSnippet = `{#snippet tag({ label, count = 1 })}
  <b>{label}{count}</b>
{/snippet}

{@render tag({ label: 'A', count: 0 })}
{@render tag({ label: 'B' })}
{@render tag({ label: 'C', count: undefined })}
{@render tag({ label: 'D', count: null })}`;

const boundaryRejects = `<script>
  const report = new Promise((_, reject) => setTimeout(() => reject(new Error('Offline')), 20));
</script>

<svelte:boundary>
  {#await report}
    <p>Loading</p>
  {:then rows}
    <p>{rows.length} rows</p>
  {/await}
  {#snippet failed(error)}
    <p>Boundary: {error.message}</p>
  {/snippet}
</svelte:boundary>`;

// ---------- svelte-attributes ----------
const classChip = `<script>
  let likes = $state(0);
</script>

<button class="chip" class:hot={likes > 2} class:liked={likes > 0} onclick={() => likes++}>
  Likes {likes}
</button>`;

const payBlank = `<script>
  let cart = $state([]);
</script>

<button onclick={() => cart.push('Tea')}>Add</button>
<button disabled={___}>Pay</button>`;

const barBug = `<script>
  let done = $state(2);
  let total = $state(5);
  let percent = $derived((done / total) * 100);
</script>

<button onclick={() => done++}>Complete step</button>
<div class="track">
  <div class="bar" style:width={percent}></div>
</div>`;

const linkAttrs = `<script>
  let url = '/menu';
  let title = undefined;
  let count = 0;
  let note = '';
</script>

<a href={url} title={title} data-count={count} data-note={note}>Menu</a>`;

const attrFrame = (attr) => `<script>
  let off = false;
</script>

<button ${attr}>Go</button>`;
const attrChoices = [
  ['aria-hidden={off}', '<button aria-hidden="false">Go</button>'],
  ['hidden={off}', '<button>Go</button>'],
  ['data-id={null}', '<button>Go</button>'],
  ['disabled={0}', '<button>Go</button>'],
  ['disabled="false"', '<button disabled="false">Go</button>'],
  ['data-n={0}', '<button data-n="0">Go</button>'],
];

const gapBlank = `<script>
  let gap = $state(8);
</script>

<div class="row" style:___="{gap}px">
  <b>1</b>
  <b>2</b>
</div>`;

const commentApp = (tag) => `<script>
  let comment = '<img src="x" onerror="alert(1)">';
</script>

<p>${tag}</p>`;

// ---------- svelte-context ----------
const badgeChild = `<script>
  import { ___ } from 'svelte';
  const cart = ___('cart');
</script>

<p>{cart.items.length} items</p>`;
const badgeApp = `<script>
  import { setContext } from 'svelte';
  import Badge from './Badge.svelte';
  setContext('cart', { items: ['Tea', 'Cake'] });
</script>

<Badge />`;

const themeFiles = `<!-- App.svelte -->
<script>
  import { setContext } from 'svelte';
  import Leaf from './Leaf.svelte';
  import Light from './Light.svelte';
  setContext('theme', 'dark');
</script>

<Leaf />
<Light />
<Leaf />

<!-- Light.svelte -->
<script>
  import { setContext } from 'svelte';
  import Leaf from './Leaf.svelte';
  setContext('theme', 'light');
</script>

<Leaf />

<!-- Leaf.svelte -->
<script>
  import { getContext } from 'svelte';
  const theme = getContext('theme');
</script>

<p>{theme}</p>`;
const themeVerifyFiles = {
  'App.svelte': `<script>
  import { setContext } from 'svelte';
  import Leaf from './Leaf.svelte';
  import Light from './Light.svelte';
  setContext('theme', 'dark');
</script>

<Leaf />
<Light />
<Leaf />`,
  'Light.svelte': `<script>
  import { setContext } from 'svelte';
  import Leaf from './Leaf.svelte';
  setContext('theme', 'light');
</script>

<Leaf />`,
  'Leaf.svelte': `<script>
  import { getContext } from 'svelte';
  const theme = getContext('theme');
</script>

<p>{theme}</p>`,
};

const tallyModule = `export const shared = $state({ n: 0 });`;
const tallyChild = `<script>
  import { shared } from './votes.svelte.js';
  let own = $state(0);
</script>

<button onclick={() => { shared.n++; own++; }}>Vote</button>
<p>{shared.n} / {own}</p>`;
const tallyApp = `<script>
  import Tally from './Tally.svelte';
</script>

<Tally />
<Tally />`;

// Reactive context: one provider with a live getter and a copied value, and a reader that also keeps a snapshot.
const levelApp = `<script>
  import { setContext } from 'svelte';
  import Meter from './Meter.svelte';
  let level = $state(1);
  setContext('live', { get level() { return level; } });
  setContext('copy', { level });
</script>

<button onclick={() => level++}>Up</button>
<Meter />`;
const levelMeter = `<script>
  import { getContext } from 'svelte';
  const live = getContext('live');
  const copy = getContext('copy');
  const start = live.level;
</script>

<p>live {live.level}, copy {copy.level}, start {start}</p>`;
const levelFiles = `<!-- App.svelte -->
${levelApp}

<!-- Meter.svelte -->
${levelMeter}`;

// A module that reassigns exported state (state_invalid_export), and the component that uses it.
const cartModuleBug = `export let cart = $state({ items: [] });

export function clear() {
  cart = { items: [] };
}`;
const cartModuleApp = `<script>
  import { cart, clear } from './cart.svelte.js';
</script>

<button class="a" onclick={() => cart.items.push('Tea')}>Add</button>
<button class="c" onclick={clear}>Clear</button>
<p>{cart.items.length}</p>`;

// createContext: the shared pair, and probes for each statement of the multi_select.
const themeCtx = `import { createContext } from 'svelte';
export const [getTheme, setTheme] = createContext();`;

// A class singleton and two panels that each import it.
const basketModule = `export class Basket {
  count = $state(0);
  add = () => {
    this.count++;
  };
}

export const shared = new Basket();`;
const basketPanel = `<script>
  import { Basket, shared } from './basket.svelte.js';
  const own = new Basket();
  const { count } = shared;
</script>

<button onclick={() => { shared.add(); own.add(); }}>Add</button>
<p>{shared.count} / {own.count} / {count}</p>`;
const basketApp = `<script>
  import Panel from './Panel.svelte';
</script>

<Panel />
<Panel />`;

// Probes for each statement of the createContext multi_select.
const pairCheck = (files, extra) => ({ files: { 'theme.js': themeCtx, ...files }, ...extra });
const showTheme = `<script>
  import { getTheme } from './theme.js';
</script>

<p>{getTheme()}</p>`;
const pairChecks = [
  pairCheck(
    {
      'App.svelte': `<script>\n  import Show from './Show.svelte';\n</script>\n\n<Show />`,
      'Show.svelte': `<script>\n  import { getTheme } from './theme.js';\n  let theme;\n  try {\n    theme = getTheme();\n  } catch (e) {\n    console.log('threw');\n  }\n</script>\n\n<p>{theme === undefined ? 'undefined' : 'found'}</p>`,
    },
    { logs: 'threw', text: 'undefined' },
  ),
  {
    files: {
      'pairs.js': `import { createContext } from 'svelte';\nexport const [getA, setA] = createContext();\nexport const [getB, setB] = createContext();`,
      'App.svelte': `<script>\n  import Show from './Show.svelte';\n  import { setA, setB } from './pairs.js';\n  setA('tea');\n  setB('cake');\n</script>\n\n<Show />`,
      'Show.svelte': `<script>\n  import { getA, getB } from './pairs.js';\n</script>\n\n<p>{getA()} {getB()}</p>`,
    },
    text: 'tea cake',
  },
  pairCheck(
    {
      'App.svelte': `<script>\n  import Show from './Show.svelte';\n  import { setTheme } from './theme.js';\n  setTheme({ items: [] });\n</script>\n\n<Show />`,
      'Show.svelte': `<script>\n  import { getTheme } from './theme.js';\n  const theme = getTheme();\n</script>\n\n<button onclick={() => theme.items.push('Tea')}>Add</button>\n<p>{theme.items.length}</p>`,
    },
    { actions: [{ click: 'button' }, { click: 'button' }], text: 'Add 0' },
  ),
  pairCheck(
    { 'App.svelte': `<script>\n  import { setTheme } from './theme.js';\n</script>\n\n<button onclick={() => { try { setTheme('x'); } catch (e) { console.log('failed'); } }}>Set</button>` },
    { actions: [{ click: 'button' }], logs: 'failed' },
  ),
  pairCheck(
    {
      'App.svelte': `<script>\n  import Mid from './Mid.svelte';\n  import Show from './Show.svelte';\n  import { setTheme } from './theme.js';\n  setTheme('outer');\n</script>\n\n<Show />\n<Mid />`,
      'Mid.svelte': `<script>\n  import Show from './Show.svelte';\n  import { setTheme } from './theme.js';\n  setTheme('inner');\n</script>\n\n<Show />`,
      'Show.svelte': showTheme,
    },
    { text: 'outer inner' },
  ),
];

const addButtonBug = `<script>
  import { getContext } from 'svelte';
  import { CART } from './keys.js';
  let { item } = $props();
  const cart = getContext(Symbol('cart'));
</script>

<button onclick={() => cart.items.push(item)}>Add {item}</button>
<p>{cart.items.length} in cart</p>`;
const cartApp = `<script>
  import { setContext } from 'svelte';
  import { CART } from './keys.js';
  import AddButton from './AddButton.svelte';
  let cart = $state({ items: [] });
  setContext(CART, cart);
</script>

<AddButton item="Tea" />`;

// ---------- svelte-lifecycle ----------
const mountOrder = `<!-- App.svelte -->
<script>
  import { onMount } from 'svelte';
  import Child from './Child.svelte';
  let show = $state(true);
  onMount(() => console.log('app mounted'));
</script>

<button onclick={() => (show = false)}>Hide</button>
{#if show}<Child />{/if}

<!-- Child.svelte -->
<script>
  import { onMount } from 'svelte';
  onMount(() => {
    console.log('child mounted');
    return () => console.log('child cleanup');
  });
</script>

<p>Child</p>`;
const mountOrderFiles = {
  'App.svelte': `<script>
  import { onMount } from 'svelte';
  import Child from './Child.svelte';
  let show = $state(true);
  onMount(() => console.log('app mounted'));
</script>

<button onclick={() => (show = false)}>Hide</button>
{#if show}<Child />{/if}`,
  'Child.svelte': `<script>
  import { onMount } from 'svelte';
  onMount(() => {
    console.log('child mounted');
    return () => console.log('child cleanup');
  });
</script>

<p>Child</p>`,
};

const tickBlank = `<script>
  import { ___ } from 'svelte';
  let list = $state();
  let items = $state(['Tea', 'Cake']);
  async function add() {
    items.push('Jam');
    await ___();
    console.log(list.children.length);
  }
</script>

<button onclick={add}>Add</button>
<ul bind:this={list}>
  {#each items as item}<li>{item}</li>{/each}
</ul>`;

const ssrCases = [
  ['<script>\n  let tag = "init";\n</script>\n\n<p>{tag}</p>', '<p>init</p>', true],
  ['<script>\n  let n = $state(2);\n  let doubled = $derived(n * 2);\n</script>\n\n<p>{doubled}</p>', '<p>4</p>', true],
  ['<script>\n  import { onMount } from "svelte";\n  let tag = $state("server");\n  onMount(() => (tag = "browser"));\n</script>\n\n<p>{tag}</p>', '<p>server</p>', false],
  ['<script>\n  let tag = $state("server");\n  $effect(() => {\n    tag = "browser";\n  });\n</script>\n\n<p>{tag}</p>', '<p>server</p>', false],
  ['<script>\n  let el = $state();\n</script>\n\n<p bind:this={el}>x</p>\n<span>{el ? "bound" : "unbound"}</span>', '<p>x</p><span>unbound</span>', false],
];

const feedBug = `<script>
  import { onMount } from 'svelte';

  onMount(async () => {
    console.log('subscribed');
    return () => console.log('unsubscribed');
  });
</script>

<p>Live feed</p>`;
const feedApp = `<script>
  import Feed from './Feed.svelte';
  let show = $state(true);
</script>

<button onclick={() => (show = false)}>Hide</button>
{#if show}<Feed />{/if}`;

const siblingApp = `<script>
  import { onMount } from 'svelte';
  import A from './A.svelte';
  import B from './B.svelte';
  let showB = $state(true);
  console.log('create-app');
  onMount(() => console.log('mount-app'));
</script>

<button onclick={() => (showB = false)}>Hide B</button>
<A />
{#if showB}<B />{/if}`;
const siblingA = `<script>
  import { onMount } from 'svelte';
  console.log('create-a');
  onMount(() => console.log('mount-a'));
</script>

<p>A</p>`;
const siblingB = `<script>
  import { onMount, onDestroy } from 'svelte';
  console.log('create-b');
  onMount(() => console.log('mount-b'));
  onDestroy(() => console.log('destroy-b'));
</script>

<p>B</p>`;
const siblingFiles = `<!-- App.svelte -->
${siblingApp}

<!-- A.svelte -->
${siblingA}

<!-- B.svelte -->
${siblingB}`;

const widthBug = `<script>
  import { onMount } from 'svelte';
  let width = $state(0);
  let ready = $state(false);
  onMount(() => (ready = true));
  width = window.innerWidth;
</script>

<p>{ready ? 'Ready' : 'Loading'}: {width}</p>`;

const guardApp = `<script>
  function viewportWidth() {
    if (typeof window === 'undefined') return 0;
    return window.innerWidth;
  }
  const width = viewportWidth();
</script>

<p>{width > 0 ? 'in a browser' : 'on a server'}</p>`;

const rowTick = `<script>
  import { tick } from 'svelte';
  let table = $state();
  let rows = $state(['Write', 'Test']);
  async function add() {
    rows.push('Ship');
    setTimeout(() => console.log('timer ' + table.children.length), 0);
    console.log('sync ' + table.children.length);
    await tick();
    console.log('tick ' + table.children.length);
  }
</script>

<button onclick={add}>Add</button>
<ol bind:this={table}>
  {#each rows as row}<li>{row}</li>{/each}
</ol>`;

// ---------- svelte-stores ----------
const subscriberDef = `const subscribe = createSubscriber((update) => {
  console.log('start');
  return () => console.log('stop');
});`;
const subHead = `<script>
  import { createSubscriber } from 'svelte/reactivity';
  const subscribe = createSubscriber((update) => {
    console.log('start');
    return () => console.log('stop');
  });
  const live = () => (subscribe(), 'live');
`;
const subTwo = subHead + `  let show = $state(true);
</script>

<button onclick={() => (show = false)}>Hide</button>
{#if show}<p>{live()}</p><p>{live()}</p>{/if}`;
const subHandler = subHead + `</script>

<button onclick={() => live()}>Read</button>`;
const rootModule = (stop) => `import { flushSync } from 'svelte';
let count = $state(0);
const stop = $effect.root(() => {
  $effect(() => console.log('count', count));
  return () => console.log('stopped');
});
flushSync();
count = 1;
flushSync();
${stop ? 'stop();' : ''}
count = 2;
flushSync();
console.log('end');`;

const countStore = `<script>
  import { writable } from 'svelte/store';
  const count = writable(1);
</script>

<button onclick={() => ($count += 2)}>Add</button>
<button onclick={() => count.update((n) => n * 2)}>Double</button>
<p>{$count}</p>`;

const priceStore = `<script>
  import { writable } from 'svelte/store';
  const price = writable(4);
  let qty = $state(2);
  let total = $derived($price * qty);
</script>

<button onclick={() => price.set(10)}>Raise price</button>
<button onclick={() => qty++}>More</button>
<p>Total: {total}</p>`;

const storeApp = (expr) => `<script>
  import { readable, derived, writable } from 'svelte/store';
  const thing = ${expr};
</script>

<p>{$thing}</p>`;
const storeCases = [
  ['{ subscribe(run) { run(5); return () => {}; } }', true],
  ['readable(5)', true],
  ['derived(writable(2), (n) => n + 3)', true],
  ['{ value: 5 }', false],
  ['Promise.resolve(5)', false],
];

const mirrorBlank = `<script>
  import { writable } from 'svelte/store';
  const total = writable(0);
  let n = $state(0);
  $effect(() => total.___(n));
</script>

<button onclick={() => n++}>Add</button>
<p>Stored: {___}</p>`;

const stockBug = `import { writable, get } from 'svelte/store';

export const stock = writable(5);

export function take(n) {
  stock.set(get(stock) - n);
}

export function isLow() {
  return $stock < 3;
}`;
const stockApp = `<script>
  import { take, isLow } from './stock.svelte.js';
  let note = $state('');
</script>

<button onclick={() => { take(3); note = isLow() ? 'low' : 'ok'; }}>Take</button>
<p>{note}</p>`;

const levelStore = `import { writable } from 'svelte/store';

const inner = writable(1);

export const level = {
  set: inner.set,
  subscribe(run) {
    console.log('subscribe');
    const stop = inner.subscribe(run);
    return () => {
      console.log('unsubscribe');
      stop();
    };
  },
};`;
const levelMeterS = `<script>
  import { level } from './level.js';
</script>

<p>{$level}</p>`;
const levelAppS = `<script>
  import { tick } from 'svelte';
  import Meter from './Meter.svelte';
  import { level } from './level.js';
  let both = $state(true);
  async function drop() {
    both = false;
    await tick();
    console.log('dropped');
  }
</script>

<button class="d" onclick={drop}>Drop</button>
<button class="s" onclick={() => { console.log('set'); level.set(5); }}>Set</button>
<Meter />
{#if both}<Meter />{/if}`;
const levelFilesS = `// level.js
${levelStore}

<!-- Meter.svelte -->
${levelMeterS}

<!-- App.svelte -->
${levelAppS}`;

const getApp = `<script>
  import { writable, get } from 'svelte/store';
  const clicks = writable(0);
</script>

<button onclick={() => clicks.update((n) => n + 1)}>Click</button>
<p>auto {$clicks}</p>
<p>get {get(clicks)}</p>`;


export default [
  {
    concept: 'svelte-events',
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: `The buttons are clicked in this order: Add, Add, Bigger steps, Add. What number does the paragraph show at the end?\n\n\`\`\`svelte\n${stepper}\n\`\`\``,
        answerKey: { accept: ['13'], match: 'number' },
        difficulty: 1,
        hints: ['The second button does not change `count`; it changes what each later Add click contributes.'],
        verify: {
          checks: [
            {
              files: { 'App.svelte': stepper },
              actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(1)' }],
              texts: ['Add Bigger steps 0', 'Add Bigger steps 3', 'Add Bigger steps 6', 'Add Bigger steps 6', 'Add Bigger steps 13'],
            },
          ],
        },
      },
      {
        key: 'b',
        type: 'spot_error',
        prompt: `Typing in the box should update the heading to \`Results for\` followed by the typed text, but typing leaves the heading unchanged. Click the line responsible.\n\n\`\`\`svelte\n${searchBug}\n\`\`\``,
        answerKey: { lines: [5] },
        difficulty: 2,
        hints: ['Where does the handler on line 5 get the `e` it reads from?'],
        verify: {
          fix: { line: 5, text: '<input oninput={(e) => (query = e.target.value)} />' },
          actions: [{ input: 'input', value: 'tea' }],
          intended: { texts: ['Results for', 'Results for tea'] },
        },
      },
      {
        key: 'c',
        type: 'mcq',
        prompt: `A Stepper child calls the callback it receives; the parent passes a function that triples. The + button is clicked twice. What does the paragraph show?\n\n\`\`\`svelte\n<!-- Stepper.svelte -->\n${stepperChild}\n\n<!-- App.svelte -->\n${stepperApp}\n\`\`\``,
        choices: [
          '`Quantity: 3`, because every click adds one to the quantity',
          '`Quantity: 7`, because only the first click is tripled',
          '`Quantity: 21`, because each click passes value + 1 and the parent triples it',
          '`Quantity: 6`, because the second click passes the same number again',
        ],
        answerKey: { correct: 2 },
        difficulty: 3,
        hints: [],
        verify: {
          checks: [
            {
              files: { 'App.svelte': stepperApp, 'Stepper.svelte': stepperChild },
              actions: [{ click: 'button' }, { click: 'button' }],
              texts: ['+ 1 Quantity: 1', '+ 6 Quantity: 6', '+ 21 Quantity: 21'],
            },
          ],
        },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: `List calls \`onremove(item.id)\` when its Remove button is pressed. The parent below fills in the attribute marked \`ATTR\`. Which values for it make pressing the Remove button next to Ink remove only Ink from the list?\n\n\`\`\`svelte\n<!-- List.svelte -->\n${removeList}\n\n<!-- App.svelte -->\n${removeApp('ATTR')}\n\`\`\``,
        choices: removeAttrs.map((a) => '`' + a + '`'),
        answerKey: { correct: [0, 1] },
        difficulty: 4,
        hints: ['A callback prop is only useful if the value passed in is itself a function that accepts the id and does the removal.'],
        verify: { checks: removeAttrs.map((a, i) => removeCheck(a, i <= 1)) },
      },
      {
        key: 'e',
        type: 'spot_error',
        prompt: `The page renders \`<ItemList {items} onpick={(v) => (picked = v)} />\`, where \`items\` is \`[{ id: 1, title: 'Tea' }, { id: 2, title: 'Cake' }]\`, and shows \`items.find((i) => i.id === picked)?.title ?? 'nothing'\` (\`find\` returns the first item for which the function returns true, or \`undefined\`). After the user clicks Cake, the page shows \`nothing\`. \`{#each}\` repeats its markup once per item. Click the line responsible.\n\n\`\`\`svelte\n${itemList}\n\`\`\``,
        answerKey: { lines: [6] },
        difficulty: 4,
        hints: ['Compare what line 6 sends to the parent with what the parent compares it against.'],
        verify: {
          as: 'ItemList.svelte',
          entry: 'App.svelte',
          files: { 'App.svelte': itemApp },
          actions: [{ click: 'button:nth-of-type(2)' }],
          fix: { line: 6, text: '  <button onclick={() => onpick(item.id)}>{item.title}</button>' },
          intended: { texts: ['TeaCake nothing', 'TeaCake Cake'] },
        },
      },
      {
        key: 'f',
        type: 'spot_error',
        prompt: `Each click on the button should raise the number of likes by one, but the count never changes. Click the line responsible.\n\n\`\`\`svelte\n${likeBug}\n\`\`\``,
        answerKey: { lines: [5] },
        difficulty: 4,
        hints: ['The handler body is fine and `likes` is state; look at how the attribute that carries the handler is spelled.'],
        verify: {
          as: 'Like.svelte',
          entry: 'App.svelte',
          files: { 'App.svelte': capHarness('Like') },
          actions: [{ click: 'button' }, { click: 'button' }],
          fix: { line: 5, text: '<button onclick={() => likes++}>Likes: {likes}</button>' },
          intended: { texts: ['Likes: 0', 'Likes: 1', 'Likes: 2'] },
        },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: `\`Save.svelte\` is shown first, then the page that renders it. The user clicks Save twice. What does the paragraph show?\n\n\`\`\`svelte\n<!-- Save.svelte -->\n${saveChild}\n\n<!-- App.svelte -->\n${saveApp}\n\`\`\``,
        choices: [
          '`Saved: 2`, because every prop in `rest` reaches the button',
          '`Saved: 0`, because `onclick` was taken out of `rest` and never put on the button',
          '`Saved: 1`, because only the first click is delivered',
          'An error, because `onclick` is declared but never used',
        ],
        answerKey: { correct: 1 },
        difficulty: 5,
        hints: ['Named props are left out of `rest`. Which props does `rest` hold here, and which of them does the button receive?'],
        verify: {
          checks: [
            {
              files: { 'App.svelte': saveApp, 'Save.svelte': saveChild },
              actions: [{ click: 'button' }, { click: 'button' }],
              texts: ['Save Saved: 0', 'Save Saved: 0', 'Save Saved: 0'],
            },
            {
              files: { 'App.svelte': saveApp, 'Save.svelte': saveChild.replace('<button {...rest}>', '<button {onclick} {...rest}>') },
              actions: [{ click: 'button' }, { click: 'button' }],
              texts: ['Save Saved: 0', 'Save Saved: 1', 'Save Saved: 2'],
            },
          ],
        },
      },
      {
        key: 'h',
        type: 'mcq',
        prompt: `The user clicks the Go button once. In what order does the console print?\n\n\`\`\`svelte\n${nestedClicks}\n\`\`\``,
        choices: [
          '`button`, `div`, `section`, `section capture`, `div capture`',
          '`section capture`, `div capture`, `button`, `div`, `section`',
          '`section`, `div`, `button`, `div capture`, `section capture`',
          '`section capture`, `section`, `div capture`, `div`, `button`',
        ],
        answerKey: { correct: 1 },
        difficulty: 5,
        hints: ['Capture handlers run on the way down from the outermost element; plain `onclick` handlers run on the way back up.'],
        verify: {
          checks: [{ files: { 'App.svelte': capHarness('Nested'), 'Nested.svelte': nestedClicks }, actions: [{ click: 'button' }], logs: 'section capture\ndiv capture\nbutton\ndiv\nsection' }],
        },
      },
    ],
  },
  {
    concept: 'svelte-bindings',
    lesson: {
      snippet: `<script>
  let name = $state("");
  let input = $state();
</script>

<input bind:this={input} bind:value={name} />
<p>Hello {name}</p>
<button onclick={() => input?.focus()}>Focus</button>`,
      verify: { actions: [{ input: 'input', value: 'Ada' }], texts: ['Hello Focus', 'Hello Ada Focus'] },
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `The user types 3 into the field. What does the paragraph show?\n\n\`\`\`svelte\n${qtyInput}\n\`\`\``,
        choices: [
          '`Next: 31`, because the typed value is a string and `+` concatenates',
          '`Next: 4`, because `bind:value` on a number input stores a number',
          '`Next: 1`, because the state only updates when the field loses focus',
          '`Next: NaN`, because `qty` starts at 0 and no number was parsed',
        ],
        answerKey: { correct: 1 },
        difficulty: 1,
        hints: [],
        verify: { checks: [{ files: { 'App.svelte': qtyInput }, actions: [{ input: 'input', value: '3' }], texts: ['Next: 1', 'Next: 4'] }] },
      },
      {
        key: 'b',
        type: 'fill_blank',
        prompt: `The learner ticks Tue and then Mon. Fill the blanks so that \`days\` collects the values of whichever boxes are ticked and the paragraph lists them.\n\n\`\`\`svelte\n${daysGroup}\n\`\`\``,
        answerKey: { blanks: [['group'], ['group']] },
        difficulty: 2,
        hints: ['One directive can link several checkboxes to a single array in state; it takes the checkboxes\' own `value` attributes.'],
        verify: {
          actions: [{ check: 'label:nth-of-type(2) input', checked: true }, { check: 'label:nth-of-type(1) input', checked: true }],
          texts: ['Mon Tue Chosen:', 'Mon Tue Chosen: Tue', 'Mon Tue Chosen: Mon, Tue'],
        },
      },
      {
        key: 'c',
        type: 'short_answer',
        prompt: `The button is clicked twice. What is the last line written to the console? (Answer with the exact text.)\n\n\`\`\`svelte\n${panelRef}\n\`\`\``,
        answerKey: { accept: ['no panel'], match: 'text' },
        difficulty: 3,
        hints: ['Consider what `panel` holds after the `<section>` has been removed from the page again.'],
        verify: {
          checks: [
            { files: { 'App.svelte': panelRef }, actions: [{ click: 'button' }, { click: 'button' }], logs: 'no panel\nSECTION\nno panel' },
            {
              files: { 'App.svelte': panelRef.replace('>Toggle<', '><').replace('{#if open}', "{panel ? panel.tagName : 'no panel'}{#if open}") },
              actions: [{ click: 'button' }, { click: 'button' }],
              text: 'no panel',
            },
          ],
        },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: `A parent renders \`<Field label="Name" bind:value={name} />\` next to \`<p>Hello {name}</p>\`, with \`name\` starting as \`'Ada'\`. Typing in the field should change the greeting, but the greeting stays \`Hello Ada\`. Below is Field.svelte. Click the line responsible.\n\n\`\`\`svelte\n${fieldBug}\n\`\`\``,
        answerKey: { lines: [2] },
        difficulty: 4,
        hints: ['The parent offers a two-way link; what must the child do in its `$props()` declaration to accept one?'],
        verify: {
          as: 'Field.svelte',
          entry: 'App.svelte',
          files: { 'App.svelte': fieldApp },
          fix: { line: 2, text: '  let { label, value = $bindable() } = $props();' },
          actions: [{ input: 'input', value: 'Grace' }],
          intended: { texts: ['Name Hello Ada', 'Name Hello Grace'] },
        },
      },
      {
        key: 'e',
        type: 'mcq',
        prompt: `The user picks M in the list. What does the paragraph show?\n\n\`\`\`svelte\n${sizeSelect('value={size}')}\n\`\`\``,
        choices: [
          '`Size: M`, because the list shows the state and also writes the choice back',
          '`Size: ` with nothing after it, because picking an option clears the state',
          'An error, because a `<select>` can only be used with `bind:value`',
          '`Size: S`, because `value={size}` only shows the state and nothing writes the choice back',
        ],
        answerKey: { correct: 3 },
        difficulty: 4,
        hints: ['Ask what sends the picked option back into `size`: a binding, or an event handler.'],
        verify: {
          checks: [
            { files: { 'App.svelte': sizeSelect('value={size}') }, actions: pickM, text: 'SM Size: S' },
            { files: { 'App.svelte': sizeSelect('value={size} onchange={(e) => (size = e.currentTarget.value)}') }, actions: pickM, text: 'SM Size: M' },
            { files: { 'App.svelte': sizeSelect('bind:value={size}') }, actions: pickM, text: 'SM Size: M' },
          ],
        },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: `The field starts at 2. The user deletes the number so the field is empty. What does the paragraph show?\n\n\`\`\`svelte\n${costField}\n\`\`\``,
        choices: ['`Cost: 0`, because an empty number field stores `null` and `null * 5` is 0', '`Cost: NaN`, because an empty field is not a number', '`Cost: 10`, because the state keeps its last number', '`Cost: ` with nothing after it'],
        answerKey: { correct: 0 },
        difficulty: 4,
        hints: ['What does a number field give to `bind:value` when nothing is typed in it?'],
        verify: { checks: [{ files: { 'App.svelte': costField }, actions: [{ input: 'input', value: '' }], texts: ['Cost: 10', 'Cost: 0'] }] },
      },
      {
        key: 'g',
        type: 'spot_error',
        prompt: `The page should show one box per name and keep \`names\` in step with what is typed, but it fails to compile. Click the line responsible.\n\n\`\`\`svelte\n${eachBindBug}\n\`\`\``,
        answerKey: { lines: [6] },
        difficulty: 4,
        hints: ['Inside `{#each names as name, i}`, `name` is only that row\'s value; where does the value actually live?'],
        verify: {
          fix: { line: 6, text: '  <label>{i + 1}. <input bind:value={names[i]} /></label>' },
          actions: [{ input: 'input', value: 'Zed' }],
          intended: { texts: ['1. 2. Ada, Bo', '1. 2. Zed, Bo'] },
        },
      },
      {
        key: 'h',
        type: 'spot_error',
        prompt: `The user types \`go\` followed by an accidental space. The page should still say \`Welcome\`, but it says \`Try again\`. Click the line responsible.\n\n\`\`\`svelte\n${trimBug}\n\`\`\``,
        answerKey: { lines: [3] },
        difficulty: 4,
        hints: ['A text box gives exactly what was typed; the space is part of the string that line 3 compares.'],
        verify: {
          fix: { line: 3, text: "  let ok = $derived(code.trim() === 'go');" },
          actions: [{ input: 'input', value: 'go ' }],
          intended: { texts: ['Try again', 'Welcome'] },
        },
      },
    ],
  },
  {
    concept: 'svelte-control',
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `The Next button is clicked twice. What is shown after the button?\n\n\`\`\`svelte\n${shiftList}\n\`\`\``,
        choices: [
          '`Nothing left`',
          'An empty list: the `<ul>` has no `<li>` at all',
          '`Cake`',
          'An error, because there are no items left to repeat',
        ],
        answerKey: { correct: 0 },
        difficulty: 1,
        hints: [],
        verify: { checks: [{ files: { 'App.svelte': shiftList }, actions: [{ click: 'button' }, { click: 'button' }], texts: ['Next TeaCake', 'Next Cake', 'Next Nothing left'] }] },
      },
      {
        key: 'b',
        type: 'fill_blank',
        prompt: `Row.svelte shows a button \`<name>: <clicks>\` whose own \`clicks\` state grows when pressed. The user presses the first Latte's button once, then presses Drop first. Fill the blank with a key that is unique for every row, so the remaining rows correctly show \`Mocha: 0\` and \`Latte: 0\`.\n\n\`\`\`svelte\n${keyedBlank}\n\`\`\``,
        answerKey: { blanks: [['row.id']] },
        difficulty: 2,
        hints: ['Each rendered Row has its own `clicks`; the key tells Svelte which existing instance belongs to which item after the list changes.'],
        verify: {
          files: { 'Row.svelte': rowChild },
          actions: [{ click: 'button:nth-of-type(2)' }, { click: '.drop' }],
          texts: ['Drop first Latte: 0Mocha: 0Latte: 0', 'Drop first Latte: 1Mocha: 0Latte: 0', 'Drop first Mocha: 0Latte: 0'],
        },
      },
      {
        key: 'c',
        type: 'multi_select',
        prompt: `The user has pressed Cake's counter three times so it shows \`Cake: 3\`, then presses Go. Row.svelte holds its own \`clicks\` state and shows \`<name>: <clicks>\`. Which replacements for \`ACTION\` leave the Cake row showing \`Cake: 3\`?\n\n\`\`\`svelte\n${keyedApp('ACTION')}\n\`\`\``,
        choices: rowActions.map(([a]) => '`' + a + '`'),
        answerKey: { correct: [0, 1, 2] },
        difficulty: 3,
        hints: ['Compare the key of the Cake item before and after each action, not the position or the object identity.'],
        verify: {
          files: { 'Row.svelte': rowChild },
          checks: rowActions.map(([a, text]) => ({
            files: { 'App.svelte': keyedApp(a) },
            actions: [...threeCakeClicks, { click: '.go' }],
            text,
          })),
        },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: `Counter.svelte holds \`let n = $state(0)\` and shows a button \`Count {n}\`. The user presses the Count button twice, presses Toggle twice, then presses the Count button once. What number does the Count button show at the end?\n\n\`\`\`svelte\n${counterApp}\n\`\`\``,
        answerKey: { accept: ['1'], match: 'number' },
        difficulty: 4,
        hints: ['Think about what happens to the Counter instance while `show` is false.'],
        verify: {
          checks: [
            {
              files: { 'App.svelte': counterApp, 'Counter.svelte': counterChild },
              actions: [{ click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(2)' }, { click: '.toggle' }, { click: '.toggle' }, { click: 'button:nth-of-type(2)' }],
              texts: ['Toggle Count 0', 'Toggle Count 1', 'Toggle Count 2', 'Toggle', 'Toggle Count 0', 'Toggle Count 1'],
            },
          ],
        },
      },
      {
        key: 'e',
        type: 'mcq',
        prompt: `The page renders this list. What happens?\n\n\`\`\`svelte\n${dupKeys}\n\`\`\``,
        choices: [
          'Three paragraphs: `sale`, `new`, `sale`',
          'Two paragraphs: `sale`, `new`, because the repeated key is shown once',
          'Svelte throws `each_key_duplicate`, because two items have the key `sale`',
          'Three paragraphs sorted by key: `new`, `sale`, `sale`',
        ],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: ['What must be true of the keys in one `{#each}` block?'],
        verify: { checks: [{ files: { 'App.svelte': dupKeys }, error: 'each_key_duplicate' }] },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: `Row.svelte shows a button \`<name>: <clicks>\` whose own \`clicks\` state grows when pressed. The user presses Ann's button twice, then presses Remove first. The \`{#each}\` block has no key. What does the first remaining row show? (Answer with the exact text.)\n\n\`\`\`svelte\n${peopleList}\n\`\`\``,
        answerKey: { accept: ['Bo: 2'], match: 'text' },
        difficulty: 4,
        hints: ['Without a key, rows match items by position; which row is left over after the first item is removed?'],
        verify: {
          checks: [
            {
              files: { 'App.svelte': peopleList, 'Row.svelte': rowChild },
              actions: [{ click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(2)' }, { click: '.drop' }],
              html: '<button class="drop">Remove first</button><button>Bo: 2</button><button>Cy: 0</button>',
            },
          ],
        },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: `Tally.svelte is a button \`Marks {marks}\` with its own \`marks\` state, starting at 0. The user presses Score twice, presses Marks three times, then presses Toggle twice. What do the Score and Marks buttons show?\n\n\`\`\`svelte\n${marksApp}\n\`\`\``,
        choices: ['`Score 2` and `Marks 3`, because hiding the block keeps all state', '`Score 0` and `Marks 0`, because the block starts again', '`Score 0` and `Marks 3`', '`Score 2` and `Marks 0`'],
        answerKey: { correct: 3 },
        difficulty: 4,
        hints: ['Ask which of the two states is declared outside the `{#if}` block, and which belongs to a component inside it.'],
        verify: {
          checks: [
            {
              files: { 'App.svelte': marksApp, 'Tally.svelte': marksChild },
              actions: marksActions,
              texts: ['Toggle Score 0 Marks 0', 'Toggle Score 1 Marks 0', 'Toggle Score 2 Marks 0', 'Toggle Score 2 Marks 1', 'Toggle Score 2 Marks 2', 'Toggle Score 2 Marks 3', 'Toggle', 'Toggle Score 2 Marks 0'],
            },
          ],
        },
      },
      {
        key: 'h',
        type: 'multi_select',
        prompt: `The \`{@const}\` line is wrapped in a different pair of lines each time. Which wrappers let the page compile?\n\n\`\`\`svelte\n${constFrame('OPEN', 'CLOSE')}\n\`\`\``,
        choices: constWraps.map(([o]) => '`' + o + '`'),
        answerKey: { correct: [0, 2, 4] },
        difficulty: 4,
        hints: ['`{@const}` must be the direct child of a block or a component, not of an element.'],
        verify: {
          checks: constWraps.map(([o, c, out]) => ({ files: { 'App.svelte': constFrame(o, c) }, ...(out.startsWith('const_tag') ? { error: out } : { text: out }) })),
        },
      },
    ],
  },
  {
    concept: 'svelte-await',
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `The promise rejects 20 ms after the component mounts. What does the user see right after mount, and then 100 ms later?\n\n\`\`\`svelte\n${offline}\n\`\`\``,
        choices: [
          '`Loading`, then a blank page because the rejection is unhandled',
          '`Failed: Offline` straight away, with no loading text',
          '`Loading`, then `0 rows`',
          '`Loading`, then `Failed: Offline`',
        ],
        answerKey: { correct: 3 },
        difficulty: 1,
        hints: [],
        verify: { checks: [{ files: { 'App.svelte': offline }, actions: [{ wait: 80 }], texts: ['Loading', 'Failed: Offline'] }] },
      },
      {
        key: 'b',
        type: 'spot_error',
        prompt: `The page should show \`Loading\` and, 10 ms later, \`Price: 12\`. Instead \`Loading\` never appears and the price area shows what looks like source code. Click the line responsible.\n\n\`\`\`svelte\n${priceBug}\n\`\`\``,
        answerKey: { lines: [6] },
        difficulty: 2,
        hints: ['What value does the `{#await}` block receive from `price`: a pending result, or something else?'],
        verify: {
          fix: { line: 6, text: '  let price = loadPrice();' },
          actions: [{ wait: 50 }],
          intended: { texts: ['Loading', 'Price: 12'] },
        },
      },
      {
        key: 'c',
        type: 'short_answer',
        prompt: `Right after mount the user presses Switch. 100 ms later, what text is in the paragraph? (Answer with the exact text.)\n\n\`\`\`svelte\n${staleApp}\n\`\`\``,
        answerKey: { accept: ['Report 2'], match: 'text' },
        difficulty: 3,
        hints: ['Two promises exist; one of them is no longer the one the block is watching when it settles.'],
        verify: {
          checks: [
            { files: { 'App.svelte': staleApp }, actions: [{ click: 'button' }, { wait: 100 }], texts: ['Switch Loading', 'Switch Loading', 'Switch Report 2'] },
            { files: { 'App.svelte': staleApp.replace('<p>{text}</p>', '<p>{text}</p>').replace('<button onclick={() => (id = 2)}>Switch</button>\n', '<button onclick={() => (id = 2)}>Switch</button>\n') }, actions: [{ wait: 100 }], texts: ['Switch Loading', 'Switch Report 1'] },
          ],
        },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: `The markup below is fixed; only the expression assigned to \`source\` changes. Which expressions leave the page showing a \`Got …\` line once pending microtasks and a 50 ms wait have passed?\n\n\`\`\`svelte\n${sourceApp('EXPR')}\n\`\`\``,
        choices: sources.map(([e]) => '`' + e + '`'),
        answerKey: { correct: [0, 1] },
        difficulty: 4,
        hints: ['Decide for each expression whether it ends fulfilled, rejected, or never settles; a non-promise value counts as already fulfilled.'],
        verify: { checks: sources.map(([e, text]) => ({ files: { 'App.svelte': sourceApp(e) }, actions: [{ wait: 50 }], text })) },
      },
      {
        key: 'e',
        type: 'mcq',
        prompt: `The promise rejects 20 ms after the component mounts. What does the page show 100 ms after mounting, and what does the console report?\n\n\`\`\`svelte\n${noCatch}\n\`\`\``,
        choices: [
          '`Loading` for ever, and nothing in the console',
          '`Price: undefined`, because the `{:then}` branch runs with no value',
          'A blank area where the loading text was, and an uncaught `Offline` error in the console',
          '`Failed: Offline`, because Svelte adds a default `{:catch}` branch',
        ],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: ['Which branch of the block would run for a rejection, and what happens when that branch does not exist?'],
        verify: {
          checks: [{ files: { 'App.svelte': noCatch, 'Host.svelte': guardHost }, entry: 'Host.svelte', actions: [{ wait: 100 }], texts: ['Loading', ''], logs: 'Uncaught Offline' }],
        },
      },
    ],
  },
  {
    concept: 'svelte-snippets',
    lesson: {
      snippet: `<script>
  let { title, children } = $props();
</script>

<section>
  <h2>{title}</h2>
  {@render children?.()}
</section>`,
      verify: {
        as: 'App.svelte',
        entry: 'Host.svelte',
        files: { 'Host.svelte': `<script>\n  import Card from './App.svelte';\n</script>\n\n<Card title="Inbox"><p>3 new</p></Card>` },
        text: 'Inbox 3 new',
      },
    },
    questions: [
      {
        key: 'a',
        type: 'fill_blank',
        prompt: `Fill the blank so each row renders like \`Tea: 2\` (name and quantity), using one of the two snippets.\n\n\`\`\`svelte\n${rowSnippets}\n\`\`\``,
        answerKey: { blanks: [['full']] },
        difficulty: 1,
        hints: ['Look at what each snippet puts inside its `<li>`.'],
        verify: { props: { items: [{ name: 'Tea', qty: 2 }, { name: 'Cake', qty: 1 }] }, texts: ['Tea: 2Cake: 1'] },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: `Panel renders a \`header\` snippet and its \`children\`. What text does App render?\n\n\`\`\`svelte\n<!-- Panel.svelte -->\n${panelChild}\n\n<!-- App.svelte -->\n${panelApp}\n\`\`\``,
        choices: [
          '`Inbox 3 new`: the snippet becomes the `header` prop and the paragraph becomes `children`',
          '`Inbox`: declaring a snippet inside the tag leaves nothing for `children`',
          '`3 new`: snippets only render when passed with an explicit attribute',
          'An error: `header` is not a prop because it was not passed as an attribute',
        ],
        answerKey: { correct: 0 },
        difficulty: 2,
        hints: [],
        verify: { checks: [{ files: { 'App.svelte': panelApp, 'Panel.svelte': panelChild }, text: 'Inbox 3 new' }] },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: `Each row should read like \`Tea: 4.50 EUR\`, but rendering the list fails with \`Cannot read properties of undefined (reading 'toFixed')\`. Click the line responsible.\n\n\`\`\`svelte\n${moneyBug}\n\`\`\``,
        answerKey: { lines: [10] },
        difficulty: 3,
        hints: ['A snippet\'s parameters only get a value from the arguments written where it is rendered.'],
        verify: {
          fix: { line: 10, text: '  <p>{line.item}: {@render money(line.price)}</p>' },
          intended: { text: 'Tea: 4.50 EURCake: 6.00 EUR' },
        },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: `Meter renders the \`price\` snippet it receives. After Raise is clicked once, what number follows \`Cost:\`?\n\n\`\`\`svelte\n<!-- Meter.svelte -->\n${meterChild}\n\n<!-- App.svelte -->\n${meterApp}\n\`\`\``,
        answerKey: { accept: ['60'], match: 'number' },
        difficulty: 4,
        hints: ['A snippet reads variables from where it is written, not from where it is rendered.'],
        verify: {
          checks: [{ files: { 'App.svelte': meterApp, 'Meter.svelte': meterChild }, actions: [{ click: 'button' }], texts: ['Raise Hours: 2 Cost: 40', 'Raise Hours: 2 Cost: 60'] }],
        },
      },
      {
        key: 'e',
        type: 'fill_blank',
        prompt: `Menu.svelte builds \`attrs\` (a class) and calls \`{@render child({ props: attrs, open: true })}\`. Fill the blanks so the Save button receives those attributes and can tell whether the menu is open.\n\n\`\`\`svelte\n${menuUse}\n\`\`\``,
        answerKey: { blanks: [['props'], ['props']] },
        difficulty: 4,
        hints: ['The snippet\'s parameter is an object; its property names are the ones Menu puts in the object it passes.'],
        verify: { files: { 'Menu.svelte': menuChild }, html: '<button class="menu">Save (open)</button>' },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: `What text does the page show?\n\n\`\`\`svelte\n${tagSnippet}\n\`\`\``,
        choices: ['`A1 B1 C1 D1`, because every call gets the default', '`A0 B1 C1 D0`', '`A0 B1 C1 D`', '`A0 B1 C1 Dnull`'],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: ['A default value applies only when the property is missing or `undefined`; `0` and `null` are values.'],
        verify: { checks: [{ files: { 'App.svelte': tagSnippet }, text: 'A0 B1 C1 D' }] },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: `The promise rejects after 20 ms. What does the page show 100 ms after mounting?\n\n\`\`\`svelte\n${boundaryRejects}\n\`\`\``,
        choices: [
          '`Boundary: Offline`, because the boundary catches every error inside it',
          'A blank area and an uncaught error: the boundary does not catch a rejected promise',
          '`Loading` for ever, because the boundary keeps the pending branch',
          '`0 rows`, because the `{:then}` branch runs with an empty value',
        ],
        answerKey: { correct: 1 },
        difficulty: 5,
        hints: ['Which kinds of failure does a boundary catch, and where does the block rethrow a rejection?'],
        verify: {
          checks: [{ files: { 'App.svelte': boundaryRejects, 'Host.svelte': guardHost }, entry: 'Host.svelte', actions: [{ wait: 100 }], texts: ['Loading', ''], logs: 'Uncaught Offline' }],
        },
      },
    ],
  },
  {
    concept: 'svelte-attributes',
    lesson: {
      snippet: `<script>
  let active = $state(true);
  let tone = $state("plum");
</script>

<button class:active={active} style:color={tone}>
  {active ? "On" : "Off"}
</button>`,
      verify: { html: '<button class="active" style="color: plum;">On</button>' },
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: `The button is clicked three times. What is the value of its \`class\` attribute then? Write the class names separated by single spaces, in alphabetical order.\n\n\`\`\`svelte\n${classChip}\n\`\`\``,
        answerKey: { accept: ['chip hot liked'], match: 'text' },
        difficulty: 2,
        hints: ['`chip` is always there; `liked` is added once the count is above 0 and `hot` once it is above 2. Then put the three names in alphabetical order.'],
        verify: {
          checks: [
            {
              files: { 'App.svelte': classChip },
              actions: [{ click: 'button' }, { click: 'button' }, { click: 'button' }],
              html: '<button class="chip liked hot">Likes 3</button>',
            },
            // the rendered classes above, put in alphabetical order as the prompt asks
            { js: "console.log('chip liked hot'.split(' ').sort().join(' '));", output: 'chip hot liked' },
          ],
        },
      },
      {
        key: 'b',
        type: 'fill_blank',
        prompt: `The Pay button must be disabled while the cart is empty and become enabled once an item is added. Fill the blank with an expression.\n\n\`\`\`svelte\n${payBlank}\n\`\`\``,
        answerKey: { blanks: [['cart.length === 0', 'cart.length == 0', '!cart.length', 'cart.length < 1']] },
        difficulty: 2,
        hints: ['The attribute is present when the value is truthy and absent when it is falsy.'],
        verify: { html: '<button>Add</button><button disabled="">Pay</button>' },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: `The bar should be 40% wide now (2 of 5 steps) and grow when a step is completed, but it always renders at its default width. Click the line responsible.\n\n\`\`\`svelte\n${barBug}\n\`\`\``,
        answerKey: { lines: [9] },
        difficulty: 3,
        hints: ['Look at the exact value the `width` property receives: the number 40, or a CSS length?'],
        verify: {
          fix: { line: 9, text: "  <div class=\"bar\" style:width={percent + '%'}></div>" },
          intended: { html: '<button>Complete step</button><div class="track"><div class="bar" style="width: 40%;"></div></div>' },
        },
      },
      {
        key: 'd',
        type: 'mcq',
        prompt: `Which markup does this component render?\n\n\`\`\`svelte\n${linkAttrs}\n\`\`\``,
        choices: [
          '`<a href="/menu" title="undefined" data-count="0" data-note="">Menu</a>`',
          '`<a href="/menu" data-count="0" data-note="">Menu</a>`',
          '`<a href="/menu" data-note="">Menu</a>`',
          '`<a href="/menu">Menu</a>`',
        ],
        answerKey: { correct: 1 },
        difficulty: 4,
        hints: [],
        verify: { checks: [{ files: { 'App.svelte': linkAttrs }, html: '<a href="/menu" data-count="0" data-note="">Menu</a>' }] },
      },
      {
        key: 'e',
        type: 'multi_select',
        prompt: `\`off\` is \`false\`. Which values for \`ATTR\` leave an attribute on the button?\n\n\`\`\`svelte\n${attrFrame('ATTR')}\n\`\`\``,
        choices: attrChoices.map(([a]) => '`' + a + '`'),
        answerKey: { correct: [0, 4, 5] },
        difficulty: 4,
        hints: ['Only `undefined`, `null` and a false value of a real boolean attribute remove an attribute; everything else is written as text.'],
        verify: { checks: attrChoices.map(([a, html]) => ({ files: { 'App.svelte': attrFrame(a) }, html })) },
      },
      {
        key: 'f',
        type: 'fill_blank',
        prompt: `The stylesheet (not shown) spaces the children with \`margin-left: var(--gap)\`. Fill the blank so the custom property \`--gap\` is set from \`gap\`.\n\n\`\`\`svelte\n${gapBlank}\n\`\`\``,
        answerKey: { blanks: [['--gap']] },
        difficulty: 4,
        hints: ['A custom property is a name that starts with two dashes, written after `style:` like any other property.'],
        verify: { html: '<div class="row" style="--gap: 8px;"><b>1</b><b>2</b></div>' },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: `\`comment\` holds text a visitor typed. What does \`{@html comment}\` do with it?\n\n\`\`\`svelte\n${commentApp('{@html comment}')}\n\`\`\``,
        choices: [
          'Shows the tag as plain text, because `{@html}` escapes its input',
          'Builds an `<img>` element from the string, so its `onerror` code can run in the visitor\'s browser',
          'Removes the `onerror` attribute and builds a harmless `<img>`',
          'Fails to compile, because `{@html}` only accepts string literals',
        ],
        answerKey: { correct: 1 },
        difficulty: 4,
        hints: ['Compare the page with `{comment}` and with `{@html comment}`: which one builds elements?'],
        verify: {
          checks: [
            { files: { 'App.svelte': commentApp('{@html comment}') }, html: '<p><img src="x" onerror="alert(1)"></p>' },
            { files: { 'App.svelte': commentApp('{comment}') }, html: '<p>&lt;img src="x" onerror="alert(1)"&gt;</p>' },
          ],
        },
      },
    ],
  },
  {
    concept: 'svelte-context',
    lesson: {
      snippet: `<script>
  import { getContext } from "svelte";
  const theme = getContext("theme");
</script>

<div class="panel" data-theme={theme.name}>
  <h2>{theme.title}</h2>
</div>`,
      verify: {
        as: 'App.svelte',
        entry: 'Host.svelte',
        files: { 'Host.svelte': `<script>\n  import { setContext } from 'svelte';\n  import Panel from './App.svelte';\n  setContext('theme', { name: 'plum', title: 'Inbox' });\n</script>\n\n<Panel />` },
        html: '<div class="panel" data-theme="plum"><h2>Inbox</h2></div>',
      },
    },
    questions: [
      {
        key: 'a',
        type: 'fill_blank',
        prompt: `A parent calls \`setContext('cart', { items: ['Tea', 'Cake'] })\` while it initialises and then renders this Badge. Fill the blank so Badge shows how many items the parent provided.\n\n\`\`\`svelte\n${badgeChild}\n\`\`\``,
        answerKey: { blanks: [['getContext'], ['getContext']] },
        difficulty: 1,
        hints: [],
        verify: { as: 'Badge.svelte', entry: 'App.svelte', files: { 'App.svelte': badgeApp }, texts: ['2 items'] },
      },
      {
        key: 'b',
        type: 'short_answer',
        prompt: `Leaf shows the theme it reads from context. What do the three paragraphs show, in order? (Separate the words with spaces.)\n\n\`\`\`svelte\n${themeFiles}\n\`\`\``,
        answerKey: { accept: ['dark light dark'], match: 'text' },
        difficulty: 2,
        hints: ['A component only sees the context set by itself or its ancestors; a sibling\'s context does not leak.'],
        verify: { checks: [{ files: themeVerifyFiles, text: 'dark light dark' }] },
      },
      {
        key: 'c',
        type: 'mcq',
        prompt: `Two Tally components are rendered. The first Vote button is clicked once, the second twice. What do the two paragraphs show, in order?\n\n\`\`\`svelte\n// votes.svelte.js\n${tallyModule}\n\n<!-- Tally.svelte -->\n${tallyChild}\n\n<!-- App.svelte -->\n${tallyApp}\n\`\`\``,
        choices: [
          '`1 / 1` and `2 / 2`, because each component gets its own copy of the module state',
          '`3 / 3` and `3 / 3`, because `own` is shared along with `shared`',
          '`1 / 1` and `3 / 2`, because only the later component sees the shared count',
          '`3 / 1` and `3 / 2`, because `shared` is one object but `own` is per component',
        ],
        answerKey: { correct: 3 },
        difficulty: 3,
        hints: [],
        verify: {
          checks: [
            {
              files: { 'App.svelte': tallyApp, 'Tally.svelte': tallyChild, 'votes.svelte.js': tallyModule },
              actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(2)' }],
              texts: ['Vote 0 / 0 Vote 0 / 0', 'Vote 1 / 1 Vote 1 / 0', 'Vote 2 / 1 Vote 2 / 1', 'Vote 3 / 1 Vote 3 / 2'],
            },
          ],
        },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: `The parent keeps \`let cart = $state({ items: [] })\` and runs \`setContext(CART, cart)\`, with \`CART\` imported from keys.js (\`export const CART = Symbol('cart')\`). Rendering AddButton should show \`0 in cart\` and then \`1 in cart\` after a click, but it throws a TypeError while rendering. Click the line that makes the lookup fail.\n\n\`\`\`svelte\n${addButtonBug}\n\`\`\``,
        answerKey: { lines: [5] },
        difficulty: 4,
        hints: ['Two symbols with the same description are different values; what does line 5 look the context up with?'],
        verify: {
          as: 'AddButton.svelte',
          entry: 'App.svelte',
          files: { 'App.svelte': cartApp, 'keys.js': "export const CART = Symbol('cart');" },
          fix: { line: 5, text: '  const cart = getContext(CART);' },
          actions: [{ click: 'button' }],
          intended: { texts: ['Add Tea 0 in cart', 'Add Tea 1 in cart'] },
        },
      },
      {
        key: 'e',
        type: 'mcq',
        prompt: `Up is clicked twice. What does Meter show?\n\n\`\`\`svelte\n${levelFiles}\n\`\`\``,
        choices: [
          '`live 3, copy 3, start 3`, because every read of context follows `level`',
          '`live 1, copy 1, start 1`, because context never changes after it is set',
          '`live 3, copy 3, start 1`, because only the value kept in the script is stale',
          '`live 3, copy 1, start 1`, because only the getter reads the current `level`',
        ],
        answerKey: { correct: 3 },
        difficulty: 4,
        hints: ['Ask of each read whether it looks at `level` again, or at a value that was copied earlier.'],
        verify: {
          checks: [{ files: { 'App.svelte': levelApp, 'Meter.svelte': levelMeter }, actions: [{ click: 'button' }, { click: 'button' }], texts: ['Up live 1, copy 1, start 1', 'Up live 2, copy 1, start 1', 'Up live 3, copy 1, start 1'] }],
        },
      },
      {
        key: 'f',
        type: 'spot_error',
        prompt: `Two components import \`cart\` and \`clear\` from this \`cart.svelte.js\` file. The build fails because exported state may not be reassigned. Click the line that must change for the module to compile.\n\n\`\`\`js\n${cartModuleBug}\n\`\`\``,
        answerKey: { lines: [4] },
        difficulty: 4,
        hints: ['The error says exported state may not be reassigned; which line assigns a new value to `cart`?'],
        verify: {
          as: 'cart.svelte.js',
          entry: 'App.svelte',
          files: { 'App.svelte': cartModuleApp },
          fix: { line: 4, text: '  cart.items = [];' },
          actions: [{ click: '.a' }, { click: '.a' }, { click: '.c' }],
          intended: { texts: ['Add Clear 0', 'Add Clear 1', 'Add Clear 2', 'Add Clear 0'] },
        },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: `A project defines this pair once and imports it in many components. Which statements are true?\n\n\`\`\`js\n${themeCtx}\n\`\`\``,
        choices: [
          '`getTheme()` throws an error in a component that has no ancestor calling `setTheme`',
          '`getTheme()` returns `undefined` in that case, like `getContext` with an unknown key',
          'Two pairs from two `createContext()` calls never clash, because there is no key to mistype',
          '`setTheme(value)` makes `value` reactive, so children see later changes to a plain object',
          '`setTheme` can be called from a click handler, after the component has been created',
          '`getTheme()` returns the value given by the nearest ancestor that called `setTheme`',
        ],
        answerKey: { correct: [0, 2, 5] },
        difficulty: 4,
        hints: [],
        verify: { checks: pairChecks },
      },
      {
        key: 'h',
        type: 'mcq',
        prompt: `The first Add button is clicked once and the second twice. What do the two paragraphs show, in order?\n\n\`\`\`svelte\n// basket.svelte.js\n${basketModule}\n\n<!-- Panel.svelte -->\n${basketPanel}\n\n<!-- App.svelte -->\n${basketApp}\n\`\`\``,
        choices: [
          '`3 / 1 / 0` and `3 / 2 / 0`, because `shared` is one object, each `own` is new, and `count` is a copy',
          '`3 / 1 / 3` and `3 / 2 / 3`, because `count` follows `shared.count`',
          '`1 / 1 / 1` and `2 / 2 / 2`, because each Panel gets its own `shared`',
          '`3 / 3 / 0` and `3 / 3 / 0`, because `own` is shared along with `shared`',
        ],
        answerKey: { correct: 0 },
        difficulty: 5,
        hints: [],
        verify: {
          checks: [
            {
              files: { 'App.svelte': basketApp, 'Panel.svelte': basketPanel, 'basket.svelte.js': basketModule },
              actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(2)' }],
              texts: ['Add 0 / 0 / 0 Add 0 / 0 / 0', 'Add 1 / 1 / 0 Add 1 / 0 / 0', 'Add 2 / 1 / 0 Add 2 / 1 / 0', 'Add 3 / 1 / 0 Add 3 / 2 / 0'],
            },
          ],
        },
      },
    ],
  },
  {
    concept: 'svelte-lifecycle',
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: `The page is mounted and then Hide is pressed once. What is the last line written to the console? (Answer with the exact text.)\n\n\`\`\`svelte\n${mountOrder}\n\`\`\``,
        answerKey: { accept: ['child cleanup'], match: 'text' },
        difficulty: 1,
        hints: ['Hiding removes only one of the two components from the page.'],
        verify: {
          checks: [
            { files: mountOrderFiles, actions: [{ click: 'button' }], logs: 'child mounted\napp mounted\nchild cleanup' },
            {
              files: {
                'App.svelte': mountOrderFiles['App.svelte'].replace("  onMount(() => console.log('app mounted'));\n", ''),
                'Child.svelte': mountOrderFiles['Child.svelte'].replace("    console.log('child mounted');\n", ''),
              },
              actions: [{ click: 'button' }],
              logs: 'child cleanup',
            },
          ],
        },
      },
      {
        key: 'b',
        type: 'fill_blank',
        prompt: `After Add is pressed, the console should print 3, the number of \`<li>\` elements once the new item is in the page. Fill the blank.\n\n\`\`\`svelte\n${tickBlank}\n\`\`\``,
        answerKey: { blanks: [['tick'], ['tick']] },
        difficulty: 2,
        hints: ['`items.push` updates state at once, but the DOM is only patched later; what can you await to wait for that?'],
        verify: { actions: [{ click: 'button' }, { wait: 30 }], logs: '3' },
      },
      {
        key: 'c',
        type: 'multi_select',
        prompt: `A page is rendered on the server and the HTML string is sent to the browser. Which of these have already taken effect in that HTML string?`,
        choices: [
          'Code written directly in the component\'s `<script>` block',
          'A `$derived` value read in the markup',
          'Code inside an `onMount` callback',
          'Code inside a `$effect`',
          'The element reference stored by `bind:this`',
        ],
        answerKey: { correct: [0, 1] },
        difficulty: 3,
        hints: [],
        verify: {
          checks: ssrCases.map(([src, html]) => ({ ssr: true, files: { 'App.svelte': src }, html })),
        },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: `A Feed component should log \`subscribed\` when it appears and \`unsubscribed\` when it is removed from the page. After pressing Hide the console shows only \`subscribed\`. Click the line responsible.\n\n\`\`\`svelte\n${feedBug}\n\`\`\``,
        answerKey: { lines: [4] },
        difficulty: 4,
        hints: ['What does an `async` function return, and what does `onMount` expect to receive back to use as cleanup?'],
        verify: {
          as: 'Feed.svelte',
          entry: 'App.svelte',
          files: { 'App.svelte': feedApp },
          fix: { line: 4, text: '  onMount(() => {' },
          actions: [{ click: 'button' }],
          intended: { logs: 'subscribed\nunsubscribed' },
        },
      },
      {
        key: 'e',
        type: 'short_answer',
        prompt: `The page is mounted and then Hide B is pressed once. Each console line is a single word such as \`create-app\`. List every line in the order it is written, separated by spaces.\n\n\`\`\`svelte\n${siblingFiles}\n\`\`\``,
        answerKey: { accept: ['create-app create-a create-b mount-a mount-b mount-app destroy-b'], match: 'text' },
        difficulty: 4,
        hints: ['A script runs when its component is created, the parent first. `onMount` runs once the markup is in the page, so children come before their parent.'],
        verify: {
          checks: [
            {
              files: { 'App.svelte': siblingApp, 'A.svelte': siblingA, 'B.svelte': siblingB },
              actions: [{ click: 'button' }],
              logs: 'create-app\ncreate-a\ncreate-b\nmount-a\nmount-b\nmount-app\ndestroy-b',
            },
          ],
        },
      },
      {
        key: 'f',
        type: 'spot_error',
        prompt: `This component is rendered on a server first, and rendering fails with \`window is not defined\`. In a browser it would have worked. Click the line responsible.\n\n\`\`\`svelte\n${widthBug}\n\`\`\``,
        answerKey: { lines: [6] },
        difficulty: 4,
        hints: ['Which line runs on the server but needs a real page?'],
        verify: {
          ssr: true,
          fix: { line: 6, text: '  onMount(() => (width = window.innerWidth));' },
          intended: { html: '<p>Loading: 0</p>' },
        },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: `Which statements about lifecycle hooks and server rendering are true?`,
        choices: [
          '`onDestroy` runs when a component is rendered on a server',
          '`onMount` runs when a component is rendered on a server',
          '`typeof window === \'undefined\'` is true while a component renders on a server',
          'A component that uses `$state` can import `beforeUpdate`',
          '`$effect.pre` is the rune-mode replacement for `beforeUpdate`',
          'The code inside an `onMount` callback needs a `typeof window` guard',
        ],
        answerKey: { correct: [0, 2, 4] },
        difficulty: 4,
        hints: [],
        verify: {
          reasoning: 'Svelte docs (Lifecycle hooks): onDestroy is the only one of onMount, beforeUpdate, afterUpdate and onDestroy that runs in server-side components; beforeUpdate / afterUpdate are not available in runes components, use $effect.pre and $effect. The build runner has no real server for onDestroy, so choices 1 and 5 and the guard are run below and the onDestroy / $effect.pre halves are docs-verified.',
          checks: [
            { ssr: true, files: { 'App.svelte': ssrCases[2][0] }, html: '<p>server</p>' },
            { ssr: true, files: { 'App.svelte': guardApp }, html: '<p>on a server</p>' },
            { files: { 'App.svelte': '<script>\n  import { beforeUpdate } from \'svelte\';\n  let n = $state(0);\n  beforeUpdate(() => console.log(\'before\'));\n</script>\n\n<button onclick={() => n++}>{n}</button>' }, error: 'runes_mode_invalid_import' },
            { ssr: true, files: { 'App.svelte': '<script>\n  import { onMount } from \'svelte\';\n  let w = $state(0);\n  onMount(() => (w = window.innerWidth));\n</script>\n\n<p>{w}</p>' }, html: '<p>0</p>' },
          ],
        },
      },
      {
        key: 'h',
        type: 'mcq',
        prompt: `Add is clicked once. Which lines are written to the console, in order?\n\n\`\`\`svelte\n${rowTick}\n\`\`\``,
        choices: [
          '`sync 2`, `tick 3`, `timer 3`: the page updates before the timer fires',
          '`sync 3`, `tick 3`, `timer 3`: `push` updates the page at once',
          '`sync 2`, `timer 3`, `tick 3`: timers run before promise callbacks',
          '`sync 2`, `tick 2`, `timer 3`: `tick` returns before the page is patched',
        ],
        answerKey: { correct: 0 },
        difficulty: 5,
        hints: [],
        verify: {
          checks: [{ files: { 'App.svelte': rowTick }, actions: [{ click: 'button' }, { wait: 30 }], logs: 'sync 2\ntick 3\ntimer 3' }],
        },
      },
    ],
  },
  {
    concept: 'svelte-stores',
    lesson: {
      snippet: `<script>
  import { writable } from "svelte/store";
  const status = writable("idle");
  let label = $state("Worker");
  function start() { status.set("running"); }
</script>

<button onclick={start}>{label}: {$status}</button>`,
      verify: { actions: [{ click: 'button' }], texts: ['Worker: idle', 'Worker: running'] },
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: `The buttons are clicked in this order: Add, Double, Add. What number does the paragraph show at the end?\n\n\`\`\`svelte\n${countStore}\n\`\`\``,
        answerKey: { accept: ['8'], match: 'number' },
        difficulty: 1,
        hints: ['`$count += 2` is shorthand for setting the store to its current value plus 2.'],
        verify: {
          checks: [
            {
              files: { 'App.svelte': countStore },
              actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(1)' }],
              texts: ['Add Double 1', 'Add Double 3', 'Add Double 6', 'Add Double 8'],
            },
          ],
        },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: `Raise price is clicked, then More is clicked. What does the paragraph show?\n\n\`\`\`svelte\n${priceStore}\n\`\`\``,
        choices: [
          '`Total: 12`, because `total` only reacts to the rune state',
          '`Total: 20`, because `total` only reacts to the store',
          '`Total: 30`, because `total` reacts to both the store and `qty`',
          '`Total: 8`, because `total` is computed once at creation',
        ],
        answerKey: { correct: 2 },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            {
              files: { 'App.svelte': priceStore },
              actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }],
              texts: ['Raise price More Total: 8', 'Raise price More Total: 20', 'Raise price More Total: 30'],
            },
          ],
        },
      },
      {
        key: 'c',
        type: 'multi_select',
        prompt: `The template below reads \`$thing\`. Which replacements for \`EXPR\` give a component that renders \`5\` without throwing?\n\n\`\`\`svelte\n${storeApp('EXPR')}\n\`\`\``,
        choices: storeCases.map(([e]) => '`' + e + '`'),
        answerKey: { correct: [0, 1, 2] },
        difficulty: 3,
        hints: ['The `$` prefix works on any value that matches the store contract, not only on `writable`.'],
        verify: {
          checks: storeCases.map(([e, ok]) => ({ files: { 'App.svelte': storeApp(e) }, ...(ok ? { text: '5' } : { error: true }) })),
        },
      },
      {
        key: 'd',
        type: 'fill_blank',
        prompt: `Rune state \`n\` must be mirrored into the store \`total\`, and the paragraph must show the store's current value. Fill both blanks. The Add button is pressed once.\n\n\`\`\`svelte\n${mirrorBlank}\n\`\`\``,
        answerKey: { blanks: [['set'], ['$total']] },
        difficulty: 4,
        hints: [],
        verify: { actions: [{ click: 'button' }], texts: ['Add Stored: 0', 'Add Stored: 1'] },
      },
      {
        key: 'e',
        type: 'spot_error',
        prompt: `A component imports \`take\` and \`isLow\` from this \`stock.svelte.js\` module, and the build fails to compile the module. Click the line responsible.\n\n\`\`\`js\n${stockBug}\n\`\`\``,
        answerKey: { lines: [10] },
        difficulty: 4,
        hints: ['The `$` prefix is compiler syntax that only works in `.svelte` files; the other function already shows how to read a store here.'],
        verify: {
          as: 'stock.svelte.js',
          entry: 'App.svelte',
          files: { 'App.svelte': stockApp },
          fix: { line: 10, text: '  return get(stock) < 3;' },
          actions: [{ click: 'button' }],
          intended: { texts: ['Take', 'Take low'] },
        },
      },
      {
        key: 'f',
        type: 'multi_select',
        prompt: `Two Meter components are on the page. Drop is clicked, which removes the second Meter, and then Set is clicked. Which statements are true?\n\n\`\`\`svelte\n${levelFilesS}\n\`\`\``,
        choices: [
          'Svelte calls `subscribe` once for each Meter that reads `$level`',
          'Dropping the second Meter calls its unsubscribe function at once',
          'The returned function only runs if the component calls it itself',
          '`level.set(5)` makes Svelte call `subscribe` again for each Meter',
          'After `level.set(5)` the remaining Meter shows 5',
        ],
        answerKey: { correct: [0, 1, 4] },
        difficulty: 5,
        hints: [],
        verify: {
          checks: [
            {
              files: { 'App.svelte': levelAppS, 'Meter.svelte': levelMeterS, 'level.js': levelStore },
              actions: [{ click: '.d' }, { click: '.s' }],
              // the last `unsubscribe` is the remaining Meter, destroyed when the runner unmounts the page
              logs: 'subscribe\nsubscribe\nunsubscribe\ndropped\nset\nunsubscribe',
              texts: ['Drop Set 1 1', 'Drop Set 1', 'Drop Set 5'],
            },
          ],
        },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: `Click is pressed twice. What do the two paragraphs show?\n\n\`\`\`svelte\n${getApp}\n\`\`\``,
        choices: [
          '`auto 0` and `get 0`, because stores are only read when the page loads',
          '`auto 2` and `get 2`, because both read the current value',
          '`auto 0` and `get 2`, because `get` follows the store and `$clicks` does not',
          '`auto 2` and `get 0`, because `$clicks` follows the store and `get(clicks)` ran once',
        ],
        answerKey: { correct: 3 },
        difficulty: 5,
        hints: [],
        verify: {
          checks: [{ files: { 'App.svelte': getApp }, actions: [{ click: 'button' }, { click: 'button' }], texts: ['Click auto 0 get 0', 'Click auto 1 get 0', 'Click auto 2 get 0'] }],
        },
      },
      {
        key: 'h',
        type: 'multi_select',
        prompt: `The \`subscribe\` below comes from \`createSubscriber\`, and components read the live value by calling \`subscribe()\`. Which statements are true?\n\n\`\`\`js\n${subscriberDef}\n\`\`\``,
        choices: [
          'With two places in a template reading the value, \`start\` runs once',
          'Reading the value inside a click handler runs \`start\`',
          'The function \`start\` returns runs after the last reader is destroyed',
          'A \`$effect\` at the top of a \`.svelte.js\` module works as it does in a component',
          'Calling the function returned by \`$effect.root\` stops the effects created inside it',
          'Effects inside \`$effect.root\` stop by themselves once nothing uses the module',
        ],
        answerKey: { correct: [0, 2, 4] },
        difficulty: 5,
        hints: ['Ask who owns each effect and who is allowed to stop it: a component, the effect that created it, or a function you have to call.'],
        verify: {
          checks: [
            { files: { 'App.svelte': subTwo }, actions: [{ click: 'button' }], logs: 'start\nstop' },
            { files: { 'App.svelte': subHandler }, actions: [{ click: 'button' }], logs: '' },
            { module: "let count = $state(0);\ntry { $effect(() => console.log('count', count)); } catch (e) { console.log(e.message.includes('effect_orphan')); }", output: 'true' },
            { module: rootModule(true), output: 'count 0\ncount 1\nstopped\nend' },
            { module: rootModule(false), output: 'count 0\ncount 1\ncount 2\nend' },
          ],
        },
      },
    ],
  },
];
