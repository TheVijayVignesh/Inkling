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
  'svelte-control': [docs('each', '{#each ...}'), tut('keyed-each-blocks', 'Keyed each blocks'), docs('key', '{#key ...}'), docs('@const', '{@const ...}')],
  'svelte-await': [docs('await', '{#await ...}'), tut('await-blocks', 'Await blocks')],
  'svelte-bindings': [docs('bind', 'bind:'), tut('numeric-inputs', 'Numeric inputs'), tut('group-inputs', 'Group inputs'), tut('bind-this', 'This (bind:this)')],
  'svelte-attributes': [docs('class', 'class'), docs('style', 'style:'), docs('basic-markup', 'Basic markup: attributes'), docs('@html', '{@html ...}')],
  'svelte-snippets': [docs('snippet', '{#snippet ...}'), docs('@render', '{@render ...}'), tut('snippets-and-render-tags', 'Snippets and render tags'), docs('svelte-boundary', '<svelte:boundary>')],
  'svelte-composition': [tut('component-events', 'Component events'), docs('$props', '$props'), docs('$bindable', '$bindable')],
};

export default {
  'svelte-control': [
    guess('What does the list show after the button is clicked?', L('<script>', '  let items = $state(["a", "b"]);', '</script>', '', '<button onclick={() => items.unshift("z")}>Add</button>', '<ul>', '  {#each items as item (item)}', '    <li>{item}</li>', '  {/each}', '</ul>'), ['a b z', 'z a b', 'a b'], 1, { actions: clicks(1), text: 'Add zab' }, '`unshift` adds to the front, and the each block renders the array in order.'),
    explain(
      'if blocks',
      '`{#if condition} ... {/if}` shows its markup only while the condition is true; `{:else if other}` and `{:else}` add alternatives. When the condition turns false, the markup is removed and any component inside it is destroyed, so its state is thrown away; turning true again creates a brand-new instance that starts from scratch. State declared in the script, outside the block, is not destroyed. In the example, Counter is a button that counts its own clicks. After 2 clicks and typing Ann into the box, hiding and showing the block resets Counter to 0, but `note` still holds Ann.',
      L('<script>', "  import Counter from './Counter.svelte';", '  let show = $state(true);', "  let note = $state('');", '</script>', '', '<button class="toggle" onclick={() => (show = !show)}>Toggle</button>', '{#if show}', '  <Counter />', '  <input bind:value={note} />', '{/if}', '<p>Note: {note}</p>'),
      { files: { 'Counter.svelte': L('<script>', '  let n = $state(0);', '</script>', '', '<button class="count" onclick={() => n++}>Count {n}</button>') }, actions: [{ click: '.count' }, { click: '.count' }, { input: 'input', value: 'Ann' }, { click: '.toggle' }, { click: '.toggle' }], texts: ['Toggle Count 0 Note:', 'Toggle Count 1 Note:', 'Toggle Count 2 Note:', 'Toggle Count 2 Note: Ann', 'Toggle Note: Ann', 'Toggle Count 0 Note: Ann'] },
    ),
    explain(
      'each blocks',
      '`{#each items as item} ... {/each}` repeats its markup once per item of an array, in order, with `item` set to that item. `{#each items as item, i}` also gives the position `i`, and a pattern such as `{ name, qty }` takes an item apart. `{:else}` shows markup when the list is empty or `null`. Anything array-like or iterable works too, such as a `Set`. The block follows the array: adding, removing (`shift()` removes the first item) or reordering items updates the list. In the example, two clicks remove Tea and Cake, and Nothing left appears.',
      L('<script>', "  let items = $state(['Tea', 'Cake']);", '</script>', '', '<button onclick={() => items.shift()}>Next</button>', '<ul>', '  {#each items as item, i}', '    <li>{i + 1}. {item}</li>', '  {:else}', '    <li>Nothing left</li>', '  {/each}', '</ul>'),
      { actions: clicks(2), texts: ['Next 1. Tea2. Cake', 'Next 1. Cake', 'Next Nothing left'] },
    ),
    explain(
      'Keys keep things with their item',
      'Without a key, Svelte matches rows to items by position: if the first item is removed, the first row is reused for the new first item, and any state inside it (a component\'s counter, a typed text) stays at that position, now next to the wrong item. A key, `{#each rows as row (row.id)}`, ties each row to the item with that key, so removing or reordering items moves their rows along with them. In the example, Row is a button that shows `name: clicks` and counts its own clicks. Tea is clicked once and then dropped; keyed by id, Cake keeps its own 0 (without the key it would show 1).',
      L('<script>', "  import Row from './Row.svelte';", "  let rows = $state([{ id: 1, name: 'Tea' }, { id: 2, name: 'Cake' }]);", '</script>', '', '<button class="drop" onclick={() => rows.shift()}>Drop</button>', '{#each rows as row (row.id)}', '  <Row name={row.name} />', '{/each}'),
      { files: { 'Row.svelte': row }, actions: [{ click: '.row' }, { click: '.drop' }], texts: ['Drop Tea: 0Cake: 0', 'Drop Tea: 1Cake: 0', 'Drop Cake: 0'] },
    ),
    explain(
      'What counts as the same item',
      'With keys, a row survives as long as an item with its key is still in the array. Reordering (`reverse()`), filtering others out, or replacing an item with a new object that has the same key all keep the row and its state. Giving an item a new key means a new row: the old one is destroyed and a fresh instance starts at 0. In the example, Row is the same counting button; Cake is clicked 3 times, and after `reverse()` it still shows 3, but after its id changes it restarts at 0.',
      L('<script>', "  import Row from './Row.svelte';", "  let rows = $state([{ id: 1, name: 'Tea' }, { id: 2, name: 'Cake' }]);", '</script>', '', '<button class="rev" onclick={() => rows.reverse()}>Reverse</button>', "<button class=\"newid\" onclick={() => (rows[0] = { id: 9, name: 'Cake' })}>New id</button>", '{#each rows as row (row.id)}', '  <Row name={row.name} />', '{/each}'),
      { files: { 'Row.svelte': row }, actions: ['button:nth-of-type(4)', 'button:nth-of-type(4)', 'button:nth-of-type(4)', '.rev', '.newid'].map((click) => ({ click })), texts: ['Reverse New id Tea: 0Cake: 0', 'Reverse New id Tea: 0Cake: 1', 'Reverse New id Tea: 0Cake: 2', 'Reverse New id Tea: 0Cake: 3', 'Reverse New id Cake: 3Tea: 0', 'Reverse New id Cake: 0Tea: 0'] },
    ),
    explain(
      'Keys must be unique',
      'A key must differ for every item. Two items with the same key make Svelte throw the error `each_key_duplicate`, so a value that can repeat, such as a name or a tag, is a bad key: it works until the second Tea arrives. Use an id from the data. The position, `{#each rows as row, i (i)}`, never repeats, but it does not follow the item either, so it behaves like no key and state stays at the position. In the example, Tea is clicked once and dropped, and Cake shows 1: the counter stayed in the first row.',
      L('<script>', "  import Row from './Row.svelte';", "  let rows = $state([{ id: 1, name: 'Tea' }, { id: 2, name: 'Cake' }]);", '</script>', '', '<button class="drop" onclick={() => rows.shift()}>Drop</button>', '{#each rows as row, i (i)}', '  <Row name={row.name} />', '{/each}'),
      { files: { 'Row.svelte': row }, actions: [{ click: '.row' }, { click: '.drop' }], texts: ['Drop Tea: 0Cake: 0', 'Drop Tea: 1Cake: 0', 'Drop Cake: 1'] },
    ),
    explain(
      '@const and key blocks',
      '`{@const total = item.price * item.qty}` names a value inside a block, so a long expression is written once. It must sit directly inside a block such as `{#if}`, `{:else}`, `{#each}` or `{#key}`, or inside a component\'s tags, not inside an element such as `<li>`. Newer Svelte also accepts `{const total = ...}`, but `{@const}` is what you will meet. `{#key expression} ... {/key}` throws its content away and builds it again whenever the expression changes. In the example, Tea totals 6 and Cake 4; Count twice, press Next, and Counter starts again at 0.',
      L('<script>', "  import Counter from './Counter.svelte';", '  let id = $state(1);', "  let items = [{ name: 'Tea', price: 3, qty: 2 }, { name: 'Cake', price: 4, qty: 1 }];", '</script>', '', '{#each items as item}', '  {@const total = item.price * item.qty}', '  <p>{item.name}: {total}</p>', '{/each}', '<button class="next" onclick={() => id++}>Next</button>', '{#key id}', '  <Counter />', '{/key}'),
      { files: { 'Counter.svelte': L('<script>', '  let n = $state(0);', '</script>', '', '<button class="count" onclick={() => n++}>Count {n}</button>') }, actions: [{ click: '.count' }, { click: '.count' }, { click: '.next' }], texts: ['Tea: 6Cake: 4 Next Count 0', 'Tea: 6Cake: 4 Next Count 1', 'Tea: 6Cake: 4 Next Count 2', 'Tea: 6Cake: 4 Next Count 0'] },
    ),
    watch('Press "Render the snippet": the preview shows the heading, because `ready` is true, and one list row per task: Read.'),
    { kind: 'gotcha', text: 'Use a stable, unique key. Two items with the same key throw `each_key_duplicate`, and a key that is the position, `(i)`, never repeats but follows the position, not the item: after the first row is removed, the second item\'s row still shows the first item\'s state.' },
    recap(
      '`{#if}` removes its markup when false; components inside restart from scratch, state outside survives.',
      '`{#each items as item, i}` repeats markup; `{:else}` shows when the list is empty.',
      'Key each blocks with a unique, stable id: rows (and their state) follow their item, and repeated keys throw.',
      'A new key means a new row; `{@const}` names a value in a block and `{#key}` restarts its content.',
    ),
  ],
  'svelte-await': [
    guess('What does the page show once the promise has settled?', L('<script>', '  const p = Promise.reject(new Error("offline"));', '</script>', '', '{#await p}', '  <p>Loading</p>', '{:then v}', '  <p>{v}</p>', '{:catch e}', '  <p>Failed: {e.message}</p>', '{/await}'), ['Loading', 'Failed: offline', 'Nothing'], 1, { actions: [{ wait: 20 }], text: 'Failed: offline' }, 'A rejected promise renders the `{:catch}` branch with the rejection reason.'),
    explain(
      'Three states of a promise',
      '`{#await promise}` shows its first branch while the promise is pending. When it fulfills, `{:then value}` replaces it, with `value` set to the result. When it rejects, `{:catch error}` replaces it, with the error, so a failure is shown instead of a blank page. In the example, the function given to `new Promise` receives two functions, `resolve` and `reject`; `_` is the usual name for the first, which the code ignores, and `reject(new Error(\'Offline\'))` makes the promise fail after 20 ms. Loading shows first, then Failed: Offline.',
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
    explain(
      'A rejection with no catch',
      '`{#await}` without `{:catch}` does not ignore a failure. When the promise rejects, the pending text is replaced by nothing and the error is thrown as an uncaught error, which the console reports. Leave `{:catch}` out only when the promise cannot fail. Two short forms exist: `{#await p then v}` skips the pending branch, and `{#await p catch e}` shows only the error. On a server, which builds the page\'s HTML before any browser code runs, a promise shows only its pending branch, because the server does not wait for it. In the example, Loading appears and 20 ms later the page is empty, with the error in the console.',
      L('<script>', "  const report = new Promise((_, reject) => setTimeout(() => reject(new Error('Offline')), 20));", '</script>', '', '{#await report}', '  <p>Loading</p>', '{:then rows}', '  <p>{rows.length} rows</p>', '{/await}'),
      { as: 'App.svelte', entry: 'Host.svelte', files: { 'Host.svelte': L('<script>', "  import App from './App.svelte';", "  process.on('unhandledRejection', (e) => console.log('Uncaught ' + e.message));", '</script>', '', '<App />') }, actions: [{ wait: 60 }], texts: ['Loading', ''], logs: 'Uncaught Offline' },
    ),
    watch('Press "Render the snippet": the preview shows ready. The promise was already fulfilled, so the Loading branch is gone before you can see it.'),
    gotcha,
    recap(
      '`{#await p}` pending, `{:then value}` fulfilled, `{:catch error}` rejected.',
      'A non-promise value counts as fulfilled at once; pass `fn()`, not `fn`.',
      'A promise that rejects later still reaches `{:catch}`; with no `{:catch}` the error is uncaught.',
      'When the expression changes, the newest promise wins.',
    ),
  ],
  'svelte-bindings': [
    guess('The user types "hi" into the box. What does the paragraph show?', L('<script>', '  let text = $state("");', '</script>', '', '<input bind:value={text} />', '<p>{text.toUpperCase()}</p>'), ['hi', 'HI', 'Nothing'], 1, { actions: [{ input: 'input', value: 'hi' }], text: 'HI' }, '`bind:value` writes what the user types into `text`, and the paragraph reads it.'),
    explain(
      'Numbers from inputs',
      'A text box always holds text, so `bind:value` on an ordinary input gives a string exactly as typed, spaces and capitals included, and `qty + 1` would join text to make 31. On an `<input type="number">` (or `type="range"`), Svelte converts for you: `bind:value` stores a number, so `qty + 1` is arithmetic. A cleared number field has no number: Svelte stores `null`, so `qty + 1` is 1, and `(qty ?? 0)` guards it. In the example, typing 3 into the number field shows Next: 4, while the text field shows 31.',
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
      '`bind:this={panel}` stores the actual page element in `panel`, for code that needs it, such as `panel.focus()` or reading its size. `$state()` with nothing inside starts as `undefined`, and `bind:this` fills it only once the element exists on the page, so an effect that reads it re-runs when it is set. If the element is removed, for example by an `{#if}` turning false, the variable is set back to `null`. `panel.tagName` is the element\'s tag name in capitals. In the example, toggling twice logs no panel, SECTION, no panel.',
      L('<script>', '  let panel = $state();', '  let open = $state(false);', "  $effect(() => console.log(panel ? panel.tagName : 'no panel'));", '</script>', '', '<button onclick={() => (open = !open)}>Toggle</button>', '{#if open}<section bind:this={panel}>Details</section>{/if}'),
      { actions: clicks(2), logs: 'no panel\nSECTION\nno panel' },
    ),
    explain(
      'Binding through a component',
      'A component can forward a binding to its own input: the child declares the prop as `$bindable` and binds its input to it, and the parent binds to the component. Then typing flows from the input to the child\'s prop and on to the parent\'s state. Both links are needed. If the child declares a plain prop, `let { value } = $props()`, the parent\'s `bind:value` can\'t pass changes back, so the parent\'s value never changes. Field is a `<label>` holding the text `label` and the bound input; wrapping an input in a `<label>` lets a click on the words focus it. In the example, typing Bo changes the greeting.',
      L('<script>', "  import Field from './Field.svelte';", "  let name = $state('Ada');", '</script>', '', '<Field label="Name" bind:value={name} />', '<p>Hello {name}</p>'),
      { files: { 'Field.svelte': L('<script>', '  let { label, value = $bindable() } = $props();', '</script>', '', '<label>{label} <input bind:value={value} /></label>') }, actions: [{ input: 'input', value: 'Bo' }], text: 'Name Hello Bo' },
    ),
    explain(
      'Selects and hand-made bindings',
      '`bind:value` also works on `<textarea>` and on `<select>`, where the state becomes the chosen `<option>`\'s text or `value`. A binding is shorthand for two jobs: the element shows the state, and an event writes the change back. You can do both yourself: `value={size}` only shows the state, and `onchange` runs when the choice changes, so `onchange={(e) => (size = e.currentTarget.value)}` writes it back (`currentTarget` is the element the handler sits on); a checkbox does the same with `checked={on}` and `e.currentTarget.checked`. Without that handler, picking M would leave `size` at S. In the example, picking Cake in the first list and M in the second gives Cake M.',
      L('<script>', "  let drink = $state('Tea');", "  let size = $state('S');", '</script>', '', '<select class="a" bind:value={drink}>', '  <option>Tea</option>', '  <option>Cake</option>', '</select>', '<select class="b" value={size} onchange={(e) => (size = e.currentTarget.value)}>', '  <option>S</option>', '  <option>M</option>', '</select>', '<p>{drink} {size}</p>'),
      { actions: [{ input: '.a', value: 'Cake' }, { check: '.a', checked: true }, { input: '.b', value: 'M' }, { check: '.b', checked: true }], text: 'TeaCake SM Cake M' },
    ),
    explain(
      'Bindings inside each blocks',
      'In `{#each names as name}`, `name` is only the value of that row, not a link back into the array, so `bind:value={name}` has nothing to write to and Svelte refuses to compile it. Bind to the place the value lives instead: the array and the position, `bind:value={names[i]}` with `{#each names as name, i}`, or a property of an item that is an object, `bind:value={todo.text}`. In the example, typing Zed into the first name box and Bake into the first task box changes the line to Zed, Bo / Bake, Cook.',
      L('<script>', "  let names = $state(['Ada', 'Bo']);", "  let todos = $state([{ text: 'Plan' }, { text: 'Cook' }]);", '</script>', '', '{#each names as name, i}', '  <input class="n" bind:value={names[i]} />', '{/each}', '{#each todos as todo}', '  <input class="t" bind:value={todo.text} />', '{/each}', "<p>{names.join(', ')} / {todos.map((t) => t.text).join(', ')}</p>"),
      { actions: [{ input: '.n', value: 'Zed' }, { input: '.t', value: 'Bake' }], texts: ['Ada, Bo / Plan, Cook', 'Zed, Bo / Plan, Cook', 'Zed, Bo / Bake, Cook'] },
    ),
    watch('Press "Render the snippet", type a name in the preview and click Focus: the paragraph follows the box, and Focus calls `focus()` on the element that `bind:this` stored.'),
    { kind: 'gotcha', text: 'A `bind:this` variable is `undefined` until the element is on the page, and `null` after the element is removed. Code that uses it, such as `panel?.focus()`, must expect both: the `?.` stops the call from throwing when there is no element.' },
    recap(
      '`bind:value` gives text exactly as typed, and a number (`null` when empty) on a number or range input.',
      '`bind:group` collects ticked checkbox values; `bind:checked` is one checkbox; `<select bind:value>` takes the option.',
      '`bind:this` holds the element once it exists and is cleared when it is removed.',
      'Forwarding a binding needs `$bindable` in the child; inside `{#each}`, bind to `xs[i]` or a property, not the row variable.',
    ),
  ],
  'svelte-attributes': [
    guess('Which classes does the button have after one click?', L('<script>', '  let on = $state(false);', '</script>', '', '<button class="btn" class:on onclick={() => (on = !on)}>Go</button>'), ['btn', 'btn on', 'on'], 1, { actions: clicks(1), html: '<button class="btn on">Go</button>' }, '`class:on` adds the class `on` whenever the variable `on` is true, next to the static `btn`.'),
    explain(
      'class: directives',
      '`class:active={condition}` adds the class `active` to the element while the condition is true and removes it when it turns false. It sits next to an ordinary `class="..."`, and several can be combined, each with its own condition; the static classes come first, and later classes are added in the order their conditions turn true, so don\'t rely on the order of class names. `class:active` alone is short for `class:active={active}`. Since Svelte 5.16 an object does the same, `class={{ active: clicks > 1 }}`, and an array mixes names and objects; you will meet both. In the example, after four clicks the button has the classes btn, active and danger (`active` turned true first).',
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
      'Custom properties and data attributes',
      'A CSS custom property is a name that starts with `--`, which your CSS reads with `var(--name)`. `style:--accent={color}` sets one from state, so `border: 2px solid var(--accent)` follows `color`. A `data-` attribute, such as `data-state`, stores a short value on the element, and CSS can select on it: `.box[data-state=\'closed\']` matches only while the attribute says closed. State can then drive the look without extra classes. In the example, the button has a teal border from `--accent`; Toggle changes `data-state` between open and closed, and the closed rule makes it half see-through.',
      L('<script>', '  let open = $state(true);', "  let color = $state('teal');", '</script>', '', "<button class=\"box\" style:--accent={color} data-state={open ? 'open' : 'closed'} onclick={() => (open = !open)}>Toggle</button>", '', '<style>', '  .box { border: 2px solid var(--accent); }', "  .box[data-state='closed'] { opacity: 0.5; }", '</style>'),
      { actions: clicks(1), texts: ['Toggle', 'Toggle'] },
    ),
    explain(
      'Attributes from values',
      'An attribute written with braces takes the expression\'s value. If the value is `undefined` or `null`, Svelte leaves the attribute out altogether. Other values, including 0 and the empty string, are written as text: `data-count="0"`, `data-note=""`. Boolean attributes such as `disabled` are present when the value is truthy and removed when it is falsy (`false`, `0`, `null` or `undefined`), so `disabled={cart.length === 0}` disables a button only while the cart is empty. The example renders `<a href="/menu" data-count="0" data-note="">` (no `title`, because it is undefined) and a disabled Pay button.',
      L('<script>', '  let title = undefined;', '  let count = 0;', "  let note = '';", '  let cart = $state([]);', '</script>', '', '<a href="/menu" {title} data-count={count} data-note={note}>Menu</a>', '<button disabled={cart.length === 0}>Pay</button>'),
      { html: '<a href="/menu" data-count="0" data-note="">Menu</a><button disabled="">Pay</button>' },
    ),
    explain(
      'ARIA attributes are not booleans',
      'ARIA attributes, such as `aria-hidden` and `aria-label`, tell screen readers (software that reads a page aloud) about an element. Their values are text, so `false` is a real value. `hidden={false}` removes the `hidden` attribute, but `aria-hidden={false}` writes `aria-hidden="false"`; only `undefined` or `null` leaves an ARIA attribute out. Use `hidden` and `disabled` for on/off behaviour, and ARIA when the page needs to describe something. In the example, `off` is false, so the paragraph keeps `aria-hidden="false"` and loses `hidden`, and Save loses `disabled`; `aria-label={undefined}` is left out.',
      L('<script>', '  let off = false;', '</script>', '', '<p hidden={off} aria-hidden={off}>Notice</p>', '<button disabled={off} aria-label={undefined}>Save</button>'),
      { html: '<p aria-hidden="false">Notice</p><button>Save</button>' },
    ),
    explain(
      '@html builds elements from text',
      '`{note}` always shows text: if `note` holds `<b>Hi</b>`, the page shows those characters. `{@html note}` treats the string as HTML and builds real elements from it. That suits formatted content you wrote, but HTML can carry code, for example an `onerror` attribute on an image. Showing text a visitor typed with `{@html}` lets them run their code in other visitors\' browsers, an attack called cross-site scripting (XSS). Use `{@html}` only for HTML you wrote or have cleaned with a sanitiser (a tool that strips dangerous HTML). In the example, the first line shows the tags as text and the second shows Hi in bold.',
      L('<script>', "  let note = '<b>Hi</b> there';", '</script>', '', '<p>{note}</p>', '<p>{@html note}</p>'),
      { html: '<p>&lt;b&gt;Hi&lt;/b&gt; there</p><p><b>Hi</b> there</p>' },
    ),
    watch('Press "Render the snippet": the button has the `active` class, because `active` is true, and its text is plum, from `style:color`.'),
    { kind: 'gotcha', text: 'A string is not a boolean. `disabled="false"` still disables the button, because the attribute is present and any non-empty string is truthy. Write `disabled={false}` to leave it out.', code: L('<button disabled="false">Stays disabled</button>', '<button disabled={false}>Works</button>') },
    recap(
      '`class:name={cond}` toggles a class (added in the order conditions turn true); an object or array does the same.',
      '`style:prop={value}` sets one CSS property and sizes need units; `style:--x` sets a custom property, and `data-*` attributes let CSS react to state.',
      'undefined and null leave an attribute out; 0 and \'\' are written; booleans toggle `disabled`, but `aria-hidden={false}` is written as "false".',
      '`{@html}` builds elements from a string; never use it for text a visitor typed.',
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
      'A snippet is a value, so it can be passed to a component like any prop: `<Meter {price} />`. The component renders it with `{@render price(hours)}`. A snippet sees the variables of the place where it was written, not of the component that renders it: `{h * rate}` uses the parent\'s `rate`, even though Meter has a `rate` of its own, and it updates when the parent\'s state changes. Meter shows `Hours: {hours}` and `Cost:` followed by the `price` snippet. In the example, after Raise the cost is 2 × 30 = 60.',
      L('<script>', "  import Meter from './Meter.svelte';", '  let rate = $state(20);', '</script>', '', '{#snippet price(h)}{h * rate}{/snippet}', '', '<button onclick={() => (rate = 30)}>Raise</button>', '<Meter hours={2} {price} />'),
      { files: { 'Meter.svelte': L('<script>', '  let { hours, price } = $props();', '  let rate = 5;', '</script>', '', '<p>Cost: {@render price(hours)}</p>') }, actions: clicks(1), texts: ['Raise Cost: 40', 'Raise Cost: 60'] },
    ),
    explain(
      'Content between the tags: children',
      'Markup written between a component\'s opening and closing tags is passed to it as a snippet too. A `{#snippet header()}` declared directly inside the tags becomes a prop named `header`. Everything else inside becomes a snippet prop named `children`. The component renders them where it likes: `{@render children?.()}` uses `?.` so nothing is drawn when no content was passed. Panel puts `header` in an `<h2>` and `children` below it. In the example, the panel shows Inbox in its heading and 3 new below.',
      L('<script>', "  import Panel from './Panel.svelte';", '</script>', '', '<Panel>', '  {#snippet header()}Inbox{/snippet}', '  <p>3 new</p>', '</Panel>'),
      { files: { 'Panel.svelte': L('<script>', '  let { header, children } = $props();', '</script>', '', '<section>', '  <h2>{@render header()}</h2>', '  {@render children?.()}', '</section>') }, text: 'Inbox 3 new' },
    ),
    explain(
      'Object arguments and the child render prop',
      'A parameter can be taken apart, `{#snippet child({ props, label = \'Open\' })}`, and a property that is missing or `undefined` takes its default (`0` and `null` are kept). Libraries use this for the render-prop pattern: a component builds a set of attributes and calls `{@render child({ props: attrs })}`, and the caller\'s snippet puts them on its own element with `{...props}`. The component supplies the behaviour, the caller chooses the tag. In the example, Trigger builds `class` and `data-state` and renders `child` without a label, so the default shows: the link gets both attributes and the text Open. Without a `child` snippet, Trigger renders a plain button.',
      L('<script>', "  import Trigger from './Trigger.svelte';", '</script>', '', '<Trigger>', "  {#snippet child({ props, label = 'Open' })}", '    <a href="/inbox" {...props}>{label}</a>', '  {/snippet}', '</Trigger>'),
      { files: { 'Trigger.svelte': L('<script>', '  let { child, children } = $props();', "  const attrs = { class: 'trigger', 'data-state': 'closed' };", '</script>', '', '{#if child}', '  {@render child({ props: attrs })}', '{:else}', '  <button {...attrs}>{@render children?.()}</button>', '{/if}') }, html: '<a href="/inbox" class="trigger" data-state="closed">Open</a>' },
    ),
    explain(
      'Optional snippets and types',
      'A snippet prop the caller may leave out is rendered with `?.`: `{@render footer?.(3)}` skips the call when there is no `footer`, and passes 3 to it when there is. Without `?.`, a development build throws `invalid_snippet` for a missing snippet. In TypeScript, a snippet prop is typed with `Snippet` from `\'svelte\'`; its type argument lists the parameter types, so `footer: Snippet<[number]>` is a snippet taking one number (the angle brackets hold a list of types, here one `number`), and a snippet with no parameters is plain `Snippet`. In the example, Card shows its `title` and then `{@render footer?.(3)}`: the first Card has no footer and shows only A, and the second shows B and 3 left.',
      L('<script>', "  import Card from './Card.svelte';", '</script>', '', '<Card title="A" />', '<Card title="B">', '  {#snippet footer(n)}<i>{n} left</i>{/snippet}', '</Card>'),
      { files: { 'Card.svelte': L('<script>', '  let { title, footer } = $props();', '</script>', '', '<h3>{title}</h3>', '{@render footer?.(3)}') }, text: 'A B 3 left' },
    ),
    explain(
      'Catching errors with a boundary',
      'If code throws while the page is being drawn, such as `{user.name}` when `user` is undefined, the page stops. `<svelte:boundary>` walls off part of the page: when something inside throws while drawing, its `failed` snippet is shown instead. It is declared inside the tags, as `header` was in Panel, and receives the error and a `reset` function that draws the content again. A boundary does not catch event handlers, timers or a rejected `{#await}` promise; those need `try`/`catch` or `{:catch}`. In the example, the first draw fails, so Something broke shows; Retry sets `user` and calls `reset()`, and Hello Ada appears.',
      L('<script>', '  let user = $state(undefined);', '</script>', '', '<svelte:boundary>', '  <p>Hello {user.name}</p>', '  {#snippet failed(error, reset)}', '    <p>Something broke</p>', "    <button onclick={() => { user = { name: 'Ada' }; reset(); }}>Retry</button>", '  {/snippet}', '</svelte:boundary>'),
      { actions: clicks(1), texts: ['Something broke Retry', 'Hello Ada'] },
    ),
    watch('Press "Render the snippet". The example defines a `children` snippet itself and renders it under the heading, so you see Title and Body text.', L('{#snippet children()}', '  <p>Body text</p>', '{/snippet}', '', '<section>', '  <h2>Title</h2>', '  {@render children()}', '</section>')),
    { kind: 'gotcha', text: 'A snippet is rendered with `{@render}`. Writing `{badge}` instead of `{@render badge()}` does not draw the markup: the preview prints the snippet\'s compiled code as text, and a development build throws `snippet_without_render_tag`. In the code, the first paragraph is the mistake and the second shows new in bold.', code: L('{#snippet badge()}<b>new</b>{/snippet}', '', '<p>{badge}</p>', '<p>{@render badge()}</p>') },
    recap(
      '`{#snippet name(p)}` defines markup; `{@render name(x)}` draws it.',
      'Snippets can be passed as props and use the variables where they were written.',
      'Content between a component\'s tags arrives as `children`, named snippets as props; render optional ones with `?.()`.',
      'Parameters can be destructured with defaults, and `failed` in `<svelte:boundary>` shows when drawing throws.',
    ),
  ],
  'svelte-composition': [
    guess('The parent passes `onremove` to Row, a button that shows its name and calls `onremove` when clicked. How many names are left after clicking the first button?', L('<script>', "  import Row from './Row.svelte';", '  let names = $state(["Ada", "Bo", "Cy"]);', '</script>', '', '{#each names as n (n)}', '  <Row name={n} onremove={() => (names = names.filter((x) => x !== n))} />', '{/each}', '<p>{names.length} left</p>'), ['3', '2', '0'], 1, { actions: clicks(1), text: 'BoCy 2 left' }, 'The child only reports the click; the parent owns `names` and removes the item.', { 'Row.svelte': L('<script>', '  let { name, onremove } = $props();', '</script>', '', '<button onclick={onremove}>{name}</button>') }),
    explain(
      'The owner changes the data',
      'Each piece of state should have one owner: the component that declares it. Children receive it as props and ask for changes through callbacks; the owner decides what the change means. When the parent removes with `tags.filter((t) => t !== tag)`, it removes every item equal to `tag`, not just the one clicked. Tag shows its `name` and an x button that calls `onremove`. In the example, clicking the first x removes both draft tags, and only urgent is left. To remove one specific item when values repeat, give items ids and filter by id.',
      L('<script>', "  import Tag from './Tag.svelte';", "  let tags = $state(['draft', 'urgent', 'draft']);", '</script>', '', '{#each tags as tag}', '  <Tag name={tag} onremove={() => (tags = tags.filter((t) => t !== tag))} />', '{/each}'),
      { files: { 'Tag.svelte': L('<script>', '  let { name, onremove } = $props();', '</script>', '', '<span>{name}</span>', '<button onclick={onremove}>x</button>') }, actions: clicks(1), text: 'urgent x' },
    ),
    explain(
      'Value down, callback up',
      'A reusable control usually takes the current value as a prop and a callback to report the user\'s choice, such as `value` and `onrate`. It names both in `$props()` and calls the callback with the new value. The parent stores it, and the new value flows back down. The parent can adjust what it receives, for example capping it with `Math.min(n, 4)`, the smaller of `n` and 4. Rating shows five buttons, on up to `value`, and button number `star` calls `onrate(star)`. In the example, the fifth star is clicked, so the parent stores 4 and stars 1 to 4 turn on.',
      L('<script>', "  import Rating from './Rating.svelte';", '  let score = $state(1);', '</script>', '', '<Rating value={score} onrate={(n) => (score = Math.min(n, 4))} />', '<p>Score: {score}</p>'),
      { files: { 'Rating.svelte': L('<script>', '  let { value, onrate } = $props();', '</script>', '', '{#each [1, 2, 3, 4, 5] as star}', "  <button onclick={() => onrate(star)}>{star <= value ? 'on' : 'off'}</button>", '{/each}') }, actions: [{ click: 'button:nth-of-type(5)' }], texts: ['onoffoffoffoff Score: 1', 'ononononoff Score: 4'] },
    ),
    explain(
      'Callbacks or bind',
      'There are two ways for a child to change parent data. A callback (`onchange`) keeps the parent in charge and lets it adjust or refuse the value; derived values in the parent, such as `total = guests * 40`, follow automatically. `bind:` is shorter, but only works when the child declares the prop `$bindable`; with a plain `let { count } = $props()`, the child\'s changes stay in the child. Stepper shows `value` and has a + button that calls `onchange(value + 1)`. In the example, three clicks ask for 3, 4 and 5 guests; the parent caps at 4, so Total: 160.',
      L('<script>', "  import Stepper from './Stepper.svelte';", '  let guests = $state(2);', '  let total = $derived(guests * 40);', '</script>', '', '<Stepper value={guests} onchange={(n) => (guests = Math.min(n, 4))} />', '<p>Total: {total}</p>'),
      { files: { 'Stepper.svelte': L('<script>', '  let { value, onchange } = $props();', '</script>', '', '<span>{value}</span>', '<button onclick={() => onchange(value + 1)}>+</button>') }, actions: clicks(3), text: '4 + Total: 160' },
    ),
    explain(
      'Callbacks through middle layers',
      'The component with the button is not always the one the owner talks to: a middle component can pass a callback on, `<Item {name} {onpick} />`. Nothing runs in it on a click. The function that runs is the one the owner wrote, and it runs in the owner\'s scope, so it changes the owner\'s state. To trace a click, list the component whose handler runs, then the owner, then every component that shows the new data; a component that only forwards a prop is not a step. Menu renders an Item per name and gives it `onpick`; Item is a button that calls `onpick(name)`. In the example, clicking Cake shows Picked: Cake.',
      L('<script>', "  import Menu from './Menu.svelte';", "  let picked = $state('none');", '</script>', '', "<Menu items={['Tea', 'Cake']} onpick={(name) => (picked = name)} />", '<p>Picked: {picked}</p>'),
      { files: { 'Menu.svelte': L('<script>', "  import Item from './Item.svelte';", '  let { items, onpick } = $props();', '</script>', '', '{#each items as name}', '  <Item {name} {onpick} />', '{/each}'), 'Item.svelte': L('<script>', '  let { name, onpick } = $props();', '</script>', '', '<button onclick={() => onpick(name)}>{name}</button>') }, actions: [{ click: 'button:nth-of-type(2)' }], texts: ['TeaCake Picked: none', 'TeaCake Picked: Cake'] },
    ),
    explain(
      'Bindings through middle layers',
      '`bind:` can pass through a middle component too, but every hop needs `$bindable`. The middle component declares `let { city = $bindable() } = $props();` and hands it on with `<Field bind:city />`; the component with the input declares it bindable as well. If one hop uses a plain prop, or passes `{city}` without `bind:`, typing stops there: the values below change, the owner\'s does not. The example is Panel, the middle component. App (not shown) owns `city`, writes `<Panel bind:city />` and shows `City: {city}`; Field (not shown) binds its input to `city`. Typing Rome in Field changes App to City: Rome.',
      L('<script>', "  import Field from './Field.svelte';", '  let { city = $bindable() } = $props();', '</script>', '', '<Field bind:city />'),
      { as: 'Panel.svelte', entry: 'App.svelte', files: { 'App.svelte': L('<script>', "  import Panel from './Panel.svelte';", "  let city = $state('Oslo');", '</script>', '', '<Panel bind:city />', '<p>City: {city}</p>'), 'Field.svelte': L('<script>', '  let { city = $bindable() } = $props();', '</script>', '', '<input bind:value={city} />') }, actions: [{ input: 'input', value: 'Rome' }], texts: ['City: Oslo', 'City: Rome'] },
    ),
    watch('Press "Render the snippet" and click a name to remove it: the button reports the click, and the list, owned by this component, updates.', L('<script>', '  let records = $state([{ id: 1, label: "Ada" }, { id: 2, label: "Bo" }]);', '  const remove = (id) => (records = records.filter((r) => r.id !== id));', '</script>', '', '{#each records as r (r.id)}', '  <button onclick={() => remove(r.id)}>{r.label}</button>', '{/each}')),
    { kind: 'gotcha', text: 'Passing a callback does not hand over ownership: the parent still decides how its data changes. A child can, however, change a `$state` object it was given: `stats.n++` in the child updates the parent, because both hold the same object. Svelte allows it (a development build warns), but treat props as read-only and use a callback. Reassigning the prop, `stats = { ... }`, changes only the child.' },
    recap(
      'The component that owns state changes it; children report through callbacks.',
      'Filtering by value removes every equal item; filter by id to remove one.',
      'Callbacks and `bind:` can pass through middle components; every `bind:` hop needs `$bindable`.',
      'Value down, callback up; a child can mutate a passed `$state` object, so treat props as read-only.',
    ),
  ],
};
