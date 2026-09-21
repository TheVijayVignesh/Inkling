// Svelte Chapter 1 · Components and state (scope B rework, 2026-10-14). Assumes JavaScript Chapters 0–3 and Svelte
// Chapter 0. Each lesson teaches everything its checks use; every guess and example is compiled and mounted in jsdom by
// build-stage1.mjs, and what the text says the page shows is checked. Facts follow svelte.dev (Svelte 5, runes).
const L = (...lines) => lines.join('\n');
const app = (code, extra = {}) => ({ 'App.svelte': code, ...extra });
const guess = (prompt, code, choices, correct, expect, reveal, extra) => ({ kind: 'guess', prompt, code, choices, correct, reveal, verify: { checks: [{ files: app(code, extra), ...expect }] } });
/** An explanation whose example is mounted (with `extra` files) and compared with `expect` (text, texts, html, logs). */
const explain = (title, text, code, expect, extra) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(expect ? { verify: { ...(extra ? { files: extra } : {}), ...expect } } : {}) });
const watch = (text, code) => ({ kind: 'watch', text, ...(code ? { code } : {}) });
const gotcha = { kind: 'gotcha' };
const gotchaText = (text) => ({ kind: 'gotcha', text });
const recap = (...points) => ({ kind: 'recap', points });
const clicks = (n, sel = 'button') => Array.from({ length: n }, () => ({ click: sel }));
const tut = (path, title) => ({ title: `Svelte tutorial: ${title}`, url: `https://svelte.dev/tutorial/svelte/${path}` });
const docs = (path, title) => ({ title: `Svelte docs: ${title}`, url: `https://svelte.dev/docs/svelte/${path}` });

// The build's jsdom runner has no HTMLMediaElement, which Svelte checks when it attaches a non-delegated listener such as
// `onclickcapture` (real browsers have it). This harness App defines it before the example under test is mounted.
const capHarness = (name) => L('<script>', `  import ${name} from './${name}.svelte';`, '  globalThis.HTMLMediaElement ??= class {};', '</script>', '', `<${name} />`);

const counter = L('<script>', '  let count = $state(0);', '</script>', '', '<button onclick={() => count++}>{count}</button>');

export const sources = {
  'svelte-components': [tut('nested-components', 'Nested components'), docs('basic-markup', 'Basic markup'), docs('svelte-files', '.svelte files')],
  'svelte-props': [tut('declaring-props', 'Declaring props'), tut('spread-props', 'Spread props'), docs('$props', '$props'), docs('typescript', 'TypeScript')],
  'svelte-bindable': [docs('$bindable', '$bindable'), tut('component-bindings', 'Component bindings'), docs('bind', 'bind:')],
  'svelte-state': [docs('$state', '$state'), tut('deep-state', 'Deep state'), tut('text-inputs', 'Text inputs (bind:value)')],
  'svelte-events': [tut('component-events', 'Component events'), docs('basic-markup', 'Basic markup: events'), docs('v5-migration-guide', 'Migration guide: event changes'), { title: 'MDN: Event bubbling and capture', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling' }],
};

export default {
  'svelte-components': [
    guess('The page renders `<Counter />` twice. The first button is clicked once. What do the two buttons show?', L('<script>', "  import Counter from './Counter.svelte';", '</script>', '', '<Counter />', '<Counter />'), ['1 and 1', '1 and 0', '0 and 0'], 1, { actions: [{ click: 'button:nth-of-type(1)' }], text: '1 0' }, 'Each instance of a component runs its own script, so each has its own `count`.', { 'Counter.svelte': counter }),
    explain(
      'Using one component in another',
      'A component uses another by importing it in its script (the path ends in `.svelte`) and writing it as a tag. The name you import it under becomes the tag, and it must start with a capital letter: `<Badge />` is the imported component, while a lower-case tag such as `<badge />` is read as an HTML element called badge, which browsers don\'t know and show as nothing; Svelte warns about it too. (A dotted name such as `<ui.Badge>` also counts as a component.) A component tag with no content can close itself with `/>`. In the example, the page shows the heading, the badge\'s NEW, then the paragraph.',
      L('<script>', "  import Badge from './Badge.svelte';", '</script>', '', '<h3>Wireless mouse</h3>', '<Badge />', '<p>In stock</p>'),
      { text: 'Wireless mouse NEW In stock' },
      { 'Badge.svelte': '<span>NEW</span>' },
    ),
    explain(
      'Each instance has its own state',
      'Writing `<Counter />` twice creates two instances: two separate copies of the component on the page. Each instance runs the component\'s script for itself, so each gets its own variables, including its own `$state`. Clicking one counter changes only that counter. In the example, the first button is clicked twice and the second once, so they show 2 and 1. To share a value between instances, the parent must own it and pass it down as a prop; a child reports back by calling a function the parent passed in (the Props and Events lessons).',
      L('<script>', "  import Counter from './Counter.svelte';", '</script>', '', '<Counter />', '<Counter />'),
      { actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], text: '2 1' },
      { 'Counter.svelte': counter },
    ),
    explain(
      'Instance script and module script',
      'The normal `<script>` runs once for each instance, when it is created; it does not run again when state changes. A `<script module>` block runs once, when the file is first loaded, and every instance shares what it declares. Use it for values that belong to the file, not to one instance. The instance script can read them, but the module script cannot read the instance\'s variables. In the example, two `<Tally />` stand side by side and each button is clicked once: the log reads `total 1, own 1`, then `total 2, own 1`. (The preview below mounts the file only once, so there both counts move together.)',
      L('<script module>', '  let total = 0; // one copy, shared', '</script>', '', '<script>', '  let own = $state(0);', '  function add() {', '    total++;', '    own++;', '    console.log(`total ${total}, own ${own}`);', '  }', '</script>', '', '<button onclick={add}>Add</button>'),
      { as: 'Tally.svelte', entry: 'App.svelte', actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], logs: 'total 1, own 1\ntotal 2, own 1' },
      { 'App.svelte': L('<script>', "  import Tally from './Tally.svelte';", '</script>', '', '<Tally />', '<Tally />') },
    ),
    explain(
      'What the compiler makes of a component',
      'Svelte is a compiler: each `.svelte` file becomes a JavaScript function, and mounting calls it once per instance. Clicking never calls it again. For the browser, `$state(0)` becomes a signal (a value that tracks what reads it), `$.state(0)`; a read becomes `$.get(count)` and `count++` becomes `$.update(count)`. The markup becomes a template cloned once, plus a small effect that rewrites just the one text node. `$.delegated` is one page-root listener for clicks. Nothing compares an old page with a new one. For the server the same file compiles to plain code: `count` is 0, nothing is tracked, the markup becomes a string. The comment shows part of the browser build; the `$.` names are internal.',
      L('<script>', '  let count = $state(0);', '</script>', '', '<button onclick={() => count++}>{count}</button>', '', '<!-- the browser build, in part:', '  let count = $.state(0);', '  $.template_effect(() => $.set_text(text, $.get(count)));', "  $.delegated('click', button, () => $.update(count));", '-->'),
      { actions: clicks(1), texts: ['0', '1'] },
    ),
    watch(
      'Press "Render the snippet", then click both buttons in the preview: they move together, because both read the one `likes` variable of this single component. Two instances of a component, as in the examples above, would each have their own.',
      L('<script>', '  let likes = $state(0);', '</script>', '', '<button onclick={() => likes++}>Likes: {likes}</button>', '<button onclick={() => likes++}>Likes: {likes}</button>'),
    ),
    gotchaText('A variable in `<script module>` is shared by every instance. If each instance should have its own copy, declare it in the normal `<script>`.'),
    recap(
      'Import a component and write it as a capitalised tag: `<Badge />`.',
      'A capitalised tag is a component; a lower-case tag with no dot is an HTML element.',
      'Every instance runs its own script and has its own state.',
      '`<script module>` runs once and is shared by all instances. The compiler turns each file into a function run once per instance.',
    ),
  ],
  'svelte-props': [
    guess('`Tag.svelte` declares `let { label = "none" } = $props();` and shows `<b>{label}</b>`. What does `<Tag label={null} />` show?', L('<script>', "  import Tag from './Tag.svelte';", '</script>', '', '<Tag label={null} />'), ['none', 'Nothing (empty)', 'null'], 1, { html: '<b></b>' }, 'A default replaces only a missing or `undefined` prop. `null` is a real value, and Svelte renders it as empty text.', { 'Tag.svelte': L('<script>', "  let { label = 'none' } = $props();", '</script>', '', '<b>{label}</b>') }),
    explain(
      'Passing data down with props',
      'Props are the inputs of a component. The parent passes them as attributes on the component\'s tag: `<Price amount={12} />` passes the number 12 as `amount` (quotes, as in `currency="EUR"`, pass text). The child receives them all through `$props()`, a rune that returns an object of the props, and usually destructures it straight away (JavaScript Chapter 3): `let { amount, currency } = $props();`. In the example, the two instances get different props and show 12 EUR and 7 USD.',
      L('<script>', "  import Price from './Price.svelte';", '</script>', '', '<Price amount={12} currency="EUR" />', '<Price amount={7} currency="USD" />'),
      { text: '12 EUR 7 USD' },
      { 'Price.svelte': L('<script>', '  let { amount, currency } = $props();', '</script>', '', '<p>{amount} {currency}</p>') },
    ),
    explain(
      'Defaults',
      'A default in the destructuring, `let { currency = \'USD\', tax = 0 } = $props();`, is used when the parent doesn\'t pass that prop. As in JavaScript, it applies only when the value is `undefined`: passing `name={undefined}` uses the default, but `null` and `""` are real values and are kept. `null` then shows as nothing. A default can be any expression, such as `tags = []` or `onsave = () => {}`. In the example, the three greetings show [guest], [] and [].',
      L('<script>', "  import Greeting from './Greeting.svelte';", '</script>', '', '<Greeting name={undefined} />', '<Greeting name={null} />', '<Greeting name="" />'),
      { text: '[guest] [] []' },
      { 'Greeting.svelte': L('<script>', "  let { name = 'guest' } = $props();", '</script>', '', '<p>[{name}]</p>') },
    ),
    explain(
      'Rest props and spreading',
      '`...rest` at the end of the destructuring collects every prop not named before it into an object. Writing `{...rest}` on an element spreads that object onto it: each property becomes an attribute, so `title="Save invoice"` passed to the component lands on the button as a tooltip. Named props are not in `rest`, so they become attributes only if you put them there yourself, as `class={size}` does here. Declaring `rest` without spreading it anywhere passes nothing on.',
      L('<script>', "  import Chip from './Chip.svelte';", '</script>', '', '<Chip label="Hi" size="l" title="Greeting" data-id="7" />'),
      { html: '<button class="l" title="Greeting" data-id="7">Hi</button>' },
      { 'Chip.svelte': L('<script>', "  let { label, size = 'm', ...rest } = $props();", '</script>', '', '<button class={size} {...rest}>{label}</button>') },
    ),
    explain(
      'Order and renaming',
      'On an element, later attributes win and nothing is merged: in `<button class={klass} title="default" {...rest}>`, a `title` passed by the caller replaces the default, while `{...rest}` written first would let the element\'s own attributes win. Destructuring can also rename: `class: klass` copies the prop called `class` into a variable called `klass`, needed because `class` is a reserved word in JavaScript and cannot name a variable. In the example, `Btn` is written that way with a default class `btn`, and `<Btn class="big" title="outer" />` renders class big and title outer.',
      L('<script>', "  import Btn from './Btn.svelte';", '</script>', '', '<Btn class="big" title="outer" />'),
      { html: '<button class="big" title="outer">Go</button>' },
      { 'Btn.svelte': L('<script>', "  let { class: klass = 'btn', ...rest } = $props();", '</script>', '', '<button class={klass} title="default" {...rest}>Go</button>') },
    ),
    explain(
      'Live props and who owns them',
      'A prop you destructure stays linked to the parent: when the parent\'s value changes, the variable changes too. A value you work out once in the script, such as `let d = n * 2`, does not: that line runs once and `d` keeps its first result (Svelte warns about it, and `$derived`, in Chapter 2, is the fix). A child may assign to a prop, but only its own copy changes until the parent next sets it. If the parent passed an object from its `$state`, changing a property inside the child changes the parent\'s object, because both share the same reactive object (Svelte warns); call a callback prop instead. In the example, `Doubler` shows `{n} {d}`; after Raise it shows 2 2.',
      L('<script>', "  import Doubler from './Doubler.svelte';", '  let n = $state(1);', '</script>', '', '<button onclick={() => n++}>Raise</button>', '<Doubler {n} />'),
      { actions: clicks(1), texts: ['Raise 1 2', 'Raise 2 2'] },
      { 'Doubler.svelte': L('<script>', '  let { n } = $props();', '  let d = n * 2;', '</script>', '', '<p>{n} {d}</p>') },
    ),
    explain(
      'Reading TypeScript props',
      'Many real components start with `<script lang="ts">`, which allows TypeScript: JavaScript plus type notes. A type note such as `: number` says what kind of value something holds. Your editor checks it, but Svelte removes it when compiling, so the browser never sees it. Props are usually described by an `interface Props`, a list of prop names and types, where `?` marks an optional prop, and attached after the pattern: `let { amount = 12 }: Props = $props();`. To read such a file, mentally delete the `interface` and every `: Type` after a name, then read the logic that is left. The example shows 12 USD.',
      L('<script lang="ts">', '  interface Props {', '    amount?: number;', '    currency?: string;', '  }', '', "  let { amount = 12, currency = 'USD' }: Props = $props();", '</script>', '', '<p>{amount} {currency}</p>'),
      { html: '<p>12 USD</p>' },
    ),
    watch('Press "Render the snippet". The preview mounts the lesson component on its own, with no props, so `title` falls back to Untitled and `rest` is empty.'),
    gotcha,
    recap(
      'The parent passes props as attributes; the child reads them with `let { a, b } = $props()`.',
      'Defaults apply only to missing or undefined props; `null` and `""` are kept.',
      '`...rest` collects the other props; `{...rest}` spreads them onto an element, and later attributes win.',
      'Destructured props stay live, a value computed once from them does not, and `: Type` notes are only for the editor.',
    ),
  ],
  'svelte-bindable': [
    guess('The child `Box.svelte` changes `on` when clicked. The parent writes `<Box on={lit} />` without `bind:`. After one click, what does the parent\'s paragraph show?', L('<script>', "  import Box from './Box.svelte';", '  let lit = $state(false);', '</script>', '', '<Box on={lit} />', '<p>{lit}</p>'), ['true', 'false', 'An error'], 1, { actions: [{ click: 'button' }], text: 'Flip false' }, 'Without `bind:`, the child changes only its own copy; the parent\'s `lit` stays false.', { 'Box.svelte': L('<script>', '  let { on = $bindable(false) } = $props();', '</script>', '', '<button onclick={() => (on = !on)}>Flip</button>') }),
    explain(
      'Data flows down',
      'Props normally flow one way: from parent to child. When the parent\'s value changes, the child\'s prop follows. When the child assigns to its prop, it changes only its own copy, and the parent never finds out. In the example the child\'s button flips its `on` and shows true, but the parent\'s `lit` stays false. That is the usual, safe default: a child can\'t change its parent\'s data by accident.',
      L('<script>', "  import Box from './Box.svelte';", '  let lit = $state(false);', '</script>', '', '<Box on={lit} />', '<p>parent: {lit}</p>'),
      { actions: [{ click: 'button' }], text: 'true parent: false' },
      { 'Box.svelte': L('<script>', '  let { on = false } = $props();', '</script>', '', '<button onclick={() => (on = !on)}>{on}</button>') },
    ),
    explain(
      'bind: makes it two-way',
      'When a child should be able to change the parent\'s value, both sides opt in. The child marks the prop with the `$bindable` rune, `let { count = $bindable(0) } = $props();` (the argument is its default). The parent writes `bind:count={seats}` instead of `count={seats}`. Now each change the child makes is written back into the parent\'s `seats`. In the example, seats starts at 2 and three clicks make it 5. A parent that passes the prop without `bind:` still gets one-way flow.',
      L('<script>', "  import Stepper from './Stepper.svelte';", '  let seats = $state(2);', '</script>', '', '<Stepper bind:count={seats} />', '<p>{seats}</p>'),
      { actions: clicks(3), text: '+1 5' },
      { 'Stepper.svelte': L('<script>', '  let { count = $bindable(0) } = $props();', '</script>', '', '<button onclick={() => count++}>+1</button>') },
    ),
    explain(
      'Binding inputs and state properties',
      'HTML inputs can be bound too: `bind:value={text}` keeps a text box and a variable in step, in both directions, and `bind:value` alone is short for `bind:value={value}`. A `$bindable` prop bound to an input passes typing all the way up to the parent. The parent can bind to a property of a state object, `bind:value={form.email}` (the State lesson covers `$state` objects), and the property is updated. In the example, typing ana@mail.io sets `form.email`, so the paragraph shows 11, its length.',
      L('<script>', "  import TextField from './TextField.svelte';", "  let form = $state({ email: '' });", '</script>', '', '<TextField bind:value={form.email} />', '<p>{form.email.length}</p>'),
      { actions: [{ input: 'input', value: 'ana@mail.io' }], text: '11' },
      { 'TextField.svelte': L('<script>', "  let { value = $bindable('') } = $props();", '</script>', '', '<input bind:value />') },
    ),
    explain(
      'Forwarding a binding, and a rule',
      'A component in the middle can pass a binding along. `Panel` declares `count = $bindable(0)` too and writes `<Stepper bind:count />`, so a click inside `Stepper` changes `seats` in the page, two levels up. If `Panel` wrote `<Stepper {count} />` instead, the chain would be cut. One rule: when the child gives a bindable prop a fallback, the parent must bind a value that is not `undefined`. `let seats = $state()` starts as `undefined`, so `bind:count={seats}` throws when the page loads; start it as `$state(1)`. In the example, two clicks make seats 3.',
      L('<script>', "  import Panel from './Panel.svelte';", '  let seats = $state(1);', '</script>', '', '<Panel bind:count={seats} />', '<p>{seats}</p>'),
      { actions: clicks(2), texts: ['+1 1', '+1 2', '+1 3'] },
      {
        'Panel.svelte': L('<script>', "  import Stepper from './Stepper.svelte';", '  let { count = $bindable(0) } = $props();', '</script>', '', '<Stepper bind:count />'),
        'Stepper.svelte': L('<script>', '  let { count = $bindable(0) } = $props();', '</script>', '', '<button onclick={() => count++}>+1</button>'),
      },
    ),
    watch('Press "Render the snippet" and type in the box in the preview: `value` changes as you type, and the paragraph follows.'),
    gotcha,
    recap(
      'Props flow down; a child assigning to a plain prop changes only its own copy.',
      '`$bindable` in the child plus `bind:prop={x}` in the parent makes it two-way.',
      '`bind:value` keeps an input and a variable (or a state property) in step.',
      'A middle component forwards with `bind:count`; the bound value must not be `undefined` when the child has a fallback.',
    ),
  ],
  'svelte-state': [
    guess('The button is clicked twice. What does it show?', L('<script>', '  let items = $state([]);', '</script>', '', '<button onclick={() => items.push("x")}>{items.length}</button>'), ['0', '2', 'An error'], 1, { actions: clicks(2), text: '2' }, '`$state` arrays are reactive, so `push` updates the page.'),
    explain(
      'Deep state',
      '`$state` works on objects and arrays too, and deeply: Svelte watches every property and item inside them. (It does this by wrapping the value in a proxy, an object that notices reads and writes.) You can change them in place, with `cart.qty++` or `steps.push(x)` (`unshift` adds at the front, also in place), or replace the whole value, `steps = steps.filter(...)`, which assigns a new array; both ways update every part of the markup that reads them. In the example, three Adds give 3: 1,2,3, then Drop 2 replaces the array with one that lacks 2, so the paragraph shows 2: 1,3.',
      L('<script>', '  let steps = $state([]);', '</script>', '', '<button onclick={() => steps.push(steps.length + 1)}>Add</button>', '<button onclick={() => (steps = steps.filter((s) => s !== 2))}>Drop 2</button>', "<p>{steps.length}: {steps.join(',')}</p>"),
      { actions: [...clicks(3, 'button:nth-of-type(1)'), { click: 'button:nth-of-type(2)' }], texts: ['Add Drop 2 0:', 'Add Drop 2 1: 1', 'Add Drop 2 2: 1,2', 'Add Drop 2 3: 1,2,3', 'Add Drop 2 2: 1,3'] },
    ),
    explain(
      'Plain let, again',
      'In runes mode only `$state` variables update the page. A plain `let` can still be changed, but the markup that reads it is never redrawn, so it keeps showing its starting value, and the compiler warns `non_reactive_update`. This is easy to miss when other values in the component are reactive. In the example, `booked` is a plain `let`: each click adds 1 to it, yet the paragraph stays at 10 seats left. Declaring it `let booked = $state(0)` fixes it. (A file is in runes mode once it uses any rune; a file with no rune at all follows the old rules, where this would redraw.)',
      L('<script>', '  let { capacity = 10 } = $props();', '  let booked = 0;', '</script>', '', '<button onclick={() => booked++}>Book</button>', '<p>{capacity - booked} seats left</p>'),
      { actions: clicks(2), text: 'Book 10 seats left' },
    ),
    explain(
      'Copies taken from state don\'t follow it',
      'Reading a number, string or boolean out of state copies its current value into a normal variable. `let { qty } = cart;` runs once, when the script runs, so `qty` holds 1 for good; it is not linked to `cart.qty` afterwards. (An object property is different: you get the same proxy, so changes inside it still show.) Likewise `$state({ ...entry })` builds a separate object, and edits to it never reach `entry`. Markup that reads `cart.qty` directly follows every change. In the example, one click makes `cart.qty` 2 while `qty` stays 1, so the paragraph shows 1 / 2.',
      L('<script>', '  let cart = $state({ qty: 1 });', '  let { qty } = cart;', '</script>', '', '<button onclick={() => cart.qty++}>Add</button>', '<p>{qty} / {cart.qty}</p>'),
      { actions: clicks(1), text: 'Add 1 / 2' },
    ),
    explain(
      'Form inputs bound to state',
      '`bind:value={form.name}` connects a text box to a property: typing writes into `form.name`, and changing `form.name` in code changes the box. A checkbox binds its ticked state with `bind:checked`. For the page to react, `form` itself must be state, `let form = $state({ ... })`; with a plain object in runes mode, the bound values change but nothing redraws. (Without any rune in the file, the old rules apply and it would redraw, so keep `$state` here.) In the example, typing Ana and ticking the box turns Pending into Ready: Ana.',
      L('<script>', "  let form = $state({ name: '', agreed: false });", '</script>', '', '<input bind:value={form.name} />', '<input type="checkbox" bind:checked={form.agreed} />', "<p>{form.agreed ? 'Ready: ' + form.name : 'Pending'}</p>"),
      { actions: [{ input: 'input[type=text], input:not([type])', value: 'Ana' }, { check: 'input[type=checkbox]', checked: true }], texts: ['Pending', 'Pending', 'Ready: Ana'] },
    ),
    watch('Press "Render the snippet" and click the button in the preview: `count` goes up by one each time, and the label follows.'),
    gotchaText('A plain `let` that a handler changes earns the compiler warning `non_reactive_update`: the handler runs, the page does not. Declare the variable with `$state`.'),
    recap(
      '`$state` is deep: change properties in place or replace the whole value, and the page updates.',
      'A plain `let` never updates the page in runes mode.',
      'A value copied out of state (`let { qty } = cart`) doesn\'t follow later changes.',
      '`bind:value` / `bind:checked` connect inputs to state properties.',
    ),
  ],
  'svelte-events': [
    guess('The child calls its `onpick` prop with "tea" when clicked. What does the parent show after one click?', L('<script>', "  import Pick from './Pick.svelte';", '  let choice = $state("none");', '</script>', '', '<Pick onpick={(v) => (choice = v)} />', '<p>{choice}</p>'), ['none', 'tea', 'onpick'], 1, { actions: [{ click: 'button' }], text: 'Pick tea' }, 'A callback prop is a plain function: the child calls it, and the parent\'s function sets `choice`.', { 'Pick.svelte': L('<script>', '  let { onpick } = $props();', '</script>', '', '<button onclick={() => onpick("tea")}>Pick</button>') }),
    explain(
      'Handlers read state when they run',
      'An event handler runs when the event happens, and reads every variable at that moment, not when the page was drawn. So a handler that adds `step` uses whatever `step` holds at the time of the click. In the example: Add makes 2, Bigger steps sets `step` to 5, and the next two Adds make 7 and then 12. A handler can use the event object only if it declares it as a parameter, `(e) => ...`; a name like `e` that was never declared throws an error and the handler does nothing.',
      L('<script>', '  let count = $state(0);', '  let step = $state(2);', '</script>', '', '<button onclick={() => (count += step)}>Add</button>', '<button onclick={() => (step = 5)}>Bigger steps</button>', '<p>{count}</p>'),
      { actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(1)' }], texts: ['Add Bigger steps 0', 'Add Bigger steps 2', 'Add Bigger steps 2', 'Add Bigger steps 7', 'Add Bigger steps 12'] },
    ),
    explain(
      'Callback props: children talk to parents',
      'A child tells its parent that something happened by calling a function the parent passed in as a prop. By convention these props are named like events: `onchange`, `onremove`, `onselect`. The parent decides what happens: here it doubles the number it receives. The child passes `value + 1`, and the new `qty` flows back down as `value`, so two clicks go 1 → 4 → 10. If the parent might not pass the callback, call it as `onselect?.(x)`, which skips the call when the prop is undefined.',
      L('<script>', "  import Stepper from './Stepper.svelte';", '  let qty = $state(1);', '</script>', '', '<Stepper value={qty} onchange={(next) => (qty = next * 2)} />', '<p>Quantity: {qty}</p>'),
      { actions: clicks(2), texts: ['+ 1 Quantity: 1', '+ 4 Quantity: 4', '+ 10 Quantity: 10'] },
      { 'Stepper.svelte': L('<script>', '  let { value, onchange } = $props();', '</script>', '', '<button onclick={() => onchange(value + 1)}>+</button>', '<span>{value}</span>') },
    ),
    explain(
      'Passing a callback that needs an argument',
      'A list often calls its callback with an id, as in `onremove(item.id)`. (`{#each items as item (item.id)} ... {/each}` repeats its markup once per item; the part in parentheses is a key that tells Svelte which row is which. Chapter 3 covers it.) The parent can pass its function directly, `onremove={remove}`, or wrap it in an arrow that passes the argument on, `onremove={(id) => remove(id)}`. Both receive the id, a number. `() => remove` returns the function without calling it, and `() => remove()` calls it without the id, so neither removes anything. Reading `.id` from that number, as `(item) => remove(item.id)` does, gives `undefined`, not an error.',
      L('<script>', "  import List from './List.svelte';", "  let items = $state([{ id: 1, name: 'Tea' }, { id: 2, name: 'Cake' }]);", '  function remove(id) {', '    items = items.filter((i) => i.id !== id);', '  }', '</script>', '', '<List {items} onremove={(id) => remove(id)} />'),
      { actions: [{ click: 'button:nth-of-type(2)' }], texts: ['Tea xCake x', 'Tea x'] },
      { 'List.svelte': L('<script>', '  let { items, onremove } = $props();', '</script>', '', '{#each items as item (item.id)}', '  <span>{item.name}</span>', '  <button onclick={() => onremove(item.id)}>x</button>', '{/each}') },
    ),
    explain(
      'What is different in Svelte 5',
      'Three things differ from other frameworks and from older Svelte code you will find online. Event attributes are lower-case and case-sensitive: `onclick` works, `onClick` is an unknown attribute and the click does nothing. There are no event modifiers such as Vue\'s `@click.prevent`: call `event.preventDefault()` inside the handler. And older Svelte used `on:click` and `createEventDispatcher`; today handlers are `onclick` attributes and a child reports up with callback props. When the names match, `{onclick}` is short for `onclick={onclick}`, and handlers that arrive in `...rest` land on the element when you spread it. In the example, `Save` writes `<button {onclick}>`.',
      L('<script>', "  import Save from './Save.svelte';", '  let saved = $state(0);', '</script>', '', '<Save onclick={() => saved++} />', '<p>Saved: {saved}</p>'),
      { actions: clicks(2), texts: ['Save Saved: 0', 'Save Saved: 1', 'Save Saved: 2'] },
      { 'Save.svelte': L('<script>', '  let { onclick } = $props();', '</script>', '', '<button {onclick}>Save</button>') },
    ),
    explain(
      'Events travel down, then up',
      'A click does not stay on the element you pressed. The browser sends the event down from the page root to that element (the capture phase), then back up (the bubble phase). `onclick` handlers run on the way up, so a handler on a parent also hears clicks inside it. Adding `capture` to the name, `onclickcapture`, runs the handler on the way down instead, before the child\'s. In the example, one click on the button logs `capture div`, `button`, then `bubble div`. Plain DOM code has the same switch: the last argument of `document.addEventListener(\'click\', fn, true)` is `true` for capture.',
      L('<div', "  onclickcapture={() => console.log('capture div')}", "  onclick={() => console.log('bubble div')}", '>', "  <button onclick={() => console.log('button')}>Go</button>", '</div>'),
      { as: 'Travel.svelte', entry: 'App.svelte', actions: clicks(1), logs: 'capture div\nbutton\nbubble div' },
      { 'App.svelte': capHarness('Travel') },
    ),
    explain(
      'Stopping, cancelling and comparing',
      '`event.stopPropagation()` ends the journey: handlers further along never run. `event.preventDefault()` cancels the browser\'s own action, such as following a link, but does not stop the journey. `pointerdown` fires the moment a button or finger goes down; `click` fires only after release. Svelte runs handlers for common events such as `click` from one listener at the app root, so a hand-made `addEventListener` that stops the event earlier stops them too; `on` from `svelte/events` keeps the order right. Every handler gets the same event object, so one can save it and another test `e === saved`. In the example, Same logs true, then div; Stop logs only stopped.',
      L('<script>', '  let saved;', '</script>', '', "<div onclickcapture={(e) => (saved = e)} onclick={() => console.log('div')}>", "  <button onclick={(e) => console.log('same event:', e === saved)}>Same</button>", "  <button onclick={(e) => { e.stopPropagation(); console.log('stopped'); }}>Stop</button>", '</div>'),
      { as: 'Stopper.svelte', entry: 'App.svelte', actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], logs: 'same event: true\ndiv\nstopped' },
      { 'App.svelte': capHarness('Stopper') },
    ),
    watch('Press "Render the snippet" and click Choose: the paragraph switches to Selected. No parent passed `onselect` here, so `onselect?.("maple")` skips the call instead of failing.'),
    gotchaText('Older Svelte code writes `on:click` and dispatches events with `createEventDispatcher`. In Svelte 5, handlers are `onclick` attributes and a child talks up by calling a callback prop, which is an ordinary function value.'),
    recap(
      'Handlers read variables when they run, not when the page was drawn.',
      'A child reports up with a callback prop: pass `fn` or `(x) => fn(x)`, not `() => fn`; call an optional one with `cb?.(x)`.',
      'Attributes are lower-case `onclick`, with no modifiers: call `preventDefault()` in the handler.',
      'Events go down (capture, `onclickcapture`), then up (bubble); `stopPropagation()` ends the trip.',
    ),
  ],
};
