// Stage 1 questions, group C: transitions, pitfalls, composition, routing, load, actions, server, errors, invalidation.

const fence = (code) => '```svelte\n' + code + '\n```';
const jsfence = (code) => '```js\n' + code + '\n```';

// ---- transitions: jsdom has no Element.animate, so checks mount the component under a small stub ----
const ANIM = `Element.prototype.animate = function (keyframes, options) {
  const a = { playState: 'running', currentTime: 0, onfinish: null, cancel() { this.playState = 'idle'; } };
  setTimeout(() => { if (a.playState === 'running') { a.playState = 'finished'; a.onfinish && a.onfinish(); } }, options.duration);
  return a;
};`;
const WRAP = `<script>import './anim.js'; import Child from './Child.svelte';</script><Child />`;
const tfiles = (child) => ({ 'App.svelte': WRAP, 'anim.js': ANIM, 'Child.svelte': child });
const tctx = { files: { 'App.svelte': WRAP, 'anim.js': ANIM }, entry: 'App.svelte', as: 'Child.svelte' };

const chime = `<script>
  let open = $state(true);
  let plays = 0;
  function chime(node) {
    console.log('chime run ' + ++plays);
    return { duration: 40, tick() {} };
  }
</script>

<button onclick={() => (open = !open)}>Toggle</button>
{#if open}
  <p in:chime>Saved</p>
{/if}`;

const autosave = `<script>
  import { fade } from 'svelte/transition';
  let visible = $state(true);
</script>

<button onclick={() => (visible = !visible)}>Toggle</button>
<span>visible={visible}</span>
{#if visible}
  <p transition:fade={{ duration: 400 }}>Autosaved</p>
{/if}`;

const invoiceList = (mod) => `<script>
  import { fade } from 'svelte/transition';
  let open = $state(true);
  let results = ['Invoice 104', 'Invoice 105'];
</script>

<button onclick={() => (open = !open)}>Toggle</button>
{#if open}
  <ul>
    {#each results as result}
      <li out:fade${mod}={{ duration: 300 }}>{result}</li>
    {/each}
  </ul>
{/if}`;

const taskList = (key) => `<script>
  import { slide } from 'svelte/transition';
  let tasks = $state([
    { id: 1, title: 'Write' },
    { id: 2, title: 'Test' },
    { id: 3, title: 'Ship' },
  ]);
</script>

<button onclick={() => tasks.shift()}>Done first</button>
<ul>
  {#each tasks as task${key}}
    <li transition:slide={{ duration: 300 }}>{task.title}</li>
  {/each}
</ul>`;

// ---- pitfalls ----
const labelApp = `<script>
  let count = $state(0);
  function makeLabel(n) {
    return { get text() { return \`Count: \${n}\`; } };
  }
  const label = makeLabel(count);
</script>

<button onclick={() => count++}>{label.text}</button>`;

const totalDerived = (body) => `<script>
  let items = $state([{ price: 4 }, { price: 6 }]);
  let recalcs = $state(0);
  let total = $derived.by(() => {
${body}
    return items.reduce((sum, item) => sum + item.price, 0);
  });
</script>

<p>Total {total}, recalculated {recalcs} times</p>`;

const badge = (decl) => `<script>
  let { plan } = $props();
  ${decl}
</script>

<h2>{label}</h2>`;
const badgeParent = `<script>
  import Badge from './Badge.svelte';
  let plan = $state('Basic');
</script>

<button onclick={() => (plan = 'Pro')}>Upgrade</button>
<Badge {plan} />`;

const cartPage = `<script>
  let cart = $state({ qty: 1, price: 5 });
  const { qty, price } = cart;
  let total = $derived(cart.qty * cart.price);
  let label = $derived(qty * price);
</script>

<button onclick={() => { cart.qty += 1; cart.price += 1; }}>Add</button>
<p>{cart.qty} {qty} {total} {label}</p>`;

const effectDecls = `<script>
  let items = $state([1, 2]);
  let price = $state(3);
  let total = $state(0);
  let count = $state(0);
  let latest = $state(0);
  let history = $state([]);
</script>`;
const effectHost = (body) => `<script>
  let items = $state([1, 2]);
  let price = $state(3);
  let total = $state(0);
  let count = $state(0);
  let latest = $state(0);
  let history = $state([]);
  $effect(() => {
    ${body}
  });
</script>

<button onclick={() => count++}>Next</button>
<p>{count} {total} {latest} {history.length}</p>`;

// ---- composition ----
const tagsFile = `<!-- Tag.svelte -->
<script>
  let { name, onremove } = $props();
</script>

<span>{name}</span>
<button onclick={onremove}>x</button>

<!-- App.svelte -->
<script>
  import Tag from './Tag.svelte';
  let tags = $state(['draft', 'urgent', 'draft']);
</script>

{#each tags as tag}
  <Tag name={tag} onremove={() => (tags = tags.filter((t) => t !== tag))} />
{/each}`;
const tagChild = `<script>
  let { name, onremove } = $props();
</script>

<span>{name}</span>
<button onclick={onremove}>x</button>`;
const tagApp = `<script>
  import Tag from './Tag.svelte';
  let tags = $state(['draft', 'urgent', 'draft']);
</script>

{#each tags as tag}
  <Tag name={tag} onremove={() => (tags = tags.filter((t) => t !== tag))} />
{/each}`;

const rating = `<script>
  let { value, ___ } = $props();
</script>

{#each [1, 2, 3, 4, 5] as star}
  <button onclick={() => ___(star)}>{star <= value ? 'on' : 'off'}</button>
{/each}`;
const ratingApp = `<script>
  import Rating from './Rating.svelte';
  let score = $state(1);
</script>

<Rating value={score} onrate={(n) => (score = n)} />
<p>Score: {score}</p>`;

const counter = `<script>
  let { count } = $props();
</script>

<button onclick={() => (count += 1)}>Add</button>
<span>Mine: {count}</span>`;
const counterApp = `<script>
  import Counter from './Counter.svelte';
  let total = $state(0);
</script>

<Counter bind:count={total} />
<p>Total: {total}</p>`;

const guestsApp = `<script>
  import Stepper from './Stepper.svelte';
  let guests = $state(2);
  let total = $derived(guests * 40);
</script>

<Stepper value={guests} onchange={(n) => (guests = Math.min(n, 4))} />
<p>Total: {total}</p>`;
const stepper = `<script>
  let { value, onchange } = $props();
</script>

<span>{value}</span>
<button onclick={() => onchange(value + 1)}>+</button>`;

// ---- SvelteKit listings ----
const ticketsListing = jsfence(`// src/routes/tickets/+page.server.js
import { fail } from '@sveltejs/kit';

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const title = data.get('title');
    if (!title) return fail(400, { missing: true });
    return { saved: title };
  }
};

// src/routes/tickets/+page.svelte
<script>
  let { form } = $props();
</script>

<form method="POST">
  <input name="title" />
  <button>Save</button>
</form>
{#if form?.missing}<p>Title required</p>{/if}
{#if form?.saved}<p>Saved {form.saved}</p>{/if}`);
const routeTree = `src/routes/
├── +page.svelte
├── projects/
│   ├── +page.svelte
│   └── [id]/
│       ├── +page.svelte
│       └── settings/
│           └── +page.svelte
└── settings/
    └── [id]/
        └── +page.svelte`;

const shopTree = `src/routes/
├── shop/
│   ├── +page.svelte
│   └── [category]/
│       └── [id]/
│           └── +page.svelte
└── +page.svelte`;

export default [
  // =====================================================================================================
  {
    concept: 'svelte-transitions',
    lesson: {
      mentalModel:
        'Transitions animate an element as the block that contains it is created or destroyed, for example when an `{#if}` condition changes. On removal Svelte keeps the element in the DOM until its out-transition has finished. A transition is local by default: it plays only when its own enclosing block changes, not when a parent block does (`|global` changes that), and nothing plays for elements already present when the app first renders.',
      snippet: `<script>
  import { fade } from "svelte/transition";
  let visible = $state(true);
</script>

<button onclick={() => (visible = !visible)}>Toggle</button>
{#if visible}
  <p transition:fade={{ duration: 180 }}>Notice me</p>
{/if}`,
      gotcha:
        'The state changes at once but the element lingers until its out-transition ends, and a transition on an element inside a nested block stays silent when only an outer block is removed.',
      verify: { ...tctx, actions: [{ click: 'button' }, { wait: 100 }, { wait: 500 }], texts: ['Toggle Notice me', 'Toggle Notice me', 'Toggle Notice me', 'Toggle'] },
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: `The page loads, then the learner clicks Toggle twice, waiting a moment after each click. How many times does \`chime\` run in total?\n\n${fence(chime)}`,
        answerKey: { accept: ['1'], match: 'number' },
        difficulty: 1,
        hints: ['Count only the moments when a paragraph is created by the `{#if}` block after the page has already rendered.'],
        verify: {
          checks: [{ files: tfiles(chime), actions: [{ wait: 100 }, { click: 'button' }, { wait: 100 }, { click: 'button' }, { wait: 100 }], texts: ['Toggle Saved', 'Toggle Saved', 'Toggle', 'Toggle', 'Toggle Saved', 'Toggle Saved'], logs: 'chime run 1' }],
        },
      },
      {
        key: 'b',
        type: 'multi_select',
        prompt: `The learner clicks Toggle once. Which statements are true? (Times are measured from the click.)\n\n${fence(autosave)}`,
        choices: [
          'At 100ms, `visible` is already `false`',
          'At 100ms, the paragraph is still in the DOM, partly faded',
          'At 100ms, `visible` is still `true` because the fade has not finished',
          'At 600ms, the paragraph is still in the DOM with `opacity: 0`',
          'At 600ms, the paragraph has been removed from the DOM',
        ],
        answerKey: { correct: [0, 1, 4] },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            {
              files: tfiles(autosave),
              actions: [{ click: 'button' }, { wait: 100 }, { wait: 500 }],
              texts: ['Toggle visible=true Autosaved', 'Toggle visible=false Autosaved', 'Toggle visible=false Autosaved', 'Toggle visible=false'],
              html: '<button>Toggle</button><span>visible=false</span>',
            },
          ],
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: `Clicking Toggle should let the two invoices fade out over 300ms before they leave, but the whole list disappears at once. Click the line responsible.\n\n${fence(invoiceList(''))}`,
        answerKey: { lines: [11] },
        difficulty: 3,
        hints: ['Ask which block is being removed when Toggle is clicked, and which block the `li` element belongs to.'],
        verify: {
          ...tctx,
          fix: { line: 11, text: '      <li out:fade|global={{ duration: 300 }}>{result}</li>' },
          actions: [{ click: 'button' }, { wait: 100 }, { wait: 500 }],
          intended: { texts: ['Toggle Invoice 104Invoice 105', 'Toggle Invoice 104Invoice 105', 'Toggle Invoice 104Invoice 105', 'Toggle'] },
        },
      },
      {
        key: 'd',
        type: 'fill_blank',
        prompt: `Finishing the first task should slide the "Write" row out. Fill the blank so the row that is leaving is the one that was removed.\n\n${fence(taskList(' (___)'))}`,
        answerKey: { blanks: [['task.id', 'task.title']] },
        difficulty: 4,
        hints: ['Without a key, Svelte reuses rows by position; which unique value identifies a task regardless of its position?'],
        verify: { ...tctx, actions: [{ click: 'button' }, { wait: 100 }, { wait: 500 }], texts: ['Done first WriteTestShip', 'Done first WriteTestShip', 'Done first WriteTestShip', 'Done first TestShip'] },
      },
    ],
  },

  // =====================================================================================================
  {
    concept: 'svelte-pitfalls',
    lesson: {
      mentalModel:
        'Reactivity is tracked where a rune-backed value is read. Copying a value out of reactive state (`let total = price * qty`, `$state(prop)`, destructuring a `$state` object) leaves a plain snapshot that never updates, while `$derived` keeps the relationship live. An `$effect` that writes state it also reads triggers itself again and loops.',
      snippet: `<script>
  let { price } = $props();
  let qty = $state(1);
  let snapshot = price * qty;
  let total = $derived(price * qty);
</script>

<button onclick={() => qty++}>Add</button>
<p>{snapshot} vs {total}</p>`,
      gotcha:
        'A plain `let` computed from state or props is evaluated once; use `$derived`. And an `$effect` such as `log = [...log, n]` reads and writes `log`, so it re-runs until Svelte aborts with an update-depth error.',
      verify: { props: { price: 5 }, actions: [{ click: 'button' }], texts: ['Add 5 vs 5', 'Add 5 vs 10'] },
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `The button is clicked once. What does it show afterwards?\n\n${fence(labelApp)}`,
        choices: [
          '`Count: 1`, because a getter always reads the latest state',
          '`Count: 0`, because `makeLabel` received the number 0, not the live `count`',
          'An error, because `n` is not declared with `$state`',
          '`Count: 1`, but only after the next click flushes the update',
        ],
        answerKey: { correct: 1 },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            { files: { 'App.svelte': labelApp }, actions: [{ click: 'button' }], texts: ['Count: 0', 'Count: 0'] },
            { files: { 'App.svelte': labelApp.replace('makeLabel(count)', 'makeLabel(() => count)').replace('Count: ${n}', 'Count: ${n()}') }, actions: [{ click: 'button' }], texts: ['Count: 0', 'Count: 1'] },
          ],
        },
      },
      {
        key: 'b',
        type: 'spot_error',
        prompt: `The parent starts with plan "Basic" and the Upgrade button sets it to "Pro". The heading in Badge.svelte should then read PRO, but it keeps saying BASIC. Click the line responsible.\n\n${fence(badge('let label = $state(plan.toUpperCase());'))}`,
        answerKey: { lines: [3] },
        difficulty: 2,
        hints: ['Which declaration reads `plan` only once, at the moment the component is created?'],
        verify: {
          files: { 'App.svelte': badgeParent },
          entry: 'App.svelte',
          as: 'Badge.svelte',
          fix: { line: 3, text: '  let label = $derived(plan.toUpperCase());' },
          actions: [{ click: 'button' }],
          intended: { texts: ['Upgrade BASIC', 'Upgrade PRO'] },
        },
      },
      {
        key: 'c',
        type: 'short_answer',
        prompt: `The Add button is clicked twice. What does the paragraph show? Give the four numbers in order, separated by spaces.\n\n${fence(cartPage)}`,
        answerKey: { accept: ['3 1 21 5', '3, 1, 21, 5'], match: 'text' },
        difficulty: 3,
        hints: ['Two of the four values read `cart` at the moment they are displayed; the other two were taken from it once, when the component was created.'],
        verify: { checks: [{ files: { 'App.svelte': cartPage }, actions: [{ click: 'button' }, { click: 'button' }], texts: ['Add 1 1 5 5', 'Add 2 1 12 5', 'Add 3 1 21 5'] }] },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: `A component declares the state below. Each choice is the full body of an \`$effect\` placed after these declarations. Which effects re-trigger themselves until Svelte aborts with an update-depth error?\n\n${fence(effectDecls)}`,
        choices: [
          'total = items.length * price;',
          'count = count + 1;',
          'latest = count;',
          'history = [...history, count];',
          'if (count > 5) count = 5;',
          'history.push(count);',
        ],
        answerKey: { correct: [1, 3, 5] },
        difficulty: 4,
        hints: ['An effect re-runs when state it reads changes; ask for each choice whether the state it assigns is also one it reads.'],
        verify: {
          checks: [
            { files: { 'App.svelte': effectHost('total = items.length * price;') }, actions: [{ click: 'button' }], texts: ['Next 0 6 0 0', 'Next 1 6 0 0'] },
            { files: { 'App.svelte': effectHost('count = count + 1;') }, error: 'effect_update_depth_exceeded' },
            { files: { 'App.svelte': effectHost('latest = count;') }, actions: [{ click: 'button' }], texts: ['Next 0 0 0 0', 'Next 1 0 1 0'] },
            { files: { 'App.svelte': effectHost('history = [...history, count];') }, error: 'effect_update_depth_exceeded' },
            { files: { 'App.svelte': effectHost('if (count > 5) count = 5;') }, actions: [{ click: 'button' }], texts: ['Next 0 0 0 0', 'Next 1 0 0 0'] },
            { files: { 'App.svelte': effectHost('history.push(count);') }, error: 'effect_update_depth_exceeded' },
          ],
        },
      },
    ],
  },

  // =====================================================================================================
  {
    concept: 'svelte-composition',
    lesson: {
      snippet: `<script>
  import Row from "./Row.svelte";
  let { records, onremove } = $props();
</script>

{#each records as record (record.id)}
  <Row item={record} onremove={() => onremove(record.id)} />
{/each}`,
      verify: {
        entry: 'Host.svelte',
        as: 'App.svelte',
        files: {
          'Host.svelte': `<script>
  import List from './App.svelte';
  let records = $state([{ id: 1, name: 'Ink' }, { id: 2, name: 'Paper' }]);
</script>
<List {records} onremove={(id) => (records = records.filter((r) => r.id !== id))} />`,
          'Row.svelte': `<script>
  let { item, onremove } = $props();
</script>
<span>{item.name}</span>
<button onclick={onremove}>x</button>`,
        },
        actions: [{ click: 'button' }],
        texts: ['Ink xPaper x', 'Paper x'],
      },
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `The learner clicks the first "x" button, next to "draft". Which tags are shown afterwards?\n\n${fence(tagsFile)}`,
        choices: ['`urgent` and `draft`', '`draft` and `urgent`', '`urgent` only', 'all three tags, because `Tag` cannot change the parent\'s list'],
        answerKey: { correct: 2 },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            { files: { 'App.svelte': tagApp, 'Tag.svelte': tagChild }, actions: [{ click: 'button' }], texts: ['draft xurgent xdraft x', 'urgent x'] },
            { files: { 'App.svelte': tagApp, 'Tag.svelte': tagChild }, actions: [{ click: 'button:nth-of-type(2)' }], texts: ['draft xurgent xdraft x', 'draft xdraft x'] },
          ],
        },
      },
      {
        key: 'b',
        type: 'fill_blank',
        prompt: `The parent renders \`<Rating value={score} onrate={(n) => (score = n)} />\` and shows \`Score: {score}\`. Fill the blanks in Rating.svelte so that clicking the fourth button sets the score to 4.\n\n${fence(rating)}`,
        answerKey: { blanks: [['onrate'], ['onrate']] },
        difficulty: 2,
        hints: ['The name must match the attribute the parent puts on `<Rating>`, and the child calls it with the clicked star number.'],
        verify: { files: { 'App.svelte': ratingApp }, entry: 'App.svelte', as: 'Rating.svelte', actions: [{ click: 'button:nth-of-type(4)' }], texts: ['onoffoffoffoff Score: 1', 'ononononoff Score: 4'] },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: `The parent renders \`<Counter bind:count={total} />\` followed by \`<p>Total: {total}</p>\`, with \`total\` declared as \`$state(0)\`. Clicking Add twice shows "Mine: 2" in Counter.svelte, but the parent still says "Total: 0" instead of "Total: 2". Click the line responsible.\n\n${fence(counter)}`,
        answerKey: { lines: [2] },
        difficulty: 3,
        hints: ['Which part of the destructuring says whether the parent may receive the child\'s assignments to `count`?'],
        verify: {
          files: { 'App.svelte': counterApp },
          entry: 'App.svelte',
          as: 'Counter.svelte',
          fix: { line: 2, text: '  let { count = $bindable() } = $props();' },
          actions: [{ click: 'button' }, { click: 'button' }],
          intended: { texts: ['Add Mine: 0 Total: 0', 'Add Mine: 1 Total: 1', 'Add Mine: 2 Total: 2'] },
        },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: `Stepper.svelte shows its \`value\` prop and has a "+" button that calls \`onchange(value + 1)\`. Starting with 2 guests, the learner clicks "+" three times. What number follows "Total:" afterwards?\n\n${fence(guestsApp)}`,
        answerKey: { accept: ['160'], match: 'number' },
        difficulty: 4,
        hints: ['The child only proposes a new value; work out what `Math.min(n, 4)` lets the parent store after each click.'],
        verify: {
          checks: [
            { files: { 'App.svelte': guestsApp, 'Stepper.svelte': stepper }, actions: [{ click: 'button' }, { click: 'button' }, { click: 'button' }], texts: ['2 + Total: 80', '3 + Total: 120', '4 + Total: 160', '4 + Total: 160'] },
          ],
        },
      },
    ],
  },

  // =====================================================================================================
  {
    concept: 'svelte-routing',
    lesson: {
      snippet: `// src/routes/projects/[id]/+page.js
export function load({ params }) {
  return { name: 'Project ' + params.id };
}

// src/routes/projects/[id]/+page.svelte
<script>
  let { data } = $props();
</script>

<svelte:head>
  <title>{data.name}</title>
</svelte:head>
<h1>{data.name}</h1>`,
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `A visitor opens /projects/42/settings. Which file renders the page?\n\n\`\`\`\n${routeTree}\n\`\`\``,
        choices: [
          'src/routes/projects/[id]/+page.svelte',
          'src/routes/settings/[id]/+page.svelte',
          'src/routes/projects/+page.svelte',
          'src/routes/projects/[id]/settings/+page.svelte',
        ],
        answerKey: { correct: 3 },
        difficulty: 1,
        hints: [],
        verify: {
          kit: true,
          reasoning:
            'SvelteKit maps each URL segment to a directory under src/routes; a [id] directory matches any single segment, and the page is the +page.svelte of the directory that matches all segments: /projects/42/settings -> projects/[id]/settings/+page.svelte. The other candidates match /projects/42, /settings/42 and /projects respectively.',
        },
      },
      {
        key: 'b',
        type: 'multi_select',
        prompt: `The project contains only the routes below. Which URLs are rendered by src/routes/shop/[category]/[id]/+page.svelte?\n\n\`\`\`\n${shopTree}\n\`\`\``,
        choices: ['/shop/shoes/17', '/shop/hats/blue-cap', '/shop/shoes', '/shop/shoes/17/reviews', '/shop/17'],
        answerKey: { correct: [0, 1] },
        difficulty: 2,
        hints: [],
        verify: {
          kit: true,
          reasoning:
            'Each [param] directory matches exactly one non-empty path segment, so the route matches URLs of the form /shop/<category>/<id> with no further segments. /shop/shoes and /shop/17 have too few segments (no route exists for them, they give 404; /shop alone is the shop page), and /shop/shoes/17/reviews has one segment too many.',
        },
      },
      {
        key: 'c',
        type: 'short_answer',
        prompt: `A visitor opens /invoices/9. What value does \`nextId\` hold in the returned data? Type it as it would print.\n\n${jsfence(`// src/routes/invoices/[id]/+page.js\nexport function load({ params }) {\n  const nextId = params.id + 1;\n  return { nextId };\n}`)}`,
        answerKey: { accept: ['91', '"91"', "'91'"], match: 'text' },
        difficulty: 3,
        hints: ['Think about what type `params.id` has when it comes out of the URL.'],
        verify: {
          reasoning: 'Route params are always strings extracted from the URL path, so params.id is the string "9" and + concatenates.',
          checks: [{ js: `const load = ({ params }) => ({ nextId: params.id + 1 });\nconsole.log(JSON.stringify(load({ params: { id: '9' } })));`, output: '{"nextId":"91"}' }],
        },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: `A visitor opens /docs/guides/setup/linux. What is \`segments.length\`?\n\n${jsfence(`// src/routes/docs/[...path]/+page.js\nexport function load({ params }) {\n  return { segments: params.path.split('/') };\n}`)}`,
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 4,
        hints: ['A rest parameter captures the remainder of the URL after the part of the path that the route fixes by name.'],
        verify: {
          reasoning: 'For src/routes/docs/[...path], the rest parameter captures everything after /docs as one string: params.path === "guides/setup/linux".',
          checks: [{ js: `const load = ({ params }) => ({ segments: params.path.split('/') });\nconsole.log(load({ params: { path: 'guides/setup/linux' } }).segments.length);`, output: '3' }],
        },
      },
    ],
  },

  // =====================================================================================================
  {
    concept: 'svelte-load',
    lesson: {
      snippet: `// src/routes/inventory/+page.server.js
import { db } from '#lib/server/db.js';

export async function load() {
  return { title: 'Inventory', items: await db.items.all() };
}

// src/routes/inventory/+page.svelte
<script>
  let { data } = $props();
</script>

<h1>{data.title}</h1>
<ul>
  {#each data.items as item (item.id)}
    <li>{item.label}</li>
  {/each}
</ul>`,
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `Which keys does \`data\` have in src/routes/account/+page.svelte?\n\n${jsfence(`// src/routes/+layout.server.js\nexport function load() {\n  return { user: { name: 'Ada' } };\n}\n\n// src/routes/account/+page.server.js\nexport function load() {\n  return { orders: [] };\n}`)}`,
        choices: [
          '`orders` only, because a page\'s data replaces its layout\'s data',
          '`user` and `orders`',
          '`user` only, because the layout runs first and wins',
          '`layout` and `page`, each holding the object its load returned',
        ],
        answerKey: { correct: 1 },
        difficulty: 2,
        hints: [],
        verify: {
          reasoning: 'SvelteKit passes a page the merged data of all layout loads above it plus its own load, merged into one object.',
          checks: [{ js: `const layout = { user: { name: 'Ada' } };\nconst page = { orders: [] };\nconsole.log(Object.keys({ ...layout, ...page }).join(' '));`, output: 'user orders' }],
        },
      },
      {
        key: 'b',
        type: 'short_answer',
        prompt: `On the /pricing page, what does \`data.site.theme\` evaluate to?\n\n${jsfence(`// src/routes/+layout.js\nexport function load() {\n  return { site: { name: 'Inkling', theme: 'dark' } };\n}\n\n// src/routes/pricing/+page.js\nexport function load() {\n  return { site: { name: 'Pricing' } };\n}`)}`,
        answerKey: { accept: ['undefined'], match: 'text' },
        difficulty: 3,
        hints: ['When two loads return the same top-level key, ask whether SvelteKit combines the two values or keeps only one of them.'],
        verify: {
          reasoning: 'Data from layout and page loads is merged key by key at the top level (page keys win); nested objects are not merged, so site is the page\'s object, which has no theme.',
          checks: [{ js: `const layout = { site: { name: 'Inkling', theme: 'dark' } };\nconst page = { site: { name: 'Pricing' } };\nconst data = { ...layout, ...page };\nconsole.log(data.site.theme);`, output: 'undefined' }],
        },
      },
      {
        key: 'c',
        type: 'multi_select',
        prompt: 'A route has both a src/routes/reports/+page.server.js and a src/routes/reports/+page.js, each exporting a `load` function. Which statements are true?',
        choices: [
          'The `load` in +page.server.js may import from `#lib/server` and read private environment variables from `$app/env/private`',
          'When the user navigates to /reports from another page without a full reload, the `load` in +page.js runs in the browser',
          'The `load` in +page.js may import from `#lib/server`, because it also runs on the server',
          'When the user navigates to /reports without a full reload, the `load` in +page.server.js is bundled into the client and runs in the browser',
          'The `load` in +page.js never runs on the server, so it is safe to call browser-only APIs there',
        ],
        answerKey: { correct: [0, 1] },
        difficulty: 3,
        hints: [],
        verify: {
          kit: true,
          reasoning:
            'SvelteKit 3: +page.server.js load runs only on the server (client navigations request its data from the server) and may import #lib/server and $app/env/private; a universal +page.js load runs on the server for the first request and in the browser on client navigation, so importing #lib/server there is a build error and browser-only APIs are unavailable during server rendering.',
        },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: `What does the page render for \`{data.greeting}, {data.user.name}\`?\n\n${jsfence(`// src/routes/+layout.js\nexport function load() {\n  return { user: { name: 'Ada' }, flags: ['beta'] };\n}\n\n// src/routes/inbox/+page.js\nexport async function load({ parent }) {\n  const { user } = await parent();\n  return { greeting: 'Hi ' + user.name, user: { name: 'Guest' } };\n}`)}`,
        answerKey: { accept: ['Hi Ada, Guest', 'Hi Ada Guest'], match: 'text' },
        difficulty: 4,
        hints: ['`parent()` hands the page load the layout\'s data, but the final `data` is still assembled from the returned objects; check which source owns `user` there.'],
        verify: {
          reasoning: 'parent() resolves with the data of parent layout loads, so user.name is "Ada" inside the page load; the page then returns its own user key, which overrides the layout\'s user in the final merged data.',
          checks: [
            {
              js: `const layoutData = { user: { name: 'Ada' }, flags: ['beta'] };\nconst load = async ({ parent }) => {\n  const { user } = await parent();\n  return { greeting: 'Hi ' + user.name, user: { name: 'Guest' } };\n};\nconst pageData = await load({ parent: async () => layoutData });\nconst data = { ...layoutData, ...pageData };\nconsole.log(data.greeting + ', ' + data.user.name);`,
              output: 'Hi Ada, Guest',
            },
          ],
        },
      },
    ],
  },

  // =====================================================================================================
  {
    concept: 'svelte-actions',
    lesson: {
      snippet: `// src/routes/comments/+page.server.js
import { fail } from '@sveltejs/kit';

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const text = data.get('text');
    if (!text) return fail(400, { message: 'Write something first' });
    return { message: 'Posted' };
  }
};

// src/routes/comments/+page.svelte
<script>
  import { enhance } from '$app/forms';
  let { form } = $props();
</script>

<form method="POST" use:enhance>
  <textarea name="text"></textarea>
  <button>Post</button>
</form>
<p>{form?.message}</p>`,
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `A visitor with JavaScript disabled submits the form with an empty title. What does the browser show afterwards?\n\n${ticketsListing}`,
        choices: [
          'The form again, re-rendered from the POST response, with "Title required" below it',
          'A 400 error page, because `fail(400, ...)` is an error status',
          'The form again with no message, because `form` only exists when `use:enhance` is used',
          'The form at the URL /tickets?missing=true, with "Title required" below it',
        ],
        answerKey: { correct: 0 },
        difficulty: 2,
        hints: [],
        verify: {
          reasoning:
            'A plain form POST goes to the default action; fail(400, data) returns the data as an action failure, and SvelteKit renders the page again with that data as the `form` prop (no error page, no redirect), with or without JavaScript.',
          checks: [
            {
              files: {
                'App.svelte': `<script>\n  let { form } = $props();\n</script>\n\n<form method="POST">\n  <input name="title" />\n  <button>Save</button>\n</form>\n{#if form?.missing}<p>Title required</p>{/if}\n{#if form?.saved}<p>Saved {form.saved}</p>{/if}`,
              },
              props: { form: { missing: true } },
              text: 'Save Title required',
            },
          ],
        },
      },
      {
        key: 'b',
        type: 'spot_error',
        prompt: `The default action reads \`data.get('title')\` from the submitted form data and returns \`fail(400, { missing: true })\` when it is empty. After the learner types a title and presses Save, the page always shows "Title required". Click the line responsible.\n\n${fence(`<script>\n  let { form } = $props();\n</script>\n\n<form method="POST">\n  <input id="title" placeholder="Note title" />\n  <button>Save</button>\n</form>\n{#if form?.missing}\n  <p>Title required</p>\n{/if}`)}`,
        answerKey: { lines: [6] },
        difficulty: 2,
        hints: ['Look at which attribute a browser uses as the key when it builds the form data for a submission.'],
        verify: {
          fix: { line: 6, text: '  <input id="title" name="title" placeholder="Note title" />' },
          intended: { html: '<form method="POST"><input id="title" name="title" placeholder="Note title"><button>Save</button></form>' },
        },
      },
      {
        key: 'c',
        type: 'multi_select',
        prompt: `JavaScript is on. The visitor submits "ana.example.com" (no "@"). Which statements are true once the response arrives?\n\n${jsfence(`// src/routes/subscribe/+page.server.js\nimport { fail } from '@sveltejs/kit';\n\nexport const actions = {\n  default: async ({ request }) => {\n    const data = await request.formData();\n    const email = String(data.get('email') ?? '');\n    if (!email.includes('@')) return fail(400, { email, error: 'Invalid email' });\n    return { success: true };\n  }\n};`)}\n\nThe page (+page.svelte) declares \`let { form } = $props();\` and renders \`<form method="POST" use:enhance>\` with an input \`name="email"\`, plus \`{#if form?.error}<p>{form.error}</p>{/if}\`.`,
        choices: [
          '`form` becomes `{ email: "ana.example.com", error: "Invalid email" }` and the error paragraph appears',
          'The browser stays on the same document; the page is not reloaded',
          'The page\'s `data` prop is replaced by the `fail` payload',
          'The response is handed to the nearest `+error.svelte` because its status is 400',
          '`use:enhance` ignores failed submissions, so the browser performs a full-page POST',
        ],
        answerKey: { correct: [0, 1] },
        difficulty: 3,
        hints: [],
        verify: {
          kit: true,
          reasoning:
            'With use:enhance the form is submitted with fetch; an ActionResult of type "failure" is applied to the page via applyAction, which updates the `form` prop (and page.form) and status without navigation. `data` comes from load functions, and failures are not routed to +error.svelte (only thrown errors / error() are).',
        },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: `A form with action="?/add" and use:enhance is submitted three times with the titles "Tea", "   " (spaces only) and "Rice". After the last response, how many todos does the page list?\n\n${jsfence(`// src/routes/todos/+page.server.js\nimport { fail } from '@sveltejs/kit';\n\nconst todos = ['Buy milk', 'Call Ana'];\n\nexport function load() {\n  return { todos: [...todos] };\n}\n\nexport const actions = {\n  add: async ({ request }) => {\n    const data = await request.formData();\n    const title = data.get('title')?.trim();\n    if (!title) return fail(400, { title });\n    todos.push(title);\n    return { success: true };\n  }\n};`)}`,
        answerKey: { accept: ['4'], match: 'number' },
        difficulty: 4,
        hints: ['Decide for each submission whether `todos.push` is reached, and remember that `use:enhance` re-runs load after a successful action.'],
        verify: {
          reasoning: 'After a successful action, use:enhance (default update) invalidates all load data, so the list re-reads the server array; the failed submission leaves it unchanged.',
          checks: [
            {
              js: `const todos = ['Buy milk', 'Call Ana'];\nconst load = () => ({ todos: [...todos] });\nconst add = (raw) => {\n  const title = raw?.trim();\n  if (!title) return { status: 400 };\n  todos.push(title);\n  return { success: true };\n};\nlet data = load();\nfor (const raw of ['Tea', '   ', 'Rice']) {\n  const result = add(raw);\n  if (result.success) data = load();\n}\nconsole.log(data.todos.length);`,
              output: '4',
            },
          ],
        },
      },
    ],
  },

  // =====================================================================================================
  {
    concept: 'svelte-server',
    lesson: {
      mentalModel:
        'Server-only modules keep database access, credentials, and other private logic out of browser bundles. `+server.js` endpoints return HTTP responses, hooks wrap request handling, and `src/lib/server` (imported as `#lib/server/...`; SvelteKit 3 replaced `$lib` with the `#lib` subpath import) holds private library code. Private environment variables are declared in `src/env.js` and read from `$app/env/private`, which client code cannot import either.',
      snippet: `// src/lib/server/db.js
export const db = { users: { count: async () => 3 } };

// src/routes/api/health/+server.js
import { json } from '@sveltejs/kit';
import { db } from '#lib/server/db.js';

export async function GET() {
  return json({ status: 'ok', users: await db.users.count() });
}`,
      gotcha:
        'The server-only guarantee holds only while client code never reaches the module: importing `#lib/server/...` from a `+page.svelte` or `+page.js` fails the build instead of leaking it.',
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `A client sends \`DELETE /api/notes\`. How does SvelteKit respond?\n\n${jsfence(`// src/routes/api/notes/+server.js\nimport { json } from '@sveltejs/kit';\n\nexport async function GET() {\n  return json(await listNotes());\n}\n\nexport async function POST({ request }) {\n  const note = await request.json();\n  return json(await saveNote(note), { status: 201 });\n}`)}`,
        choices: [
          '404 Not Found, because the route has no DELETE handler',
          'It runs `GET`, the closest exported handler',
          '405 Method Not Allowed',
          '500 Internal Server Error, because the handler is missing',
        ],
        answerKey: { correct: 2 },
        difficulty: 1,
        hints: [],
        verify: {
          kit: true,
          reasoning: 'SvelteKit 3: a +server.js route only answers the HTTP methods it exports (GET, POST, ...); a request with any other method gets 405 Method Not Allowed (HEAD falls back to GET, OPTIONS is answered automatically).',
        },
      },
      {
        key: 'b',
        type: 'multi_select',
        prompt: 'The project has a module src/lib/server/db.js. Which of these files may import from `#lib/server/db.js` without breaking the build? (src/lib/format.js is also imported by src/routes/+page.svelte.)',
        choices: [
          'src/routes/orders/+page.server.js',
          'src/routes/orders/+page.svelte',
          'src/routes/api/orders/+server.js',
          'src/routes/orders/+page.js',
          'src/hooks.server.js',
          'src/lib/format.js',
        ],
        answerKey: { correct: [0, 2, 4] },
        difficulty: 2,
        hints: [],
        verify: {
          kit: true,
          reasoning:
            'SvelteKit refuses to bundle modules in a server/ directory such as src/lib/server (and *.server.js modules, $app/env/private) into code that can run in the browser. +page.server.js, +server.js and hooks.server.js are server-only entry points, so they may import it. +page.svelte and universal +page.js are in the client module graph, and so is src/lib/format.js here because +page.svelte imports it.',
        },
      },
      {
        key: 'c',
        type: 'mcq',
        prompt: `A signed-in visitor (valid session cookie) opens /account. What name does the page's data contain?\n\n${jsfence(`// src/hooks.server.js\nexport async function handle({ event, resolve }) {\n  const response = await resolve(event);\n  event.locals.user = await findUser(event.cookies.get('session'));\n  return response;\n}\n\n// src/routes/account/+page.server.js\nexport function load({ locals }) {\n  return { name: locals.user?.name ?? 'guest' };\n}`)}`,
        choices: [
          'The signed-in user\'s name',
          '"guest", because `resolve(event)` runs the load before `locals.user` is assigned',
          'No data at all: `locals` is undefined inside `load`',
          '"guest" on the first request, and the user\'s name from the second request on',
        ],
        answerKey: { correct: 1 },
        difficulty: 3,
        hints: [],
        verify: {
          reasoning: '`resolve(event)` is what renders the route, including running its server load; `event.locals` is created per request, so anything assigned after resolve returns is not visible to load.',
          checks: [
            {
              js: `const load = ({ locals }) => ({ name: locals.user?.name ?? 'guest' });\nconst run = async (assignFirst) => {\n  const event = { locals: {} };\n  let data;\n  const resolve = async (e) => { data = load(e); return 'response'; };\n  const handle = async ({ event, resolve }) => {\n    if (assignFirst) event.locals.user = { name: 'Ada' };\n    const response = await resolve(event);\n    if (!assignFirst) event.locals.user = { name: 'Ada' };\n    return response;\n  };\n  await handle({ event, resolve });\n  return data.name;\n};\nconsole.log(await run(false));\nconsole.log(await run(true));`,
              output: 'guest\nAda',
            },
          ],
        },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: `A client posts these four JSON bodies one after another: {"qty": 3}, {"qty": "3"}, {"qty": 0}, {"qty": 2}. How many of the responses have status 201?\n\n${jsfence(`// src/routes/api/total/+server.js\nimport { json } from '@sveltejs/kit';\n\nconst PRICE = 12;\n\nexport async function POST({ request }) {\n  const { qty } = await request.json();\n  if (!Number.isInteger(qty) || qty < 1) {\n    return json({ error: 'qty must be a positive integer' }, { status: 400 });\n  }\n  return json({ total: qty * PRICE }, { status: 201 });\n}`)}`,
        answerKey: { accept: ['2'], match: 'number' },
        difficulty: 4,
        hints: ['JSON keeps the difference between the number 3 and the string "3"; check each body against `Number.isInteger`.'],
        verify: {
          checks: [
            {
              js: `const json = (body, init = {}) => ({ status: init.status ?? 200, body });\nconst PRICE = 12;\nasync function POST(text) {\n  const { qty } = JSON.parse(text);\n  if (!Number.isInteger(qty) || qty < 1) return json({ error: 'qty must be a positive integer' }, { status: 400 });\n  return json({ total: qty * PRICE }, { status: 201 });\n}\nconst statuses = [];\nfor (const body of ['{"qty": 3}', '{"qty": "3"}', '{"qty": 0}', '{"qty": 2}']) statuses.push((await POST(body)).status);\nconsole.log(statuses.join(' ') + ' => ' + statuses.filter((s) => s === 201).length + ' created');`,
              output: '201 400 400 201 => 2 created',
            },
          ],
        },
      },
    ],
  },

  // =====================================================================================================
  {
    concept: 'svelte-errors',
    lesson: {
      mentalModel:
        'Inside a `load` function or an action, `error(status, message)` and `redirect(status, location)` end the function immediately; SvelteKit throws them for you, so no `throw` keyword is needed. The framework then renders the nearest `+error.svelte` with that status, or sends the redirect response.',
      snippet: `// src/routes/projects/[id]/+page.server.js
import { error, redirect } from '@sveltejs/kit';

export function load({ locals, params }) {
  if (!locals.user) redirect(303, '/login');
  const project = locals.user.projects.find((p) => p.id === params.id);
  if (!project) error(404, 'Project not found');
  return { project };
}`,
      gotcha:
        'Because these helpers work by throwing, a surrounding `try/catch` swallows them unless it rethrows; use the helpers for expected outcomes, not for bugs you want to hide.',
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `A visitor opens /blog/missing, and no post has that slug. What happens?\n\n${jsfence(`// src/routes/blog/[slug]/+page.server.js\nimport { error } from '@sveltejs/kit';\nimport { posts } from '#lib/server/posts.js';\n\nexport function load({ params }) {\n  const post = posts.find((p) => p.slug === params.slug);\n  if (!post) error(404, 'Post not found');\n  return { title: post.title };\n}`)}`,
        choices: [
          'The page renders with `data.title` undefined',
          'A TypeError for `post.title` turns into a 500 response',
          'The load returns undefined and SvelteKit redirects to /',
          'The load stops at `error(...)` and SvelteKit renders the error page with status 404 and "Post not found"',
        ],
        answerKey: { correct: 3 },
        difficulty: 1,
        hints: [],
        verify: {
          reasoning: 'In SvelteKit 3, error() throws an HttpError itself; the line after it never runs, so post.title is never read. SvelteKit renders the nearest +error.svelte with status 404 and the message.',
          checks: [
            {
              js: `class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }\nconst error = (status, message) => { throw new HttpError(status, message); };\nconst posts = [{ slug: 'intro', title: 'Intro' }];\nfunction load({ params }) {\n  const post = posts.find((p) => p.slug === params.slug);\n  if (!post) error(404, 'Post not found');\n  return { title: post.title };\n}\ntry { load({ params: { slug: 'missing' } }); } catch (e) { console.log(e.status + ' ' + e.message); }`,
              output: '404 Post not found',
            },
          ],
        },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: `The load of src/routes/blog/[slug]/+page.server.js calls \`error(404, 'Post not found')\`. Which file renders the error page?\n\n\`\`\`\nsrc/\n├── error.html\n└── routes/\n    ├── +error.svelte\n    ├── +layout.svelte\n    └── blog/\n        ├── +error.svelte\n        └── [slug]/\n            └── +page.server.js\n\`\`\``,
        choices: [
          'src/routes/+error.svelte',
          'src/routes/blog/+error.svelte',
          'src/error.html',
          'None of them: the browser shows its own 404 page',
        ],
        answerKey: { correct: 1 },
        difficulty: 2,
        hints: [],
        verify: {
          kit: true,
          reasoning:
            'For an error thrown while loading a page, SvelteKit renders the closest +error.svelte, searching from the failing route\'s directory upward: blog/[slug] has none, so src/routes/blog/+error.svelte is used. src/error.html is only the fallback when no +error.svelte can render (for example errors in the root layout or hooks).',
        },
      },
      {
        key: 'c',
        type: 'short_answer',
        prompt: `findInvoice resolves to null for the id 999 (it finds nothing, and no database error occurs). Which HTTP status code does the visitor of /invoices/999 get?\n\n${jsfence(`// src/routes/invoices/[id]/+page.server.js\nimport { error } from '@sveltejs/kit';\nimport { findInvoice } from '#lib/server/invoices.js';\n\nexport async function load({ params }) {\n  try {\n    const invoice = await findInvoice(params.id);\n    if (!invoice) error(404, 'Invoice not found');\n    return { invoice };\n  } catch {\n    error(500, 'Could not load invoice');\n  }\n}`)}`,
        answerKey: { accept: ['500'], match: 'number' },
        difficulty: 3,
        hints: ['Follow where the 404 error goes after it is raised inside the `try` block.'],
        verify: {
          reasoning: 'error() works by throwing; inside try, the HttpError(404) is caught by the catch clause, which raises a new error(500).',
          checks: [
            {
              js: `class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }\nconst error = (status, message) => { throw new HttpError(status, message); };\nconst findInvoice = async () => null;\nasync function load({ params }) {\n  try {\n    const invoice = await findInvoice(params.id);\n    if (!invoice) error(404, 'Invoice not found');\n    return { invoice };\n  } catch {\n    error(500, 'Could not load invoice');\n  }\n}\ntry { await load({ params: { id: '999' } }); } catch (e) { console.log(e.status); }`,
              output: '500',
            },
          ],
        },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: `Which statements about this load function are true?\n\n${jsfence(`// src/routes/billing/+page.server.js  (also used for /admin/users in this exercise)\nimport { error, redirect } from '@sveltejs/kit';\n\nexport function load({ locals, url }) {\n  if (!locals.user) redirect(303, '/login?next=' + url.pathname);\n  if (url.pathname.startsWith('/admin') && locals.user.role !== 'admin') error(403, 'Admins only');\n  return { user: locals.user };\n}`)}`,
        choices: [
          'An anonymous visitor at /billing is redirected to /login?next=/billing',
          'A signed-in member (role "member") at /admin/users gets a 403 error page',
          'An admin at /admin/users receives `data.user`',
          'An anonymous visitor at /admin/users gets a 403 error page',
          'A signed-in member at /billing is redirected to /login',
        ],
        answerKey: { correct: [0, 1, 2] },
        difficulty: 4,
        hints: [],
        verify: {
          reasoning: 'redirect() and error() end the function when called, so the first matching guard decides the outcome; the redirect guard comes first.',
          checks: [
            {
              js: `class Redirect { constructor(status, location) { this.status = status; this.location = location; } }\nclass HttpError { constructor(status) { this.status = status; } }\nconst redirect = (s, l) => { throw new Redirect(s, l); };\nconst error = (s) => { throw new HttpError(s); };\nfunction load({ locals, url }) {\n  if (!locals.user) redirect(303, '/login?next=' + url.pathname);\n  if (url.pathname.startsWith('/admin') && locals.user.role !== 'admin') error(403, 'Admins only');\n  return { user: locals.user };\n}\nconst cases = [\n  ['anonymous /billing', {}, '/billing'],\n  ['member /admin/users', { user: { role: 'member' } }, '/admin/users'],\n  ['admin /admin/users', { user: { role: 'admin' } }, '/admin/users'],\n  ['anonymous /admin/users', {}, '/admin/users'],\n  ['member /billing', { user: { role: 'member' } }, '/billing'],\n];\nfor (const [label, locals, path] of cases) {\n  try {\n    const data = load({ locals, url: { pathname: path } });\n    console.log(label + ': data.user.role=' + data.user.role);\n  } catch (e) {\n    console.log(label + ': ' + e.status + (e.location ? ' ' + e.location : ''));\n  }\n}`,
              output:
                'anonymous /billing: 303 /login?next=/billing\nmember /admin/users: 403\nadmin /admin/users: data.user.role=admin\nanonymous /admin/users: 303 /login?next=/admin/users\nmember /billing: data.user.role=member',
            },
          ],
        },
      },
    ],
  },

  // =====================================================================================================
  {
    concept: 'svelte-invalidation',
    lesson: {
      snippet: `// src/routes/board/+page.js
export async function load({ fetch, depends }) {
  depends('app:board');
  const res = await fetch('/api/cards');
  return { cards: await res.json() };
}

// src/routes/board/+page.svelte
<script>
  import { invalidate } from '$app/navigation';
  let { data } = $props();
</script>

<button onclick={() => invalidate('app:board')}>Refresh</button>
<ul>
  {#each data.cards as card (card.id)}
    <li>{card.title}</li>
  {/each}
</ul>`,
    },
    questions: [
      {
        key: 'a',
        type: 'multi_select',
        prompt: `The visitor is on /shop and the page calls \`invalidate('app:cart')\`. Assume none of these loads reads \`params\`, \`url\` or calls \`fetch\`. Which load functions run again?\n\n${jsfence(`// src/routes/+layout.js\nexport function load({ depends }) {\n  depends('app:cart');\n  return { cart: readCart() };\n}\n\n// src/routes/shop/+layout.js\nexport function load({ depends }) {\n  depends('app:filters');\n  return { filters: readFilters() };\n}\n\n// src/routes/shop/+page.js\nexport function load({ depends }) {\n  depends('app:cart');\n  return { products: readProducts() };\n}`)}`,
        choices: [
          'The load in src/routes/+layout.js',
          'The load in src/routes/shop/+layout.js',
          'The load in src/routes/shop/+page.js',
          'None of them until the visitor navigates to another page',
        ],
        answerKey: { correct: [0, 2] },
        difficulty: 2,
        hints: [],
        verify: {
          reasoning: 'invalidate(key) marks every load that registered that key with depends(key) as stale and reruns exactly those; loads that did not register it keep their previous result.',
          checks: [
            {
              js: `const loads = [\n  { file: 'src/routes/+layout.js', deps: ['app:cart'] },\n  { file: 'src/routes/shop/+layout.js', deps: ['app:filters'] },\n  { file: 'src/routes/shop/+page.js', deps: ['app:cart'] },\n];\nfor (const l of loads.filter((l) => l.deps.includes('app:cart'))) console.log('rerun ' + l.file);`,
              output: 'rerun src/routes/+layout.js\nrerun src/routes/shop/+page.js',
            },
          ],
        },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: `Which call makes this load run again?\n\n${jsfence(`// src/routes/tasks/+page.js\nexport async function load({ fetch }) {\n  const res = await fetch('/api/tasks?status=open');\n  return { tasks: await res.json() };\n}`)}`,
        choices: [
          "`invalidate('app:tasks')`",
          "`invalidate('/api/tasks')`",
          "`invalidate('/api/tasks?status=open')`",
          "`invalidate('/tasks')`",
        ],
        answerKey: { correct: 2 },
        difficulty: 2,
        hints: [],
        verify: {
          kit: true,
          reasoning:
            'A fetch made through the load function\'s `fetch` registers the full request URL as a dependency, and invalidate(url) reruns loads whose registered URL equals the given one (resolved against the current page), including the query string. No depends(\'app:tasks\') exists; /api/tasks and /tasks are different URLs.',
        },
      },
      {
        key: 'c',
        type: 'mcq',
        prompt: `The board's load calls \`depends('app:board')\` and reads the cards from the server. After the learner clicks "Add card", the new card often does not show until a later refresh. Why?\n\n${fence(`<script>\n  import { invalidate } from '$app/navigation';\n\n  async function addCard() {\n    fetch('/api/cards', { method: 'POST', body: JSON.stringify({ title: 'New' }) });\n    await invalidate('app:board');\n  }\n</script>\n\n<button onclick={addCard}>Add card</button>`)}`,
        choices: [
          '`invalidate` reruns the load straight away, possibly before the POST has finished',
          '`invalidate` only marks the load as stale; it reruns on the next navigation',
          'A POST request cannot trigger a rerun of a load that uses `depends`',
          'Keys passed to `invalidate` must be full URLs, so `app:board` never matches',
        ],
        answerKey: { correct: 0 },
        difficulty: 3,
        hints: [],
        verify: {
          kit: true,
          reasoning:
            'invalidate(key) reruns the dependent loads immediately and resolves when they finish; it does not wait for or perform the mutation. The POST is not awaited, so the rerun can read the server before the card is stored. Keys of the form app:... are valid custom identifiers.',
        },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: `The visitor loads /boards/1 (the initial runs are not counted). Then (1) follows a link to /boards/2, (2) the page calls \`invalidate('app:session')\`, and (3) follows a link to /boards/3. Both loads are universal and log one line each time they run. How many lines are logged in total during steps 1 to 3?\n\n${jsfence(`// src/routes/boards/+layout.js\nexport function load({ depends }) {\n  depends('app:session');\n  console.log('layout load');\n  return { user: readUser() };\n}\n\n// src/routes/boards/[id]/+page.js\nexport function load({ params }) {\n  console.log('page load ' + params.id);\n  return { board: readBoard(params.id) };\n}`)}`,
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 4,
        hints: ['For each step, check which of the two loads depends on what changed: the `id` param, or the `app:session` key.'],
        verify: {
          reasoning:
            'SvelteKit reruns a load only if something it depends on changed: params it read (the page load reads params.id; the layout load reads none), url properties it read, or an invalidated depends()/fetch key. Step 1: id changed, only the page load runs. Step 2: only the layout load registered app:session. Step 3: only the page load runs.',
          checks: [
            {
              js: `const loads = [\n  { name: 'layout load', reads: [], deps: ['app:session'] },\n  { name: 'page load', reads: ['id'], deps: [] },\n];\nconst log = [];\nconst navigate = (changed) => { for (const l of loads) if (l.reads.some((p) => changed.includes(p))) log.push(l.name); };\nconst invalidate = (key) => { for (const l of loads) if (l.deps.includes(key)) log.push(l.name); };\nnavigate(['id']);\ninvalidate('app:session');\nnavigate(['id']);\nconsole.log(log.length + ' lines: ' + log.join(', '));`,
              output: '3 lines: page load, layout load, page load',
            },
          ],
        },
      },
    ],
  },
];
