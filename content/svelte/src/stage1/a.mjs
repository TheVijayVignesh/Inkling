const F = (code) => '```svelte\n' + code + '\n```';

// ---------- svelte-components ----------
const rowChild = `<script>
  console.log('row created');
</script>

<li>Row</li>`;
const rowModuleChild = `<script module>
  console.log('row created');
</script>

<li>Row</li>`;
const rowApp = `<script>
  import Row from './Row.svelte';
</script>

<Row />
<Row />
<Row />`;

const productCard = `<script>
  import Badge from './Badge.svelte';
</script>

<h3>Wireless mouse</h3>
<badge />
<p>In stock</p>`;

const counter = `<script>
  let clicks = $state(0);
</script>

<button onclick={() => clicks++}>{clicks}</button>`;

const ticketChild = `<script module>
  console.log('module');
  let issued = 0;
</script>

<script>
  issued += 1;
  let mine = issued;
  console.log('ticket', mine);
</script>

<p>Ticket {mine}</p>`;
const ticketApp = `<script>
  import Ticket from './Ticket.svelte';
</script>

<Ticket />
<Ticket />
<Ticket />`;

const compileCounter = `<script>
  let count = $state(0);
</script>

<button onclick={() => count++}>{count}</button>`;

const moduleCounter = `<script module>
  let clicks = $state(0);
</script>

<button onclick={() => clicks++}>{clicks}</button>`;

// ---------- svelte-props ----------
const priceTag = `<script>
  let { amount, currency = 'USD', tax = 0 } = $props();
</script>

<p>{amount + tax} {currency}</p>`;

const buttonForward = `<script>
  let { label, ...rest } = $props();
</script>

<button>{label}</button>`;

const pill = `<script>
  let { text, tone = 'calm', ...rest } = $props();
</script>

<button class={tone} {...rest}>{text}</button>`;

const note = `<script>
  let { text = 'empty' } = $props();
</script>

<p>[{text}]</p>`;

const panelSpread = `<script>
  let { ...rest } = $props();
</script>

<div {...rest} class="panel" role="region">Hi</div>`;

const renameBlank = `<script>
  let { ___: klass = 'plain', title } = $props();
</script>

<button class={klass} title={title}>Go</button>`;

const priceChild = `<script>
  let { price } = $props();
  let label = 'Price: ' + price;
</script>

<p>{label} / {price}</p>`;
const priceParent = `<script>
  import PriceTag from './PriceTag.svelte';
  let price = $state(5);
</script>

<button onclick={() => price++}>Raise</button>
<PriceTag {price} />`;

// ---------- svelte-bindable ----------
const stepper = `<script>
  let { count = $bindable(0) } = $props();
</script>

<button onclick={() => count++}>+1</button>`;

const textField = `<script>
  let { value = $bindable('') } = $props();
</script>

<input bind:value />`;

const toggleParent = `<script>
  import Toggle from './Toggle.svelte';
  let enabled = $state(false);
  let seen = $state(false);
  let settings = $state({ dark: false });
  let flags = $state([false, false]);
</script>

<Toggle bind:on={enabled} />
<Toggle on={seen} />
<Toggle bind:on={settings.dark} />
<Toggle on={flags[1]} />
<p>{enabled} {seen} {settings.dark} {flags[1]}</p>`;
const toggleChild = `<script>
  let { on = $bindable(false) } = $props();
</script>

<button onclick={() => (on = !on)}>Flip</button>`;

const dialogParent = `<script>
  import Dialog from './Dialog.svelte';
  let isOpen = $state(true);
</script>

<Dialog open={isOpen} />
<p>Status: {isOpen ? 'open' : 'closed'}</p>`;
const dialogChild = `<script>
  let { open = $bindable(false) } = $props();
</script>

{#if open}
  <button onclick={() => (open = false)}>Close</button>
{/if}`;

const fieldWrap = `<script>
  import TextField from './TextField.svelte';
  let { value = $bindable('') } = $props();
</script>

<TextField {value} />`;
const fieldApp = `<script>
  import Field from './Field.svelte';
  let name = $state('');
</script>

<Field bind:value={name} />
<p>Hello {name}</p>`;
const unsetApp = (init) => `<script>
  import Stepper from './Stepper.svelte';
  let seats = ${init};
</script>

<Stepper bind:count={seats} />
<p>Seats: {seats}</p>`;

// ---------- svelte-state ----------
const steps = `<script>
  let steps = $state([]);
</script>

<button onclick={() => steps.push(steps.length + 1)}>Add step</button>
<p>{steps.length}: {steps.join(',')}</p>`;

const stockBug = `<script>
  let { stock = 12 } = $props();
  let sold = 0;
</script>

<button onclick={() => sold++}>Sell</button>
<p>{stock - sold} in stock</p>`;

const destructured = `<script>
  let basket = $state({ items: 3 });
  let { items } = basket;
</script>

<button onclick={() => basket.items++}>Add</button>
<p>{items} / {basket.items}</p>`;

const formFill = `<script>
  let form = ___({ city: '', newsletter: false });
</script>

<input bind:value={form.city} />
<label><input type="checkbox" bind:checked={form.newsletter} /> Send me news</label>
<p>{form.newsletter ? 'Subscribed: ' + form.city : 'Not yet'}</p>`;

const editorChild = `<script>
  let { entry } = $props();
  let draft = $state({ ...entry });
</script>

<input bind:value={draft.title} />`;
const editorApp = `<script>
  import Editor from './Editor.svelte';
  let entry = $state({ title: 'Tea' });
</script>

<Editor {entry} />
<p>{entry.title}</p>`;

const pushChild = (body) => `<script>
  let { items } = $props();
</script>

<button onclick={() => ${body}}>Go</button>`;
const pushApp = `<script>
  import Adder from './Adder.svelte';
  let items = $state([]);
</script>

<Adder {items} />
<p>{items.length}</p>`;
const pushHandlers = ['items.push(1)', 'items = [...items, 1]', 'items.unshift(1)', 'items = items.concat(1)'];

const nestedCopy = `<script>
  let cart = $state({ line: { n: 1 }, total: 5 });
  let { line, total } = cart;
</script>

<button onclick={() => { line.n++; cart.total++; }}>Add</button>
<p>{line.n}/{cart.line.n} {total}/{cart.total}</p>`;

// ---------- svelte-state-proxies ----------
const snapLog = `<script>
  let cart = $state({ lines: [{ qty: 1 }] });
  const saved = $state.snapshot(cart);
  cart.lines[0].qty = 5;
</script>

<p>{saved.lines[0].qty} {cart.lines[0].qty}</p>`;

const todos = `<script>
  const draft = { title: 'Water plants', done: false };
  let todos = $state([draft]);
</script>

<button onclick={() => (draft.done = true)}>Via draft</button>
<button onclick={() => (todos[0].done = true)}>Via list</button>
<p>{todos[0].title}: {todos[0].done}</p>`;

const cloneFill = `<script>
  let profile = $state({ name: 'Mina', tags: ['admin', 'beta'] });

  function exportCopy() {
    const copy = structuredClone(___(profile));
    copy.tags.push('exported');
    console.log(copy.tags.length, profile.tags.length);
  }
</script>

<button onclick={exportCopy}>Export</button>`;

const rawPost = `<script>
  let post = $state.raw({ title: 'Release notes', status: 'draft' });

  function publish() {
    post.status = 'published';
  }
</script>

<h2>{post.title}</h2>
<button onclick={publish}>Publish</button>
<p>Status: {post.status}</p>`;

const scoreApp = `<script>
  class Score {
    points = 0;
  }
  let a = $state(new Score());
  let b = $state({ points: 0 });
</script>

<button onclick={() => a.points++}>A</button>
<button onclick={() => b.points++}>B</button>
<p>A: {a.points} B: {b.points}</p>`;

const heldTask = `<script>
  let tasks = $state([{ id: 1, done: false }, { id: 2, done: false }]);
  const second = tasks[1];
</script>

<button onclick={() => (second.done = true)}>Mark</button>
<button onclick={() => (tasks[1] = { id: 2, done: false })}>Replace</button>
<p>{tasks[1].done} {second.done}</p>`;

const tallyClass = (add) => `<script>
  class Tally {
    count = $state(0);
    ${add}
  }
  const tally = new Tally();
</script>

<button onclick={tally.add}>Add</button>
<p>{tally.count}</p>`;

const tagsApp = `<script>
  let user = $state({ name: 'Ana' });
  $effect(() => console.log('tags', user.tags?.length));
</script>

<button onclick={() => (user.tags = [])}>Create</button>
<button onclick={() => user.tags.push('a')}>Add</button>`;

// ---------- svelte-derived ----------
const cart = `<script>
  let lines = $state([
    { name: 'Tea', price: 4, qty: 1 },
    { name: 'Cake', price: 6, qty: 2 },
  ]);
  let total = $derived(lines.reduce((sum, l) => sum + l.price * l.qty, 0));
</script>

<button onclick={() => (lines[0].qty += 2)}>More tea</button>
<p>Total: {total}</p>`;

const pricing = `<script>
  let mode = $state('net');
  let net = $state(100);
  let tax = $derived(net * 0.25);
  let gross = $derived(net + tax);
  let shown = $derived(mode === 'net' ? net : gross);
</script>

<button onclick={() => (net = 200)}>Raise</button>
<button onclick={() => (mode = 'gross')}>Gross</button>
<p>{shown}</p>`;

const area = (decl, use) => `<script>
  let w = $state(2);
  let h = $state(3);
  ${decl}
</script>

<button onclick={() => w++}>Wider</button>
<p>${use}</p>`;

const costApp = `<script>
  let n = $state(3);
  let cost = $derived(n * 5);
</script>

<button onclick={() => n++}>More</button>
<button onclick={() => (cost = 0)}>Free</button>
<p>{cost}</p>`;

const todoView = `<script>
  let items = $state([
    { title: 'a', done: true },
    { title: 'b', done: false },
    { title: 'c', done: false },
    { title: 'd', done: true },
    { title: 'e', done: false },
  ]);
  let hideDone = $state(false);
  let shown = $derived(hideDone ? items.filter((i) => !i.done) : items);
</script>

<button onclick={() => (hideDone = true)}>Hide done</button>
<p>List: {shown.length}</p>
<p>Count: {items.length}</p>`;

const discountApp = `<script>
  let price = $state(40);
  let qty = $state(3);
  let discount = $state(10);
  let total = $derived(price * qty - discount / 100);
</script>

<p>Total: {total}</p>`;

const verdictApp = `<script>
  let score = $state(1);
  let passed = $derived(score >= 4);
  let verdict = $derived.by(() => {
    console.log('verdict');
    return passed ? 'pass' : 'fail';
  });
</script>

<button onclick={() => (score += 2)}>+2</button>
<p>{verdict}</p>`;

// ---------- svelte-derived-by ----------
const alerts = `<script>
  let readings = $state([12, 7, 30, 18]);
  let limit = $state(15);
  let alerts = $derived.by(() => {
    const over = [];
    for (const r of readings) {
      if (r > limit) over.push(r);
    }
    return over.join('+');
  });
</script>

<button onclick={() => (limit = 10)}>Lower limit</button>
<button onclick={() => readings.push(11)}>Add reading</button>
<p>{alerts}</p>`;

const bestScore = `<script>
  let scores = $state([62, 91, 75]);
  let best = $derived(() => {
    let top = 0;
    for (const s of scores) top = Math.max(top, s);
    return top;
  });
</script>

<p>Best: {best}</p>`;

const mutateDerived = `<script>
  let n = $state(2);
  let calls = $state(0);
  let doubled = $derived.by(() => {
    calls += 1;
    return n * 2;
  });
</script>

<p>{doubled} after {calls} calls</p>`;

const priceDerived = `<script>
  let member = $state(false);
  let base = $state(50);
  let rate = $state(0.9);
  let price = $derived.by(() => {
    console.log('price');
    if (!member) return base;
    return base * rate;
  });
</script>

<button onclick={() => (base = 60)}>Raise base</button>
<button onclick={() => (rate = 0.8)}>Lower rate</button>
<button onclick={() => (member = true)}>Join</button>
<button onclick={() => (base = 50)}>Reset base</button>
<p>{price}</p>`;

const board = `<script>
  let people = $state([
    { name: 'Ana', score: 4, team: 'red' },
    { name: 'Bo', score: 7, team: 'blue' },
    { name: 'Cy', score: 9, team: 'blue' },
    { name: 'Di', score: 1, team: 'blue' },
  ]);
  let team = $state('red');
  let top = $derived.by(() =>
    people.filter((p) => p.team === team).filter((p) => p.score > 2).toSorted((a, b) => b.score - a.score).map((p) => p.name).join(','));
</script>

<button onclick={() => (team = 'blue')}>Blue</button>
<p>{top}</p>`;

const rankSort = `<script>
  let scores = $state([30, 10, 20]);
  let ranked = $derived(scores.sort((a, b) => a - b));
</script>

<p>{ranked.join(' ')}</p>`;

const gateChain = `<script>
  const log = (name, v) => (console.log(name), v);
  let n = $state(4);
  const double = $derived(log('double', n * 2));
  const big = $derived(log('big', double > 10));
  const label = $derived(log('label', big ? 'BIG' : 'small'));
  $effect(() => console.log('shows', label));
</script>

<button onclick={() => n++}>Add</button>`;
const writeGate = `<script>
  let cart = $state({ items: 2 });
  let size = $state(2);
  $effect(() => console.log('cart', cart.items));
  $effect(() => console.log('size', size));
</script>

<button onclick={() => (cart.items = 2)}>A</button>
<button onclick={() => (size = Number('2'))}>B</button>
<button onclick={() => (cart = { items: 2 })}>C</button>
<button onclick={() => (cart.items += 1)}>D</button>
<button onclick={() => (size = '2')}>E</button>`;

// ---------- svelte-effects ----------
const saveEffect = `<script>
  let count = $state(0);
  let theme = $state('light');

  $effect(() => {
    console.log('saved', count);
  });
</script>

<button onclick={() => count++}>Count</button>
<button onclick={() => (theme = theme === 'light' ? 'dark' : 'light')}>Theme</button>
<p>{theme}</p>`;

const searchEffect = `<script>
  let query = $state('ink');

  $effect(() => {
    setTimeout(() => console.log('search', query), 0);
  });
</script>

<input bind:value={query} />`;

const modeEffect = `<script>
  let mode = $state('static');

  $effect(() => {
    mode = 'live';
  });
</script>

<p>Mode: {mode}</p>`;

const profileEffect = `<script>
  let profile = $state({ name: 'Ann', age: 30 });

  $effect(() => {
    console.log('profile', profile.name);
  });
</script>

<button onclick={() => (profile.name = 'Bo')}>Rename</button>
<button onclick={() => profile.age++}>Birthday</button>
<button onclick={() => (profile = { name: 'Ann', age: 30 })}>Reset</button>
<button onclick={() => (profile.name = 'Ann')}>Same name</button>`;

const listHost = (body) => `<script>
  let list = $state([1, 2, 3]);
  let tag = $state({ name: 'a' });
  $effect(() => {
    console.log('run');
    ${body}
  });
</script>

<button onclick={() => list.push(4)}>Push</button>`;
const listDecls = `<script>
  let list = $state([1, 2, 3]);
  let tag = $state({ name: 'a' });
</script>`;

const taxEffects = `<script>
  let price = $state(10);
  let tax = $state(0);

  $effect(() => console.log('total', price + tax));
  $effect(() => {
    tax = price / 10;
  });
</script>

<button onclick={() => (price = 20)}>Raise</button>`;

const rawList = `<script>
  let list = $state.raw([1, 2]);

  $effect(() => console.log('length', list.length));
</script>

<button onclick={() => list.push(3)}>Push</button>
<button onclick={() => (list = [...list, 4])}>Replace</button>`;

// ---------- svelte-effect-phases ----------
const batchTick = `<script>
  import { tick } from 'svelte';
  let n = $state(0);
  $effect(() => console.log('effect', n));
  async function go() {
    n++;
    n++;
    await tick();
    n++;
  }
</script>

<button onclick={go}>Go</button>`;
const microOrder = `<script>
  let n = $state(0);
  let out;
  function go() {
    n++;
    queueMicrotask(() => console.log('queued', out.textContent));
    console.log('direct', out.textContent);
    setTimeout(() => console.log('timer', out.textContent), 0);
  }
</script>

<button onclick={go}>Go</button>
<p bind:this={out}>{n}</p>`;
const childOrderApp = `<script>
  import Child from './Child.svelte';
  let n = $state(0);
  $effect(() => console.log('parent', n));
</script>

<button onclick={() => n++}>Go</button>
<Child {n} />`;
const childOrderChild = `<script>
  let { n } = $props();
  $effect(() => console.log('child', n));
</script>

<p>{n}</p>`;
const roomEffect = `<script>
  let room = $state('lobby');

  $effect(() => {
    const current = room;
    console.log('join', current);
    return () => console.log('leave', current);
  });
</script>

<button onclick={() => (room = 'billing')}>Switch</button>`;

const autosave = `<script>
  let draft = $state('');

  $effect(() => {
    const text = draft;
    const timer = setTimeout(() => console.log('saved', text), 30);
    return clearTimeout(timer);
  });
</script>

<input bind:value={draft} />`;

const pagerFill = `<script>
  import { untrack } from 'svelte';
  let page = $state(1);
  let pageSize = $state(20);

  $effect(() => {
    console.log('load', page, ___(() => pageSize));
  });
</script>

<button onclick={() => page++}>Next</button>
<button onclick={() => (pageSize = 50)}>Bigger</button>`;

const beatFill = `<script>
  let beat = $state(50);

  $effect(() => {
    const id = setInterval(() => console.log('beat', beat), beat);
    ___
  });
</script>

<button onclick={() => (beat = 100000)}>Slower</button>`;

const prePost = `<script>
  let count = $state(0);
  let box;

  $effect.pre(() => {
    console.log('pre', count, box?.textContent);
  });

  $effect(() => {
    console.log('post', count, box?.textContent);
  });
</script>

<button onclick={() => count++}>Add</button>
<p bind:this={box}>{count}</p>`;

export default [
  // =====================================================================
  {
    concept: 'svelte-components',
    lesson: {
      snippet: `<script>
  import Avatar from './Avatar.svelte';
  let name = "Ari";
  const heading = "Welcome";
</script>

<h1>{heading}, {name}</h1>
<Avatar />`,
      verify: { files: { 'Avatar.svelte': '<span>A</span>' }, texts: ['Welcome, Ari A'] },
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `\`Row.svelte\` is shown below. A page renders \`<Row />\` three times, one after the other. How many times does \`row created\` appear in the console?\n\n${F(rowChild)}`,
        choices: [
          'Once, because the file is loaded only once',
          'Three times, once for each instance',
          'Three times, but only after each row is clicked',
          'Never, because a script only declares things',
        ],
        answerKey: { correct: 1 },
        difficulty: 1,
        hints: [],
        verify: {
          checks: [
            { files: { 'Row.svelte': rowChild, 'App.svelte': rowApp }, logs: 'row created\nrow created\nrow created' },
            { files: { 'Row.svelte': rowModuleChild, 'App.svelte': rowApp }, logs: 'row created' },
          ],
        },
      },
      {
        key: 'b',
        type: 'spot_error',
        prompt: `A product card should show a "NEW" badge between the product name and the stock line. \`Badge.svelte\` contains \`<span>NEW</span>\`, yet the page shows only the name and the stock line. Click the line responsible.\n\n${F(productCard)}`,
        answerKey: { lines: [6] },
        difficulty: 2,
        hints: ['The import on line 2 is fine; compare how line 6 is written with how markup tells a component from an HTML element.'],
        verify: {
          files: { 'Badge.svelte': '<span>NEW</span>' },
          fix: { line: 6, text: '<Badge />' },
          intended: { texts: ['Wireless mouse NEW In stock'] },
        },
      },
      {
        key: 'c',
        type: 'short_answer',
        prompt: `\`Counter.svelte\` is shown below. A page renders \`<Counter />\` twice, side by side. The user clicks the first button three times and the second button twice. What do the two buttons show, left to right? Answer as two numbers separated by a space.\n\n${F(counter)}`,
        answerKey: { accept: ['3 2'], match: 'text' },
        difficulty: 2,
        hints: ['Each rendered copy of the component runs its own script, so each gets its own `clicks`.'],
        verify: {
          checks: [
            {
              files: { 'Counter.svelte': counter, 'App.svelte': `<script>\n  import Counter from './Counter.svelte';\n</script>\n\n<Counter />\n<Counter />` },
              actions: [...Array(3).fill({ click: 'button:nth-of-type(1)' }), ...Array(2).fill({ click: 'button:nth-of-type(2)' })],
              texts: ['0 0', '1 0', '2 0', '3 0', '3 1', '3 2'],
            },
          ],
        },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: `\`Ticket.svelte\` is rendered three times by the page below. Which statements are true?\n\n${F(`<!-- Ticket.svelte -->\n${ticketChild}\n\n<!-- App.svelte -->\n${ticketApp}`)}`,
        choices: [
          'The page shows `Ticket 1 Ticket 2 Ticket 3`.',
          'The page shows `Ticket 3` three times, because `issued` is shared.',
          'The `module` log runs once, while the instance script runs three times.',
          'The line `let mine = issued;` runs only once, so all three tickets get the same number.',
          '`issued` is created again for every Ticket, starting from 0 each time.',
        ],
        answerKey: { correct: [0, 2] },
        difficulty: 3,
        hints: [],
        verify: {
          checks: [
            { files: { 'Ticket.svelte': ticketChild, 'App.svelte': ticketApp }, text: 'Ticket 1 Ticket 2 Ticket 3' },
            { files: { 'Ticket.svelte': ticketChild, 'App.svelte': ticketApp }, logs: 'module\nticket 1\nticket 2\nticket 3' },
          ],
        },
      },
      {
        key: 'e',
        type: 'spot_error',
        prompt: `\`Counter.svelte\` is shown below. A page renders \`<Counter />\` twice, and each button should count only its own clicks. Instead, clicking either button changes both. Click the line that must change.\n\n${F(moduleCounter)}`,
        answerKey: { lines: [1, 2] },
        difficulty: 4,
        hints: ['The declaration itself is fine; which script block it sits in decides whether there is one copy or one per instance.'],
        verify: {
          as: 'Counter.svelte',
          entry: 'App.svelte',
          files: { 'App.svelte': `<script>\n  import Counter from './Counter.svelte';\n</script>\n\n<Counter />\n<Counter />` },
          actions: [{ click: 'button:nth-of-type(1)' }],
          fix: { line: 1, text: '<script>' },
          intended: { texts: ['0 0', '1 0'] },
        },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: `This component is compiled twice: once for the browser, and once to turn the page into HTML on a server. Which statement is true?\n\n${F(compileCounter)}`,
        choices: [
          'After each click the browser build runs the component function again and compares the old and new DOM',
          'Both builds keep \`count\` as a signal, so the server can update the page later',
          'The server build contains the click listener, so the button works before any JavaScript loads',
          'In the browser build \`count\` is a signal read with a function call; in the server build it is a plain value',
        ],
        answerKey: { correct: 3 },
        difficulty: 4,
        hints: ['Ask what the server needs: HTML text for one moment in time, with nothing to track and no one to click.'],
        verify: {
          checks: [
            {
              module: "import { compile } from 'svelte/compiler';\nconst src = '<script>\\n  let count = $state(0);\\n</script>\\n\\n<button onclick={() => count++}>{count}</button>';\nconst client = compile(src, { generate: 'client', filename: 'A.svelte' }).js.code;\nconst server = compile(src, { generate: 'server', filename: 'A.svelte' }).js.code;\nconsole.log(client.includes('$.state(0)'), client.includes('$.get(count)'), server.includes('let count = 0;'), server.includes('$.state'), server.includes('click'));",
              output: 'true true true false false',
            },
            // the component function runs once, however often it is clicked
            { files: { 'App.svelte': "<script>\n  let count = $state(0);\n  console.log('ran');\n</script>\n\n<button onclick={() => count++}>{count}</button>" }, actions: [{ click: 'button' }, { click: 'button' }], logs: 'ran' },
          ],
        },
      },
    ],
  },
  // =====================================================================
  {
    concept: 'svelte-props',
    lesson: {
      snippet: `<script>
  let { title = "Untitled", ...rest } = $props();
</script>

<h2>{title}</h2>
<div {...rest}>Details</div>`,
      verify: { props: { id: 'intro' }, html: '<h2>Untitled</h2><div id="intro">Details</div>' },
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: `\`Price.svelte\` is shown below. A page renders \`<Price amount={12} />\` and then \`<Price amount={7} tax={1} />\`. What text does the second paragraph show?\n\n${F(priceTag)}`,
        answerKey: { accept: ['8 USD'], match: 'text' },
        difficulty: 1,
        hints: [],
        verify: {
          checks: [
            {
              files: { 'Price.svelte': priceTag, 'App.svelte': `<script>\n  import Price from './Price.svelte';\n</script>\n\n<Price amount={12} />\n<Price amount={7} tax={1} />` },
              text: '12 USD 8 USD',
            },
          ],
        },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: `\`Note.svelte\` is shown below. A page renders \`<Note text={undefined} />\`, then \`<Note text="" />\`, then \`<Note text={0} />\`. What does the page display?\n\n${F(note)}`,
        choices: ['`[empty] [empty] [0]`', '`[empty] [] []`', '`[empty] [] [0]`', '`[] [] [0]`'],
        answerKey: { correct: 2 },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            {
              files: {
                'Note.svelte': note,
                'App.svelte': `<script>\n  import Note from './Note.svelte';\n</script>\n\n<Note text={undefined} />\n<Note text="" />\n<Note text={0} />`,
              },
              text: '[empty] [] [0]',
            },
          ],
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: `A page renders \`<Button label="Save" title="Save invoice" />\`. The button should show "Save" and carry the tooltip "Save invoice", but the rendered button has no tooltip. Click the line responsible.\n\n${F(buttonForward)}`,
        answerKey: { lines: [5] },
        difficulty: 3,
        hints: ['Line 2 collects every prop not named in the destructuring pattern. Where do those collected props end up?'],
        verify: {
          as: 'Button.svelte',
          entry: 'App.svelte',
          files: { 'App.svelte': `<script>\n  import Button from './Button.svelte';\n</script>\n\n<Button label="Save" title="Save invoice" />` },
          fix: { line: 5, text: '<button {...rest}>{label}</button>' },
          intended: { html: '<button title="Save invoice">Save</button>' },
        },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: `\`Pill.svelte\` is shown below. A page renders \`<Pill text="Go" tone="loud" id="save" aria-label="Save now" />\`. Which statements about the rendered \`<button>\` are true?\n\n${F(pill)}`,
        choices: [
          'It has the attribute `id="save"`.',
          'It has the attribute `tone="loud"`.',
          'Its class is `loud`.',
          'It has the attribute `text="Go"`.',
          'Its class is `calm`, because the default wins.',
          'It has the attribute `aria-label="Save now"`.',
        ],
        answerKey: { correct: [0, 2, 5] },
        difficulty: 4,
        hints: [],
        verify: {
          checks: [
            {
              files: {
                'Pill.svelte': pill,
                'App.svelte': `<script>\n  import Pill from './Pill.svelte';\n</script>\n\n<Pill text="Go" tone="loud" id="save" aria-label="Save now" />`,
              },
              html: '<button class="loud" id="save" aria-label="Save now">Go</button>',
            },
          ],
        },
      },
      {
        key: 'e',
        type: 'mcq',
        prompt: `\`Panel.svelte\` is shown below. A page renders \`<Panel class="wide" role="note" id="p1" />\`. Which attributes does the rendered \`<div>\` have?\n\n${F(panelSpread)}`,
        choices: [
          '`class="wide"`, `role="note"` and `id="p1"`',
          '`class="panel"`, `role="region"` and `id="p1"`',
          '`class="panel wide"`, `role="region"` and `id="p1"`',
          'Only `class="panel"` and `role="region"`; `id` is dropped',
        ],
        answerKey: { correct: 1 },
        difficulty: 4,
        hints: ['Later attributes replace earlier ones; nothing is merged. Which comes later, the spread or `class` and `role`?'],
        verify: {
          checks: [
            {
              files: {
                'Panel.svelte': panelSpread,
                'App.svelte': `<script>\n  import Panel from './Panel.svelte';\n</script>\n\n<Panel class="wide" role="note" id="p1" />`,
              },
              html: '<div class="panel" role="region" id="p1">Hi</div>',
            },
          ],
        },
      },
      {
        key: 'f',
        type: 'fill_blank',
        prompt: `A page renders \`<Btn class="big" title="Go on" />\`. Fill the blank so the button gets the class \`big\`, using a variable called \`klass\` (\`class\` itself cannot be a variable name).\n\n${F(renameBlank)}`,
        answerKey: { blanks: [['class']] },
        difficulty: 4,
        hints: ['Destructuring renames with `name: variable`. Which prop name goes before the colon?'],
        verify: {
          as: 'Btn.svelte',
          entry: 'App.svelte',
          files: { 'App.svelte': `<script>\n  import Btn from './Btn.svelte';\n</script>\n\n<Btn class="big" title="Go on" />` },
          html: '<button class="big" title="Go on">Go</button>',
        },
      },
      {
        key: 'g',
        type: 'short_answer',
        prompt: `\`PriceTag.svelte\` is shown first, then the page that renders it. The user clicks Raise once. What does the paragraph in \`PriceTag\` show? Answer exactly as displayed.\n\n${F(`<!-- PriceTag.svelte -->\n${priceChild}\n\n<!-- App.svelte -->\n${priceParent}`)}`,
        answerKey: { accept: ['Price: 5 / 6', 'Price: 5/6'], match: 'text' },
        difficulty: 5,
        hints: ['Which of the two values is read again when the parent changes the prop, and which was worked out once?'],
        verify: {
          checks: [
            {
              files: { 'PriceTag.svelte': priceChild, 'App.svelte': priceParent },
              actions: [{ click: 'button' }],
              texts: ['Raise Price: 5 / 5', 'Raise Price: 5 / 6'],
            },
          ],
        },
      },
    ],
  },
  // =====================================================================
  {
    concept: 'svelte-bindable',
    lesson: {
      snippet: `<script>
  let { value = $bindable("") } = $props();
</script>

<input bind:value />
<p>Current value: {value}</p>`,
      verify: { actions: [{ input: 'input', value: 'ink' }], texts: ['Current value:', 'Current value: ink'] },
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `\`Stepper.svelte\` is shown below. A page declares \`let seats = $state(4);\`, renders \`<Stepper bind:count={seats} />\` and shows \`{seats}\` in a paragraph. The user clicks the button twice. What does the paragraph show?\n\n${F(stepper)}`,
        choices: [
          '`4`, because the child only changes its own copy',
          '`5`, because only the first click is passed up',
          '`6`, because each click updates the parent\'s `seats`',
          'Nothing, because the child must dispatch an event to the parent',
        ],
        answerKey: { correct: 2 },
        difficulty: 1,
        hints: [],
        verify: {
          checks: [
            {
              files: {
                'Stepper.svelte': stepper,
                'App.svelte': `<script>\n  import Stepper from './Stepper.svelte';\n  let seats = $state(4);\n</script>\n\n<Stepper bind:count={seats} />\n<p>{seats}</p>`,
              },
              actions: [{ click: 'button' }, { click: 'button' }],
              texts: ['+1 4', '+1 5', '+1 6'],
            },
            {
              files: {
                'Stepper.svelte': stepper,
                'App.svelte': `<script>\n  import Stepper from './Stepper.svelte';\n  let seats = $state(4);\n</script>\n\n<Stepper count={seats} />\n<p>{seats}</p>`,
              },
              actions: [{ click: 'button' }, { click: 'button' }],
              text: '+1 4',
            },
          ],
        },
      },
      {
        key: 'b',
        type: 'short_answer',
        prompt: `\`TextField.svelte\` is shown below. A page declares \`let form = $state({ email: '' });\`, renders \`<TextField bind:value={form.email} />\` and shows \`{form.email.length}\` in a paragraph. The user types \`bo@x.dev\` into the input. What number does the paragraph show?\n\n${F(textField)}`,
        answerKey: { accept: ['8'], match: 'number' },
        difficulty: 2,
        hints: ['Count the characters of the typed address; the binding carries each edit up to `form.email`.'],
        verify: {
          checks: [
            {
              files: {
                'TextField.svelte': textField,
                'App.svelte': `<script>\n  import TextField from './TextField.svelte';\n  let form = $state({ email: '' });\n</script>\n\n<TextField bind:value={form.email} />\n<p>{form.email.length}</p>`,
              },
              actions: [{ input: 'input', value: 'bo@x.dev' }],
              texts: ['0', '8'],
            },
          ],
        },
      },
      {
        key: 'c',
        type: 'multi_select',
        prompt: `\`Toggle.svelte\` declares \`let { on = $bindable(false) } = $props();\` and its button runs \`on = !on\`. The page below renders four toggles, and the user clicks each Toggle's button once. Which values does the paragraph then show as \`true\`?\n\n${F(toggleParent)}`,
        choices: ['`enabled`', '`seen`', '`settings.dark`', '`flags[1]`'],
        answerKey: { correct: [0, 2] },
        difficulty: 3,
        hints: [],
        verify: {
          checks: [
            {
              files: { 'Toggle.svelte': toggleChild, 'App.svelte': toggleParent },
              actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(3)' }, { click: 'button:nth-of-type(4)' }],
              texts: [
                'Flip Flip Flip Flip false false false false',
                'Flip Flip Flip Flip true false false false',
                'Flip Flip Flip Flip true false false false',
                'Flip Flip Flip Flip true false true false',
                'Flip Flip Flip Flip true false true false',
              ],
            },
          ],
        },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: `\`Dialog.svelte\` declares \`let { open = $bindable(false) } = $props();\` and shows a Close button only while \`open\` is true; the button runs \`open = false\`. After clicking Close, the status line below should read \`Status: closed\`, but it still says \`Status: open\`. Click the line responsible.\n\n${F(dialogParent)}`,
        answerKey: { lines: [6] },
        difficulty: 4,
        hints: ['Compare how line 6 passes `isOpen` with how a parent passes a value the child should be able to change.'],
        verify: {
          files: { 'Dialog.svelte': dialogChild },
          actions: [{ click: 'button' }],
          fix: { line: 6, text: '<Dialog bind:open={isOpen} />' },
          intended: { texts: ['Close Status: open', 'Status: closed'] },
        },
      },
      {
        key: 'e',
        type: 'mcq',
        prompt: `\`Stepper.svelte\` declares \`let { count = $bindable(0) } = $props();\` and has a +1 button. The page below declares \`seats\` with no value and binds it. What happens when the page loads?\n\n${F(unsetApp('$state()'))}`,
        choices: [
          'It shows `Seats:` with nothing after it, and the clicks work normally',
          'It shows `Seats: 0`, because the child\'s fallback fills the gap',
          'It throws an error, because a bound prop with a fallback needs a parent value that is not `undefined`',
          'It shows `Seats: undefined` until the first click',
        ],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: ['Look at what `$state()` with no argument holds, and at the rule for binding a prop that has a fallback.'],
        verify: {
          checks: [
            { files: { 'Stepper.svelte': stepper, 'App.svelte': unsetApp('$state()') }, error: 'props_invalid_value' },
            { files: { 'Stepper.svelte': stepper, 'App.svelte': unsetApp('$state(0)') }, actions: [{ click: 'button' }], text: '+1 Seats: 1' },
          ],
        },
      },
      {
        key: 'f',
        type: 'spot_error',
        prompt: `\`Field.svelte\` sits between the page and \`TextField.svelte\` (which has \`<input bind:value />\`). The page renders \`<Field bind:value={name} />\` and shows \`Hello {name}\`, but typing in the box never changes the greeting. Click the line responsible.\n\n${F(fieldWrap)}`,
        answerKey: { lines: [6] },
        difficulty: 4,
        hints: ['Typing changes the `value` inside `TextField`. Does line 6 pass that value on in a way that can travel back up?'],
        verify: {
          as: 'Field.svelte',
          entry: 'App.svelte',
          files: { 'TextField.svelte': textField, 'App.svelte': fieldApp },
          actions: [{ input: 'input', value: 'Ana' }],
          fix: { line: 6, text: '<TextField bind:value />' },
          intended: { texts: ['Hello', 'Hello Ana'] },
        },
      },
    ],
  },
  // =====================================================================
  {
    concept: 'svelte-state',
    lesson: {
      snippet: `<script>
  let count = $state(0);
  function increment() {
    count += 1;
  }
</script>

<button onclick={increment}>{count}</button>`,
      verify: { actions: [{ click: 'button' }], texts: ['0', '1'] },
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: `The user clicks the button four times. What does the paragraph show afterwards? Answer exactly as displayed.\n\n${F(steps)}`,
        answerKey: { accept: ['4: 1,2,3,4', '4:1,2,3,4'], match: 'text' },
        difficulty: 1,
        hints: [],
        verify: {
          checks: [
            { files: { 'App.svelte': steps }, actions: [{ click: 'button' }, { click: 'button' }, { click: 'button' }, { click: 'button' }], text: 'Add step 4: 1,2,3,4' },
          ],
        },
      },
      {
        key: 'b',
        type: 'spot_error',
        prompt: `Each click on Sell should lower the stock by one, but the paragraph always says \`12 in stock\`. Click the line responsible.\n\n${F(stockBug)}`,
        answerKey: { lines: [3] },
        difficulty: 2,
        hints: ['The click handler does run and does change a number; what does Svelte need to see on a declaration before it tracks the variable?'],
        verify: {
          actions: [{ click: 'button' }, { click: 'button' }],
          fix: { line: 3, text: '  let sold = $state(0);' },
          intended: { texts: ['Sell 12 in stock', 'Sell 11 in stock', 'Sell 10 in stock'] },
        },
      },
      {
        key: 'c',
        type: 'mcq',
        prompt: `The user clicks Add twice. What does the paragraph show afterwards?\n\n${F(destructured)}`,
        choices: ['`3 / 5`', '`5 / 5`', '`3 / 3`', '`5 / 3`'],
        answerKey: { correct: 0 },
        difficulty: 3,
        hints: [],
        verify: {
          checks: [{ files: { 'App.svelte': destructured }, actions: [{ click: 'button' }, { click: 'button' }], texts: ['Add 3 / 3', 'Add 3 / 4', 'Add 3 / 5'] }],
        },
      },
      {
        key: 'd',
        type: 'fill_blank',
        prompt: `Fill the blank so the status line reacts while the user types a city and ticks the box. (A \`<label>\` around a checkbox makes its text click the box.)\n\n${F(formFill)}`,
        answerKey: { blanks: [['$state']] },
        difficulty: 3,
        hints: ['Typing and ticking assign into the properties of `form`; what must `form` be for those writes to update the paragraph?'],
        verify: {
          actions: [{ input: 'input:not([type=checkbox])', value: 'Oslo' }, { check: 'input[type=checkbox]', checked: true }],
          texts: ['Send me news Not yet', 'Send me news Not yet', 'Send me news Subscribed: Oslo'],
        },
      },
      {
        key: 'e',
        type: 'mcq',
        prompt: `The user types \`Cake\` into the input. What does the paragraph in the page show afterwards?\n\n${F(`<!-- Editor.svelte -->\n${editorChild}\n\n<!-- App.svelte -->\n${editorApp}`)}`,
        choices: [
          '`Cake`, because the draft and `entry` are the same object',
          '`Tea`, because the spread made the draft a separate object',
          '`Cake`, but only after the input loses focus',
          '`Tea`, because an input cannot write into state',
        ],
        answerKey: { correct: 1 },
        difficulty: 4,
        hints: ['Ask what `{ ...entry }` builds, and who else holds a reference to the object it builds.'],
        verify: {
          checks: [
            { files: { 'Editor.svelte': editorChild, 'App.svelte': editorApp }, actions: [{ input: 'input', value: 'Cake' }], texts: ['Tea', 'Tea'] },
            { files: { 'Editor.svelte': editorChild + '\n<span>{draft.title}</span>', 'App.svelte': editorApp }, actions: [{ input: 'input', value: 'Cake' }], texts: ['Tea Tea', 'Cake Tea'] },
          ],
        },
      },
      {
        key: 'f',
        type: 'multi_select',
        prompt: `\`Adder.svelte\` receives \`items\` from a page that declares \`let items = $state([]);\`, renders \`<Adder {items} />\` and shows \`{items.length}\` in a paragraph. Adder's button runs one of the statements below (a different Adder for each). The user clicks the button twice. After which statements does the paragraph show \`2\`?\n\n${F(`<!-- Adder.svelte, with STATEMENT in the handler -->\n${pushChild('STATEMENT')}`)}`,
        choices: pushHandlers.map((h) => '`' + h + '`'),
        answerKey: { correct: [0, 2] },
        difficulty: 4,
        hints: ['One statement changes the array the parent also holds; another assigns a new array to the child\'s own variable.'],
        verify: {
          checks: pushHandlers.map((h, i) => ({
            files: { 'Adder.svelte': pushChild(h), 'App.svelte': pushApp },
            actions: [{ click: 'button' }, { click: 'button' }],
            text: `Go ${i === 0 || i === 2 ? 2 : 0}`,
          })),
        },
      },
      {
        key: 'g',
        type: 'short_answer',
        prompt: `The user clicks Add once. What does the paragraph show afterwards? Answer exactly as displayed.\n\n${F(nestedCopy)}`,
        answerKey: { accept: ['2/2 5/6'], match: 'text' },
        difficulty: 5,
        hints: ['`line` holds an object and `total` a number. Which kind of value is copied out of state, and which kind is still the same proxy?'],
        verify: {
          checks: [{ files: { 'App.svelte': nestedCopy }, actions: [{ click: 'button' }], texts: ['Add 1/1 5/5', 'Add 2/2 5/6'] }],
        },
      },
    ],
  },
  // =====================================================================
  {
    concept: 'svelte-state-proxies',
    lesson: {
      snippet: `<script>
  let profile = $state({ user: { name: "Mina" } });
  let logo = $state.raw({ url: "/logo.svg" });

  function rename() { profile.user.name = "Nia"; }
  function swapLogo() { logo = { url: "/dark.svg" }; }
  function save() { console.log($state.snapshot(profile)); }
</script>

<button onclick={rename}>{profile.user.name}</button>
<button onclick={swapLogo}>{logo.url}</button>
<button onclick={save}>Save</button>`,
      verify: { actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], texts: ['Mina /logo.svg Save', 'Nia /logo.svg Save', 'Nia /dark.svg Save'] },
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: `What does the paragraph show? Answer as the two numbers separated by a space.\n\n${F(snapLog)}`,
        answerKey: { accept: ['1 5'], match: 'text' },
        difficulty: 2,
        hints: ['One of the two values was copied before the assignment on line 4; the other is read from the live state afterwards.'],
        verify: {
          checks: [{ files: { 'App.svelte': snapLog }, text: '1 5' }],
        },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: `The user clicks only the first button, Via draft. What does the paragraph show afterwards?\n\n${F(todos)}`,
        choices: [
          '`Water plants: true`, because `todos[0]` is the same object as `draft`',
          '`Water plants: false`, because `draft` is the original object, not the state, so the page is never told about a change to it',
          'An error, because `$state` locks the original object it was given, so `draft` cannot be changed',
          '`Water plants: true`, because the click re-runs the whole component',
        ],
        answerKey: { correct: 1 },
        difficulty: 3,
        hints: [],
        verify: {
          checks: [
            { files: { 'App.svelte': todos }, actions: [{ click: 'button:nth-of-type(1)' }], texts: ['Via draft Via list Water plants: false', 'Via draft Via list Water plants: false'] },
            { files: { 'App.svelte': todos }, actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], text: 'Via draft Via list Water plants: true' },
          ],
        },
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: `Clicking Export must not throw (\`structuredClone\` cannot copy a reactive proxy) and must log \`3 2\`: the copy gets the extra tag while the live profile keeps its two. Fill the blank.\n\n${F(cloneFill)}`,
        answerKey: { blanks: [['$state.snapshot']] },
        difficulty: 3,
        hints: ['You need an ordinary, non-proxy copy of the state; the rune family has a member for exactly that.'],
        verify: { actions: [{ click: 'button' }], logs: '3 2' },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: `Clicking Publish should change the paragraph to \`Status: published\`, but it keeps saying \`Status: draft\`. The \`publish\` handler must stay a one-line in-place mutation. Click the line responsible.\n\n${F(rawPost)}`,
        answerKey: { lines: [2] },
        difficulty: 4,
        hints: ['The handler runs and the object really changes; ask whether the object it changes is observed property by property.'],
        verify: {
          actions: [{ click: 'button' }],
          fix: { line: 2, text: "  let post = $state({ title: 'Release notes', status: 'draft' });" },
          intended: { texts: ['Release notes Publish Status: draft', 'Release notes Publish Status: published'] },
        },
      },
      {
        key: 'e',
        type: 'mcq',
        prompt: `The user clicks B once, and then clicks A once. What does the paragraph show afterwards?\n\n${F(scoreApp)}`,
        choices: [
          '`A: 1 B: 1`, because `$state` makes both objects reactive',
          '`A: 0 B: 0`, because a click handler cannot change a property of state',
          '`A: 0 B: 1`, because only the plain object is a proxy; the class instance is stored as it is',
          'An error, because a class instance cannot be given to `$state`',
        ],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: ['Ask which of the two values `$state` wraps in a proxy that reports changes, and which it leaves alone.'],
        verify: {
          checks: [{ files: { 'App.svelte': scoreApp }, actions: [{ click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(1)' }], texts: ['A B A: 0 B: 0', 'A B A: 0 B: 1', 'A B A: 0 B: 1'] }],
        },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: `The user clicks Mark, then Replace, then Mark. What does the paragraph show? Answer as the two words separated by a space.\n\n${F(heldTask)}`,
        answerKey: { accept: ['false true'], match: 'text' },
        difficulty: 4,
        hints: ['`second` holds one particular object. Ask which object it is after Replace puts a new one into the list.'],
        verify: {
          checks: [{ files: { 'App.svelte': heldTask }, actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(1)' }], texts: ['Mark Replace false false', 'Mark Replace true true', 'Mark Replace false true', 'Mark Replace false true'] }],
        },
      },
      {
        key: 'g',
        type: 'spot_error',
        prompt: `Clicking Add should show \`1\`, but the number stays at 0. The button and the \`const tally\` line must stay as they are; exactly one line inside the class needs to change. Click the line responsible.\n\n${F(tallyClass('add() { this.count++; }'))}`,
        answerKey: { lines: [4] },
        difficulty: 4,
        hints: ['Look at what `this` is when the browser calls the method straight from the button.'],
        verify: {
          fix: { line: 4, text: '    add = () => { this.count++; };' },
          actions: [{ click: 'button' }],
          intended: { texts: ['Add 0', 'Add 1'] },
        },
      },
      {
        key: 'h',
        type: 'short_answer',
        prompt: `\`$effect(() => ...)\` runs its function after the page updates and again whenever a \`$state\` it read changes; the Effects lesson in this chapter explains it. The page has just loaded. Create is clicked, then Add is clicked. What is the last line the console shows?\n\n${F(tagsApp)}`,
        answerKey: { accept: ['tags 1'], match: 'text' },
        difficulty: 5,
        hints: ['The effect read \`user.tags\` even while the key was missing, and an array assigned into state later is a proxy too.'],
        verify: {
          checks: [{ files: { 'App.svelte': tagsApp }, actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], logs: 'tags undefined\ntags 0\ntags 1' }],
        },
      },
    ],
  },
  // =====================================================================
  {
    concept: 'svelte-derived',
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: `The button is clicked twice. What number does the paragraph show then?\n\n${F(cart)}`,
        answerKey: { accept: ['32'], match: 'number' },
        difficulty: 1,
        hints: ["Each click changes one line's quantity; work out the new quantity of tea, then the total of both lines."],
        verify: { checks: [{ files: { 'App.svelte': cart }, actions: [{ click: 'button' }, { click: 'button' }], texts: ['More tea Total: 16', 'More tea Total: 24', 'More tea Total: 32'] }] },
      },
      {
        key: 'b',
        type: 'spot_error',
        prompt:
          'Clicking + once should show `Total: 10`, but the total never changes from 5. Click the line responsible.\n\n```svelte\n<script>\n  let price = $state(5);\n  let qty = $state(1);\n  let total = price * qty;\n</script>\n\n<button onclick={() => qty++}>+</button>\n<p>Total: {total}</p>\n```',
        answerKey: { lines: [4] },
        difficulty: 2,
        hints: ['Which of the three declarations is evaluated only once, when the component is created?'],
        verify: {
          fix: { line: 4, text: '  let total = $derived(price * qty);' },
          actions: [{ click: 'button' }],
          intended: { texts: ['+ Total: 5', '+ Total: 10'] },
        },
      },
      {
        key: 'c',
        type: 'mcq',
        prompt: `The user clicks Raise, then clicks Gross. What does the paragraph show afterwards?\n\n${F(pricing)}`,
        choices: ['`200`', '`125`', '`150`', '`250`'],
        answerKey: { correct: 3 },
        difficulty: 3,
        hints: [],
        verify: {
          checks: [{ files: { 'App.svelte': pricing }, actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], texts: ['Raise Gross 100', 'Raise Gross 200', 'Raise Gross 250'] }],
        },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: 'A component declares `let w = $state(2);` and `let h = $state(3);`, and a button runs `w++`. Which of these ways of defining and showing `area` make the displayed number follow `w * h` after the click (6, then 9)?',
        choices: [
          '`let area = $derived(w * h);` shown as `{area}`',
          '`let area = w * h;` shown as `{area}`',
          '`const area = () => w * h;` shown as `{area()}`',
          '`let area = $state(w * h);` shown as `{area}`',
          '`const area = $derived(w * h);` shown as `{area}`',
        ],
        answerKey: { correct: [0, 2, 4] },
        difficulty: 4,
        hints: [],
        verify: {
          checks: [
            { files: { 'App.svelte': area('let area = $derived(w * h);', '{area}') }, actions: [{ click: 'button' }], texts: ['Wider 6', 'Wider 9'] },
            { files: { 'App.svelte': area('let area = w * h;', '{area}') }, actions: [{ click: 'button' }], texts: ['Wider 6', 'Wider 6'] },
            { files: { 'App.svelte': area('const area = () => w * h;', '{area()}') }, actions: [{ click: 'button' }], texts: ['Wider 6', 'Wider 9'] },
            { files: { 'App.svelte': area('let area = $state(w * h);', '{area}') }, actions: [{ click: 'button' }], texts: ['Wider 6', 'Wider 6'] },
            { files: { 'App.svelte': area('const area = $derived(w * h);', '{area}') }, actions: [{ click: 'button' }], texts: ['Wider 6', 'Wider 9'] },
          ],
        },
      },
      {
        key: 'e',
        type: 'short_answer',
        prompt: `The user clicks More, then Free, then More. What number does the paragraph show then?\n\n${F(costApp)}`,
        answerKey: { accept: ['25'], match: 'number' },
        difficulty: 4,
        hints: ['Assigning to `cost` replaces its value only until `n` changes; work out each click in turn.'],
        verify: {
          checks: [{ files: { 'App.svelte': costApp }, actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(1)' }], texts: ['More Free 15', 'More Free 20', 'More Free 0', 'More Free 25'] }],
        },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: `The user clicks Hide done once. What do the two lines show afterwards?\n\n${F(todoView)}`,
        choices: ['`List: 3`, `Count: 3`', '`List: 5`, `Count: 5`', '`List: 3`, `Count: 5`', '`List: 2`, `Count: 5`'],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: ['One line reads the derived view, the other reads the state it is made from; ask which one the click changes.'],
        verify: {
          checks: [{ files: { 'App.svelte': todoView }, actions: [{ click: 'button' }], texts: ['Hide done List: 5 Count: 5', 'Hide done List: 3 Count: 5'] }],
        },
      },
      {
        key: 'g',
        type: 'spot_error',
        prompt: `The shop takes \`discount\` percent off the full price, so with these numbers the paragraph should read \`Total: 108\`. It reads \`Total: 119.9\`. Click the line responsible.\n\n${F(discountApp)}`,
        answerKey: { lines: [5] },
        difficulty: 4,
        hints: ['The line is reactive and runs; check what the formula does with `discount`, not how it is declared.'],
        verify: {
          fix: { line: 5, text: '  let total = $derived(price * qty * (1 - discount / 100));' },
          intended: { text: 'Total: 108' },
        },
      },
      {
        key: 'h',
        type: 'short_answer',
        prompt: `The page loads (which logs \`verdict\` once) and the user clicks +2 three times. How many \`verdict\` lines have been logged in all, counting the first?\n\n${F(verdictApp)}`,
        answerKey: { accept: ['2'], match: 'number' },
        difficulty: 4,
        hints: ['`verdict` depends on `passed`, not on `score`; ask after which clicks the value of `passed` actually changes.'],
        verify: {
          checks: [{ files: { 'App.svelte': verdictApp }, actions: [{ click: 'button' }, { click: 'button' }, { click: 'button' }], texts: ['+2 fail', '+2 fail', '+2 pass', '+2 pass'], logs: 'verdict\nverdict' }],
        },
      },
    ],
  },
  // =====================================================================
  {
    concept: 'svelte-derived-by',
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: `The user clicks Lower limit, then clicks Add reading. What does the paragraph show afterwards? Answer exactly as displayed.\n\n${F(alerts)}`,
        answerKey: { accept: ['12+30+18+11'], match: 'text' },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [{ files: { 'App.svelte': alerts }, actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], texts: ['Lower limit Add reading 30+18', 'Lower limit Add reading 12+30+18', 'Lower limit Add reading 12+30+18+11'] }],
        },
      },
      {
        key: 'b',
        type: 'spot_error',
        prompt: `The paragraph should show \`Best: 91\`, but it prints a chunk of source code instead of a number. Click the line responsible.\n\n${F(bestScore)}`,
        answerKey: { lines: [3] },
        difficulty: 2,
        hints: ['Compare what `$derived(...)` does with its argument against what a multi-statement block needs.'],
        verify: {
          fix: { line: 3, text: '  let best = $derived.by(() => {' },
          intended: { texts: ['Best: 91'] },
        },
      },
      {
        key: 'c',
        type: 'mcq',
        prompt: `What happens when this component renders?\n\n${F(mutateDerived)}`,
        choices: [
          'It throws, because state may not be changed while a derived value is computed',
          'It shows `4 after 1 calls`',
          'It shows `4 after 0 calls`, because the write is ignored',
          'It shows `4 after 1 calls` and recomputes in a loop',
        ],
        answerKey: { correct: 0 },
        difficulty: 3,
        hints: [],
        verify: {
          checks: [{ files: { 'App.svelte': mutateDerived }, error: 'state_unsafe_mutation' }],
        },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: `The page is freshly loaded each time, so \`member\` starts as false and the derivation logs \`price\` once on render. Which single clicks make \`price\` get logged a second time?\n\n${F(priceDerived)}`,
        choices: ['Raise base', 'Lower rate', 'Join', 'Reset base'],
        answerKey: { correct: [0, 2] },
        difficulty: 4,
        hints: ['A derivation only depends on the values it actually read during its latest run; and assigning a value equal to the current one is not a change.'],
        verify: {
          checks: [
            { files: { 'App.svelte': priceDerived }, actions: [{ click: 'button:nth-of-type(1)' }], logs: 'price\nprice' },
            { files: { 'App.svelte': priceDerived }, actions: [{ click: 'button:nth-of-type(2)' }], logs: 'price' },
            { files: { 'App.svelte': priceDerived }, actions: [{ click: 'button:nth-of-type(3)' }], logs: 'price\nprice' },
            { files: { 'App.svelte': priceDerived }, actions: [{ click: 'button:nth-of-type(4)' }], logs: 'price' },
          ],
        },
      },
      {
        key: 'e',
        type: 'short_answer',
        prompt: `The user clicks Blue. What does the paragraph show afterwards? Answer exactly as displayed.\n\n${F(board)}`,
        answerKey: { accept: ['Cy,Bo'], match: 'text' },
        difficulty: 4,
        hints: ['Read the chain left to right: which people keep passing each step, and in which order does `toSorted` put them?'],
        verify: {
          checks: [{ files: { 'App.svelte': board }, actions: [{ click: 'button' }], texts: ['Blue Ana', 'Blue Cy,Bo'] }],
        },
      },
      {
        key: 'f',
        type: 'spot_error',
        prompt: `The paragraph should show \`10 20 30\`, but the component fails with a \`state_unsafe_mutation\` error. The list must still be sorted from smallest to largest. Click the line responsible.\n\n${F(rankSort)}`,
        answerKey: { lines: [3] },
        difficulty: 4,
        hints: ['One array method changes the array it is called on; another returns a sorted copy.'],
        verify: {
          fix: { line: 3, text: '  let ranked = $derived(scores.toSorted((a, b) => a - b));' },
          intended: { text: '10 20 30' },
        },
      },
      {
        key: 'g',
        type: 'short_answer',
        prompt: `\`$effect(() => ...)\` runs its function after the page updates and again whenever a \`$state\` it read changes; the Effects lesson in this chapter explains it. The page has just loaded; the four console lines it logged do not count. The user clicks Add three times. How many console lines do the three clicks add in total?\n\n${F(gateChain)}`,
        answerKey: { accept: ['8'], match: 'number' },
        difficulty: 4,
        hints: ['Follow each click down the chain: a derived value that comes out equal to its old value stops the update there, so the lines after it are not logged.'],
        verify: {
          checks: [
            {
              files: { 'App.svelte': gateChain },
              actions: [{ click: 'button' }, { click: 'button' }, { click: 'button' }],
              logs: 'double\nbig\nlabel\nshows small\ndouble\nbig\ndouble\nbig\nlabel\nshows BIG\ndouble\nbig',
            },
            // the lines after the four logged at load (counted from the run above)
            { js: "const lines = 'double\\nbig\\nlabel\\nshows small\\ndouble\\nbig\\ndouble\\nbig\\nlabel\\nshows BIG\\ndouble\\nbig'.split('\\n');\nconsole.log(lines.length - 4);", output: '8' },
          ],
        },
      },
      {
        key: 'h',
        type: 'multi_select',
        prompt: `\`$effect(() => ...)\` runs its function after the page updates and again whenever a \`$state\` it read changes; the Effects lesson in this chapter explains it. The page is freshly loaded each time and logs \`cart 2\` and \`size 2\` once. Which single clicks make the console log one more line?\n\n${F(writeGate)}`,
        choices: ['A: \`cart.items = 2\`', 'B: \`size = Number(\'2\')\`', 'C: \`cart = { items: 2 }\`', 'D: \`cart.items += 1\`', 'E: \`size = \'2\'\`'],
        answerKey: { correct: [2, 3, 4] },
        difficulty: 5,
        hints: ['A write counts as a change only when the new value is not \`===\` the old one; ask which clicks write the very same value.'],
        verify: {
          checks: [1, 2, 3, 4, 5].map((i) => ({ files: { 'App.svelte': writeGate }, actions: [{ click: `button:nth-of-type(${i})` }], logs: ['cart 2\nsize 2', 'cart 2\nsize 2', 'cart 2\nsize 2\ncart 2', 'cart 2\nsize 2\ncart 3', 'cart 2\nsize 2\nsize 2'][i - 1] })),
        },
      },
    ],
  },
  // =====================================================================
  {
    concept: 'svelte-effects',
    lesson: {
      snippet: `<script>
  let query = $state("ink");

  $effect(() => {
    console.log("query is now", query);
  });
</script>

<input bind:value={query} />
<p>Searching for {query}</p>`,
      verify: { actions: [{ input: 'input', value: 'inkling' }], logs: 'query is now ink\nquery is now inkling' },
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: `The user clicks Count, then Theme, then Count, then Theme, then Theme. How many \`saved\` lines have been logged in total, counting the one from the first render?\n\n${F(saveEffect)}`,
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 1,
        hints: [],
        verify: {
          checks: [
            {
              files: { 'App.svelte': saveEffect },
              actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(2)' }],
              logs: 'saved 0\nsaved 1\nsaved 2',
            },
                      {
              module: `import { flushSync } from 'svelte';
let count = $state(0);
let theme = $state('light');
let saves = 0;
$effect.root(() => {
  $effect(() => { count; saves++; });
});
flushSync();
count++; flushSync();
theme = 'dark'; flushSync();
count++; flushSync();
theme = 'light'; flushSync();
theme = 'dark'; flushSync();
console.log(saves);`,
              output: '3',
            },
],
        },
      },
      {
        key: 'b',
        type: 'spot_error',
        prompt: `Every edit to the input should log \`search\` followed by the new text, but after typing, the log never gets past the first line \`search ink\`. Click the line that holds the read of \`query\` the effect cannot see.\n\n${F(searchEffect)}`,
        answerKey: { lines: [5] },
        difficulty: 3,
        hints: ['Which reads of `query` happen while the effect function is running, and which happen later, from a timer callback?'],
        verify: {
          actions: [{ wait: 20 }, { input: 'input', value: 'inkling' }, { wait: 20 }],
          fix: { line: 5, text: "    const current = query;\n    setTimeout(() => console.log('search', current), 0);" },
          intended: { logs: 'search ink\nsearch inkling' },
        },
      },
      {
        key: 'c',
        type: 'mcq',
        prompt: `This component is rendered to an HTML string on a server before it is sent to the browser. In that HTML string, what does the paragraph contain?\n\n${F(modeEffect)}`,
        choices: ['`Mode: live`', '`Mode:`', '`Mode: static`', 'Rendering fails, because an effect writes state'],
        answerKey: { correct: 2 },
        difficulty: 3,
        hints: [],
        verify: {
          checks: [
            { ssr: true, files: { 'App.svelte': modeEffect }, html: '<p>Mode: static</p>' },
            { files: { 'App.svelte': modeEffect }, text: 'Mode: live' },
          ],
        },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: `Each time, the page is freshly loaded and one button is clicked once. Which buttons make the effect log a second \`profile\` line?\n\n${F(profileEffect)}`,
        choices: ['Rename', 'Birthday', 'Reset', 'Same name'],
        answerKey: { correct: [0, 2] },
        difficulty: 4,
        hints: ['Ask which reactive values the effect read in its last run: only changes to those schedule a re-run.'],
        verify: {
          checks: [
            { files: { 'App.svelte': profileEffect }, actions: [{ click: 'button:nth-of-type(1)' }], logs: 'profile Ann\nprofile Bo' },
            { files: { 'App.svelte': profileEffect }, actions: [{ click: 'button:nth-of-type(2)' }], logs: 'profile Ann' },
            { files: { 'App.svelte': profileEffect }, actions: [{ click: 'button:nth-of-type(3)' }], logs: 'profile Ann\nprofile Ann' },
            { files: { 'App.svelte': profileEffect }, actions: [{ click: 'button:nth-of-type(4)' }], logs: 'profile Ann' },
          ],
        },
      },
      {
        key: 'e',
        type: 'multi_select',
        prompt: `A component declares the state below. Each choice is the full body of an \`$effect\` placed after these declarations. After the page loads, a button runs \`list.push(4)\` once. Which effects run a second time?\n\n${F(listDecls)}`,
        choices: ['list.length;', 'list[0];', 'list.at(-1);', 'setTimeout(() => list.length, 0);', 'JSON.stringify(list);', 'tag.name;'],
        answerKey: { correct: [0, 2, 4] },
        difficulty: 4,
        hints: ['A push changes the length and adds a new last item, but leaves the first item alone; ask which reads touch what changed.'],
        verify: {
          checks: [
            { files: { 'App.svelte': listHost('list.length;') }, actions: [{ click: 'button' }], logs: 'run\nrun' },
            { files: { 'App.svelte': listHost('list[0];') }, actions: [{ click: 'button' }], logs: 'run' },
            { files: { 'App.svelte': listHost('list.at(-1);') }, actions: [{ click: 'button' }], logs: 'run\nrun' },
            { files: { 'App.svelte': listHost('setTimeout(() => list.length, 0);') }, actions: [{ click: 'button' }, { wait: 20 }], logs: 'run' },
            { files: { 'App.svelte': listHost('JSON.stringify(list);') }, actions: [{ click: 'button' }], logs: 'run\nrun' },
            { files: { 'App.svelte': listHost('tag.name;') }, actions: [{ click: 'button' }], logs: 'run' },
          ],
        },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: `The page has loaded and has logged its first lines. Then the user clicks Raise once. What numbers does the first effect log after the click, in order? Answer as the numbers separated by spaces.\n\n${F(taxEffects)}`,
        answerKey: { accept: ['21 22', '21, 22'], match: 'text' },
        difficulty: 4,
        hints: ['The first effect runs when `price` changes, and runs again when the second effect has changed `tax`.'],
        verify: {
          checks: [
            { files: { 'App.svelte': taxEffects }, actions: [{ click: 'button' }], logs: 'total 10\ntotal 11\ntotal 21\ntotal 22' },
            {
              module: `import { flushSync } from 'svelte';
let price = $state(10);
let tax = $state(0);
const seen = [];
$effect.root(() => {
  $effect(() => { seen.push(price + tax); });
  $effect(() => { tax = price / 10; });
});
flushSync();
seen.length = 0;
price = 20;
flushSync();
console.log(seen.join(' '));`,
              output: '21 22',
            },
          ],
        },
      },
      {
        key: 'g',
        type: 'short_answer',
        prompt: `The user clicks Push, then Replace, then Push. What numbers has the effect logged in all, in order? Answer as the numbers separated by spaces.\n\n${F(rawList)}`,
        answerKey: { accept: ['2 4', '2, 4'], match: 'text' },
        difficulty: 4,
        hints: ['`$state.raw` is not watched inside: ask which clicks reassign the variable and which only change the array.'],
        verify: {
          checks: [
            { files: { 'App.svelte': rawList }, actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(1)' }], logs: 'length 2\nlength 4' },
            {
              module: `import { flushSync } from 'svelte';
let list = $state.raw([1, 2]);
const seen = [];
$effect.root(() => {
  $effect(() => { seen.push(list.length); });
});
flushSync();
list.push(3);
flushSync();
list = [...list, 4];
flushSync();
list.push(5);
flushSync();
console.log(seen.join(' '));`,
              output: '2 4',
            },
          ],
        },
      },
    ],
  },
  // =====================================================================
  {
    concept: 'svelte-effect-phases',
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `The page renders and logs \`join lobby\`. Then the user clicks Switch once. Which lines are logged after that click, in order?\n\n${F(roomEffect)}`,
        choices: [
          '`join billing`, then `leave lobby`',
          '`leave lobby`, then `join billing`',
          '`leave billing`, then `join billing`',
          '`join billing` only; `leave` is logged only when the component is destroyed',
        ],
        answerKey: { correct: 1 },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [{ files: { 'App.svelte': roomEffect }, actions: [{ click: 'button' }], logs: 'join lobby\nleave lobby\njoin billing\nleave billing' }],
        },
      },
      {
        key: 'b',
        type: 'spot_error',
        prompt: `The user types \`Hi\` into the input and stops. After a short pause the log should read \`saved Hi\`, but nothing is ever logged. Click the line responsible.\n\n${F(autosave)}`,
        answerKey: { lines: [7] },
        difficulty: 3,
        hints: ['Look at what value the effect function ends up returning on this line, and when the timer is cleared.'],
        verify: {
          actions: [{ input: 'input', value: 'Hi' }, { wait: 100 }],
          fix: { line: 7, text: '    return () => clearTimeout(timer);' },
          intended: { logs: 'saved Hi' },
        },
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: `The effect must log again when \`page\` changes, but changing \`pageSize\` alone must not log anything. Fill the blank. (Clicking Bigger and then Next must log \`load 1 20\` and then \`load 2 50\`.)\n\n${F(pagerFill)}`,
        answerKey: { blanks: [['untrack']] },
        difficulty: 3,
        hints: ['The read of `pageSize` has to happen inside a callback that Svelte does not track.'],
        verify: { actions: [{ click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(1)' }], logs: 'load 1 20\nload 2 50' },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: `The user clicks Add once. Exactly one line logged by \`$effect.pre\` follows the click. What is that line? Answer as the three space-separated tokens it prints (a word and two values).\n\n${F(prePost)}`,
        answerKey: { accept: ['pre 1 0'], match: 'text' },
        difficulty: 4,
        hints: ['Decide whether the paragraph\'s text has already been updated to the new count at the moment the pre-effect runs.'],
        verify: {
          checks: [
            {
              files: { 'App.svelte': prePost },
              actions: [{ click: 'button' }],
              logs: 'pre 0 undefined\npost 0 0\npre 1 0\npost 1 1',
            },
          ],
        },
      },
      {
        key: 'e',
        type: 'fill_blank',
        prompt: `The page loads, waits a moment, and the user clicks Slower. The old timer must stop when the effect re-runs, so the log reads just \`beat 50\` (the one tick before the click). Fill the blank with the line that does it.\n\n${F(beatFill)}`,
        answerKey: { blanks: [['return () => clearInterval(id);', 'return () => clearInterval(id)', 'return () => { clearInterval(id); };']] },
        difficulty: 4,
        hints: ['The effect has to return a function that stops this run\'s timer; `id` is the value `setInterval` gave back.'],
        verify: { actions: [{ wait: 70 }, { click: 'button' }, { wait: 110 }], logs: 'beat 50' },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: `The page has just loaded; the one line it logged does not count. Go is clicked once. How many console lines does the click add in total?\n\n${F(batchTick)}`,
        answerKey: { accept: ['2'], match: 'number' },
        difficulty: 4,
        hints: ['Svelte runs one update for the writes made before the \`await\`; the write after the \`await\` starts a new batch.'],
        verify: {
          checks: [
            { files: { 'App.svelte': batchTick }, actions: [{ click: 'button' }], logs: 'effect 0\neffect 2\neffect 3' },
            { js: "const lines = 'effect 0\\neffect 2\\neffect 3'.split('\\n');\nconsole.log(lines.length - 1);", output: '2' },
          ],
        },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: `Go is clicked once, and the timer fires afterwards. (\`queueMicrotask(fn)\` runs \`fn\` as a promise callback, right after the current code finishes.) Which lines are logged, in order?\n\n${F(microOrder)}`,
        choices: [
          '\`direct 0\`, \`queued 0\`, \`timer 1\`',
          '\`direct 1\`, \`queued 1\`, \`timer 1\`',
          '\`direct 0\`, \`timer 1\`, \`queued 1\`',
          '\`direct 0\`, \`queued 1\`, \`timer 1\`',
        ],
        answerKey: { correct: 3 },
        difficulty: 5,
        hints: ['Svelte queues its page update as a promise callback at the first write, before the \`queueMicrotask\` call is made.'],
        verify: {
          checks: [{ files: { 'App.svelte': microOrder }, actions: [{ click: 'button' }, { wait: 40 }], logs: 'direct 0\nqueued 1\ntimer 1' }],
        },
      },
      {
        key: 'h',
        type: 'short_answer',
        prompt: `\`Child.svelte\` is not shown. It reads its prop \`n\` in \`$effect(() => console.log('child', n))\`. The page has just loaded and Go is clicked once. Which two lines does the click log, in order? Type them as \`word number, word number\`.\n\n${F(childOrderApp)}`,
        answerKey: { accept: ['child 1, parent 1', 'child 1 parent 1', 'child 1,parent 1'], match: 'text' },
        difficulty: 5,
        hints: ['When one update reaches effects in a component and in its child, the child\'s effect runs first.'],
        verify: {
          checks: [{ files: { 'App.svelte': childOrderApp, 'Child.svelte': childOrderChild }, actions: [{ click: 'button' }], logs: 'child 0\nparent 0\nchild 1\nparent 1' }],
        },
      },
    ],
  },
];
