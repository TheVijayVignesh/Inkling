const F = (code) => '```svelte\n' + code + '\n```';

// ---------- svelte-components ----------
const cartHeader = `<script>
  let items = ['pen', 'ink', 'pad'];
  const label = 'Cart';
</script>

<h2>{label}: {items.length} item{items.length === 1 ? '' : 's'}</h2>
<p>{items[1].toUpperCase()}</p>`;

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

const priceVariant = (markup) => `<script>
  const price = 20;
  const qty = 3;
</script>

${markup}`;

// ---------- svelte-props ----------
const priceTag = `<script>
  let { amount, currency = 'USD', tax = 0 } = $props();
</script>

<p>{amount + tax} {currency}</p>`;

const greeting = `<script>
  let { name = 'guest' } = $props();
</script>

<p>[{name}]</p>`;

const buttonForward = `<script>
  let { label, ...rest } = $props();
</script>

<button>{label}</button>`;

const chip = `<script>
  let { label, size = 'm', ...rest } = $props();
</script>

<button class={size} {...rest}>{label}</button>`;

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

// ---------- svelte-state ----------
const steps = `<script>
  let steps = $state([]);
</script>

<button onclick={() => steps.push(steps.length + 1)}>Add step</button>
<p>{steps.length}: {steps.join(',')}</p>`;

const seatsBug = `<script>
  let { capacity = 10 } = $props();
  let booked = 0;
</script>

<button onclick={() => booked++}>Book</button>
<p>{capacity - booked} seats left</p>`;

const destructured = `<script>
  let cart = $state({ qty: 1 });
  let { qty } = cart;
</script>

<button onclick={() => cart.qty++}>Add</button>
<p>{qty} / {cart.qty}</p>`;

const formFill = `<script>
  let form = ___({ name: '', agreed: false });
</script>

<input bind:value={form.name} />
<label><input type="checkbox" bind:checked={form.agreed} /> I agree</label>
<p>{form.agreed ? 'Ready: ' + form.name : 'Pending'}</p>`;

// ---------- svelte-state-proxies ----------
const snapLog = `<script>
  let cart = $state({ lines: [{ qty: 1 }] });
  const saved = $state.snapshot(cart);
  cart.lines[0].qty = 5;
</script>

<p>{saved.lines[0].qty} {cart.lines[0].qty}</p>`;

const todos = `<script>
  const draft = { title: 'Pay rent', done: false };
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
  let tax = $derived(net * 0.2);
  let gross = $derived(net + tax);
  let shown = $derived(mode === 'net' ? net : gross);
</script>

<button onclick={() => (net = 150)}>Raise</button>
<button onclick={() => (mode = 'gross')}>Gross</button>
<p>{shown}</p>`;

const area = (decl, use) => `<script>
  let w = $state(2);
  let h = $state(3);
  ${decl}
</script>

<button onclick={() => w++}>Wider</button>
<p>${use}</p>`;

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

// ---------- svelte-effect-phases ----------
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
        prompt: `What text does this component display?\n\n${F(cartHeader)}`,
        choices: ['`Cart: 3 items ink`', '`Cart: 3 items INK`', '`Cart: 3 item INK`', '`Cart: 3 items PAD`'],
        answerKey: { correct: 1 },
        difficulty: 1,
        hints: [],
        verify: {
          checks: [
            { files: { 'App.svelte': cartHeader }, text: 'Cart: 3 items INK' },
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
        prompt: `\`Counter.svelte\` is shown below. A page renders \`<Counter />\` twice, side by side. The user clicks the first button twice and the second button once. What do the two buttons show, left to right? Answer as two numbers separated by a space.\n\n${F(counter)}`,
        answerKey: { accept: ['2 1'], match: 'text' },
        difficulty: 2,
        hints: ['Each rendered copy of the component runs its own script, so each gets its own `clicks`.'],
        verify: {
          checks: [
            {
              files: { 'Counter.svelte': counter, 'App.svelte': `<script>\n  import Counter from './Counter.svelte';\n</script>\n\n<Counter />\n<Counter />` },
              actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }],
              texts: ['0 0', '1 0', '2 0', '2 1'],
            },
          ],
        },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: 'The script declares `const price = 20;` and `const qty = 3;`. Which of these paragraphs display exactly `60`?',
        choices: [
          '`<p>{price * qty}</p>`',
          '`<p>{price}{qty}</p>`',
          '`<p>{`${price * qty}`}</p>`',
          '`<p>price * qty</p>`',
          '`<p>{String(price * qty)}</p>`',
        ],
        answerKey: { correct: [0, 2, 4] },
        difficulty: 3,
        hints: [],
        verify: {
          checks: [
            { files: { 'App.svelte': priceVariant('<p>{price * qty}</p>') }, text: '60' },
            { files: { 'App.svelte': priceVariant('<p>{price}{qty}</p>') }, text: '203' },
            { files: { 'App.svelte': priceVariant('<p>{`${price * qty}`}</p>') }, text: '60' },
            { files: { 'App.svelte': priceVariant('<p>price * qty</p>') }, text: 'price * qty' },
            { files: { 'App.svelte': priceVariant('<p>{String(price * qty)}</p>') }, text: '60' },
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
        prompt: `\`Greeting.svelte\` is shown below. A page renders \`<Greeting name={undefined} />\`, then \`<Greeting name={null} />\`, then \`<Greeting name="" />\`. What does the page display?\n\n${F(greeting)}`,
        choices: ['`[guest] [guest] [guest]`', '`[] [] []`', '`[guest] [null] []`', '`[guest] [] []`'],
        answerKey: { correct: 3 },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            {
              files: {
                'Greeting.svelte': greeting,
                'App.svelte': `<script>\n  import Greeting from './Greeting.svelte';\n</script>\n\n<Greeting name={undefined} />\n<Greeting name={null} />\n<Greeting name="" />`,
              },
              text: '[guest] [] []',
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
        prompt: `\`Chip.svelte\` is shown below. A page renders \`<Chip label="Hi" size="l" title="Greeting" data-id="7" />\`. Which statements about the rendered \`<button>\` are true?\n\n${F(chip)}`,
        choices: [
          'It has the attribute `title="Greeting"`.',
          'It has the attribute `size="l"`.',
          'Its class is `l`.',
          'It has the attribute `label="Hi"`.',
          'Its class is `m`, because the default wins.',
          'It has the attribute `data-id="7"`.',
        ],
        answerKey: { correct: [0, 2, 5] },
        difficulty: 4,
        hints: [],
        verify: {
          checks: [
            {
              files: {
                'Chip.svelte': chip,
                'App.svelte': `<script>\n  import Chip from './Chip.svelte';\n</script>\n\n<Chip label="Hi" size="l" title="Greeting" data-id="7" />`,
              },
              html: '<button class="l" title="Greeting" data-id="7">Hi</button>',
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
        prompt: `\`Stepper.svelte\` is shown below. A page declares \`let seats = $state(2);\`, renders \`<Stepper bind:count={seats} />\` and shows \`{seats}\` in a paragraph. The user clicks the button three times. What does the paragraph show?\n\n${F(stepper)}`,
        choices: [
          '`2`, because the child only changes its own copy',
          '`3`, because only the first click is passed up',
          '`5`, because each click updates the parent\'s `seats`',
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
                'App.svelte': `<script>\n  import Stepper from './Stepper.svelte';\n  let seats = $state(2);\n</script>\n\n<Stepper bind:count={seats} />\n<p>{seats}</p>`,
              },
              actions: [{ click: 'button' }, { click: 'button' }, { click: 'button' }],
              texts: ['+1 2', '+1 3', '+1 4', '+1 5'],
            },
            {
              files: {
                'Stepper.svelte': stepper,
                'App.svelte': `<script>\n  import Stepper from './Stepper.svelte';\n  let seats = $state(2);\n</script>\n\n<Stepper count={seats} />\n<p>{seats}</p>`,
              },
              actions: [{ click: 'button' }, { click: 'button' }, { click: 'button' }],
              text: '+1 2',
            },
          ],
        },
      },
      {
        key: 'b',
        type: 'short_answer',
        prompt: `\`TextField.svelte\` is shown below. A page declares \`let form = $state({ email: '' });\`, renders \`<TextField bind:value={form.email} />\` and shows \`{form.email.length}\` in a paragraph. The user types \`ana@mail.io\` into the input. What number does the paragraph show?\n\n${F(textField)}`,
        answerKey: { accept: ['11'], match: 'number' },
        difficulty: 2,
        hints: ['Count the characters of the typed address; the binding carries each edit up to `form.email`.'],
        verify: {
          checks: [
            {
              files: {
                'TextField.svelte': textField,
                'App.svelte': `<script>\n  import TextField from './TextField.svelte';\n  let form = $state({ email: '' });\n</script>\n\n<TextField bind:value={form.email} />\n<p>{form.email.length}</p>`,
              },
              actions: [{ input: 'input', value: 'ana@mail.io' }],
              texts: ['0', '11'],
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
        hints: ['The child hides its button, so it did change something: the question is whether that change travels back to `isOpen`.'],
        verify: {
          files: { 'Dialog.svelte': dialogChild },
          actions: [{ click: 'button' }],
          fix: { line: 6, text: '<Dialog bind:open={isOpen} />' },
          intended: { texts: ['Close Status: open', 'Status: closed'] },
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
        prompt: `The user clicks the button three times. What does the paragraph show afterwards? Answer exactly as displayed.\n\n${F(steps)}`,
        answerKey: { accept: ['3: 1,2,3', '3:1,2,3'], match: 'text' },
        difficulty: 1,
        hints: [],
        verify: {
          checks: [
            { files: { 'App.svelte': steps }, actions: [{ click: 'button' }, { click: 'button' }, { click: 'button' }], text: 'Add step 3: 1,2,3' },
          ],
        },
      },
      {
        key: 'b',
        type: 'spot_error',
        prompt: `Each click on Book should lower the seats left by one, but the paragraph always says \`10 seats left\`. Click the line responsible.\n\n${F(seatsBug)}`,
        answerKey: { lines: [3] },
        difficulty: 2,
        hints: ['The click handler does run and does change a number; ask which declaration lets the markup notice that change.'],
        verify: {
          actions: [{ click: 'button' }, { click: 'button' }],
          fix: { line: 3, text: '  let booked = $state(0);' },
          intended: { texts: ['Book 10 seats left', 'Book 9 seats left', 'Book 8 seats left'] },
        },
      },
      {
        key: 'c',
        type: 'mcq',
        prompt: `The user clicks Add once. What does the paragraph show afterwards?\n\n${F(destructured)}`,
        choices: ['`1 / 2`', '`2 / 2`', '`1 / 1`', '`2 / 1`'],
        answerKey: { correct: 0 },
        difficulty: 3,
        hints: [],
        verify: {
          checks: [{ files: { 'App.svelte': destructured }, actions: [{ click: 'button' }], texts: ['Add 1 / 1', 'Add 1 / 2'] }],
        },
      },
      {
        key: 'd',
        type: 'fill_blank',
        prompt: `Fill the blank so the status line reacts while the user types a name and ticks the box.\n\n${F(formFill)}`,
        answerKey: { blanks: [['$state']] },
        difficulty: 3,
        hints: ['Typing and ticking assign into the properties of `form`; what must `form` be for those writes to update the paragraph?'],
        verify: {
          actions: [{ input: 'input:not([type=checkbox])', value: 'Ana' }, { check: 'input[type=checkbox]', checked: true }],
          texts: ['I agree Pending', 'I agree Pending', 'I agree Ready: Ana'],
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
          '`Pay rent: true`, because `todos[0]` is the same object as `draft`',
          '`Pay rent: false`, because the write goes around the proxy and nothing is notified',
          'An error, because `$state` locks the original object it was given, so `draft` cannot be changed',
          '`Pay rent: true`, because the click re-runs the whole component',
        ],
        answerKey: { correct: 1 },
        difficulty: 3,
        hints: [],
        verify: {
          checks: [
            { files: { 'App.svelte': todos }, actions: [{ click: 'button:nth-of-type(1)' }], texts: ['Via draft Via list Pay rent: false', 'Via draft Via list Pay rent: false'] },
            { files: { 'App.svelte': todos }, actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], text: 'Via draft Via list Pay rent: true' },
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
        choices: ['`150`', '`120`', '`130`', '`180`'],
        answerKey: { correct: 3 },
        difficulty: 3,
        hints: [],
        verify: {
          checks: [{ files: { 'App.svelte': pricing }, actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], texts: ['Raise Gross 100', 'Raise Gross 150', 'Raise Gross 180'] }],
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
        prompt: `Every edit to the input should log \`search\` followed by the new text, but after typing, the log never gets past the first line \`search ink\`. Click the line responsible.\n\n${F(searchEffect)}`,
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
    ],
  },
];
