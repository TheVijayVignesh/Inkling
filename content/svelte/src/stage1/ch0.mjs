// Chapter 0 · Your first component (M10): Svelte for someone who knows JavaScript Chapter 0 and nothing more. Lessons
// are in the step format (guess, explain, watch, gotcha, recap); every guess, code sample and check is verified by
// build-stage1.mjs (components are mounted in jsdom; see content/tools/verify.mjs).
import theory from '../ch0-theory.mjs';
import rewrites from '../ch0-rewrites.mjs';
import { withTheory } from '../../../tools/theory.mjs';

const L = (...lines) => lines.join('\n');
const F = (code) => '```svelte\n' + code + '\n```';
const app = (code) => ({ 'App.svelte': code });
const click = (n = 1, sel = 'button') => Array.from({ length: n }, () => ({ click: sel }));

// ---- svelte-file
const fileSnippet = L(
  '<script>',
  "  const product = 'Lamp';",
  '  const price = 40;',
  '</script>',
  '',
  '<h1>{product}</h1>',
  '<p>Price: {price} EUR</p>',
  '',
  '<style>',
  '  h1 { color: teal; }',
  '</style>',
);
const fileA = L('<script>', "  const city = 'Oslo';", '</script>', '', '<p>Weather in city</p>', '<p>Weather in {city}</p>');
const fileC = L('<script>', "  const total = '12 EUR';", '</script>', '', '<span>{total}</span>');
const fileD = L('<script>', "  const product = 'Lamp';", '  const price = 40;', '<script>', '', '<h1>{product}</h1>', '<p>{price} EUR</p>');

// ---- svelte-expressions
const exprSnippet = L(
  '<script>',
  "  const name = 'Ada';",
  "  const items = ['pen', 'ink'];",
  '  const price = 4;',
  '</script>',
  '',
  '<h1>Hello, {name.toUpperCase()}!</h1>',
  '<p>{items.length} items, {items.length * price} EUR</p>',
  "<p>{items.length > 1 ? 'Free delivery' : 'Delivery: 2 EUR'}</p>",
  '<img src="/avatars/{name}.png" alt="{name}\'s avatar" />',
);
const exprA = L('<script>', '  const qty = 3;', '  const price = 2;', '</script>', '', '<p>{qty} x {price} = {qty * price}</p>');
const exprB = L('<script>', '  const stock = 0;', '</script>', '', "<p>{stock === 0 ___ 'Sold out' : 'In stock'}</p>");
const exprC = L('<script>', "  const tags = ['a', 'b', 'c'];", '</script>', '', "<p>{tags.join('-')} ({tags.length})</p>");
const exprD = L('<script>', '  const price = 4;', '  const qty = 3;', '</script>', '', '<p>Total: {let t = price * qty}</p>');

// ---- svelte-styles
const styleSnippet = L(
  '<script>',
  '  const urgent = true;',
  '</script>',
  '',
  '<p class="note">Remember the milk</p>',
  "<p class={urgent ? 'urgent' : ''}>Call the plumber</p>",
  '',
  '<style>',
  '  .note { font-style: italic; }',
  '  .urgent { color: crimson; font-weight: bold; }',
  '</style>',
);
const noteChild = L('<p>From the note</p>', '', '<style>', '  p { font-weight: bold; }', '</style>');
const noteApp = L('<script>', "  import Note from './Note.svelte';", '</script>', '', '<p>Intro</p>', '<Note />');
const styleC = L('<script>', "  const size = 'large';", '</script>', '', '<p class={___}>Welcome</p>');
const styleD = L('<p class="intro">Welcome back</p>', '<p>Three new messages</p>', '', '<style>', '  .intros { font-style: italic; }', '</style>');

// ---- svelte-onclick
const clickSnippet = L(
  '<script>',
  '  function hello() {',
  "    console.log('Hello!');",
  '  }',
  '  function greet(name) {',
  "    console.log('Hi, ' + name);",
  '  }',
  '</script>',
  '',
  '<button onclick={hello}>Say hello</button>',
  "<button onclick={() => greet('Ada')}>Greet Ada</button>",
);
const clickGuess = L('<script>', '  function ping() {', "    console.log('ping');", '  }', '</script>', '', '<button onclick={ping}>Ping</button>');
const clickA = L('<script>', '  function save(kind) {', "    console.log('saved ' + kind);", '  }', '</script>', '', "<button onclick={() => save('draft')}>Save draft</button>");
const clickB = L('<script>', '  function leave() {', "    console.log('bye');", '  }', '</script>', '', '<button onclick={leave()}>Leave</button>');
const clickC = L('<script>', '  function add(n) {', "    console.log('added ' + n);", '  }', '</script>', '', '<button onclick={___ add(5)}>Add 5</button>');
const hiButton = (attr) => L('<script>', '  function hi() {', "    console.log('hi');", '  }', '</script>', '', `<button ${attr}>Hi</button>`);

// ---- svelte-counter
const counterSnippet = L(
  '<script>',
  '  let count = $state(0);',
  '',
  '  function add() {',
  '    count += 1;',
  '  }',
  '</script>',
  '',
  '<button onclick={add}>Clicked {count} times</button>',
  '<button onclick={() => (count = 0)}>Reset</button>',
  "<p>{count >= 3 ? 'That is a lot of clicks' : 'Keep going'}</p>",
);
const counterGuess = L('<script>', '  let n = 0;', "  let label = $state('Clicks');", '</script>', '', '<button onclick={() => n++}>{label}: {n}</button>');
const counterA = L('<script>', '  let score = $state(10);', '</script>', '', '<button onclick={() => (score += 1)}>+1</button>', '<p>Score: {score}</p>');
const counterB = L('<script>', "  let title = $state('Taps');", '  let taps = 0;', '</script>', '', '<button onclick={() => taps++}>{title}: {taps}</button>');
const counterC = L('<script>', '  let lights = ___(false);', '</script>', '', "<button onclick={() => (lights = !lights)}>Lights {lights ? 'on' : 'off'}</button>");
const counterD = L(
  '<script>',
  '  let total = $state(0);',
  '</script>',
  '',
  '<button onclick={() => (total += 5)}>Add</button>',
  '<button onclick={() => (total = 0)}>Reset</button>',
  '<p>{total}</p>',
);

const entries = [
  {
    concept: 'svelte-file',
    lesson: {
      mentalModel:
        'A `.svelte` file is one component: a piece of a page. It has up to three parts. A `<script>` block holds JavaScript, the markup is plain HTML that ends up on the page, and a `<style>` block holds CSS. All three are optional. The script runs once when the component is created, and the markup can show the script\'s values by putting their names in curly braces.',
      snippet: fileSnippet,
      gotcha:
        'The markup is not JavaScript and not a string: HTML tags go straight into the file, outside the `<script>` block. A name written in the markup without curly braces is just text, so `<p>price</p>` shows the word "price".',
      verify: { texts: ['Lamp Price: 40 EUR'] },
      steps: [
        {
          kind: 'guess',
          prompt: 'A file `Hello.svelte` contains just one line. What does the component show?',
          code: '<p>Hi there</p>',
          choices: ['Hi there', 'Nothing: a component needs a `<script>` block', 'An error: a component needs a `<style>` block'],
          correct: 0,
          reveal: 'Every part is optional. A file with only markup is a complete component that shows that markup.',
          verify: { checks: [{ files: app('<p>Hi there</p>'), text: 'Hi there' }] },
        },
        {
          kind: 'explain',
          title: 'Three parts',
          text: 'Most components have a `<script>` block at the top, the markup in the middle and a `<style>` block at the end. Svelte reads the file and turns it into JavaScript that builds those elements on the page.',
          code: fileSnippet,
        },
        {
          kind: 'explain',
          title: 'The markup is HTML',
          text: 'Anything you can write in an HTML page works in the markup: headings, lists, links, buttons. You don\'t need `<html>` or `<body>`: a component is a piece of a page, not a whole page.',
          code: L('<h2>Menu</h2>', '<ul>', '  <li>Tea</li>', '  <li>Cake</li>', '</ul>', '<a href="/order">Order now</a>'),
        },
        {
          kind: 'explain',
          title: 'The script runs first',
          text: 'The script runs once, when the component is created. Its variables can then be shown in the markup by putting their names in curly braces.',
          code: L('<script>', '  const hour = 9;', "  const greeting = hour < 12 ? 'Good morning' : 'Hello';", '</script>', '', '<p>{greeting}!</p>'),
        },
        { kind: 'watch', text: 'Run the lesson component. The script sets `product` and `price`, the markup shows them, and the `<style>` block colours the heading.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            'A `.svelte` file is one component.',
            'Up to three parts: `<script>`, markup, `<style>`; all optional.',
            'The script runs once when the component is created.',
            'Curly braces in the markup show a value from the script.',
          ],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `What text does this component show, top to bottom?\n\n${F(fileA)}`,
        choices: ['`Weather in Oslo Weather in Oslo`', '`Weather in city Weather in Oslo`', '`Weather in city Weather in city`', 'An error: `city` is used outside the script'],
        answerKey: { correct: 1 },
        difficulty: 1,
        hints: ['Only names inside curly braces are replaced by their value.'],
        verify: { checks: [{ files: app(fileA), text: 'Weather in city Weather in Oslo' }] },
      },
      {
        key: 'b',
        type: 'multi_select',
        prompt: 'Select every file content that is a complete component Svelte can compile and show without an error.',
        choices: [
          '`<p>Hello</p>`',
          '`<script>const n = 1;</script><p>{n}</p>`',
          '`<style>p { color: red; }</style>`',
          '`<p>{price}</p>` (and nothing else)',
          '`<script>const n = 1;</script><script>const m = 2;</script><p>{n}</p>`',
        ],
        answerKey: { correct: [0, 1, 2] },
        difficulty: 2,
        hints: ['Every part of a component is optional, but a name in braces must exist, and there is only one top-level script.'],
        verify: {
          checks: [
            { files: app('<p>Hello</p>'), text: 'Hello' },
            { files: app('<script>const n = 1;</script><p>{n}</p>'), text: '1' },
            { files: app('<style>p { color: red; }</style>'), html: '' },
            { files: app('<p>{price}</p>'), error: 'price is not defined' },
            { files: app('<script>const n = 1;</script><script>const m = 2;</script><p>{n}</p>'), error: true },
          ],
        },
      },
      {
        key: 'c',
        type: 'short_answer',
        prompt: `This component is saved as \`PriceTag.svelte\`. Another component imports it with \`import PriceTag from './PriceTag.svelte';\`. What tag does it write in its markup to show it? Type the tag.\n\n${F(fileC)}`,
        answerKey: { accept: ['<PriceTag />', '<PriceTag/>', '<PriceTag></PriceTag>'], match: 'exact' },
        difficulty: 2,
        hints: ['A component is used like an HTML element, under the name it was imported as, starting with a capital letter.'],
        verify: {
          checks: [
            { files: { 'PriceTag.svelte': fileC, 'App.svelte': L('<script>', "  import PriceTag from './PriceTag.svelte';", '</script>', '', '<PriceTag />') }, text: '12 EUR' },
            { files: { 'PriceTag.svelte': fileC, 'App.svelte': L('<script>', "  import PriceTag from './PriceTag.svelte';", '</script>', '', '<PriceTag></PriceTag>') }, text: '12 EUR' },
          ],
          reasoning: 'The file name gives the component, imported under that name; a capitalised tag renders it (lower case would be an HTML element).',
        },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: `This component should show a heading and a price, but Svelte refuses to compile it. Click the line responsible.\n\n${F(fileD)}`,
        answerKey: { lines: [4] },
        difficulty: 2,
        hints: ['Look at how the script block is closed.'],
        verify: { fix: { line: 4, text: '</script>' }, intended: { texts: ['Lamp 40 EUR'] } },
      },
    ],
  },
  {
    concept: 'svelte-expressions',
    lesson: {
      mentalModel:
        'Curly braces in the markup hold a JavaScript expression: Svelte works it out and shows the result as text. Anything that produces a value works there: a name, a sum, a method call, a `condition ? a : b` choice. Braces also work inside attribute values, as in `src="/img/{name}.png"`. Statements such as `let` or `if` don\'t go in braces; they belong in the script.',
      snippet: exprSnippet,
      gotcha:
        'Braces show a value; they don\'t run statements. `{let t = price * qty}` or `{if (a) b}` won\'t compile. Work the value out in the script, or use an expression such as `{a ? b : c}` in the markup.',
      verify: { texts: ['Hello, ADA! 2 items, 8 EUR Free delivery'] },
      steps: [
        {
          kind: 'guess',
          prompt: 'What does the paragraph show?',
          code: L('<script>', '  const a = 2;', '  const b = 3;', '</script>', '', '<p>a + b = {a + b}</p>'),
          choices: ['`a + b = 5`', '`5 = 5`', '`a + b = a + b`'],
          correct: 0,
          reveal: 'Only the part inside the braces is worked out. Everything outside them is ordinary text.',
          verify: { checks: [{ files: app(L('<script>', '  const a = 2;', '  const b = 3;', '</script>', '', '<p>a + b = {a + b}</p>')), text: 'a + b = 5' }] },
        },
        {
          kind: 'explain',
          title: 'Any expression',
          text: 'Whatever you could write on the right of `const x = …` can go in braces: maths, a property such as `.length`, a method call.',
          code: L('<script>', "  const word = 'svelte';", '</script>', '', '<p>{word.length} letters</p>', '<p>{word[0].toUpperCase() + word.slice(1)}</p>'),
        },
        {
          kind: 'explain',
          title: 'Choosing what to show',
          text: '`condition ? whenTrue : whenFalse` picks one of two values, which makes it handy for small choices such as singular or plural.',
          code: L('<script>', '  const count = 1;', '</script>', '', "<p>{count} {count === 1 ? 'item' : 'items'}</p>"),
        },
        {
          kind: 'explain',
          title: 'Inside attributes',
          text: 'Braces also work in attribute values. Mix them with text in quotes, or use them alone, as in `href={url}`.',
          code: L('<script>', "  const user = 'kim';", '</script>', '', '<a href="/users/{user}">Profile of {user}</a>'),
        },
        { kind: 'watch', text: 'Run the lesson component and match each piece of text to the expression that made it. The image has no text; its `src` and `alt` were built from `name`.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            '`{expression}` shows the expression\'s value as text.',
            'Any value-producing JavaScript works: names, maths, method calls, `a ? b : c`.',
            'Braces work in attribute values too.',
            'Statements (`let`, `if`) belong in the script.',
          ],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `What does the paragraph show?\n\n${F(exprA)}`,
        choices: ['`{qty} x {price} = {qty * price}`', '`3 x 2 = 3 * 2`', '`3 x 2 = 6`', '`qty x price = 6`'],
        answerKey: { correct: 2 },
        difficulty: 1,
        hints: ['Each pair of braces is replaced by the value of what is inside it.'],
        verify: { checks: [{ files: app(exprA), text: '3 x 2 = 6' }] },
      },
      {
        key: 'b',
        type: 'fill_blank',
        prompt: `Fill the blank so the paragraph shows \`Sold out\` when \`stock\` is 0 and \`In stock\` otherwise.\n\n${F(exprB)}`,
        answerKey: { blanks: [['?']] },
        difficulty: 2,
        hints: ['You need the operator that goes between a condition and the value used when it is true.'],
        verify: { text: 'Sold out' },
      },
      {
        key: 'c',
        type: 'short_answer',
        prompt: `What text does this component show?\n\n${F(exprC)}`,
        answerKey: { accept: ['a-b-c (3)'], match: 'exact' },
        difficulty: 2,
        hints: ['`join` puts the separator between the items; the parentheses are plain text.'],
        verify: { checks: [{ files: app(exprC), text: 'a-b-c (3)' }] },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: `This component should show \`Total: 12\`, but it doesn't compile. Click the line responsible.\n\n${F(exprD)}`,
        answerKey: { lines: [6] },
        difficulty: 3,
        hints: ['What may go inside curly braces in the markup: a value, or a statement?'],
        verify: { fix: { line: 6, text: '<p>Total: {price * qty}</p>' }, intended: { text: 'Total: 12' } },
      },
    ],
  },
  {
    concept: 'svelte-styles',
    lesson: {
      mentalModel:
        'CSS in a component\'s `<style>` block applies only to that component\'s own markup. Svelte gives the matching elements an extra generated class and rewrites the selectors to use it, so `p { color: red }` in one component never colours a `<p>` in another, not even in a component it shows. To style the whole page on purpose, wrap a selector in `:global(...)`.',
      snippet: styleSnippet,
      gotcha:
        'A selector that matches nothing in this component\'s own markup is dropped, and Svelte warns "Unused CSS selector". That includes elements inside child components: style those in the child itself.',
      verify: { texts: ['Remember the milk Call the plumber'] },
      steps: [
        {
          kind: 'guess',
          prompt: '`Card.svelte` has `<style> p { color: red; } </style>`. The page shows a `<p>` inside `Card` and another `<p>` in `App.svelte`. Which turn red?',
          choices: ['Both paragraphs', 'Only the one inside `Card`', 'Neither: CSS needs a class'],
          correct: 1,
          reveal: "A component's styles are scoped to that component: Svelte marks Card's own `<p>` with a generated class, and only that element matches.",
          verify: {
            reasoning: "Svelte scopes component CSS: the selector becomes p.svelte-HASH and only Card's own elements get that class (see question a's html check).",
          },
        },
        {
          kind: 'explain',
          title: 'Only this component',
          text: 'Write ordinary CSS in the `<style>` block. It styles the elements in this file only, so you can use simple selectors such as `p` or `.note` without clashing with other components.',
          code: L('<p class="note">Saved</p>', '', '<style>', '  .note { color: green; }', '</style>'),
        },
        {
          kind: 'explain',
          title: 'How it works',
          text: 'When Svelte compiles the component, it adds a class like `svelte-1abc2de` to every element a selector could match, and turns `.note` into `.note.svelte-1abc2de`. That generated class exists only in this component.',
        },
        {
          kind: 'explain',
          title: 'Classes from values',
          text: 'The `class` attribute takes an expression like any other attribute, which lets the script decide which class an element gets.',
          code: L('<script>', '  const done = true;', '</script>', '', "<p class={done ? 'done' : 'todo'}>Water the plants</p>", '', '<style>', '  .done { text-decoration: line-through; }', '  .todo { font-weight: bold; }', '</style>'),
        },
        { kind: 'watch', text: 'Run the lesson component: the first paragraph is italic, the second bold crimson. Nothing outside this component changes.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            "`<style>` rules apply to this component's own markup only.",
            'Svelte adds a generated class to keep them scoped.',
            "They don't reach into child components; `:global(...)` styles the whole page.",
            'Unused selectors are dropped with a warning.',
          ],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `\`Note.svelte\` is the first file below and \`App.svelte\` the second. Which paragraphs on the page are bold?\n\n${F(noteChild + '\n\n<!-- App.svelte -->\n' + noteApp)}`,
        choices: ['Both', 'Only "Intro"', 'Neither', 'Only "From the note"'],
        answerKey: { correct: 3 },
        difficulty: 1,
        hints: ['Which file is the `<style>` block in, and which paragraphs are in that file?'],
        verify: {
          checks: [{ files: { 'Note.svelte': noteChild, 'App.svelte': noteApp }, html: '<p>Intro</p><p class="svelte-70yduc">From the note</p>' }],
          reasoning: "Only Note's own <p> carries Note's generated scope class, so only it matches `p.svelte-…`.",
        },
      },
      {
        key: 'b',
        type: 'multi_select',
        prompt: "Select every true sentence about a component's `<style>` block.",
        choices: [
          "Its rules apply only to elements in this component's own markup",
          'A `p` rule also styles paragraphs inside child components',
          '`:global(p)` styles every paragraph on the page',
          'It must come before the markup',
          'A selector that matches nothing in this component is removed, with a warning',
        ],
        answerKey: { correct: [0, 2, 4] },
        difficulty: 2,
        hints: ['Scoping is per file. Think about where a child component\'s elements are written.'],
        verify: {
          checks: [{ files: { 'Note.svelte': noteChild, 'App.svelte': noteApp }, html: '<p>Intro</p><p class="svelte-70yduc">From the note</p>' }],
          reasoning:
            "Svelte docs (Scoped styles): rules are scoped to the component via a hash class; :global(...) applies a selector globally; unused selectors are removed with a css_unused_selector warning. The style block may appear anywhere at the top level (the lesson puts it last). Child components' elements don't get the parent's scope class.",
        },
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: `Fill the blank with an expression so the paragraph gets the class \`large\`, taken from the variable.\n\n${F(styleC)}`,
        answerKey: { blanks: [['size']] },
        difficulty: 2,
        hints: ['The variable already holds the class name.'],
        verify: { html: '<p class="large">Welcome</p>' },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: `The first paragraph should be italic, but it isn't, and Svelte warns \`Unused CSS selector ".intros"\`. Click the line responsible.\n\n${F(styleD)}`,
        answerKey: { lines: [5] },
        difficulty: 3,
        hints: ['Compare the class in the markup with the selector, letter by letter.'],
        verify: { fix: { line: 5, text: '  .intro { font-style: italic; }' }, intended: { html: '<p class="intro svelte-n50uah">Welcome back</p><p>Three new messages</p>' } },
      },
    ],
  },
  {
    concept: 'svelte-onclick',
    lesson: {
      mentalModel:
        '`onclick={handler}` on an element calls `handler` every time the element is clicked. The value in braces must be a function: either the name of one (`onclick={save}`) or an arrow function written in place (`onclick={() => save(\'draft\')}`), which is how you pass arguments. Writing `onclick={save()}` calls `save` once, while the component is being set up, and never on a click.',
      snippet: clickSnippet,
      gotcha:
        "`onclick={greet('Ada')}` runs `greet` straight away, while the page is built, and gives its result (`undefined`) to the button, so clicks do nothing. Wrap the call in an arrow function: `onclick={() => greet('Ada')}`.",
      verify: { actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }], logs: 'Hello!\nHi, Ada' },
      steps: [
        {
          kind: 'guess',
          prompt: 'The button is clicked three times. How many times is `ping` printed?',
          code: clickGuess,
          choices: ['Once, when the page loads', 'Three times', 'Four times'],
          correct: 1,
          reveal: '`onclick={ping}` hands the function itself to the button, which calls it on each click and never before.',
          verify: { checks: [{ files: app(clickGuess), actions: click(3), logs: 'ping\nping\nping' }] },
        },
        {
          kind: 'explain',
          title: 'A function, not a call',
          text: 'The button needs something it can call later. A function name without parentheses is exactly that.',
          code: L('<script>', '  function shout() {', "    console.log('HEY');", '  }', '</script>', '', '<button onclick={shout}>Shout</button>'),
        },
        {
          kind: 'explain',
          title: 'Passing arguments',
          text: 'To call a function with arguments on a click, wrap the call in an arrow function. The arrow function is what the button calls; it then calls yours.',
          code: L('<script>', '  function greet(name) {', "    console.log('Hi, ' + name);", '  }', '</script>', '', "<button onclick={() => greet('Ada')}>Greet Ada</button>", "<button onclick={() => greet('Bo')}>Greet Bo</button>"),
        },
        {
          kind: 'explain',
          title: 'The event',
          text: 'The handler receives an event object describing the click. Most handlers ignore it, but it is there when you need it, for example `event.target` is the clicked element.',
          code: L("<button onclick={(event) => console.log(event.type)}>Which event?</button>"),
        },
        { kind: 'watch', text: 'Run the lesson component and click each button: the output shows what each handler printed.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            '`onclick={fn}` calls `fn` on every click.',
            'Pass a function, not a call: `{fn}`, not `{fn()}`.',
            'For arguments, wrap the call: `{() => fn(x)}`.',
          ],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `The user clicks the button twice. What is printed?\n\n${F(clickA)}`,
        choices: ['`saved draft` once', 'Nothing', '`saved kind` twice', '`saved draft` twice'],
        answerKey: { correct: 3 },
        difficulty: 1,
        hints: ["The arrow function runs on each click and passes the text 'draft' as `kind`."],
        verify: { checks: [{ files: app(clickA), actions: click(2), logs: 'saved draft\nsaved draft' }] },
      },
      {
        key: 'b',
        type: 'spot_error',
        prompt: `Each click should print \`bye\`. Instead \`bye\` is printed once as the page loads and clicks do nothing. Click the line responsible.\n\n${F(clickB)}`,
        answerKey: { lines: [7] },
        difficulty: 2,
        hints: ['When does `leave()` with parentheses run?'],
        verify: { fix: { line: 7, text: '<button onclick={leave}>Leave</button>' }, intended: { actions: click(2), logs: 'bye\nbye' } },
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: `Fill the blank so each click prints \`added 5\`.\n\n${F(clickC)}`,
        answerKey: { blanks: [['() =>', '()=>']] },
        difficulty: 2,
        hints: ['The button needs a function that calls `add(5)`, not the result of calling it.'],
        verify: { actions: click(1), logs: 'added 5' },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: 'The script defines `function hi() { console.log(\'hi\'); }`. Select every button that prints `hi` exactly twice when it is clicked twice.',
        choices: ['`<button onclick={hi}>`', '`<button onclick={hi()}>`', '`<button onclick={() => hi()}>`', '`<button onclick={(event) => hi()}>`', '`<button onclick={() => hi}>`'],
        answerKey: { correct: [0, 2, 3] },
        difficulty: 3,
        hints: ['For each one, ask what the button receives: a function that calls `hi`, or something else.'],
        verify: {
          checks: [
            { files: app(hiButton('onclick={hi}')), actions: click(2), logs: 'hi\nhi' },
            { files: app(hiButton('onclick={hi()}')), actions: click(2), logs: 'hi' },
            { files: app(hiButton('onclick={() => hi()}')), actions: click(2), logs: 'hi\nhi' },
            { files: app(hiButton('onclick={(event) => hi()}')), actions: click(2), logs: 'hi\nhi' },
            { files: app(hiButton('onclick={() => hi}')), actions: click(2), logs: '' },
          ],
        },
      },
    ],
  },
  {
    concept: 'svelte-counter',
    lesson: {
      mentalModel:
        'To make the page follow a value, declare it with `$state`: `let count = $state(0);`. Svelte then tracks it, and every change, such as `count += 1` in a click handler, redraws the parts of the markup that use it. In a component that uses runes like `$state`, a plain `let` is shown once and never updates the page. `$state` is a rune: a keyword built into Svelte that works in `.svelte` files.',
      snippet: counterSnippet,
      gotcha:
        'Without `$state`, `count += 1` still changes the variable, but the screen keeps showing the old number. If clicking "does nothing", check that the value you change was declared with `$state`.',
      verify: {
        actions: click(3, 'button:nth-of-type(1)'),
        texts: [
          'Clicked 0 times Reset Keep going',
          'Clicked 1 times Reset Keep going',
          'Clicked 2 times Reset Keep going',
          'Clicked 3 times Reset That is a lot of clicks',
        ],
      },
      steps: [
        {
          kind: 'guess',
          prompt: 'The button is clicked twice. What does it show?',
          code: counterGuess,
          choices: ['`Clicks: 2`', '`Clicks: 0`', 'An error'],
          correct: 1,
          reveal: '`n` does go up to 2, but it is a plain `let`, so the page never redraws. Only `$state` values update the screen.',
          verify: { checks: [{ files: app(counterGuess), actions: click(2), texts: ['Clicks: 0', 'Clicks: 0', 'Clicks: 0'] }] },
        },
        {
          kind: 'explain',
          title: 'Declare it with $state',
          text: 'Wrap the starting value in `$state(...)`. The variable still holds a normal number, string or boolean; Svelte just knows to watch it.',
          code: L('<script>', '  let likes = $state(0);', '</script>', '', '<button onclick={() => likes++}>Likes: {likes}</button>'),
        },
        {
          kind: 'explain',
          title: 'Change it like any variable',
          text: 'Assign, add, flip: any change to a `$state` variable updates every place in the markup that uses it.',
          code: L('<script>', "  let name = $state('');", '  let likes = $state(0);', '</script>', '', "<button onclick={() => (name = 'Ada')}>Set name</button>", '<button onclick={() => likes++}>Like</button>', "<p>{name || 'Nobody'} has {likes} likes</p>"),
        },
        { kind: 'watch', text: 'Run the lesson component, click a few times, then press Reset. The button label and the paragraph both follow `count`.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            '`let x = $state(start)` makes a value the page follows.',
            'Change it normally (`x++`, `x = 0`); the markup updates.',
            'A plain `let` next to runes never updates the page.',
          ],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `The user clicks \`+1\` three times. What does the paragraph show?\n\n${F(counterA)}`,
        choices: ['`Score: 10`', '`Score: 13`', '`Score: 3`', '`Score: 11`'],
        answerKey: { correct: 1 },
        difficulty: 1,
        hints: ['The score starts at 10 and each click adds one.'],
        verify: { checks: [{ files: app(counterA), actions: click(3), text: '+1 Score: 13' }] },
      },
      {
        key: 'b',
        type: 'spot_error',
        prompt: `Clicking the button should count up, but the number stays at 0. Click the line responsible.\n\n${F(counterB)}`,
        answerKey: { lines: [3] },
        difficulty: 2,
        hints: ['Which of the two variables can the page follow?'],
        verify: { fix: { line: 3, text: '  let taps = $state(0);' }, intended: { actions: click(2), texts: ['Taps: 0', 'Taps: 1', 'Taps: 2'] } },
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: `Fill the blank so the button switches between \`Lights off\` and \`Lights on\` on each click.\n\n${F(counterC)}`,
        answerKey: { blanks: [['$state']] },
        difficulty: 2,
        hints: ['The page has to follow `lights` as it changes.'],
        verify: { actions: click(2), texts: ['Lights off', 'Lights on', 'Lights off'] },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: `The user clicks Add, Add, Reset, Add. What number does the paragraph show at the end?\n\n${F(counterD)}`,
        answerKey: { accept: ['5'], match: 'number' },
        difficulty: 3,
        hints: ['Reset sets the total back to 0; only what comes after it counts.'],
        verify: {
          checks: [
            {
              files: app(counterD),
              actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(1)' }],
              text: 'Add Reset 5',
            },
          ],
        },
      },
    ],
  },
];

export default withTheory(entries, theory, rewrites);
