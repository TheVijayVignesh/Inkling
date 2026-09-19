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
  let rows = $state([{ id: 1, name: 'Tea' }, { id: 2, name: 'Cake' }]);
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

// ---------- svelte-attributes ----------
const classBtn = `<script>
  let clicks = $state(0);
</script>

<button class="btn" class:active={clicks > 1} class:danger={clicks > 3} onclick={() => clicks++}>
  Clicked {clicks}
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

// ---------- svelte-context ----------
const badgeChild = `<script>
  import { getContext } from 'svelte';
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
  import { tick } from 'svelte';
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

// ---------- svelte-stores ----------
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
<p>Stored: {___total}</p>`;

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
        prompt: `Row.svelte shows a button \`<name>: <clicks>\` whose own \`clicks\` state grows when pressed. The user presses Tea's button once, then presses Drop first. Fill the blank so the remaining row correctly shows \`Cake: 0\`.\n\n\`\`\`svelte\n${keyedBlank}\n\`\`\``,
        answerKey: { blanks: [['row.id', 'row.name']] },
        difficulty: 2,
        hints: ['Each rendered Row has its own `clicks`; the key tells Svelte which existing instance belongs to which item after the list changes.'],
        verify: {
          files: { 'Row.svelte': rowChild },
          actions: [{ click: 'button:nth-of-type(2)' }, { click: '.drop' }],
          texts: ['Drop first Tea: 0Cake: 0', 'Drop first Tea: 1Cake: 0', 'Drop first Cake: 0'],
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
        prompt: `The button is clicked four times. What is the value of its \`class\` attribute then? Write the class names in alphabetical order, separated by single spaces.\n\n\`\`\`svelte\n${classBtn}\n\`\`\``,
        answerKey: { accept: ['active btn danger'], match: 'text' },
        difficulty: 1,
        hints: ['Evaluate both directive conditions against the final value of `clicks`; the plain `class="btn"` is always kept.'],
        verify: {
          checks: [
            {
              files: { 'App.svelte': classBtn },
              actions: [{ click: 'button' }, { click: 'button' }, { click: 'button' }, { click: 'button' }],
              html: '<button class="btn active danger">Clicked 4</button>',
            },
            { js: "console.log(['btn', 'active', 'danger'].sort().join(' '));", output: 'active btn danger' },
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
        answerKey: { blanks: [['getContext']] },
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
        prompt: `Two Tally components are rendered. The first Vote button is clicked once, the second twice. What do the two paragraphs show, in order?\n\n\`\`\`svelte\n<!-- votes.svelte.js -->\n${tallyModule}\n\n<!-- Tally.svelte -->\n${tallyChild}\n\n<!-- App.svelte -->\n${tallyApp}\n\`\`\``,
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
        prompt: `The parent runs \`setContext(CART, cart)\` with \`CART\` imported from keys.js (\`export const CART = Symbol('cart')\`). Rendering AddButton should show \`0 in cart\` and then \`1 in cart\` after a click, but it throws a TypeError while rendering. Click the line responsible.\n\n\`\`\`svelte\n${addButtonBug}\n\`\`\``,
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
        answerKey: { blanks: [['tick']] },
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
        answerKey: { blanks: [['set'], ['$']] },
        difficulty: 4,
        hints: [],
        verify: { actions: [{ click: 'button' }], texts: ['Add Stored: 0', 'Add Stored: 1'] },
      },
    ],
  },
];
