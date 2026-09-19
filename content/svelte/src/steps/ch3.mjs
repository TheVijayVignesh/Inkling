// Svelte Chapter 3 · Template logic (scope B rework, 2026-10-14). Assumes JavaScript Chapters 0–4 and Svelte Chapters
// 0–2. Each lesson teaches everything its checks use; every guess and example is mounted in jsdom by build-stage1.mjs
// and what the text says is checked. Facts follow svelte.dev (Svelte 5 docs and tutorial).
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

const row = L('<script>', '  let { name } = $props();', '  let clicks = $state(0);', '</script>', '', '<button class="row" onclick={() => clicks++}>{name}: {clicks}</button>');

export const sources = {
  'svelte-control': [docs('if', '{#if ...}'), docs('each', '{#each ...}'), tut('keyed-each-blocks', 'Keyed each blocks')],
  'svelte-await': [docs('await', '{#await ...}'), tut('await-blocks', 'Await blocks')],
  'svelte-bindings': [docs('bind', 'bind:'), tut('numeric-inputs', 'Numeric inputs'), tut('group-inputs', 'Group inputs'), tut('bind-this', 'This (bind:this)')],
  'svelte-attributes': [docs('class', 'class'), docs('style', 'style:'), tut('classes', 'Classes'), docs('basic-markup', 'Basic markup: attributes')],
  'svelte-snippets': [docs('snippet', '{#snippet ...}'), docs('@render', '{@render ...}'), tut('snippets-and-render-tags', 'Snippets and render tags')],
  'svelte-composition': [tut('component-events', 'Component events'), docs('$props', '$props'), docs('$bindable', '$bindable')],
};

export default {
  'svelte-control': [
    guess('What does the list show after the button is clicked?', L('<script>', '  let items = $state(["a", "b"]);', '</script>', '', '<button onclick={() => items.unshift("z")}>Add</button>', '<ul>', '  {#each items as item (item)}', '    <li>{item}</li>', '  {/each}', '</ul>'), ['a b z', 'z a b', 'a b'], 1, { actions: clicks(1), text: 'Add zab' }, '`unshift` adds to the front, and the each block renders the array in order.'),
    explain(
      'if blocks',
      '`{#if condition} ... {/if}` shows its markup only while the condition is true; `{:else if other}` and `{:else}` add alternatives. When the condition turns false, the markup is removed from the page, and any component inside it is destroyed: its state is thrown away. When it turns true again, a brand-new instance is created and starts from scratch. In the example, the counter reaches 2, Toggle hides it and shows it again, and the new counter starts at 0; one more click shows 1.',
      L('<script>', "  import Counter from './Counter.svelte';", '  let show = $state(true);', '</script>', '', '<button class="toggle" onclick={() => (show = !show)}>Toggle</button>', '{#if show}', '  <Counter />', '{:else}', '  <p>Hidden</p>', '{/if}'),
      { files: { 'Counter.svelte': L('<script>', '  let n = $state(0);', '</script>', '', '<button class="count" onclick={() => n++}>Count {n}</button>') }, actions: ['.count', '.count', '.toggle', '.toggle', '.count'].map((click) => ({ click })), text: 'Toggle Count 1' },
    ),
    explain(
      'each blocks',
      '`{#each items as item} ... {/each}` repeats its markup once per item of an array, in order, with `item` set to that item. `{#each items as item, i}` also gives the position `i`. `{:else}` inside it shows markup when the array is empty. The block follows the array: adding, removing (`shift()` removes the first item) or reordering items updates the list. In the example, two clicks remove Tea and Cake, and Nothing left appears.',
      L('<script>', "  let items = $state(['Tea', 'Cake']);", '</script>', '', '<button onclick={() => items.shift()}>Next</button>', '<ul>', '  {#each items as item, i}', '    <li>{i + 1}. {item}</li>', '  {:else}', '    <li>Nothing left</li>', '  {/each}', '</ul>'),
      { actions: clicks(2), texts: ['Next 1. Tea2. Cake', 'Next 1. Cake', 'Next Nothing left'] },
    ),
    explain(
      'Keys keep things with their item',
      'Without a key, Svelte matches rows to items by position: if the first item is removed, the first row is reused for the new first item, and any state inside it (a component\'s counter, a typed text) stays at that position, now next to the wrong item. A key, `{#each rows as row (row.id)}`, ties each row to the item with that key, so removing or reordering items moves their rows along with them. In the example, Tea is clicked once and then dropped; keyed by id, Cake keeps its own 0.',
      L('<script>', "  import Row from './Row.svelte';", "  let rows = $state([{ id: 1, name: 'Tea' }, { id: 2, name: 'Cake' }]);", '</script>', '', '<button class="drop" onclick={() => rows.shift()}>Drop</button>', '{#each rows as row (row.id)}', '  <Row name={row.name} />', '{/each}'),
      { files: { 'Row.svelte': row }, actions: [{ click: '.row' }, { click: '.drop' }], texts: ['Drop Tea: 0Cake: 0', 'Drop Tea: 1Cake: 0', 'Drop Cake: 0'] },
    ),
    explain(
      'What counts as the same item',
      'With keys, a row survives as long as an item with its key is still in the array. Reordering (`reverse()`), filtering others out, or replacing an item with a new object that has the same key all keep the row and its state. Giving an item a new key means a new row: the old one is destroyed and a fresh instance starts at 0. In the example, Cake is clicked 3 times; after `reverse()` it still shows 3, but after its id changes it restarts at 0.',
      L('<script>', "  import Row from './Row.svelte';", "  let rows = $state([{ id: 1, name: 'Tea' }, { id: 2, name: 'Cake' }]);", '</script>', '', '<button class="rev" onclick={() => rows.reverse()}>Reverse</button>', "<button class=\"newid\" onclick={() => (rows[0] = { id: 9, name: 'Cake' })}>New id</button>", '{#each rows as row (row.id)}', '  <Row name={row.name} />', '{/each}'),
      { files: { 'Row.svelte': row }, actions: ['button:nth-of-type(4)', 'button:nth-of-type(4)', 'button:nth-of-type(4)', '.rev', '.newid'].map((click) => ({ click })), texts: ['Reverse New id Tea: 0Cake: 0', 'Reverse New id Tea: 0Cake: 1', 'Reverse New id Tea: 0Cake: 2', 'Reverse New id Tea: 0Cake: 3', 'Reverse New id Cake: 3Tea: 0', 'Reverse New id Cake: 0Tea: 0'] },
    ),
    watch('Press "Render the snippet": the preview shows the heading, because `ready` is true, and one list row per task: Read.'),
    gotcha,
    recap(
      '`{#if}` removes its markup when false; components inside restart from scratch.',
      '`{#each items as item, i}` repeats markup; `{:else}` shows when the array is empty.',
      'Key each blocks with a stable id: rows (and their state) follow their item.',
      'A new key means a new row; reordering or replacing with the same key keeps it.',
    ),
  ],
  'svelte-await': [
    guess('What does the page show once the promise has settled?', L('<script>', '  const p = Promise.reject(new Error("offline"));', '</script>', '', '{#await p}', '  <p>Loading</p>', '{:then v}', '  <p>{v}</p>', '{:catch e}', '  <p>Failed: {e.message}</p>', '{/await}'), ['Loading', 'Failed: offline', 'Nothing'], 1, { actions: [{ wait: 20 }], text: 'Failed: offline' }, 'A rejected promise renders the `{:catch}` branch with the rejection reason.'),
    explain(
      'Three states of a promise',
      '`{#await promise}` shows its first branch while the promise is pending. When it fulfills, `{:then value}` replaces it, with `value` set to the result. When it rejects, `{:catch error}` replaces it, with the error, so a failure is shown instead of a blank page. Either later branch may be left out. In the example, the promise rejects after 20 ms: Loading shows first, then Failed: Offline.',
      L('<script>', "  const report = new Promise((_, reject) => setTimeout(() => reject(new Error('Offline')), 20));", '</script>', '', '{#await report}', '  <p>Loading</p>', '{:then rows}', '  <p>{rows.length} rows</p>', '{:catch err}', '  <p>Failed: {err.message}</p>', '{/await}'),
      { actions: [{ wait: 60 }], texts: ['Loading', 'Failed: Offline'] },
    ),
    explain(
      'Values that aren\'t pending',
      'If the value given to `{#await}` isn\'t a promise, such as the number 42, Svelte treats it as already fulfilled and shows the `{:then}` branch straight away. A promise that never settles, `new Promise(() => {})`, shows the pending branch for ever. A function is not a promise either: `let price = loadPrice` (no parentheses) passes the function itself, which is shown as a value, the function\'s source text. Call it, `loadPrice()`, to get the promise. In the example, both blocks show Got.',
      L('<script>', '  async function load() { return 12; }', '</script>', '', '{#await 42}<p>Pending</p>{:then v}<p>Got {v}</p>{/await}', '{#await load()}<p>Pending</p>{:then v}<p>Got {v}</p>{/await}'),
      { actions: [{ wait: 20 }], text: 'Got 42 Got 12' },
    ),
    explain(
      'Late failures still reach catch',
      'A settled promise never changes state. `Promise.resolve()` is already fulfilled, but `.then(() => { throw ... })` returns a new promise: pending until the handler runs, then rejected because the handler threw. That new promise is what the block awaits, so it ends in `{:catch}`. `Promise.reject(...)` is rejected from the start. Either way the catch branch shows the error\'s message, and nothing is left unhandled. In the example, the page ends with Failed late.',
      L('<script>', "  const source = Promise.resolve().then(() => { throw new Error('late'); });", '</script>', '', '{#await source}<p>Pending</p>{:then v}<p>Got {v}</p>{:catch e}<p>Failed {e.message}</p>{/await}'),
      { actions: [{ wait: 20 }], text: 'Failed late' },
    ),
    explain(
      'A new promise replaces the old one',
      'The expression in `{#await}` is reactive: `{#await load(id)}` calls `load` again whenever `id` changes, and the block switches to the new promise, showing its pending branch until it settles. The old promise is ignored from then on, even if it settles later. In the example, Switch is pressed straight away: report 1 would take 60 ms, report 2 takes 10 ms, and 100 ms later the page shows Report 2.',
      L('<script>', '  let id = $state(1);', '  function load(id) {', '    const delay = id === 1 ? 60 : 10;', "    return new Promise((resolve) => setTimeout(() => resolve('Report ' + id), delay));", '  }', '</script>', '', '<button onclick={() => (id = 2)}>Switch</button>', '{#await load(id)}<p>Loading</p>{:then text}<p>{text}</p>{/await}'),
      { actions: [{ click: 'button' }, { wait: 100 }], texts: ['Switch Loading', 'Switch Loading', 'Switch Report 2'] },
    ),
    watch('Press "Render the snippet": the preview shows ready. The promise was already fulfilled, so the Loading branch is gone before you can see it.'),
    gotcha,
    recap(
      '`{#await p}` pending, `{:then value}` fulfilled, `{:catch error}` rejected.',
      'A non-promise value counts as fulfilled at once; pass `fn()`, not `fn`.',
      'A promise that rejects later still reaches `{:catch}`.',
      'When the expression changes, the newest promise wins.',
    ),
  ],
  'svelte-bindings': [
    guess('The user types "hi" into the box. What does the paragraph show?', L('<script>', '  let text = $state("");', '</script>', '', '<input bind:value={text} />', '<p>{text.toUpperCase()}</p>'), ['hi', 'HI', 'Nothing'], 1, { actions: [{ input: 'input', value: 'hi' }], text: 'HI' }, '`bind:value` writes what the user types into `text`, and the paragraph reads it.'),
    explain(
      'Numbers from inputs',
      'A text box always holds text, so `bind:value` on an ordinary input gives a string: typing 3 gives \'3\', and `qty + 1` would join text to make 31. On an `<input type="number">` (or `type="range"`), Svelte converts for you: `bind:value` stores a number, so `qty + 1` is arithmetic. In the example, typing 3 into the number field shows Next: 4, while the text field shows 31.',
      L('<script>', '  let qty = $state(0);', "  let raw = $state('');", '</script>', '', '<input type="number" bind:value={qty} />', '<input class="text" bind:value={raw} />', '<p>Next: {qty + 1} {raw + 1}</p>'),
      { actions: [{ input: 'input[type=number]', value: '3' }, { input: '.text', value: '3' }], text: 'Next: 4 31' },
    ),
    explain(
      'Checkbox groups',
      'A single checkbox binds its ticked state with `bind:checked`, a boolean. For several checkboxes that fill one list, give each a `value` and bind them all to the same array with `bind:group={days}`: ticking a box adds its value to the array, unticking removes it. Radio buttons use `bind:group` with a single value instead. Svelte keeps the array in the order the boxes appear on the page, not the order they were ticked: in the example, ticking Tue and then Mon gives Mon, Tue.',
      L('<script>', '  let days = $state([]);', '</script>', '', '<input type="checkbox" class="mon" value="Mon" bind:group={days} />', '<input type="checkbox" class="tue" value="Tue" bind:group={days} />', "<p>Chosen: {days.join(', ')}</p>"),
      { actions: [{ check: '.tue', checked: true }, { check: '.mon', checked: true }], text: 'Chosen: Mon, Tue' },
    ),
    explain(
      'bind:this: the element itself',
      '`bind:this={panel}` stores the actual page element in `panel`, for code that needs it, such as `panel.focus()` or reading its size. It is set only once the element exists on the page, so it is undefined while the script first runs, and an effect that reads it re-runs when it is set. If the element is removed, for example by an `{#if}` turning false, the variable is cleared again. In the example, toggling twice logs no panel, SECTION, no panel.',
      L('<script>', '  let panel = $state();', '  let open = $state(false);', "  $effect(() => console.log(panel ? panel.tagName : 'no panel'));", '</script>', '', '<button onclick={() => (open = !open)}>Toggle</button>', '{#if open}<section bind:this={panel}>Details</section>{/if}'),
      { actions: clicks(2), logs: 'no panel\nSECTION\nno panel' },
    ),
    explain(
      'Binding through a component',
      'A component can forward a binding to its own input: the child declares the prop as `$bindable` and binds its input to it, and the parent binds to the component. Then typing flows from the input to the child\'s prop and on to the parent\'s state. Both links are needed. If the child declares a plain prop, `let { value } = $props()`, the parent\'s `bind:value` can\'t pass changes back, so the parent\'s value never changes. In the example, typing Bo changes the greeting.',
      L('<script>', "  import Field from './Field.svelte';", "  let name = $state('Ada');", '</script>', '', '<Field label="Name" bind:value={name} />', '<p>Hello {name}</p>'),
      { files: { 'Field.svelte': L('<script>', '  let { label, value = $bindable() } = $props();', '</script>', '', '<label>{label} <input bind:value={value} /></label>') }, actions: [{ input: 'input', value: 'Bo' }], text: 'Name Hello Bo' },
    ),
    watch('Press "Render the snippet", type a name in the preview and click Focus: the paragraph follows the box, and Focus calls `focus()` on the element that `bind:this` stored.'),
    gotcha,
    recap(
      '`bind:value` on a number or range input stores a number; on a text input, a string.',
      '`bind:group` collects ticked checkbox values into an array.',
      '`bind:this` holds the element once it exists and is cleared when it is removed.',
      'Forwarding a binding needs `$bindable` in the child.',
    ),
  ],
  'svelte-attributes': [
    guess('Which classes does the button have after one click?', L('<script>', '  let on = $state(false);', '</script>', '', '<button class="btn" class:on onclick={() => (on = !on)}>Go</button>'), ['btn', 'btn on', 'on'], 1, { actions: clicks(1), html: '<button class="btn on">Go</button>' }, '`class:on` adds the class `on` whenever the variable `on` is true, next to the static `btn`.'),
    explain(
      'class: directives',
      '`class:active={condition}` adds the class `active` to the element while the condition is true and removes it when it turns false. It sits next to an ordinary `class="..."`, and several can be combined, each with its own condition; the static classes come first, and later classes are added in the order their conditions turn true, so don\'t rely on the order of class names. When the class has the same name as a variable, `class:active` alone is short for `class:active={active}`. In the example, after four clicks both conditions are true, so the button has the classes btn, active and danger (`active` turned true first).',
      L('<script>', '  let clicks = $state(0);', '</script>', '', '<button class="btn" class:active={clicks > 1} class:danger={clicks > 3} onclick={() => clicks++}>', '  Clicked {clicks}', '</button>'),
      { actions: clicks(4), html: '<button class="btn active danger">Clicked 4</button>' },
    ),
    explain(
      'style: directives need units',
      '`style:width={value}` sets one CSS property on the element from an expression, and updates it when the expression changes. The value must be valid CSS, which for sizes means a number with a unit: `40%` or `120px`. A bare number such as 40 is not valid for `width`, so the browser ignores it and the element keeps its default size. Add the unit in the attribute: `style:width="{percent}%"`. In the example, the bar is set to 40%.',
      L('<script>', '  let done = $state(2);', '  let total = $state(5);', '  let percent = $derived((done / total) * 100);', '</script>', '', '<div class="bar" style:width="{percent}%"></div>', '<p style:color="teal">{percent}%</p>'),
      { html: '<div class="bar" style="width: 40%;"></div><p style="color: teal;">40%</p>' },
    ),
    explain(
      'Attributes from values',
      'An attribute written with braces takes the expression\'s value. If the value is `undefined` or `null`, Svelte leaves the attribute out altogether. Other values, including 0 and the empty string, are written as text: `data-count="0"`, `data-note=""`. Boolean attributes such as `disabled` are present when the value is true and removed when it is false, so `disabled={cart.length === 0}` disables a button only while the cart is empty. The example renders the link and the disabled button shown.',
      L('<script>', '  let title = undefined;', '  let count = 0;', "  let note = '';", '  let cart = $state([]);', '</script>', '', '<a href="/menu" {title} data-count={count} data-note={note}>Menu</a>', '<button disabled={cart.length === 0}>Pay</button>'),
      { html: '<a href="/menu" data-count="0" data-note="">Menu</a><button disabled="">Pay</button>' },
    ),
    watch('Press "Render the snippet": the button has the `active` class, because `active` is true, and its text is plum, from `style:color`.'),
    gotcha,
    recap(
      '`class:name={cond}` toggles a class; `class:name` uses the variable of that name.',
      '`style:prop={value}` sets one CSS property; sizes need units.',
      'undefined and null leave an attribute out; 0 and \'\' are written; booleans toggle `disabled`.',
    ),
  ],
  'svelte-snippets': [
    guess('What does the page show?', L('{#snippet badge(text)}', '  <b>[{text}]</b>', '{/snippet}', '', '{@render badge("new")}', '{@render badge("hot")}'), ['[text][text]', '[new][hot]', 'Nothing: snippets need a component'], 1, { text: '[new] [hot]' }, 'A snippet is reusable markup with parameters; each `{@render}` draws it with its own argument.'),
    explain(
      'Snippets: reusable markup',
      '`{#snippet name(params)} ... {/snippet}` defines a piece of markup with parameters, like a function that returns markup. It shows nothing by itself. `{@render name(args)}` draws it wherever you write it, with those arguments; you can render one snippet many times, for example once per item in an each block. Parameters work like function parameters: if you leave an argument out, that parameter is `undefined`, and reading a property of it, such as `amount.toFixed(2)`, throws an error.',
      L('{#snippet full(item)}', '  <li>{item.name}: {item.qty}</li>', '{/snippet}', '{#snippet short(item)}', '  <li>{item.name}</li>', '{/snippet}', '', '<ul>', "  {#each [{ name: 'Tea', qty: 2 }] as item}", '    {@render full(item)}', '    {@render short(item)}', '  {/each}', '</ul>'),
      { text: 'Tea: 2 Tea' },
    ),
    explain(
      'Snippets as props',
      'A snippet is a value, so it can be passed to a component like any prop: `<Meter {price} />`. The component renders it with `{@render price(hours)}`. A snippet sees the variables of the place where it was written, not of the component that renders it: `{h * rate}` uses the parent\'s `rate`, even though Meter has a `rate` of its own, and it updates when the parent\'s state changes. In the example, after Raise the cost is 2 × 30 = 60.',
      L('<script>', "  import Meter from './Meter.svelte';", '  let rate = $state(20);', '</script>', '', '{#snippet price(h)}{h * rate}{/snippet}', '', '<button onclick={() => (rate = 30)}>Raise</button>', '<Meter hours={2} {price} />'),
      { files: { 'Meter.svelte': L('<script>', '  let { hours, price } = $props();', '  let rate = 5;', '</script>', '', '<p>Cost: {@render price(hours)}</p>') }, actions: clicks(1), texts: ['Raise Cost: 40', 'Raise Cost: 60'] },
    ),
    explain(
      'Content between the tags: children',
      'Markup written between a component\'s opening and closing tags is passed to it as a snippet too. A `{#snippet header()}` declared directly inside the tags becomes a prop named `header`. Everything else inside becomes a snippet prop named `children`. The component renders them where it likes: `{@render children?.()}` uses `?.` so nothing happens, rather than an error, when no content was passed. In the example, the panel shows Inbox in its heading and 3 new below.',
      L('<script>', "  import Panel from './Panel.svelte';", '</script>', '', '<Panel>', '  {#snippet header()}Inbox{/snippet}', '  <p>3 new</p>', '</Panel>'),
      { files: { 'Panel.svelte': L('<script>', '  let { header, children } = $props();', '</script>', '', '<section>', '  <h2>{@render header()}</h2>', '  {@render children?.()}', '</section>') }, text: 'Inbox 3 new' },
    ),
    watch('Press "Render the snippet". The lesson\'s component expects `title` and `children` from a parent; this example declares a `children` snippet itself and renders it under the heading, so you see Title and Body text.', L('{#snippet children()}', '  <p>Body text</p>', '{/snippet}', '', '<section>', '  <h2>Title</h2>', '  {@render children()}', '</section>')),
    gotcha,
    recap(
      '`{#snippet name(p)}` defines markup; `{@render name(x)}` draws it.',
      'Snippets can be passed as props and use the variables where they were written.',
      'Content between a component\'s tags arrives as `children` (and named snippets as props).',
      'Render optional snippets with `?.()`.',
    ),
  ],
  'svelte-composition': [
    guess('The parent passes `onremove` down; the child calls it with its id when clicked. How many names are left after clicking the first button?', L('<script>', "  import Row from './Row.svelte';", '  let names = $state(["Ada", "Bo", "Cy"]);', '</script>', '', '{#each names as n (n)}', '  <Row name={n} onremove={() => (names = names.filter((x) => x !== n))} />', '{/each}', '<p>{names.length} left</p>'), ['3', '2', '0'], 1, { actions: clicks(1), text: 'BoCy 2 left' }, 'The child only reports the click; the parent owns `names` and removes the item.', { 'Row.svelte': L('<script>', '  let { name, onremove } = $props();', '</script>', '', '<button onclick={onremove}>{name}</button>') }),
    explain(
      'The owner changes the data',
      'Each piece of state should have one owner: the component that declares it. Children receive it as props and ask for changes through callbacks; the owner decides what the change means. When the parent removes with `tags.filter((t) => t !== tag)`, it removes every item equal to `tag`, not just the one clicked. In the example, clicking the first x removes both draft tags, and only urgent is left. To remove one specific item when values repeat, give items ids and filter by id.',
      L('<script>', "  import Tag from './Tag.svelte';", "  let tags = $state(['draft', 'urgent', 'draft']);", '</script>', '', '{#each tags as tag}', '  <Tag name={tag} onremove={() => (tags = tags.filter((t) => t !== tag))} />', '{/each}'),
      { files: { 'Tag.svelte': L('<script>', '  let { name, onremove } = $props();', '</script>', '', '<span>{name}</span>', '<button onclick={onremove}>x</button>') }, actions: clicks(1), text: 'urgent x' },
    ),
    explain(
      'Value down, callback up',
      'A reusable control usually takes the current value as a prop and a callback to report the user\'s choice, such as `value` and `onrate`. It names both in `$props()` and calls the callback with the new value. The parent stores it, and the new value flows back down. The parent can adjust what it receives, for example clamping with `Math.min(n, 4)`. In the example, the fourth star is clicked, so the parent stores 4 and stars 1 to 4 turn on.',
      L('<script>', "  import Rating from './Rating.svelte';", '  let score = $state(1);', '</script>', '', '<Rating value={score} onrate={(n) => (score = Math.min(n, 4))} />', '<p>Score: {score}</p>'),
      { files: { 'Rating.svelte': L('<script>', '  let { value, onrate } = $props();', '</script>', '', '{#each [1, 2, 3, 4, 5] as star}', "  <button onclick={() => onrate(star)}>{star <= value ? 'on' : 'off'}</button>", '{/each}') }, actions: [{ click: 'button:nth-of-type(5)' }], texts: ['onoffoffoffoff Score: 1', 'ononononoff Score: 4'] },
    ),
    explain(
      'Callbacks or bind',
      'There are two ways for a child to change parent data. A callback (`onchange`) keeps the parent in charge and lets it adjust or refuse the value; derived values in the parent, such as `total = guests * 40`, follow automatically. `bind:` is shorter, but only works when the child declares the prop `$bindable`; with a plain `let { count } = $props()`, the child\'s changes stay in the child. In the example, three clicks ask for 3, 4 and 5 guests; the parent caps at 4, so Total: 160.',
      L('<script>', "  import Stepper from './Stepper.svelte';", '  let guests = $state(2);', '  let total = $derived(guests * 40);', '</script>', '', '<Stepper value={guests} onchange={(n) => (guests = Math.min(n, 4))} />', '<p>Total: {total}</p>'),
      { files: { 'Stepper.svelte': L('<script>', '  let { value, onchange } = $props();', '</script>', '', '<span>{value}</span>', '<button onclick={() => onchange(value + 1)}>+</button>') }, actions: clicks(3), text: '4 + Total: 160' },
    ),
    watch('Press "Render the snippet" and click a name to remove it: the button reports the click, and the list, owned by this component, updates.', L('<script>', '  let records = $state([{ id: 1, label: "Ada" }, { id: 2, label: "Bo" }]);', '  const remove = (id) => (records = records.filter((r) => r.id !== id));', '</script>', '', '{#each records as r (r.id)}', '  <button onclick={() => remove(r.id)}>{r.label}</button>', '{/each}')),
    gotcha,
    recap(
      'The component that owns state changes it; children report through callbacks.',
      'Filtering by value removes every equal item; filter by id to remove one.',
      'Value down, callback up; the parent may adjust what it receives.',
      '`bind:` needs `$bindable` in the child.',
    ),
  ],
};
