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

// A stub that also reports the first and last offset a custom css() function asks for.
const KANIM = `Element.prototype.animate = function (keyframes, options) {
  const a = { playState: 'running', currentTime: 0, onfinish: null, cancel() { this.playState = 'idle'; } };
  const px = (f) => /translate[XY]\\(([\\d.]+)px/.exec(f.transform)[1];
  if (options.duration > 0) console.log(px(keyframes[0]) + ' ' + px(keyframes[keyframes.length - 1]));
  setTimeout(() => { if (a.playState === 'running') { a.playState = 'finished'; a.onfinish && a.onfinish(); } }, options.duration);
  return a;
};`;
const ktfiles = (child) => ({ 'App.svelte': WRAP, 'anim.js': KANIM, 'Child.svelte': child });

const slideInCode = `<script>
  let open = $state(false);
  function slideIn(node, { distance }) {
    return { duration: 200, css: (t, u) => 'transform: translateX(' + u * distance + 'px)' };
  }
</script>

<button onclick={() => (open = true)}>Open</button>
{#if open}<p in:slideIn={{ distance: 30 }}>Hello</p>{/if}`;

const flipBlank = `<script>
  import { ___ } from 'svelte/animate';
  let steps = $state(['Plan', 'Build', 'Test']);
</script>

<button onclick={() => steps.reverse()}>Flip order</button>
{#each steps as step (step)}
  <p animate:___={{ duration: 200 }}>{step}</p>
{/each}`;

// Panel in a parent {#if}: version 1 puts the transition on the component's root element, version 2 inside its own block.
const fadePanelApp = `<script>
  import Panel from './Panel.svelte';
  let show = $state(true);
</script>

<button onclick={() => (show = !show)}>Toggle</button>
{#if show}
  <Panel />
{/if}`;
const panelRoot = `<script>
  import { fade } from 'svelte/transition';
</script>

<p transition:fade={{ duration: 300 }}>Panel</p>`;
const panelInner = `<script>
  import { fade } from 'svelte/transition';
  let open = $state(true);
</script>

<button onclick={() => (open = !open)}>Close</button>
{#if open}
  <p transition:fade={{ duration: 300 }}>Panel</p>
{/if}`;
const panelHost = `<script>import './anim.js'; import App from './App.svelte';</script><App />`;
const panelFiles = (panel) => ({ 'Host.svelte': panelHost, 'anim.js': ANIM, 'App.svelte': fadePanelApp, 'Panel.svelte': panel });
const panelFence = `<!-- App.svelte -->\n${fadePanelApp}\n\n<!-- Panel.svelte, version 1 -->\n${panelRoot}\n\n<!-- Panel.svelte, version 2 -->\n${panelInner}`;

const chime = `<script>
  let open = $state(true);
  let plays = 0;
  function chime(node) {
    console.log('chime run ' + ++plays);
    return { duration: 40 };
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

const loopLog = `<script>
  import { untrack } from 'svelte';
  let count = $state(0);
  let log = $state([]);

  $effect(() => {
    log.push(count);
  });
</script>

<button onclick={() => count++}>+</button>
<p>{log.join(',')}</p>`;

const loopStack = `<script>
  import { untrack } from 'svelte';
  class Stack {
    items = $state([]);
    add(value) {
      this.items.push(value);
    }
  }
  const stack = new Stack();
  let count = $state(0);

  $effect(() => {
    stack.add(count);
  });
</script>

<button onclick={() => count++}>+</button>
<p>{stack.items.join(',')}</p>`;

const taxCopy = `<script>
  let price = $state(5);
  let twice = price * 2;
</script>

<button onclick={() => price++}>Raise</button>
<p>{price} {twice}</p>`;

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

const pickFiles = `<!-- Item.svelte -->
<script>
  let { name, onpick } = $props();
</script>

<button onclick={() => onpick(name)}>{name}</button>

<!-- Menu.svelte -->
<script>
  import Item from './Item.svelte';
  let { items, onpick } = $props();
</script>

{#each items as name}
  <Item {name} onpick={(n) => onpick(n + '!')} />
{/each}

<!-- App.svelte -->
<script>
  import Menu from './Menu.svelte';
  let log = $state([]);
</script>

<Menu items={['Tea', 'Cake']} onpick={(n) => log.push(n)} />
<p>{log.join(' ')}</p>`;
const pickItem = `<script>
  let { name, onpick } = $props();
</script>

<button onclick={() => onpick(name)}>{name}</button>`;
const pickMenu = `<script>
  import Item from './Item.svelte';
  let { items, onpick } = $props();
</script>

{#each items as name}
  <Item {name} onpick={(n) => onpick(n + '!')} />
{/each}`;
const pickApp = `<script>
  import Menu from './Menu.svelte';
  let log = $state([]);
</script>

<Menu items={['Tea', 'Cake']} onpick={(n) => log.push(n)} />
<p>{log.join(' ')}</p>`;

const panelPass = `<script>
  import Field from './Field.svelte';
  let { city = $bindable() } = $props();
</script>

<Field {city} />`;
const panelApp = `<script>
  import Panel from './Panel.svelte';
  let city = $state('Oslo');
</script>

<Panel bind:city />
<p>City: {city}</p>`;
const cityField = `<script>
  let { city = $bindable() } = $props();
</script>

<input bind:value={city} />`;

const traceFiles = `<!-- Row.svelte -->
<script>
  let { item, onremove } = $props();
</script>

<button onclick={() => onremove(item.id)}>{item.name}</button>

<!-- List.svelte -->
<script>
  import Row from './Row.svelte';
  let { items, onremove } = $props();
</script>

{#each items as item (item.id)}
  <Row {item} {onremove} />
{/each}

<!-- Summary.svelte -->
<script>
  let { count } = $props();
</script>

<p>{count} left</p>

<!-- App.svelte -->
<script>
  import List from './List.svelte';
  import Summary from './Summary.svelte';
  let items = $state([{ id: 1, name: 'Ink' }, { id: 2, name: 'Paper' }]);
  function remove(id) {
    items = items.filter((i) => i.id !== id);
  }
</script>

<List {items} onremove={remove} />
<Summary count={items.length} />`;
// The same files with a console.log in each place that decides or shows something, to record the order of the run.
const traceVerify = {
  'Row.svelte': `<script>
  let { item, onremove } = $props();
</script>

<button onclick={() => { console.log('Row'); onremove(item.id); }}>{item.name}</button>`,
  'List.svelte': `<script>
  import Row from './Row.svelte';
  let { items, onremove } = $props();
</script>

{#each items as item (item.id)}
  <Row {item} {onremove} />
{/each}`,
  'Summary.svelte': `<script>
  let { count } = $props();
  $effect(() => console.log('Summary ' + count));
</script>

<p>{count} left</p>`,
  'App.svelte': `<script>
  import List from './List.svelte';
  import Summary from './Summary.svelte';
  let items = $state([{ id: 1, name: 'Ink' }, { id: 2, name: 'Paper' }]);
  function remove(id) {
    console.log('App');
    items = items.filter((i) => i.id !== id);
  }
</script>

<List {items} onremove={remove} />
<Summary count={items.length} />`,
};

const hitsFiles = `<!-- Counter.svelte -->
<script>
  let { stats } = $props();
</script>

<button onclick={() => stats.hits++}>Hit</button>

<!-- App.svelte -->
<script>
  import Counter from './Counter.svelte';
  let stats = $state({ hits: 0 });
</script>

<Counter {stats} />
<p>Hits: {stats.hits}</p>`;
const hitsChild = `<script>
  let { stats } = $props();
</script>

<button onclick={() => stats.hits++}>Hit</button>`;
const hitsApp = `<script>
  import Counter from './Counter.svelte';
  let stats = $state({ hits: 0 });
</script>

<Counter {stats} />
<p>Hits: {stats.hits}</p>`;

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

// Stand-ins for SvelteKit modules, so a check can run a route file as written (imports included) under Node.
const untrackedLoad = `// src/routes/+layout.js
export function load({ url, untrack }) {
  const tab = url.searchParams.get('tab') ?? 'intro';
  const where = untrack(() => url.pathname);
  return { tab, where };
}`;
const projectTree = `src/routes/
├── +page.svelte
├── orders/
│   ├── +page.svelte
│   ├── +page.server.js
│   └── +error.svelte
└── api/
    └── orders/
        └── +server.js`;
const cartModule = `// src/routes/cart/cart.js
import { price } from '#lib/format';
import { items } from './items.js';

export const total = items.reduce((sum, n) => sum + n, 0);
console.log(price(total));`;
const LIB_FILES = {
  'app/package.json': '{"type":"module","imports":{"#lib/*":"./src/lib/*"}}',
  'app/src/lib/format.js': "export const price = (n) => '$' + n.toFixed(2);",
  'app/src/routes/cart/items.js': 'export const items = [4, 7.5];',
};
const envBlank = `// src/env.js
import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
  DATABASE_URL: {},
  SITE_NAME: { ___: true },
});`;
const ENV_STUB = {
  'node_modules/@sveltejs/kit/package.json': '{"name":"@sveltejs/kit","type":"module","exports":{"./env":"./env.js"}}',
  'node_modules/@sveltejs/kit/env.js': 'export const defineEnvVars = (variables) => variables;',
};
const serverStats = `// src/routes/stats/+page.server.js
let views = 0;

export function load({ locals }) {
  views += 1;
  locals.seen = (locals.seen ?? 0) + 1;
  return { views, seen: locals.seen };
}`;
const KIT_STUB = {
  'node_modules/@sveltejs/kit/package.json': '{"name":"@sveltejs/kit","type":"module","exports":{".":"./index.js","./hooks":"./hooks.js"}}',
  'node_modules/@sveltejs/kit/index.js': `export class HttpError { constructor(status, message) { this.status = status; this.body = { message }; } }
export class Redirect { constructor(status, location) { this.status = status; this.location = location; } }
export const error = (status, message) => { throw new HttpError(status, message); };
export const redirect = (status, location) => { throw new Redirect(status, location); };
export const isHttpError = (e) => e instanceof HttpError;
export const isRedirect = (e) => e instanceof Redirect;
export const fail = (status, data) => ({ status, data });`,
  'node_modules/@sveltejs/kit/hooks.js': `export const sequence = (...handlers) => ({ event, resolve }) => handlers.reduceRight((next, h) => (e) => h({ event: e, resolve: next }), resolve)(event);`,
};
const NAV_STUB = {
  'node_modules/$app/package.json': '{"name":"$app","type":"module","exports":{"./navigation":"./navigation.js"}}',
  'node_modules/$app/navigation.js': `export const invalidate = (test) => console.log(['/api/cards?col=todo', '/api/cards/7', '/api/users'].map((p) => test(new URL(p, 'http://localhost'))).join(' '));`,
};
const fenceTree = (tree) => '```\n' + tree + '\n```';
const itemsTree = `src/routes/items/
├── [id=integer]/
│   └── +page.svelte
└── [slug]/
    └── +page.svelte`;
const groupTree = `src/routes/
├── +layout.svelte
├── (app)/
│   ├── +layout.svelte
│   ├── dashboard/
│   │   └── +page.svelte
│   └── settings/
│       └── +page@.svelte
└── (shop)/
    └── cart/
        └── +page.svelte`;
const errorTree = `src/
├── error.html
└── routes/
    ├── +error.svelte
    ├── +layout.server.js
    └── shop/
        ├── +error.svelte
        ├── +layout.server.js
        └── [id]/
            ├── +error.svelte
            └── +page.server.js`;
const adminTree = `src/routes/admin/
├── +layout.server.js   // load: redirect(303, '/login') when locals.user is missing
├── +page.svelte
└── api/
    └── +server.js      // GET returns { orders: [] } and never looks at locals.user`;
const seqCode = `// src/hooks.server.js
import { sequence } from '@sveltejs/kit/hooks';

const authenticate = async ({ event, resolve }) => {
  event.locals.user = { name: 'Ana' };
  return resolve(event);
};
const greet = async ({ event, resolve }) => {
  event.locals.hello = 'Hi ' + (event.locals.user?.name ?? 'guest');
  return resolve(event);
};

export const handle = sequence(greet, authenticate);

// src/routes/account/+page.server.js
export function load({ locals }) {
  return { hello: locals.hello };
}`;
const guardCode = `// src/routes/admin/+layout.server.js
import { error, redirect } from '@sveltejs/kit';

export function load({ locals, url }) {
  if (!locals.user) {
    redirect(303, '/login?next=' + encodeURIComponent(url.pathname));
  }
  if (locals.user.role !== 'admin') error(403, 'Admins only');
  return { user: locals.user };
}`;
const dashCode = `// src/routes/dashboard/+page.server.js
import { error, isRedirect, redirect } from '@sveltejs/kit';

const sessions = new Map([['abc', { name: 'Ana' }]]);

export function load({ cookies }) {
  try {
    const user = sessions.get(cookies.get('session'));
    if (!user) redirect(303, '/login');
    return { user };
  } catch (e) {
    error(500, 'Session lookup failed');
  }
}`;
const usersCode = `// src/routes/users/[id]/+page.server.js
import { error, isHttpError } from '@sveltejs/kit';
import { findUser } from '#lib/server/users.js';

export async function load({ params }) {
  try {
    const user = await findUser(params.id);
    if (!user) error(404, 'No such user');
    return { user };
  } catch (e) {
    if (isHttpError(e)) throw e;
    error(502, 'User service failed');
  }
}`;

// ---- svelte-frontier: async, custom elements and legacy syntax are compiled with `compile()` in a module probe, since the build's mount call
// does not set the experimental flags and jsdom has no custom element registry for them.
const probeCompile = (src, body) => `import { compile } from 'svelte/compiler';\nconst src = ${JSON.stringify(src)};\n${body}`;
const frontierBoundary = `<script>
  let id = $state(1);
</script>

<svelte:boundary>
  <p>{(await getUser(id)).name}</p>
  {#snippet pending()}<p>loading...</p>{/snippet}
</svelte:boundary>`;
const frontierBlank = `import { compile } from 'svelte/compiler';

const src = '<script>const n = await Promise.resolve(2);</script><p>{n}</p>';
const out = compile(src, { filename: 'A.svelte', ___: { async: true } });
console.log(out.js.code.includes('async'));`;
const badgeProps = `<svelte:options customElement="user-badge" />

<script>
  let props = $props();
</script>

<p>{props.name}</p>`;
const htmlNote = `<script>
  let { note = '<em>draft</em>' } = $props();
</script>

<p>{note}</p>
<p>{@html note}</p>`;
const legacyOrder = `<script>
  export let n = 1;
  $: label = 'v' + total;
  $: total = n * 10;
</script>

<button on:click={() => (n += 1)}>{label}</button>`;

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
        answerKey: { blanks: [['task.id', 'task', 'task.title']] },
        difficulty: 4,
        hints: ['Without a key, Svelte reuses rows by position; which unique value identifies a task regardless of its position?'],
        verify: { ...tctx, actions: [{ click: 'button' }, { wait: 100 }, { wait: 500 }], texts: ['Done first WriteTestShip', 'Done first WriteTestShip', 'Done first WriteTestShip', 'Done first TestShip'] },
      },
      {
        key: 'e',
        type: 'mcq',
        prompt: `Panel.svelte is either version 1 or version 2 (two separate runs). Toggle is clicked once. In which version is the paragraph still on the page 100ms later, fading out?\n\n\`\`\`svelte\n${panelFence}\n\`\`\``,
        choices: [
          'Version 1 only: its paragraph belongs to the `{#if show}` block, even through the component',
          'Version 2 only: its own `{#if open}` block can run the transition',
          'Both versions, because both paragraphs have `transition:fade`',
          'Neither version, because a component boundary stops transitions',
        ],
        answerKey: { correct: 0 },
        difficulty: 4,
        hints: ['A transition plays when the block that directly holds its element is added or removed. Which block is that in each version?'],
        verify: {
          checks: [
            { files: panelFiles(panelRoot), entry: 'Host.svelte', actions: [{ click: 'button' }, { wait: 100 }, { wait: 400 }], texts: ['Toggle Panel', 'Toggle Panel', 'Toggle Panel', 'Toggle'] },
            { files: panelFiles(panelInner), entry: 'Host.svelte', actions: [{ click: 'button:nth-of-type(1)' }, { wait: 100 }, { wait: 400 }], texts: ['Toggle Close Panel', 'Toggle', 'Toggle', 'Toggle'] },
          ],
        },
      },
      {
        key: 'f',
        type: 'fill_blank',
        prompt: `Reversing the steps should slide each row to its new place. Fill both blanks with the name of the animation from \`svelte/animate\`.\n\n${fence(flipBlank)}`,
        answerKey: { blanks: [['flip'], ['flip']] },
        difficulty: 4,
        hints: ['It works on the only element inside a keyed `{#each}` and plays when rows move, not when they are added or removed.'],
        verify: { ...tctx, actions: [{ click: 'button' }, { wait: 300 }], texts: ['Flip order PlanBuildTest', 'Flip order TestBuildPlan', 'Flip order TestBuildPlan'] },
      },
      {
        key: 'g',
        type: 'short_answer',
        prompt: `Open is clicked. Svelte asks \`css\` for every frame of the animation. What \`translateX\` offsets, in px, do the first frame and the last frame have? Answer with two numbers separated by a space (first, then last).\n\n${fence(slideInCode)}`,
        answerKey: { accept: ['30 0'], match: 'text' },
        difficulty: 5,
        hints: ['For an entry, `t` runs from 0 to 1 and `u` is `1 - t`.'],
        verify: {
          checks: [{ files: ktfiles(slideInCode), actions: [{ click: 'button' }, { wait: 300 }], logs: '30 0' }],
        },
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
          '`Count: 1`, but only after a second click',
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
      {
        key: 'e',
        type: 'spot_error',
        prompt: `The page fails with \`effect_update_depth_exceeded\`. It should log each new \`count\` once: clicking + twice must give \`0,1,2\`. The \`push\` call has to stay, and the effect must still run for every change of \`count\`. Click the line responsible.\n\n${fence(loopLog)}`,
        answerKey: { lines: [7] },
        difficulty: 4,
        hints: ['`push` reads the length of `log` before it writes, so the effect depends on state it writes; the write has to be hidden from tracking, but not the read of `count`.'],
        verify: {
          fix: { line: 7, text: '    const value = count;\n    untrack(() => log.push(value));' },
          actions: [{ click: 'button' }, { click: 'button' }],
          intended: { texts: ['+ 0', '+ 0,1', '+ 0,1,2'] },
        },
      },
      {
        key: 'f',
        type: 'spot_error',
        prompt: `The page fails with \`effect_update_depth_exceeded\`. Clicking + twice must give \`0,1,2\`, with the effect running once for each change of \`count\`. The \`Stack\` class has to stay as it is. Click the line in the effect that has to be rewritten (the fix may replace it with more than one statement).\n\n${fence(loopStack)}`,
        answerKey: { lines: [13] },
        difficulty: 5,
        hints: ['The loop is not written in the effect itself; ask what the method it calls reads and writes.'],
        verify: {
          fix: { line: 13, text: '    const value = count;\n    untrack(() => stack.add(value));' },
          actions: [{ click: 'button' }, { click: 'button' }],
          intended: { texts: ['+ 0', '+ 0,1', '+ 0,1,2'] },
        },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: `Svelte's compiler warns \`state_referenced_locally\` on line 3 of this component. What does the warning mean, and what does the page show after the button is clicked once?\n\n${fence(taxCopy)}`,
        choices: [
          '`twice` captures only the starting value of `price`, so the page shows `6 10`',
          '`price` is not declared with `$state`, so the page shows `5 10`',
          '`twice` is recomputed on every click, so the page shows `6 12`',
          '`price` is read too early, so the page shows nothing until a second click',
        ],
        answerKey: { correct: 0 },
        difficulty: 5,
        hints: [],
        verify: {
          checks: [{ files: { 'App.svelte': taxCopy }, actions: [{ click: 'button' }], texts: ['Raise 5 10', 'Raise 6 10'] }],
          reasoning: 'The compiler warning state_referenced_locally ("This reference only captures the initial value of `price`") was confirmed with svelte/compiler on this component.',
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
      {
        key: 'e',
        type: 'short_answer',
        prompt: `Menu passes a wrapped callback to Item, and App's callback pushes whatever it receives onto \`log\`. The user clicks Tea, then Cake, then Tea. What does the paragraph show? (Answer with the exact text.)\n\n${fence(pickFiles)}`,
        answerKey: { accept: ['Tea! Cake! Tea!'], match: 'text' },
        difficulty: 4,
        hints: ['Follow the click from Item\'s button: which function does `onpick` mean in Item, and what does that function do before calling the next one?'],
        verify: {
          checks: [
            {
              files: { 'App.svelte': pickApp, 'Menu.svelte': pickMenu, 'Item.svelte': pickItem },
              actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(1)' }],
              html: '<button>Tea</button><button>Cake</button><p>Tea! Cake! Tea!</p>',
            },
          ],
        },
      },
      {
        key: 'f',
        type: 'spot_error',
        prompt: `App renders \`<Panel bind:city />\` and \`<p>City: {city}</p>\`, with \`city\` declared as \`$state('Oslo')\`. Field.svelte declares \`city\` with \`$bindable()\` and binds its input to it. Typing Rome in the input leaves the paragraph at \`City: Oslo\`. Below is Panel.svelte. Click the line responsible.\n\n${fence(panelPass)}`,
        answerKey: { lines: [6] },
        difficulty: 4,
        hints: ['Panel can accept the binding from App, but how does it hand it on to Field?'],
        verify: {
          as: 'Panel.svelte',
          entry: 'App.svelte',
          files: { 'App.svelte': panelApp, 'Field.svelte': cityField },
          fix: { line: 6, text: '<Field bind:city />' },
          actions: [{ input: 'input', value: 'Rome' }],
          intended: { texts: ['City: Oslo', 'City: Rome'] },
        },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: `The user clicks one Row button. Code runs in several components, in some order. Count a component only if it runs a function on this click, or its own text shows the changed number. A component that only passes props, items or a callback on to others, such as one that just draws a Row for each item, does not count. In which order do the counted components run?\n\n${fence(traceFiles)}`,
        choices: ['Row, then App, then Summary', 'App, then List, then Row', 'Row, then List, then App, then Summary', 'Summary, then App, then Row'],
        answerKey: { correct: 0 },
        difficulty: 4,
        hints: ['Start where the click lands; the callback it calls was written in the component that owns `items`.'],
        verify: {
          checks: [{ files: traceVerify, actions: [{ click: 'button' }], logs: 'Summary 2\nRow\nApp\nSummary 1' }],
        },
      },
      {
        key: 'h',
        type: 'short_answer',
        prompt: `Counter changes the \`stats\` object it receives and has no callback. The user clicks Hit twice. What number follows \`Hits:\` in the paragraph?\n\n${fence(hitsFiles)}`,
        answerKey: { accept: ['2'], match: 'number' },
        difficulty: 4,
        hints: ['Both components hold the same object; does a change made through one of them reach the other?'],
        verify: {
          checks: [{ files: { 'App.svelte': hitsApp, 'Counter.svelte': hitsChild }, actions: [{ click: 'button' }, { click: 'button' }], texts: ['Hit Hits: 0', 'Hit Hits: 1', 'Hit Hits: 2'] }],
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
        prompt: `A visitor opens /invoices/12. What value does \`nextId\` hold in the returned data? Type it as it would print.\n\n${jsfence(`// src/routes/invoices/[id]/+page.js\nexport function load({ params }) {\n  const nextId = params.id + 1;\n  return { nextId };\n}`)}`,
        answerKey: { accept: ['121', '"121"', "'121'"], match: 'text' },
        difficulty: 3,
        hints: ['Think about what type `params.id` has when it comes out of the URL.'],
        verify: {
          reasoning: 'Route params are always strings extracted from the URL path, so params.id is the string "12" and + concatenates.',
          checks: [{ js: `const load = ({ params }) => ({ nextId: params.id + 1 });\nconsole.log(JSON.stringify(load({ params: { id: '12' } })));`, output: '{"nextId":"121"}' }],
        },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: `A visitor opens /docs/api/v2/auth/tokens. What is \`segments.length\`?\n\n${jsfence(`// src/routes/docs/[...path]/+page.js\nexport function load({ params }) {\n  return { segments: params.path.split('/') };\n}`)}`,
        answerKey: { accept: ['4'], match: 'number' },
        difficulty: 4,
        hints: ['A rest parameter captures the remainder of the URL after the part of the path that the route fixes by name.'],
        verify: {
          reasoning: 'For src/routes/docs/[...path], the rest parameter captures everything after /docs as one string: params.path === "api/v2/auth/tokens".',
          checks: [{ js: `const load = ({ params }) => ({ segments: params.path.split('/') });\nconsole.log(load({ params: { path: 'api/v2/auth/tokens' } }).segments.length);`, output: '4' }],
        },
      },
      {
        key: 'e',
        type: 'short_answer',
        prompt: `A visitor opens /files (nothing after "files"). What is \`depth\`?\n\n${jsfence(`// src/routes/files/[...path]/+page.js\nexport function load({ params }) {\n  return { depth: params.path.split('/').length };\n}`)}`,
        answerKey: { accept: ['1'], match: 'number' },
        difficulty: 4,
        hints: ['Decide what value a rest parameter holds when it matches no segment, then what `split` gives for that value.'],
        verify: {
          reasoning:
            'A rest parameter may match zero segments; SvelteKit then sets params.path to the empty string (kit/src/utils/routing.js, exec(): `value = ""` for a rest parameter with no match; read from the Kit source). "".split("/") is [""], so the length is 1.',
          checks: [{ js: `const load = ({ params }) => ({ depth: params.path.split('/').length });\nconsole.log(load({ params: { path: '' } }).depth);`, output: '1' }],
        },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: `The project has only the two routes below, and \`integer\` is a matcher that accepts a parameter only when it consists of digits. Which route renders /items/42, and which renders /items/new?\n\n${fenceTree(itemsTree)}`,
        choices: [
          '`[slug]` renders both, because routes are tried in alphabetical order',
          '`[id=integer]` renders both, because it is the more specific route',
          '`[id=integer]` renders /items/42, and `[slug]` renders /items/new',
          '`[id=integer]` renders /items/42, and /items/new is a 404 because the matcher rejected it',
        ],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: ['A matcher that rejects a value does not end the search; ask what SvelteKit tries next, and which of two matching routes it prefers.'],
        verify: {
          reasoning:
            'Docs (advanced-routing, Matching and Sorting): if a matcher rejects the value the route does not match and SvelteKit "tries other routes in sort order before returning a 404"; routes whose parameters have matchers rank above plain ones. So /items/42 matches both routes and the matcher route wins; /items/new fails the matcher and falls through to [slug]. Not run in a Kit app (no install); read from the docs.',
        },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: `Which statements about these routes are true?\n\n${fenceTree(groupTree)}`,
        choices: [
          '/dashboard is rendered inside `(app)/+layout.svelte`, which sits inside the root `+layout.svelte`',
          'The URL of the dashboard page is /(app)/dashboard',
          '/settings is rendered inside the root layout only, because of the `@` in `+page@.svelte`',
          '/settings is rendered inside `(app)/+layout.svelte` too, because the page is in the (app) folder',
          '/cart is rendered inside `(app)/+layout.svelte`, because all groups share one layout',
        ],
        answerKey: { correct: [0, 2] },
        difficulty: 4,
        hints: ['A group name never appears in the URL; the `@` suffix on a page name chooses which layout it resets to.'],
        verify: {
          reasoning:
            'Docs (advanced-routing, Advanced layouts): a (group) folder shares a layout without adding to the URL; `+page@.svelte` ("@ alone resets to the root layout") skips the group layouts; a route outside a group does not inherit that group\'s layouts. So the dashboard has root + (app) layouts, /settings only the root layout, /cart only the root layout. Read from the docs.',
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
        prompt: `On the /dashboard page, what does \`data.prefs.density\` evaluate to?\n\n${jsfence(`// src/routes/+layout.js\nexport function load() {\n  return { prefs: { mode: 'dark', density: 'compact' } };\n}\n\n// src/routes/dashboard/+page.js\nexport function load() {\n  return { prefs: { mode: 'light' } };\n}`)}`,
        answerKey: { accept: ['undefined'], match: 'text' },
        difficulty: 3,
        hints: ['When two loads return the same top-level key, ask whether SvelteKit combines the two values or keeps only one of them.'],
        verify: {
          reasoning: 'Data from layout and page loads is merged key by key at the top level (page keys win); nested objects are not merged, so prefs is the page\'s object, which has no density.',
          checks: [{ js: `const layout = { prefs: { mode: 'dark', density: 'compact' } };\nconst page = { prefs: { mode: 'light' } };\nconst data = { ...layout, ...page };\nconsole.log(data.prefs.density);`, output: 'undefined' }],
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
        prompt: `What does the page render for \`{data.title}, {data.owner.name}\`?\n\n${jsfence(`// src/routes/+layout.js\nexport function load() {\n  return { owner: { name: 'Bo' }, flags: ['beta'] };\n}\n\n// src/routes/projects/+page.js\nexport async function load({ parent }) {\n  const { owner } = await parent();\n  return { title: 'Hello ' + owner.name, owner: { name: 'Anon' } };\n}`)}`,
        answerKey: { accept: ['Hello Bo, Anon', 'Hello Bo Anon'], match: 'text' },
        difficulty: 4,
        hints: ['`parent()` hands the page load the layout\'s data, but the final `data` is still assembled from the returned objects; check which source owns `owner` there.'],
        verify: {
          reasoning: 'parent() resolves with the data of parent layout loads, so owner.name is "Bo" inside the page load; the page then returns its own owner key, which overrides the layout\'s owner in the final merged data.',
          checks: [
            {
              js: `const layoutData = { owner: { name: 'Bo' }, flags: ['beta'] };\nconst load = async ({ parent }) => {\n  const { owner } = await parent();\n  return { title: 'Hello ' + owner.name, owner: { name: 'Anon' } };\n};\nconst pageData = await load({ parent: async () => layoutData });\nconst data = { ...layoutData, ...pageData };\nconsole.log(data.title + ', ' + data.owner.name);`,
              output: 'Hello Bo, Anon',
            },
          ],
        },
      },
      {
        key: 'e',
        type: 'short_answer',
        prompt: `The visitor types /list in the address bar, so the page loads fresh. Then they follow a link to /about, and a link back to /list. The terminal shows the server's logs and the browser console shows the browser's. How many \`list load\` lines have been logged in total, counting both?\n\n${jsfence(`// src/routes/list/+page.js\nexport function load() {\n  console.log('list load');\n  return { items: ['Lamp', 'Desk'] };\n}`)}`,
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 4,
        hints: ['A universal load runs in more than one place on a first visit; then ask when it runs again.'],
        verify: {
          reasoning:
            'Docs (load): universal load functions "run on the server during SSR on the first visit, then run again during hydration"; after that they run only in the browser, when the route is navigated to. First visit: server (1) + hydration in the browser (1). The link to /about does not run the /list load. The link back runs it in the browser (1). Total 3. Read from the docs; not run in a Kit app.',
          checks: [{ js: `const logs = [];\nconst load = (where) => logs.push(where);\nload('server render');\nload('browser hydration');\n// link to /about: the /list load is not active, nothing runs\nload('browser link back');\nconsole.log(logs.length + ' lines');`, output: '3 lines' }],
        },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: `The visitor opens /blog/intro. What does \`data.meta\` hold in the page?\n\n${jsfence(`// src/routes/+layout.js\nexport function load() {\n  return { meta: { title: 'Site' }, user: 'Ada' };\n}\n\n// src/routes/blog/+layout.js\nexport function load() {\n  return { meta: { title: 'Blog', tags: ['js'] } };\n}\n\n// src/routes/blog/[slug]/+page.js\nexport async function load({ parent }) {\n  const { meta } = await parent();\n  return { meta: { ...meta, title: 'Post' } };\n}`)}`,
        choices: [
          "`{ title: 'Post' }`",
          "`{ title: 'Post', tags: ['js'] }`",
          "`{ title: 'Blog', tags: ['js'] }`",
          "`{ title: 'Site', tags: ['js'] }`",
        ],
        answerKey: { correct: 1 },
        difficulty: 4,
        hints: ['First work out what `parent()` returns: both layouts merged, and the nearer layout wins for a shared key.'],
        verify: {
          reasoning:
            'parent() gives the merged data of the layouts above: the blog layout\'s meta replaces the root layout\'s whole meta (shallow merge), so meta is { title: "Blog", tags: ["js"] }. The page copies it and sets title, then its own meta replaces the layouts\' meta: { title: "Post", tags: ["js"] }.',
          checks: [{ js: `const root = { meta: { title: 'Site' }, user: 'Ada' };\nconst blog = { meta: { title: 'Blog', tags: ['js'] } };\nconst parent = async () => ({ ...root, ...blog });\nconst load = async ({ parent }) => {\n  const { meta } = await parent();\n  return { meta: { ...meta, title: 'Post' } };\n};\nconst data = { ...root, ...blog, ...(await load({ parent })) };\nconsole.log(JSON.stringify(data.meta));`, output: '{"title":"Post","tags":["js"]}' }],
        },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: 'Each of these is returned by a `load` in a `+page.server.js`. Which can SvelteKit send to the browser?',
        choices: [
          "`return { since: new Date('2020-01-01') };`",
          "`return { tags: new Set(['a', 'b']) };`",
          '`return { format: (n) => n.toFixed(2) };`',
          '`return { user: new User(\'Ada\') };`, where `User` is a class you wrote',
          '`return { prices: { lamp: 12, desk: 80 } };`',
          '`return { comments: fetchComments() };`, where `fetchComments()` returns a promise',
        ],
        answerKey: { correct: [0, 1, 4, 5] },
        difficulty: 4,
        hints: ['A server load result is serialised with devalue: think of what it can encode beyond JSON, and of what a server load does with a promise it returns.'],
        verify: {
          reasoning:
            'Docs (load): a server load must return data serialisable with devalue, "anything that can be represented as JSON plus things like BigInt, Date, Map, Set and RegExp". A function and an instance of a custom class are not serialisable by default (devalue refuses non-plain objects). Docs (load, Streaming with promises): "When using a server load, promises will be streamed to the browser as they resolve" (JavaScript required). Read from the docs; not run in a Kit app.',
        },
      },
      {
        key: 'h',
        type: 'short_answer',
        prompt: `The project has no layouts. How many keys does the \`data\` object in \`+page.svelte\` have?\n\n${jsfence(`// src/routes/team/+page.server.js\nexport function load() {\n  return { members: 4, plan: 'pro' };\n}\n\n// src/routes/team/+page.js\nexport function load({ data }) {\n  return { members: data.members * 2 };\n}`)}`,
        answerKey: { accept: ['1'], match: 'number' },
        difficulty: 4,
        hints: ['The server load result goes to the universal load, not to the page; ask which of the two results the page receives.'],
        verify: {
          reasoning:
            'Docs (load): when a route has both, the server load runs first and its return value is passed to the universal load as its `data` property, not directly to the page; the page gets the universal load\'s return value. Here only `members` is returned, so `plan` is dropped and the page has one key. Read from the docs; not run in a Kit app.',
          checks: [{ js: `const serverLoad = () => ({ members: 4, plan: 'pro' });\nconst universalLoad = ({ data }) => ({ members: data.members * 2 });\nconst data = universalLoad({ data: serverLoad() });\nconsole.log(Object.keys(data).length);`, output: '1' }],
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
        prompt: `A form with action="?/add" and use:enhance is submitted four times with the titles "Soup", "" (empty), "Bread" and "   " (spaces only). After the last response, how many todos does the page list?\n\n${jsfence(`// src/routes/todos/+page.server.js\nimport { fail } from '@sveltejs/kit';\n\nconst todos = ['Buy milk', 'Call Ana', 'Pay rent'];\n\nexport function load() {\n  return { todos: [...todos] };\n}\n\nexport const actions = {\n  add: async ({ request }) => {\n    const data = await request.formData();\n    const title = data.get('title')?.trim();\n    if (!title) return fail(400, { title });\n    todos.push(title);\n    return { success: true };\n  }\n};`)}`,
        answerKey: { accept: ['5'], match: 'number' },
        difficulty: 4,
        hints: ['Decide for each submission whether `todos.push` is reached, and remember that `use:enhance` re-runs load after a successful action.'],
        verify: {
          reasoning: 'After a successful action, use:enhance (default update) invalidates all load data, so the list re-reads the server array; the failed submissions leave it unchanged.',
          checks: [
            {
              js: `const todos = ['Buy milk', 'Call Ana', 'Pay rent'];\nconst load = () => ({ todos: [...todos] });\nconst add = (raw) => {\n  const title = raw?.trim();\n  if (!title) return { status: 400 };\n  todos.push(title);\n  return { success: true };\n};\nlet data = load();\nfor (const raw of ['Soup', '', 'Bread', '   ']) {\n  const result = add(raw);\n  if (result.success) data = load();\n}\nconsole.log(data.todos.length);`,
              output: '5',
            },
          ],
        },
      },
      {
        key: 'e',
        type: 'multi_select',
        prompt: `JavaScript is on, and the form uses \`use:enhance\` with \`action="?/add"\`. The visitor types "milk" and submits. Which statements are true once the response has arrived?\n\n${jsfence(`// src/routes/notes/+page.server.js\nconst notes = [];\n\nexport function load() {\n  return { notes: [...notes] };\n}\n\nexport const actions = {\n  add: async ({ request }) => {\n    const data = await request.formData();\n    notes.push(String(data.get('text')));\n    return { success: true };\n  }\n};`)}`,
        choices: [
          'The text input is cleared, because `use:enhance` resets the form after a success',
          "The page's `load` runs again, so the list shows the new note",
          '`form` holds `{ success: true }`',
          'The browser loads a new document, as it would without JavaScript',
          'The input keeps its text until the page is reloaded by hand',
        ],
        answerKey: { correct: [0, 1, 2] },
        difficulty: 4,
        hints: [],
        verify: {
          reasoning:
            'Docs (form-actions, use:enhance): by default it updates `form`, "resets the <form> element" and calls refreshAll on a successful response ("refreshAll defaults to true for successful results"); there is no full reload. Read from the docs; not run in a Kit app.',
        },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: `The visitor types "lamp" and presses Search. What happens?\n\n${jsfence(`// src/routes/search/+page.server.js\nexport const actions = {\n  search: async ({ request }) => {\n    const data = await request.formData();\n    return { q: String(data.get('q')) };\n  }\n};\n\n// src/routes/search/+page.svelte (the form)\n<form action="?/search">\n  <input name="q" />\n  <button>Search</button>\n</form>`)}`,
        choices: [
          'The `search` action runs, because `?/search` names it',
          'The `search` action runs, with `q` in `url.searchParams` instead of in the form data',
          'The build fails because the form has no `method`',
          'The browser sends a GET request, so the `search` action does not run and the page loads again',
        ],
        answerKey: { correct: 3 },
        difficulty: 4,
        hints: ['A form without a `method` attribute uses the browser default; which kind of request do actions answer?'],
        verify: {
          reasoning:
            'Docs (form-actions): actions always use POST ("GET requests should never have side-effects"); a form without method="POST" is a GET form, which the browser submits as a navigation (it replaces the action URL\'s query with the fields), so no action runs. Read from the docs; not run in a Kit app.',
        },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: `The form below is submitted and the \`add\` action succeeds. Which statements are true?\n\n${jsfence(`<form method="POST" action="?/add" use:enhance={() => async ({ result }) => {\n  await applyAction(result);\n}}>\n  <input name="title" />\n  <button>Add</button>\n</form>`)}`,
        choices: [
          '`form` is set to what the action returned',
          "The input's text is cleared",
          "The page's loads run again",
          'Calling `update()` in the callback as well would bring back the default clearing and refreshing',
          'Returning a callback changes nothing: the default behaviour runs anyway',
        ],
        answerKey: { correct: [0, 3] },
        difficulty: 4,
        hints: [],
        verify: {
          reasoning:
            'Docs (form-actions, Customising use:enhance): "If you return a callback, you override the default post-submission behavior"; `update` "triggers the default logic that would be triggered if this callback wasn\'t set", and `applyAction` "does not navigate to the location of a non-redirect result or refresh data": it updates `form` and the status but does not reset the form or rerun loads. Read from the docs.',
        },
      },
      {
        key: 'h',
        type: 'mcq',
        prompt: 'Your app runs in production with no `csrf.trustedOrigins`. Which one of these requests does SvelteKit refuse with a 403 response?',
        choices: [
          'A POST form submission sent from a page of your own site',
          'A POST form submission sent from a page on https://evil.example',
          'A GET search form submitted from a page on https://evil.example',
          'A POST form submission from https://evil.example when that origin is listed in `csrf.trustedOrigins`',
        ],
        answerKey: { correct: 1 },
        difficulty: 4,
        hints: ['SvelteKit compares the `Origin` header of a form post with the site\'s own origin.'],
        verify: {
          reasoning:
            'Source and docs: respond.js answers a failed is_csrf_forbidden() check with status 403 and the text "Cross-site POST form submissions are forbidden"; docs (configuration, csrf): the origin of POST, PUT, PATCH and DELETE form submissions is checked in production, and trustedOrigins lists origins allowed to make cross-origin form submissions. A same-origin post and a GET are not refused. Read from the docs and the Kit source; not run in a Kit app.',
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
import { db } from '#lib/server/db.js';

export async function GET() {
  return Response.json({ status: 'ok', users: await db.users.count() });
}`,
      gotcha:
        'The server-only guarantee holds only while client code never reaches the module: importing `#lib/server/...` from a `+page.svelte` or `+page.js` fails the build instead of leaking it.',
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `A client sends \`DELETE /api/notes\`. How does SvelteKit respond?\n\n${jsfence(`// src/routes/api/notes/+server.js\nexport async function GET() {\n  return Response.json(await listNotes());\n}\n\nexport async function POST({ request }) {\n  const note = await request.json();\n  return Response.json(await saveNote(note), { status: 201 });\n}`)}`,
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
        prompt: `A client posts these six JSON bodies one after another: {"qty": 5}, {"qty": 2.5}, {"qty": -1}, {"qty": 10}, {"qty": "8"}, {"qty": 7}. How many of the responses have status 201?\n\n${jsfence(`// src/routes/api/total/+server.js\nconst PRICE = 9;\n\nexport async function POST({ request }) {\n  const { qty } = await request.json();\n  if (!Number.isInteger(qty) || qty < 1) {\n    return Response.json({ error: 'qty must be a positive integer' }, { status: 400 });\n  }\n  return Response.json({ total: qty * PRICE }, { status: 201 });\n}`)}`,
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 4,
        hints: ['JSON keeps the difference between a number and a string; check each body against `Number.isInteger`.'],
        verify: {
          checks: [
            {
              js: `const PRICE = 9;\nasync function POST(text) {\n  const { qty } = JSON.parse(text);\n  if (!Number.isInteger(qty) || qty < 1) return Response.json({ error: 'qty must be a positive integer' }, { status: 400 });\n  return Response.json({ total: qty * PRICE }, { status: 201 });\n}\nconst statuses = [];\nfor (const body of ['{"qty": 5}', '{"qty": 2.5}', '{"qty": -1}', '{"qty": 10}', '{"qty": "8"}', '{"qty": 7}']) statuses.push((await POST(body)).status);\nconsole.log(statuses.join(' ') + ' => ' + statuses.filter((s) => s === 201).length + ' created');`,
              output: '201 400 400 201 400 201 => 3 created',
            },
          ],
        },
      },
      {
        key: 'e',
        type: 'short_answer',
        prompt: `The two handlers below are combined with \`sequence\`. A visitor opens /account. What does the page's \`data.hello\` hold?\n\n${jsfence(seqCode)}`,
        answerKey: { accept: ['Hi guest'], match: 'text' },
        difficulty: 4,
        hints: ['In `sequence(a, b)`, `a` runs its code before `resolve` first; check what `locals.user` is when `greet` reads it.'],
        verify: {
          reasoning:
            'Docs (hooks, sequence): "Calling resolve invokes the next handler in the sequence (or SvelteKit itself, if it is the last one)", so code before resolve runs in the order given. greet runs first, while locals.user is not yet set, so hello is "Hi guest"; authenticate only sets the user afterwards. The check runs the file as written with a stand-in for sequence that implements this order.',
          checks: [
            {
              files: { ...KIT_STUB, 'hooks.js': seqCode },
              driver: "import { handle, load } from './hooks.js';\nconst event = { locals: {} };\nconsole.log(await handle({ event, resolve: async (e) => load({ locals: e.locals }).hello }));",
              output: 'Hi guest',
            },
          ],
        },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: `An anonymous visitor (no session) sends GET /admin/api. What happens?\n\n${fenceTree(adminTree)}`,
        choices: [
          'A 303 redirect to /login, because the layout guards everything under /admin',
          'A 401 response, because SvelteKit rejects anonymous requests to folders that have a server layout',
          "The endpoint answers with `{ orders: [] }`, because a layout's load does not run for a `+server.js` request",
          'A 404, because `+server.js` files cannot live below a `+layout.server.js`',
        ],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: ['Think about which kinds of request a `+layout` load takes part in.'],
        verify: {
          reasoning:
            'Docs (routing, +server): "+layout files have no effect on +server.js" (use the handle hook for logic that runs before every request). The endpoint therefore runs with no auth check and returns its data. Read from the docs; not run in a Kit app.',
        },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: 'Which statements about hooks are true?',
        choices: [
          '`handleFetch` can change a request that a load makes with `fetch` while rendering on the server',
          '`handle` runs for every request the browser makes, including images served from `static/`',
          'A `redirect()` thrown in a load is passed to `handleError`',
          '`handleError` can return an object that replaces the message shown for an unexpected error',
          'In `sequence(a, b)`, the code in `b` after `await resolve(event)` finishes before the code in `a` after it',
        ],
        answerKey: { correct: [0, 3, 4] },
        difficulty: 4,
        hints: [],
        verify: {
          reasoning:
            'Docs (hooks): handleFetch "modifies or replaces the result of event.fetch calls that run on the server"; "Requests for static assets are not handled by SvelteKit" (so handle does not see them); handleError: "Redirects are not errors and never reach the hook", and it "can return a custom object" that becomes the error shown; sequence: calling resolve runs the next handler and code after resolve runs as the call stack unwinds, so b finishes before a. Read from the docs.',
        },
      },
      {
        key: 'h',
        type: 'short_answer',
        prompt: `Three requests arrive one after another: from Ana, from Bo, then from Ana again. SvelteKit gives each request a new \`locals\` object. What does the \`load\` of the third request return? Type \`views seen\` as two numbers.\n\n${jsfence(serverStats)}`,
        answerKey: { accept: ['3 1', '3, 1', '3,1'], match: 'text' },
        difficulty: 5,
        hints: ['A variable at the top of a module is created once, when the server first loads the file; `locals` is created again for every request.'],
        verify: {
          reasoning: 'Docs (hooks): event.locals is passed to the loads of that request, so a new object per request; a module is evaluated once, so its top-level variables live as long as the server process (see the Actions lesson: module state against locals). Read from the docs; the JavaScript below runs the load three times with a fresh locals each time.',
          checks: [{ js: `${serverStats.replace(/^export /gm, '')}\nlet last;\nfor (let i = 0; i < 3; i++) last = load({ locals: {} });\nconsole.log(last.views, last.seen);`, output: '3 1' }],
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
        prompt: `findInvoice resolves to null for the id 999 (it finds nothing, and no database error occurs). Which HTTP status code does the visitor of /invoices/999 get?\n\n${jsfence(`// src/routes/invoices/[id]/+page.server.js\nimport { error } from '@sveltejs/kit';\nimport { findInvoice } from '#lib/server/invoices.js';\n\nexport async function load({ params }) {\n  try {\n    const invoice = await findInvoice(params.id);\n    if (!invoice) error(404, 'Invoice not found');\n    return { invoice };\n  } catch {\n    error(502, 'Billing service unavailable');\n  }\n}`)}`,
        answerKey: { accept: ['502'], match: 'number' },
        difficulty: 3,
        hints: ['Follow where the 404 error goes after it is raised inside the `try` block.'],
        verify: {
          reasoning: 'error() works by throwing; inside try, the HttpError(404) is caught by the catch clause, which raises a new error(502).',
          checks: [
            {
              js: `class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }\nconst error = (status, message) => { throw new HttpError(status, message); };\nconst findInvoice = async () => null;\nasync function load({ params }) {\n  try {\n    const invoice = await findInvoice(params.id);\n    if (!invoice) error(404, 'Invoice not found');\n    return { invoice };\n  } catch {\n    error(502, 'Billing service unavailable');\n  }\n}\ntry { await load({ params: { id: '999' } }); } catch (e) { console.log(e.status); }`,
              output: '502',
            },
          ],
        },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: `This layout load guards the two pages /admin/users and /admin/reports. Which statements are true?\n\n${jsfence(guardCode)}`,
        choices: [
          'An anonymous visitor at /admin/users is redirected to /login?next=%2Fadmin%2Fusers',
          'A signed-in member (role "member") at /admin/users gets a 403 error page',
          'An admin at /admin/users receives `data.user`',
          'An anonymous visitor at /admin/users gets a 403 error page',
          'A signed-in member at /admin/reports is redirected to /login',
        ],
        answerKey: { correct: [0, 1, 2] },
        difficulty: 4,
        hints: [],
        verify: {
          reasoning: 'redirect() and error() end the function when called, so the first matching guard decides the outcome; the redirect guard comes first. The check runs the layout file as written against stand-ins for the SvelteKit helpers.',
          checks: [
            {
              files: { ...KIT_STUB, 'load.js': guardCode },
              driver: `import { load } from './load.js';\nconst cases = [\n  ['anonymous /admin/users', {}, '/admin/users'],\n  ['member /admin/users', { user: { role: 'member' } }, '/admin/users'],\n  ['admin /admin/users', { user: { role: 'admin' } }, '/admin/users'],\n  ['anonymous /admin/reports', {}, '/admin/reports'],\n  ['member /admin/reports', { user: { role: 'member' } }, '/admin/reports'],\n];\nfor (const [label, locals, path] of cases) {\n  try {\n    const data = load({ locals, url: { pathname: path } });\n    console.log(label + ': data.user.role=' + data.user.role);\n  } catch (e) {\n    console.log(label + ': ' + e.status + (e.location ? ' ' + e.location : ''));\n  }\n}`,
              output:
                'anonymous /admin/users: 303 /login?next=%2Fadmin%2Fusers\nmember /admin/users: 403\nadmin /admin/users: data.user.role=admin\nanonymous /admin/reports: 303 /login?next=%2Fadmin%2Freports\nmember /admin/reports: 403',
            },
          ],
        },
      },
      {
        key: 'e',
        type: 'spot_error',
        prompt: `An anonymous visitor (no session cookie) opens /dashboard and gets a 500 error page instead of the login page. Click the line responsible.\n\n${jsfence(dashCode)}`,
        answerKey: { lines: [9, 11, 12] },
        difficulty: 4,
        hints: ['`redirect` works by throwing; follow where the thrown value goes.'],
        verify: {
          files: KIT_STUB,
          as: 'load.js',
          driver: "import { load } from './load.js';\nimport { isRedirect } from '@sveltejs/kit';\ntry {\n  console.log(JSON.stringify(load({ cookies: { get: () => undefined } })));\n} catch (e) {\n  console.log(isRedirect(e) ? 'redirect ' + e.location : 'error ' + e.status);\n}",
          fix: { line: 12, text: '    if (isRedirect(e)) throw e;\n    error(500, \'Session lookup failed\');' },
          intended: 'redirect /login',
        },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: 'An action saves a new invoice. The visitor should land on the invoice page, and refreshing that page must not send the form again. Which call does that?',
        choices: [
          "`redirect(307, '/invoices/7')`",
          "`redirect(303, '/invoices/7')`",
          "`redirect(301, '/invoices/7')`",
          "`return fail(303, { next: '/invoices/7' })`",
        ],
        answerKey: { correct: 1 },
        difficulty: 4,
        hints: ['Which redirect status tells the browser to fetch the new URL with GET?'],
        verify: {
          reasoning:
            'MDN: 303 See Other: "the method to retrieve the redirected resource is always GET"; 307 Temporary Redirect reuses the method and body of the original request, so the POST would be sent again; 301 is permanent and browsers remember it, which is wrong for a one-off result; `fail` returns data to the same page and is not a redirect. Docs (form-actions): redirects in actions work like redirects in load. Read from MDN and the docs.',
        },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: `findUser resolves to null for /users/5 and throws a TypeError for /users/6. Which statuses do the two visitors get, in that order?\n\n${jsfence(usersCode)}`,
        choices: ['404 and 500', '502 and 502', '404 and 502', '500 and 500'],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: ['`isHttpError(e)` is true for what `error()` threw, and false for a TypeError.'],
        verify: {
          reasoning: 'error(404) throws an HttpError; the catch sees isHttpError(e) true and rethrows it, so the status stays 404. The TypeError is not an HttpError, so it reaches error(502). The check runs the file as written against stand-ins for the SvelteKit helpers.',
          checks: [
            {
              files: { ...KIT_STUB, 'load.js': usersCode.replace("import { findUser } from '#lib/server/users.js';", "const findUser = async (id) => { if (id === '6') throw new TypeError('down'); return null; };") },
              driver: "import { load } from './load.js';\nfor (const id of ['5', '6']) {\n  try {\n    await load({ params: { id } });\n  } catch (e) {\n    console.log(id + ': ' + e.status);\n  }\n}",
              output: '5: 404\n6: 502',
            },
          ],
        },
      },
      {
        key: 'h',
        type: 'multi_select',
        prompt: `The project has the files below. Which statements are true?\n\n${fenceTree(errorTree)}`,
        choices: [
          'If the load in shop/[id]/+page.server.js calls `error(404, ...)`, shop/[id]/+error.svelte renders the error',
          'If the load in shop/+layout.server.js calls `error(500, ...)`, shop/+error.svelte renders the error',
          'If the load in shop/+layout.server.js calls `error(500, ...)`, routes/+error.svelte renders the error',
          'If the load in routes/+layout.server.js calls `error(500, ...)`, routes/+error.svelte renders the error',
          'If the load in routes/+layout.server.js calls `error(500, ...)`, SvelteKit falls back to src/error.html',
        ],
        answerKey: { correct: [0, 2, 4] },
        difficulty: 4,
        hints: ['For a failing layout load, the search for an error page starts above that layout; for a page load it starts in the page\'s own folder.'],
        verify: {
          reasoning:
            'Docs (routing, +error and errors): SvelteKit walks up from the route\'s own directory to the closest +error.svelte; "errors in a layout\'s load go to the closest +error above that layout" (so shop/+layout.server.js falls to routes/+error.svelte); if the root layout\'s load fails, the static fallback src/error.html is used. Read from the docs; not run in a Kit app.',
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
        prompt: `Which call makes this universal load run again?\n\n${jsfence(`// src/routes/tasks/+page.js\nexport async function load({ fetch }) {\n  const res = await fetch('/api/tasks?status=open');\n  return { tasks: await res.json() };\n}`)}`,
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
      {
        key: 'e',
        type: 'mcq',
        prompt: `The tasks page is open, and its component calls \`invalidate('/api/tasks')\` after saving a task. Does this load run again?\n\n${jsfence(`// src/routes/tasks/+page.server.js\nexport async function load({ fetch }) {\n  const res = await fetch('/api/tasks');\n  return { tasks: await res.json() };\n}`)}`,
        choices: [
          'Yes: the load fetched /api/tasks, so that URL is its dependency',
          "No: a server load does not depend on fetched URLs; it needs `depends('app:tasks')` and `invalidate('app:tasks')`",
          'No: `invalidate` accepts only keys that start with `app:`',
          'Yes, but only after the visitor navigates to another page',
        ],
        answerKey: { correct: 1 },
        difficulty: 4,
        hints: ['Look at the file name: which kind of load is it?'],
        verify: {
          reasoning:
            'Docs (load, Rerunning load functions): the fetch dependency is "(universal load only)"; "Server load functions will never automatically depend on a fetched url to avoid leaking secrets to the client". A server load needs depends(key) and invalidate(key). invalidate(url) is not limited to app: keys. Read from the docs; not run in a Kit app.',
        },
      },
      {
        key: 'f',
        type: 'fill_blank',
        prompt: `Fill the blank so that every load that depends on a URL under /api/cards (such as /api/cards?col=todo and /api/cards/7) runs again, but not one that depends on /api/users.\n\n${jsfence(`import { invalidate } from '$app/navigation';\n\ninvalidate((url) => url.pathname.___('/api/cards'));`)}`,
        answerKey: { blanks: [['startsWith', 'includes']] },
        difficulty: 4,
        hints: ['The test must be true when the path begins with the text, whatever follows.'],
        verify: {
          files: NAV_STUB,
          as: 'invalidate.js',
          driver: "import './invalidate.js';",
          output: 'true true false',
        },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: 'Which statements about moving between pages are true?',
        choices: [
          'Following an `<a href="/boards/2">` link from inside the app navigates without a full page reload',
          "`goto('/boards/2')` always reloads the whole page, like typing the URL",
          'A callback passed to `afterNavigate` also runs once when the component first mounts',
          '`page` is imported from `$app/stores` in SvelteKit 3',
          '`afterNavigate` can be called at any time, for example inside a click handler',
        ],
        answerKey: { correct: [0, 2] },
        difficulty: 4,
        hints: [],
        verify: {
          reasoning:
            'Docs ($app/navigation): goto "returns a Promise that resolves when SvelteKit navigates" (client-side); afterNavigate "runs the supplied callback when the current component mounts" and after each navigation, and "must be called during a component initialization"; docs ($app/state) and the migration page: `page` comes from $app/state in SvelteKit 3. Link clicks inside the app are client-side navigations (docs: routing). Read from the docs.',
        },
      },
      {
        key: 'h',
        type: 'mcq',
        prompt: `The visitor is on /docs?tab=intro. Which link, followed from there, makes this root layout load run again?\n\n${jsfence(untrackedLoad)}`,
        choices: [
          '\`/guide?tab=intro\`, where only the path changes',
          '\`/docs?tab=intro&page=2\`, which adds a parameter the load never reads',
          '\`/docs?tab=intro#top\`, where only the hash changes',
          '\`/docs?tab=api\`, where the value of \`tab\` changes',
        ],
        answerKey: { correct: 3 },
        difficulty: 5,
        hints: ['A load reruns when something it tracked changed: the path is read through \`untrack\`, so only the \`tab\` value is left to watch.'],
        verify: {
          reasoning:
            'Docs (load, Rerunning load functions and Untracking dependencies): a load reruns when a url property it references changes or when a value it reads with url.searchParams.get(...) changes; "the provided untrack function" excludes a read from tracking, as in untrack(() => url.pathname === "/"). Here the pathname is untracked, the hash and an unread parameter are never referenced, and only the value of tab is tracked. Read from the docs; the JavaScript below runs the load as plain code.',
          checks: [{ js: `${untrackedLoad.replace(/^export /gm, '')}\nconsole.log(JSON.stringify(load({ url: new URL('http://x/docs?tab=api'), untrack: (f) => f() })));`, output: '{"tab":"api","where":"/docs"}' }],
        },
      },
    ],
  },

  // =====================================================================
  {
    concept: 'svelte-project',
    lesson: {
      mentalModel:
        'A SvelteKit app is an npm project with agreed places: routes in src/routes, shared code in src/lib (imported as #lib in SvelteKit 3), settings in src/env.js, options and the adapter in vite.config.js. Each request passes the origin check, routing and the handle hook before the endpoint, or the action, loads and render, run; page options decide where each page is rendered.',
      snippet: `// src/hooks.server.js
export async function handle({ event, resolve }) {
  console.log('in', event.url.pathname);
  const response = await resolve(event, {
    transformPageChunk: ({ html }) => html.replace('%lang%', 'en'),
  });
  console.log('out', response.status);
  return response;
}`,
      gotcha:
        'A SvelteKit 2 habit that no longer works in SvelteKit 3: \`svelte.config.js\` is not supported, so the adapter and other options belong in \`sveltekit({ ... })\` in \`vite.config.js\`, and shared code is imported as \`#lib/...\` with the file extension, not as \`$lib\`.',
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `A script calls \`fetch('/api/orders', { method: 'POST', body })\` and expects JSON back. Which file runs?\n\n${fenceTree(projectTree)}`,
        choices: ['src/routes/api/orders/+server.js', 'src/routes/orders/+page.server.js', 'src/routes/orders/+page.svelte', 'src/routes/+page.svelte'],
        answerKey: { correct: 0 },
        difficulty: 1,
        hints: ['Look for the file whose job is to answer with data instead of a page, in the folder that matches the address.'],
        verify: {
          reasoning: 'Docs (routing): the folder path under src/routes is the URL; a +server.js file defines the HTTP method handlers of an API route; +page.svelte draws a page. /api/orders maps to src/routes/api/orders, where only +server.js exists. Read from the docs.',
        },
      },
      {
        key: 'b',
        type: 'multi_select',
        prompt: 'Which statements about a SvelteKit 3 project are true?',
        choices: [
          'A file \`static/robots.txt\` is served at /robots.txt as it is',
          'The \`.svelte-kit\` folder is generated, and can be deleted',
          'The adapter is set in \`svelte.config.js\`',
          'A \`+page.svelte\` may import from \`src/lib/server\`',
          'Every project needs a \`src/hooks.server.js\` file',
        ],
        answerKey: { correct: [0, 1] },
        difficulty: 2,
        hints: ['Only src/routes and src/app.html are required; ask which of the others generates files, serves files, or is optional.'],
        verify: {
          reasoning: 'Docs (project structure): static holds assets "served without renaming"; .svelte-kit is generated during dev and build and can be ignored or deleted; everything except src/routes and src/app.html is optional, so hooks.server.js is not required. Docs (migrating to SvelteKit 3): svelte.config.js is no longer supported, options go in vite.config.js. Docs (server-only modules): a server folder under src/lib is server-only and cannot be imported by public code. Read from the docs.',
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: `This module sits in a SvelteKit 3 project whose \`package.json\` maps \`#lib/*\` to \`./src/lib/*\`, and it fails to load. Click the line responsible.\n\n${jsfence(cartModule)}`,
        answerKey: { lines: [2] },
        difficulty: 3,
        hints: ['Subpath imports through package.json are resolved as in Node, which does not guess a file extension.'],
        verify: {
          as: 'app/src/routes/cart/cart.js',
          files: LIB_FILES,
          driver: "import './app/src/routes/cart/cart.js';",
          fix: { line: 2, text: "import { price } from '#lib/format.js';" },
          intended: { output: '$11.50' },
        },
      },
      {
        key: 'd',
        type: 'fill_blank',
        prompt: `The browser code must be able to read \`SITE_NAME\` with \`import { SITE_NAME } from '$app/env/public'\`, while \`DATABASE_URL\` stays private. Fill the blank.\n\n${jsfence(envBlank)}`,
        answerKey: { blanks: [['public']] },
        difficulty: 3,
        hints: ['The docs mark a variable as safe for the browser with one option in its object.'],
        verify: {
          as: 'app/src/env.js',
          files: ENV_STUB,
          driver: "import { variables } from './app/src/env.js';\nconsole.log(Object.entries(variables).filter(([, config]) => config.public).map(([name]) => name).join());",
          output: 'SITE_NAME',
        },
      },
      {
        key: 'e',
        type: 'multi_select',
        prompt: 'A visitor requests /orders/7, which matches \`src/routes/orders/[id]/+page.server.js\`. Which statements about the request are true?',
        choices: [
          '\`handle\` runs before the page\'s \`load\`',
          '\`reroute\` runs before \`handle\`',
          'Inside \`handle\`, \`event.route.id\` already names the matched route',
          '\`handleError\` runs before \`load\`',
          'A cross-site form post is refused only after \`handle\` has run',
          'Files in \`static/\` pass through \`handle\` like pages do',
        ],
        answerKey: { correct: [0, 1, 2] },
        difficulty: 4,
        hints: ['Order the steps: origin check, address handling, route matching, then the hook that wraps the rest.'],
        verify: {
          reasoning: 'Docs (hooks): handle runs every time the server receives a request and resolve renders the route; reroute "runs before handle"; requests for static assets are not handled by SvelteKit. Kit source (runtime/server/respond.js, internal_respond): the production CSRF origin check comes first, then the data-suffix handling and reroute, then route matching (event.route and event.params are set) and the trailing-slash redirect, and only then handle with its resolve; errors are mapped by handleError afterwards. Read from the docs and the source; not run in a Kit app.',
        },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: 'One folder holds both a \`+page.svelte\` and a \`+server.js\` that exports \`GET\` and \`DELETE\`. A browser opens the address, and a script later sends a DELETE request to it. Which file answers each?',
        choices: [
          '\`+server.js\` answers both requests',
          'The page answers both requests',
          'SvelteKit answers 404, because two files claim the address',
          'The page answers the browser; \`+server.js\` answers the DELETE',
        ],
        answerKey: { correct: 3 },
        difficulty: 4,
        hints: ['Decide which kinds of request a page can answer at all, and which request the browser sends when you open an address.'],
        verify: {
          reasoning: 'Docs (routing, +server): "PUT / PATCH / DELETE / OPTIONS requests are always handled by +server.js since they do not apply to pages"; "GET / POST / HEAD requests are treated as page requests if the accept header prioritises text/html (in other words, it\'s a browser page request), else they are handled by +server.js"; the files "can be placed in the same directory ... allowing the same route to be either a page or an API endpoint". Read from the docs; not run in a Kit app.',
        },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: 'A site is deployed with \`adapter-static\`, and every page must be written as an HTML file at build time. Which line in \`src/routes/+layout.js\` does that?',
        choices: ['\`export const ssr = false;\`', "\`export const trailingSlash = 'always';\`", '\`export const prerender = true;\`', '\`export const csr = false;\`'],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: ['One option renders a page once, at build time, and saves the result; another saves only an empty shell.'],
        verify: {
          reasoning: 'Docs (adapter-static): add "export const prerender = true" to the root layout so that the whole site is prerendered; with ssr = false "prerendering will save an empty shell page instead of the fully rendered content". Docs (page options): trailingSlash only changes how paths are written, and csr = false only removes client JavaScript. Read from the docs; not run in a Kit app.',
        },
      },
      {
        key: 'h',
        type: 'multi_select',
        prompt: 'Which statements about page options are true?',
        choices: [
          'With \`csr = false\` the page ships no JavaScript, so links from it load whole new pages',
          'With \`ssr = false\` in the root layout, the app renders only in the browser',
          'A page that exports \`actions\` can be prerendered',
          'A page with \`prerender = true\` is rendered again on the server for every visitor',
          'Reading \`url.searchParams\` in the load of a prerendered page is forbidden',
          'With \`csr = false\`, \`use:enhance\` still improves the form',
        ],
        answerKey: { correct: [0, 1, 4] },
        difficulty: 5,
        hints: ['Prerendering happens once, at build time, so nothing that depends on a visitor can be part of it.'],
        verify: {
          reasoning: 'Docs (page options): "Disabling CSR does not ship any JavaScript to the client"; links do full-page navigations and forms cannot be progressively enhanced; ssr = false in the root layout makes the whole app client-only (an SPA); "Pages with actions cannot be prerendered" and "Accessing url.searchParams during prerendering is forbidden"; a prerendered page is computed at build time and saved. Read from the docs; not run in a Kit app.',
        },
      },
    ],
  },

  // =====================================================================
  {
    concept: 'svelte-frontier',
    lesson: {
      mentalModel:
        'The edges of Svelte are switches, not new ideas: await in components and remote functions are experimental flags, a custom element is a compiler option plus <svelte:options>, a CSP is a Kit setting, and migration is a tool plus one rule (a component is in runes mode or legacy mode, never both). Each switch has a documented default and a known way to go wrong.',
      snippet: `<script>
  let { step = 2 } = $props();
  let count = $state(0);
  const double = $derived(count * step);
</script>

<button onclick={() => (count += step)}>
  {count} x {step} = {double}
</button>`,
      verify: { actions: [{ click: 'button' }], texts: ['0 x 2 = 0', '2 x 2 = 4'] },
      gotcha:
        'Three quiet failures: `let props = $props()` in a custom element exposes no props (name them in the destructuring); `{@html}` on visitor text is an XSS hole even behind a CSP; and the flags `experimental.async` and `experimental.remoteFunctions` are experimental, so they may change outside a major release.',
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `A \`<svelte:boundary>\` has a \`pending\` snippet and shows \`{(await getUser(id)).name}\` (with async Svelte on). The page has loaded; then the visitor changes \`id\`. What does the boundary show while the new user loads?\n\n${fence(frontierBoundary)}`,
        choices: [
          'The `pending` snippet again, on every change',
          'The `failed` snippet, until the new user arrives',
          'An empty boundary, because the old content is removed',
          'The old user, because `pending` shows only when the boundary is first created',
        ],
        answerKey: { correct: 3 },
        difficulty: 2,
        hints: ['Ask what `pending` is for: the first load of the boundary, or every later update too? One other function covers later updates.'],
        verify: {
          reasoning:
            'Docs (svelte:boundary): the pending snippet is "shown when the boundary is first created and stays until all await expressions inside it resolve. It is not shown for later async updates"; $effect.pending() is for those. Docs (await expressions): when an await depends on state, the UI waits for the async work so that it is not left inconsistent. Read from the docs; await in components needs experimental.async, which the build compiler call does not set, so the behaviour is not run (the flag itself is checked in the guess and in check b).',
        },
      },
      {
        key: 'b',
        type: 'fill_blank',
        prompt: `Svelte refuses \`await\` at the top of a script unless an option is on. Fill the blank so that the compile call passes the option.\n\n${jsfence(frontierBlank)}`,
        answerKey: { blanks: [['experimental']] },
        difficulty: 2,
        hints: ['The docs put the flag in `compilerOptions`, under the name that means "may change before it is stable".'],
        verify: { as: 'module', output: 'true' },
      },
      {
        key: 'c',
        type: 'mcq',
        prompt: `This component is compiled with \`customElement: true\` and used on a page as \`<user-badge name="Ada">\`. Which statement is true?\n\n${fence(badgeProps)}`,
        choices: [
          'The element exposes no props, because the destructuring that names them is missing',
          'The element exposes `name`, because the markup reads `props.name`',
          'The element exposes every attribute written on it',
          'The compiler stops with an error',
        ],
        answerKey: { correct: 0 },
        difficulty: 3,
        hints: ['Svelte decides which props to expose by looking at the names you list; read the lesson sentence about `let props = $props()`.'],
        verify: {
          checks: [
            { module: probeCompile(badgeProps, "const a = compile(src, { generate: 'client', filename: 'U.svelte', customElement: true });\nconsole.log(a.js.code.replace(/\\s+/g, ' ').includes('create_custom_element(U, {},'), a.warnings.map((w) => w.code).join());"), output: 'true custom_element_props_identifier' },
            { module: probeCompile(badgeProps.replace('let props = $props();', 'let { name } = $props();').replace('props.name', 'name'), "const a = compile(src, { generate: 'client', filename: 'U.svelte', customElement: true });\nconsole.log(a.js.code.replace(/\\s+/g, ' ').includes('create_custom_element(U, { name: {} }'), a.warnings.length);"), output: 'true 0' },
          ],
        },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: `The page below is shown with its default value. Type the text it displays, with one space between the two paragraphs.\n\n${fence(htmlNote)}`,
        answerKey: { accept: ['<em>draft</em> draft', '<em>draft</em>draft'], match: 'text' },
        difficulty: 3,
        hints: ['One paragraph prints the string as characters, the other builds elements from it.'],
        verify: { checks: [{ files: { 'App.svelte': htmlNote }, texts: ['<em>draft</em> draft'] }] },
      },
      {
        key: 'e',
        type: 'multi_select',
        prompt: 'Which statements about `{@html}`, CSP and Trusted Types are true?',
        choices: [
          '`{note}` escapes `<` and `&` in the string; `{@html note}` does not',
          'With `mode: \'auto\'`, Kit uses nonces on dynamic pages and hashes on prerendered pages',
          'A strict `script-src` makes it safe to pass visitor text to `{@html}`',
          'Svelte\'s own Trusted Types policy sanitises the string given to `{@html}`',
          'A script you write in `src/app.html` can take a nonce through `%sveltekit.nonce%`',
          '`reportOnly` blocks the scripts that break the policy and reports them',
        ],
        answerKey: { correct: [0, 1, 4] },
        difficulty: 3,
        hints: ['A CSP limits what runs and is a second wall; neither it nor a policy name cleans a string for you.'],
        verify: {
          reasoning:
            'Docs ({@html}): "Never render unsanitized content" and only populate it with values under your control. Docs (kit configuration, csp): mode auto uses nonces for dynamically rendered pages and hashes for prerendered pages, the placeholder %sveltekit.nonce% adds a nonce to scripts and links in src/app.html, reportOnly is added to Content-Security-Policy-Report-Only headers (it reports and does not enforce). Source (svelte 5.57 reconciler.js): the only Trusted Types policy Svelte creates is svelte-trusted-html, whose createHTML returns the string unchanged, so it sanitises nothing. Read from the docs and the installed source; the escaping in choice 1 is run in check d.',
        },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: `\`Label.svelte\` is a Svelte 4 component, compiled in legacy mode. It is shown on the page once, and the visitor clicks the button once. What does the button show afterwards?\n\n${fence(legacyOrder)}`,
        answerKey: { accept: ['v20'], match: 'text' },
        difficulty: 4,
        hints: ['In legacy mode every `$:` statement is re-run when something it reads changes, and the statements run in dependency order, not top to bottom.'],
        verify: { checks: [{ files: { 'App.svelte': "<script>import './shim.js'; import Label from './Label.svelte';</script><Label />", 'shim.js': 'globalThis.HTMLMediaElement ??= class HTMLMediaElement {};', 'Label.svelte': legacyOrder }, actions: [{ click: 'button' }], texts: ['v10', 'v20'] }] },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: 'Which statements about SvelteKit remote functions are true?',
        choices: [
          'A remote function is called like an ordinary function but always runs on the server',
          'A `command` can be called while a component renders',
          'They need `experimental.remoteFunctions: true`, and the docs say they may change without notice',
          'A `query` argument needs no validation, because the code never leaves the server',
          'A `prerender` function runs at build time, for data that changes at most once per deployment',
          'They go in files named `+remote.js`',
        ],
        answerKey: { correct: [0, 2, 4] },
        difficulty: 4,
        hints: ['Each remote function is an HTTP endpoint the browser calls; think about what that implies for input and for when it may be called.'],
        verify: {
          reasoning:
            'Docs (remote functions): "can be called anywhere in your app, but always run on the server"; "Commands cannot be called during render"; the feature is experimental, enabled with experimental.remoteFunctions in the sveltekit() options, "likely to contain bugs and is subject to change without notice"; "Since getPost exposes an HTTP endpoint, it\'s important to validate this argument"; prerender is "invoked at build time ... for data that changes at most once per redeployment"; remote modules are files whose name includes a remote segment (data.remote.ts), not +remote.js. Read from the docs; not run in a Kit app.',
        },
      },
      {
        key: 'h',
        type: 'mcq',
        prompt: 'A product list has filters and a sort order. A shopper must be able to send the filtered view to a colleague and keep it after a reload. The page also has a half-typed review box, which should come back when the shopper presses Back, but should not be sent to anyone. Where does each piece of state go?',
        choices: [
          'Both in a snapshot',
          'Both in the URL search parameters',
          'The filters in a snapshot; the review text in the URL',
          'The filters in the URL search parameters (read in `load`); the review text in a snapshot',
        ],
        answerKey: { correct: 3 },
        difficulty: 4,
        hints: ['Ask which state must travel with a link, and which must only follow the history entry.'],
        verify: {
          reasoning:
            'Docs (state management): URL search parameters are the place for state that must survive a reload or affect server rendering; snapshots "associate component state with a history entry" for ephemeral UI state. Docs (snapshots): captured values are saved with the history entry (sessionStorage) and restored on navigating back, and are not part of the link. Read from the docs.',
        },
      },
    ],
  },
];
