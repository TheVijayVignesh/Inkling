// Chapter 0 · Your first component (M10): Svelte for someone who knows JavaScript Chapter 0 and nothing more. Lessons
// are in the step format (guess, explain, watch, gotcha, recap); every guess, code sample and check is verified by
// build-stage1.mjs (components are mounted in jsdom; see content/tools/verify.mjs). Each lesson holds its intro, parts
// and sources here (Scope A rework, 2026-10-14); facts checked against svelte.dev (tutorial and docs) and MDN.

const L = (...lines) => lines.join('\n');
const F = (code) => '```svelte\n' + code + '\n```';
const app = (code) => ({ 'App.svelte': code });
const click = (n = 1, sel = 'button') => Array.from({ length: n }, () => ({ click: sel }));
const tut = (path, title) => ({ title: `Svelte tutorial: ${title}`, url: `https://svelte.dev/tutorial/svelte/${path}` });
const docs = (path, title) => ({ title: `Svelte docs: ${title}`, url: `https://svelte.dev/docs/svelte/${path}` });
const mdn = (path, title) => ({ title: `MDN: ${title}`, url: `https://developer.mozilla.org/en-US/docs/${path}` });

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
const fileTs = L(
  '<script lang="ts">',
  "  const product: string = 'Lamp';",
  '  const price: number = 40;',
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
const fileC = L('<script>', "  const total = '12 EUR';", '</script>', '', '<strong>{total}</strong>');
const fileE = L('<h1>Opening times</h1>', '<p>Open <strong>daily</p></strong>', '<p>Closed on Sundays</p>');
const fileF = L('<script lang="ts">', '  const weight: number = 3;', "  const fruit: string = 'plums';", '</script>', '', '<p>{weight} kg of {fruit}</p>');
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
const exprE = L('<script>', "  const slug = 'dune';", '</script>', '', '<a href="/books/___" aria-label="Read ___">Open</a>');
const exprG = L('<script>', "  const item = 'lamp';", '  const qty = 2;', '</script>', '', "<button aria-label=\"Remove {item}, {qty * 2} left\" data-state={qty > 1 ? 'many' : 'one'}>x</button>");
const exprD = L('<script>', '  const price = 4;', '  const qty = 3;', '</script>', '', '<p>Total: {if (qty > 0) price * qty}</p>');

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
const styleE = L('<p class="tile">One</p>', '<p class="tile hot">Two</p>', '<p class="hot">Three</p>', '', '<style>', '  .tile { font-style: italic; }', '  .tile.hot { color: crimson; }', '</style>');
const styleF = L(
  '<p data-state="open">One</p>',
  '<p data-state="closed">Two</p>',
  '<p data-state="opened">Three</p>',
  '<p data-state="open">Four</p>',
  '<p class="open">Five</p>',
  '',
  '<style>',
  '  [data-state="open"] { color: crimson; }',
  '</style>',
);
const styleG = L(
  '<ul class="menu">',
  '  <li>Soup</li>',
  '  <li class="special">Stew</li>',
  '  <li>Salad</li>',
  '</ul>',
  '<p>Open daily</p>',
  '',
  '<style>',
  '  .menu { --tint: crimson; }',
  '  .special { --tint: teal; }',
  '  li { color: var(--tint, gray); }',
  '  p { color: var(--tint, gray); }',
  '</style>',
);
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
const inputCode = '<input oninput={(event) => console.log(event.target.value.toUpperCase())} />';
const areaCode = L('<script>', '  const area = (w, h) => w * h;', '</script>', '', '<p>{area(3, 4) + area(1, 2)}</p>');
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
const counterE = L(
  '<script>',
  '  let stars = $state(0);',
  '  let visits = $state(0);',
  '</script>',
  '',
  '<button onclick={() => stars++}>Star</button>',
  '<button onclick={() => (visits += 2)}>Visit</button>',
  '<p>Stars: {stars}</p>',
);
const counterF = L(
  '<script>',
  "  let name = $state('Ada');",
  '  let count = 0;',
  '',
  '  function add() {',
  '    count += 1;',
  '  }',
  '  function reset() {',
  '    count = 0;',
  '  }',
  '</script>',
  '',
  '<h1>Hello, {name}</h1>',
  '<button onclick={add}>Clicked {count} times</button>',
  '<button onclick={reset()}>Reset</button>',
);
const capActions = [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }];
const capText = (n) => `Hello, Ada Clicked ${n} times Reset`;
const withA = (c) => c.replace('let count = 0;', 'let count = $state(0);');
const withB = (c) => c.replace('onclick={reset()}', 'onclick={reset}');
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
      sources: [
        mdn('Learn_web_development/Core/Structuring_content/Basic_HTML_syntax', 'Basic HTML syntax'),
        tut('your-first-component', 'Your first component'),
        docs('svelte-files', '.svelte files'),
        docs('typescript', 'TypeScript'),
      ],
      steps: [
        {
          kind: 'explain',
          title: 'What Svelte is for',
          text: 'A web page is built from three languages. HTML says what is on the page, marking each thing with tags in angle brackets: headings, paragraphs, buttons. CSS says how it looks: colours, sizes, spacing. JavaScript says what it does, such as reacting to a click. Svelte lets you build a page from components: self-contained pieces such as a button, a card or a menu. Each component is one `.svelte` file that holds its own HTML, CSS and JavaScript. Svelte is a compiler: before the page reaches the browser, it turns each component into plain JavaScript that builds that piece of the page.',
          code: L('<h1>Hello, world!</h1>', '<p>This whole file is a component.</p>'),
        },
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
          title: 'HTML: elements and tags',
          text: 'HTML describes a page as elements. An element usually has an opening tag such as `<p>`, some content, and a closing tag with a slash, `</p>`; the tags mark where it starts and ends. The name says what it is: `<h1>` is a main heading, `<p>` a paragraph, `<strong>` important text, `<ul>` a list whose items are `<li>` elements. Putting elements inside other elements is called nesting, and an inner element must close before its outer one does. The browser reads the tags and draws the page; the tags themselves are never shown. Here you would see a heading, a paragraph with cake in bold, and a list of two items.',
          code: L('<h1>Menu</h1>', '<p>Tea and <strong>cake</strong></p>', '<ul>', '  <li>Tea</li>', '  <li>Cake</li>', '</ul>'),
        },
        {
          kind: 'explain',
          title: 'Attributes',
          text: 'An opening tag can carry attributes: extra settings written as `name="value"` after the tag name. In `<a href="/order">`, the `href` attribute says where the link goes. `<img src="/cat.png" alt="A cat" />` shows the picture stored at `src`, and `alt` describes it for people who can\'t see it. Some elements, like `<img>`, have no content and no closing tag; you may end them with `/>`, as these lessons do, but an ordinary element such as `<p>` always needs its closing tag. A tag name in lower case is always an HTML element. A component is a piece of a page, so it has no `<html>` or `<body>`: the app provides those.',
          code: L('<a href="/order">Order now</a>', '<img src="/cat.png" alt="A cat asleep on a chair" />'),
        },
        {
          kind: 'explain',
          title: "A component's three parts",
          text: 'A `.svelte` file has up to three parts, in any order. The `<script>` block holds JavaScript, such as variables and functions. The markup, everything outside the script and style blocks, is the HTML for what appears on the page. The `<style>` block holds CSS, the rules for how things look; the Scoped styles lesson teaches it, and here it makes the heading teal. Every part is optional. A file has at most one ordinary `<script>` block, closed with `</script>`; a mistake here stops the compiler with an error. Writing `<script lang="ts">`, as the example does, makes the script TypeScript: JavaScript plus type notes such as `: string`, which Svelte removes. Chapter 1 shows how to read them.',
          code: fileTs,
          verify: { text: 'Lamp Price: 40 EUR' },
        },
        {
          kind: 'explain',
          title: 'The script runs first',
          text: 'When the component is created, its script runs once, top to bottom, before anything is shown. The markup can then show any variable from the script: write its name in curly braces, and Svelte puts the value there as text. In the example the script joins `first` and `last` into `name`, so the first paragraph shows Hello, Ada Lovelace! A name without braces is ordinary text, so the second paragraph shows the word name. A name in braces that the script never declared still compiles, but the component stops with an error such as `price is not defined` when it runs.',
          code: L('<script>', "  const first = 'Ada';", "  const last = 'Lovelace';", "  const name = first + ' ' + last;", '</script>', '', '<p>Hello, {name}!</p>', '<p>name</p>'),
          verify: { text: 'Hello, Ada Lovelace! name' },
        },
        {
          kind: 'explain',
          title: 'Where a component appears',
          text: 'A Svelte app starts by mounting one root component, usually `App.svelte`: Svelte creates it and puts its elements into the page, which is called mounting. Every other component appears inside it. To use another component, import it in the script, as in `import Header from \'./Header.svelte\';`, then write a tag with that name, `<Header />`, where it should go. Component names start with a capital letter; that is how Svelte tells them apart from HTML elements such as `<p>`. In these lessons, the live preview mounts the lesson\'s component as the root, just as an app mounts `App.svelte`.',
          code: L('<script>', "  import Header from './Header.svelte';", '</script>', '', '<Header />', '<p>Welcome to the shop.</p>'),
        },
        {
          kind: 'watch',
          text: 'Press "Render the snippet". The box that appears is the live preview: it mounts the lesson component as the root, as an app would. You should see the heading Lamp in teal, then Price: 40 EUR. Anything the code prints with `console.log` shows in a second box under the preview; this component prints nothing, so there is none.',
        },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            'HTML elements have an opening tag, content and a closing tag with `/`; attributes add settings.',
            'A `.svelte` file is one component: `<script>` (or `<script lang="ts">`), markup and `<style>`, all optional.',
            'The script runs once; `{name}` in the markup shows its value.',
            'An app mounts one root component; others are imported and used as `<Name />`.',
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
          '`<h1>Hi</h1><style>h1 { color: red; }</style>`',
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
            { files: app('<h1>Hi</h1><style>h1 { color: red; }</style>'), text: 'Hi' },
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
      {
        key: 'e',
        type: 'spot_error',
        prompt: `Svelte refuses to compile this markup, which should show a heading and two paragraphs. Click the line with the mistake.\n\n${F(fileE)}`,
        answerKey: { lines: [2] },
        difficulty: 2,
        hints: ['An inner element must be closed before the element around it is.'],
        verify: { fix: { line: 2, text: '<p>Open <strong>daily</strong></p>' }, intended: { texts: ['Opening times Open daily Closed on Sundays'] } },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: `What does this component show?\n\n${F(fileF)}`,
        choices: ['`3 kg of plums`', '`weight kg of fruit`', '`number kg of string`', 'An error: `: number` is not JavaScript'],
        answerKey: { correct: 0 },
        difficulty: 3,
        hints: ['`lang="ts"` allows type notes after a name; Svelte removes them and the rest runs as JavaScript.'],
        verify: { checks: [{ files: app(fileF), text: '3 kg of plums' }] },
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
        'Braces show a value; they don\'t run statements. `{if (a) b}` won\'t compile. (`{let}` and `{const}` are a separate kind of tag: they declare a name and show nothing.) Work the value out in the script, or use an expression such as `{a ? b : c}` in the markup.',
      verify: { texts: ['Hello, ADA! 2 items, 8 EUR Free delivery'] },
      sources: [
        docs('basic-markup', 'Basic markup'),
        tut('dynamic-attributes', 'Dynamic attributes'),
        mdn('Web/JavaScript/Reference/Operators/Conditional_operator', 'Conditional (ternary) operator'),
        mdn('Web/JavaScript/Reference/Global_Objects/Array/join', 'Array.prototype.join()'),
      ],
      steps: [
        {
          kind: 'explain',
          title: 'Data in the markup',
          text: 'A page that only ever shows fixed text is not very useful: you want to show the user\'s name, today\'s total, the number of unread messages. In Svelte, curly braces in the markup are a hole that JavaScript fills. Write `{name}` and Svelte puts the value of `name` there as text. This lesson shows what else can go between the braces, and where else braces can go.',
          code: L('<script>', "  const name = 'world';", '</script>', '', '<h1>Hello {name}!</h1>'),
        },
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
          title: 'Expressions, not statements',
          text: 'An expression is a piece of code that produces a value: `7`, `price`, `apples * price`. A statement is an instruction that does something, such as `let t = 5;` or an `if`. Curly braces in the markup take exactly one expression: anything you could write on the right of `const x = …`. Svelte works it out and shows the result as text. Only the part inside the braces is worked out; text around them stays as written. In the example, the paragraph shows 4 apples cost 12 EUR. A statement in braces, such as `{if (a) b}`, doesn\'t compile: statements belong in the script.',
          code: L('<script>', '  const apples = 4;', '  const price = 3;', '</script>', '', '<p>{apples} apples cost {apples * price} EUR</p>'),
          verify: { text: '4 apples cost 12 EUR' },
        },
        {
          kind: 'explain',
          title: 'Properties and methods',
          text: 'Many values carry information and tools of their own, reached with a dot. A property is a value stored on another value: `word.length` is the number of letters in a string, `items.length` the number of items in an array. A method is a function stored on a value, so you call it with parentheses: `word.toUpperCase()` gives the word in capitals, and `items.join(\' + \')` joins an array\'s items into one string with the text you pass between each pair. These three give a new value and leave the original alone (`push`, which you met in JavaScript, is different: it changes the array). The example shows 6 letters: SVELTE and pen + ink + pad (3 things).',
          code: L('<script>', "  const word = 'svelte';", "  const items = ['pen', 'ink', 'pad'];", '</script>', '', '<p>{word.length} letters: {word.toUpperCase()}</p>', "<p>{items.join(' + ')} ({items.length} things)</p>"),
          verify: { text: '6 letters: SVELTE pen + ink + pad (3 things)' },
        },
        {
          kind: 'explain',
          title: 'Choosing with ? :',
          text: 'The conditional operator picks one of two values: `condition ? whenTrue : whenFalse`. JavaScript checks the condition; if it is true, the whole expression gives the value after `?`, otherwise the value after `:`. Read `count === 1 ? \'item\' : \'items\'` as "if count is 1, then \'item\', otherwise \'items\'". Because it produces a value, it is an expression, so it can go in braces where an `if` statement can\'t. Here `count` is 1, so the paragraph shows 1 item; if it were 3, it would show 3 items.',
          code: L('<script>', '  const count = 1;', '</script>', '', "<p>{count} {count === 1 ? 'item' : 'items'}</p>"),
        },
        {
          kind: 'explain',
          title: 'Inside attributes',
          text: 'Attribute values can be computed too. Mix braces into quoted text, as in `href="/users/{user}"`, which builds /users/kim, or use braces alone as the whole value, as in `data-state={status}`. When an attribute has the same name as the variable that holds its value, `src={src}` can be shortened to `{src}`, as the image here does. Two kinds of name show up a lot. `aria-label` gives an element a name that screen readers, software that reads a page aloud, announce: a button showing only "x" needs one. A name starting with `data-` is yours to invent, to store a value such as open that styles and code can read. The button here has aria-label Remove kim and data-state open.',
          code: L('<script>', "  const user = 'kim';", "  const src = '/avatars/kim.png';", "  const status = 'open';", '</script>', '', '<a href="/users/{user}">Profile of {user}</a>', '<img {src} alt="Avatar of {user}" />', '<button aria-label="Remove {user}" data-state={status}>x</button>'),
          verify: { html: '<a href="/users/kim">Profile of kim</a><img src="/avatars/kim.png" alt="Avatar of kim"><button aria-label="Remove kim" data-state="open">x</button>' },
        },
        {
          kind: 'explain',
          title: 'How values become text',
          text: 'Whatever the braces produce is turned into text. Numbers show their digits, and `true` and `false` show as those words. `null`, `undefined` and an empty string `\'\'` show nothing at all. Text is shown exactly as it is and never read as HTML: if `name` holds `<b>Ann</b>`, the page shows those angle brackets, not bold text, which protects the page from text a user typed. An attribute such as `disabled` is either on or off: `disabled={soldOut}` leaves the button enabled when `soldOut` is false. Other attributes are left out only for `null` or `undefined`. The example shows Done: true, missing: [].',
          code: L('<script>', "  const name = '<b>Ann</b>';", '  const gone = undefined;', '  const soldOut = false;', '</script>', '', '<p>Hello {name}</p>', '<p>Done: {true}, missing: [{gone}]</p>', '<button disabled={soldOut}>Buy</button>'),
          verify: { text: 'Hello <b>Ann</b> Done: true, missing: [] Buy' },
        },
        {
          kind: 'watch',
          text: 'Press "Render the snippet" and match each piece of text to the expression that made it: `name.toUpperCase()` gives ADA, `items.length * price` gives 8, and `? :` picks Free delivery because there are 2 items. The picture file doesn\'t exist in this preview, so you may see a broken-image icon or its `alt` text; both its `src` and `alt` were built from `name`.',
        },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            '`{expression}` shows the value of one expression as text.',
            'Properties (`.length`) and methods (`.toUpperCase()`, `.join(sep)`) work in braces.',
            '`a ? b : c` chooses between two values; statements such as `if` belong in the script.',
            'Braces work in attribute values, such as `aria-label` and `data-` ones; `{src}` is short for `src={src}`.',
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
      {
        key: 'e',
        type: 'fill_blank',
        prompt: `Fill the blanks, using the variable, so the link goes to \`/books/dune\` and its aria-label reads \`Read dune\`.\n\n${F(exprE)}`,
        answerKey: {
          blanks: [
            ['{slug}', '{ slug }'],
            ['{slug}', '{ slug }'],
          ],
        },
        difficulty: 3,
        hints: ['Braces can sit inside quoted attribute text, and they hold the variable name.'],
        verify: { html: '<a href="/books/dune" aria-label="Read dune">Open</a>' },
      },
      {
        key: 'f',
        type: 'multi_select',
        prompt: "In each choice, `name` is `'<b>Ann</b>'`, `gone` is `undefined`, `flag` is `false` and `zero` is `0`. Select every paragraph that shows some visible text.",
        choices: ['`<p>{name}</p>`', '`<p>{gone}</p>`', '`<p>{flag}</p>`', '`<p>{zero}</p>`', "`<p>{''}</p>`"],
        answerKey: { correct: [0, 2, 3] },
        difficulty: 3,
        hints: ['Only `null` and `undefined` show nothing; the empty text `\'\'` has no letters to show.'],
        verify: {
          checks: [
            { files: app("<script>const name = '<b>Ann</b>';</script><p>{name}</p>"), html: '<p>&lt;b&gt;Ann&lt;/b&gt;</p>' },
            { files: app('<script>const gone = undefined;</script><p>{gone}</p>'), html: '<p></p>' },
            { files: app('<script>const flag = false;</script><p>{flag}</p>'), html: '<p>false</p>' },
            { files: app('<script>const zero = 0;</script><p>{zero}</p>'), html: '<p>0</p>' },
            { files: app("<p>{''}</p>"), html: '<p></p>' },
          ],
        },
      },
      {
        key: 'g',
        type: 'short_answer',
        prompt: `What is the value of the button's \`aria-label\` attribute, as the browser sees it?\n\n${F(exprG)}`,
        answerKey: { accept: ['Remove lamp, 4 left'], match: 'exact' },
        difficulty: 4,
        hints: ['Work out each pair of braces and leave the text between them as written.'],
        verify: { checks: [{ files: app(exprG), html: '<button aria-label="Remove lamp, 4 left" data-state="many">x</button>' }] },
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
      sources: [mdn('Learn_web_development/Core/Styling_basics/What_is_CSS', 'What is CSS?'), tut('styling', 'Styling'), docs('scoped-styles', 'Scoped styles'), docs('global-styles', ':global')],
      steps: [
        {
          kind: 'explain',
          title: 'CSS: rules for how things look',
          text: 'CSS describes how elements look, as a list of rules. A rule starts with a selector, which picks the elements to style, followed by a declaration block in curly braces. Each declaration inside it is a property, a colon, a value and a semicolon: `color: teal;` sets the property `color` to the value `teal`. The rule in the example makes every paragraph teal, with text 18 pixels (`px`, the dots a screen is made of) in size. Others you will meet: `font-weight: bold`, `font-style: italic` and `text-decoration: line-through` (crossed out). On an ordinary web page, every rule applies to the whole page. In a Svelte component, as this lesson shows, a rule stays inside its component.',
          code: L('<p>A paragraph</p>', '', '<style>', '  p {', '    color: teal;', '    font-size: 18px;', '  }', '</style>'),
        },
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
          title: 'Selecting by class',
          text: 'A selector that is a tag name, such as `p`, picks every element of that kind. More often you label elements with a class: the attribute `class="price"` gives an element the label price, and the selector `.price`, a dot and the class name, picks every element with that label. An element can have several classes separated by spaces, `class="price sale"`, and `.price.sale`, with no space, picks only elements that have both. Name classes after what an element is (`.price`, `.warning`), not how it looks. In the example both prices are bold, and only the sale price is crimson.',
          code: L('<p class="price">10 EUR</p>', '<p class="price sale">8 EUR</p>', '', '<style>', '  .price { font-weight: bold; }', '  .price.sale { color: crimson; }', '</style>'),
        },
        {
          kind: 'explain',
          title: 'Only this component',
          text: 'Rules in a component\'s `<style>` block apply only to elements written in that same file, so short selectors such as `p` are safe, and two components can each have a different `.note`. A `<p>` inside a child component is written in the child\'s file, so the parent\'s `p` rule doesn\'t reach it. Svelte does this when it compiles: it makes up a class such as `svelte-1abc2de`, adds it to the matching elements, and rewrites `.note` to `.note.svelte-1abc2de`, as the comments show (a comment is a note the browser ignores: `<!-- -->` in HTML, `/* */` in CSS). If no element matches a selector, Svelte warns "Unused CSS selector" and drops the rule. A warning is a note: the component still runs.',
          code: L('<p class="note">Saved</p>', '<!-- on the page: <p class="note svelte-1abc2de">Saved</p> -->', '', '<style>', '  /* compiled to .note.svelte-1abc2de */', '  .note { color: green; }', '</style>'),
        },
        {
          kind: 'explain',
          title: 'Styling a state',
          text: 'How an element looks often depends on its state. The script can choose a class, as in `class={done ? \'done\' : \'todo\'}`, while the look stays in the `<style>` block; the element still gets the generated class, so these rules stay scoped. The markup can also carry a value in an attribute, and an attribute selector picks on it: `[data-state="open"]` matches elements whose `data-state` is exactly open; a value such as opened doesn\'t match. A pseudo-class adds a condition the browser tracks: `button:hover` matches a button only while the pointer is over it. Here the first paragraph is crossed out, and the button is teal, crimson under the pointer.',
          code: L('<script>', '  const done = true;', '</script>', '', "<p class={done ? 'done' : 'todo'}>Water the plants</p>", '<button data-state="open">Menu</button>', '', '<style>', '  .done { text-decoration: line-through; }', '  .todo { font-weight: bold; }', '  [data-state="open"] { color: teal; }', '  button:hover { color: crimson; }', '</style>'),
        },
        {
          kind: 'explain',
          title: 'Custom properties',
          text: 'A custom property is a value you name yourself. Its name starts with two dashes: `--accent: crimson;` stores crimson under that name. Where a value is expected, `var(--accent)` reads it back, so a colour used in many rules is changed in one place. Custom properties are inherited: an element uses the value set on itself or on the nearest element around it. In the example `.list` sets `--accent`, so both items are crimson. The paragraph is outside the list, has no `--accent`, and uses the fallback after the comma in `var(--accent, gray)`: gray.',
          code: L('<ul class="list">', '  <li>Tea</li>', '  <li>Cake</li>', '</ul>', '<p>Outside</p>', '', '<style>', '  .list { --accent: crimson; }', '  li { color: var(--accent, gray); }', '  p { color: var(--accent, gray); }', '</style>'),
        },
        {
          kind: 'explain',
          title: 'Global on purpose',
          text: 'Sometimes you do want a rule for the whole page, for example to remove the space around `<body>`. Wrap the selector in `:global(...)` and Svelte leaves it unscoped: `:global(body)` matches the page\'s body element, and `:global(p)` would style every paragraph on the page, in every component. Use it rarely. Scoped styles are what keep components from changing each other by accident. In the example, the body rule is global; the `p` rule, which sets `line-height`, the space between lines, is still scoped to this component.',
          code: L('<p>Text</p>', '', '<style>', '  :global(body) { margin: 0; }', '  p { line-height: 1.5; }', '</style>'),
        },
        {
          kind: 'watch',
          text: 'Press "Render the snippet". The first paragraph is italic because it has the class `note`. The second gets its class from an expression: `urgent` is true, so its class is `urgent` and it shows in bold crimson. Nothing outside this component changes.',
        },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            '`<style>` rules apply to this component\'s own markup only, using a generated class.',
            "They don't reach into child components; `:global(...)` styles the whole page.",
            'Unused selectors are dropped with a warning, which is a note, not an error.',
            '`[data-state="open"]`, `:hover` and `var(--name)` style by state and shared values.',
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
        prompt: `The first paragraph should be italic, but it isn't, and Svelte warns \`Unused CSS selector ".intros"\`. Click a line you could change to fix it.\n\n${F(styleD)}`,
        answerKey: { lines: [1, 5] },
        difficulty: 3,
        hints: ['Compare the class in the markup with the selector, letter by letter.'],
        verify: {
          fix: { line: 5, text: '  .intro { font-style: italic; }' },
          intended: { html: '<p class="intro svelte-n50uah">Welcome back</p><p>Three new messages</p>' },
          reasoning: 'Changing line 1 to class="intros" is the other valid fix: the selector then matches the paragraph (the build runs the line 5 fix; the line 1 fix was run by hand and also gives the intended result).',
        },
      },
      {
        key: 'e',
        type: 'mcq',
        prompt: `Which paragraphs are crimson?\n\n${F(styleE)}`,
        choices: ['Only "Two"', '"One" and "Two"', '"Two" and "Three"', 'All three'],
        answerKey: { correct: 0 },
        difficulty: 3,
        hints: ['`.tile.hot`, with no space, needs both classes on the same element.'],
        verify: {
          checks: [{ files: app(styleE), html: '<p class="tile svelte-n50uah">One</p><p class="tile hot svelte-n50uah">Two</p><p class="hot">Three</p>' }],
          reasoning: 'The compiled selector .tile.hot.svelte-n50uah matched only "Two" when run against the rendered page in jsdom (querySelectorAll); the other paragraphs lack one of the classes. Svelte MDN: compound selector matches elements with both classes.',
        },
      },
      {
        key: 'f',
        type: 'multi_select',
        prompt: `Select every paragraph that is crimson.\n\n${F(styleF)}`,
        choices: ['"One"', '"Two"', '"Three"', '"Four"', '"Five"'],
        answerKey: { correct: [0, 3] },
        difficulty: 3,
        hints: ['`[data-state="open"]` matches the attribute `data-state` only when its whole value is open.'],
        verify: {
          checks: [
            {
              files: app(styleF),
              html: '<p data-state="open" class="svelte-n50uah">One</p><p data-state="closed">Two</p><p data-state="opened">Three</p><p data-state="open" class="svelte-n50uah">Four</p><p class="open">Five</p>',
            },
          ],
          reasoning: 'The compiled selector [data-state="open"].svelte-n50uah matched exactly "One" and "Four" in jsdom (querySelectorAll). MDN attribute selectors: [attr=value] matches an attribute whose value is exactly value.',
        },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: `Select every item that ends up crimson.\n\n${F(styleG)}`,
        choices: ['"Soup"', '"Stew"', '"Salad"', '"Open daily"'],
        answerKey: { correct: [0, 2] },
        difficulty: 4,
        hints: ['A custom property is inherited from the nearest element that sets it; the paragraph is not inside the list.'],
        verify: {
          checks: [
            {
              files: app(styleG),
              html: '<ul class="menu svelte-n50uah"><li class="svelte-n50uah">Soup</li><li class="special svelte-n50uah">Stew</li><li class="svelte-n50uah">Salad</li></ul><p class="svelte-n50uah">Open daily</p>',
            },
          ],
          reasoning: 'Custom properties inherit (MDN, Using CSS custom properties): Soup and Salad inherit --tint: crimson from .menu, Stew sets its own teal, the paragraph is outside the list and takes the gray fallback. Computed colours confirmed in a real browser, see docs/audit/fixes/WP-SV-0.md.',
        },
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
      sources: [
        tut('dom-events', 'DOM events'),
        docs('basic-markup', 'Basic markup'),
        mdn('Web/JavaScript/Reference/Functions/Arrow_functions', 'Arrow function expressions'),
        mdn('Learn_web_development/Core/Scripting/Events', 'Introduction to events'),
      ],
      steps: [
        {
          kind: 'explain',
          title: 'Events: code that runs later',
          text: 'So far everything ran once: the script runs when the component is created, and the markup shows the result. Pages also react to people. A click, a key press or typing in a box is an event, and you can ask the browser to run a function when one happens. In Svelte you write an attribute named after the event, such as `onclick`, and give it a function. Creating the component doesn\'t run that function. The browser calls it later, each time the user clicks, and never if nobody does. In the example, Script runs once is printed straight away; Clicked! appears only when you click.',
          code: L('<script>', "  console.log('Script runs once');", '  function clicked() {', "    console.log('Clicked!');", '  }', '</script>', '', '<button onclick={clicked}>Click me</button>'),
          verify: { actions: click(1), logs: 'Script runs once\nClicked!' },
        },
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
          text: 'A function name without parentheses, `shout`, is the function itself: a value you can hand over, like a number. With parentheses, `shout()` is a call: it runs the function now and gives back its result. `onclick` needs the function, so that the browser can call it on each click, which is why the example writes `onclick={shout}`, and each click prints HEY. Writing `onclick={shout()}` instead runs `shout` once, while the page is being built, and gives the button its result, `undefined`, so later clicks do nothing. A function given to an event attribute is called an event handler.',
          code: L('<script>', '  function shout() {', "    console.log('HEY');", '  }', '</script>', '', '<button onclick={shout}>Shout</button>'),
          verify: { actions: click(2), logs: 'HEY\nHEY' },
        },
        {
          kind: 'explain',
          title: 'Arrow functions',
          text: 'An arrow function is a short way to write a function right where you need it. `(n) => n * 2` takes a parameter `n` and returns `n * 2`: the parameters go in parentheses before `=>`, and the expression after it is the result. With no parameters you write `() => …`. Like any function, writing one doesn\'t run it. So `() => hi()` is a function that calls `hi` when it is itself called, while `() => hi` only returns the function `hi` without calling it. In the example, `double(4)` prints 8, then `hello()` prints Hello.',
          code: L('<script>', '  const double = (n) => n * 2;', "  const hello = () => console.log('Hello');", '  console.log(double(4));', '  hello();', '</script>'),
          verify: { logs: '8\nHello' },
        },
        {
          kind: 'explain',
          title: 'Passing arguments',
          text: 'Often the handler needs information, such as which person to greet. `onclick={greet(\'Ada\')}` would call `greet` straight away, so wrap the call in an arrow function: `onclick={() => greet(\'Ada\')}`. The arrow function is a new function created right there. The button calls it on each click, and it then calls `greet` with your argument. Each button can wrap a different call while sharing one `greet` function: in the example, the first button prints Hi, Ada and the second Hi, Bo.',
          code: L('<script>', '  function greet(name) {', "    console.log('Hi, ' + name);", '  }', '</script>', '', "<button onclick={() => greet('Ada')}>Greet Ada</button>", "<button onclick={() => greet('Bo')}>Greet Bo</button>"),
        },
        {
          kind: 'explain',
          title: 'The event object',
          text: 'The browser calls a handler with one argument: an event object describing what happened. `event.type` is the kind of event, such as "click", and `event.target` is the element it happened on. JavaScript ignores an argument a function has no parameter for, so most click handlers leave the parameter out. Other events work the same way: `oninput` fires each time the user types in an `<input>`, the HTML element for a text box, where `event.target.value` is the text typed so far, and `onkeydown` fires on a key press. In the example, typing "hi" prints h, then hi; clicking the button prints click.',
          code: L('<input oninput={(event) => console.log(event.target.value)} />', '<button onclick={(event) => console.log(event.type)}>Which event?</button>'),
        },
        {
          kind: 'explain',
          title: 'Buttons for actions',
          text: 'Put click handlers on `<button>` elements, not on paragraphs or other text. A button can be reached with the Tab key and pressed with Enter or Space, so people who use a keyboard or a screen reader can use it too; a clickable paragraph, heading or list item can\'t be reached that way. A button also looks like something to press, so people know it does something. The example uses a named function, `save`, which is the clearest choice when the handler needs no arguments.',
          code: L('<script>', '  function save() {', "    console.log('saved');", '  }', '</script>', '', '<button onclick={save}>Save</button>'),
        },
        {
          kind: 'watch',
          text: 'Press "Render the snippet", then click each button in the preview. Nothing is printed until you click. Each `console.log` from a handler then appears in a box under the preview, one line per click: Say hello prints Hello!, and Greet Ada prints Hi, Ada.',
        },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            '`onclick={fn}` makes the browser call `fn` later, on every click.',
            'Pass a function, not a call: `{fn}`, not `{fn()}`.',
            'An arrow function such as `() => fn(x)` wraps a call that needs arguments.',
            'The handler receives an event object; most click handlers ignore it.',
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
        answerKey: { blanks: [['() =>', '()=>', '(e) =>', '(e)=>', '(event) =>', '(event)=>', 'e =>', 'e=>', '_ =>', '_=>', '(_) =>', '(_)=>']] },
        difficulty: 2,
        hints: ['The button needs a function that calls `add(5)`, not the result of calling it. Any function that ignores its argument works.'],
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
      {
        key: 'e',
        type: 'short_answer',
        prompt: `The user types \`a\` into the box, then \`b\`, so the box holds \`ab\`. What is the last line printed?\n\n${F(inputCode)}`,
        answerKey: { accept: ['AB'], match: 'exact' },
        difficulty: 3,
        hints: ['`oninput` runs after each typed letter, and `event.target.value` is everything in the box so far.'],
        verify: { checks: [{ files: app(inputCode), actions: [{ input: 'input', value: 'a' }, { input: 'input', value: 'ab' }], logs: 'A\nAB' }] },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: 'A page needs a Save action that someone who uses only the keyboard (Tab to reach it, Enter to press it) can trigger. Which element should carry `onclick={save}`?',
        choices: ['`<p>`', '`<button>`', '`<h1>`', '`<li>`'],
        answerKey: { correct: 1 },
        difficulty: 3,
        hints: ['Which of these can be reached with the Tab key?'],
        verify: {
          reasoning:
            'Run in Chrome (Playwright, 2026-10-21): pressing Tab then Enter four times over a page with onclick on a p, h1, li and button fired only the button handler (3 times: Tab 1-3 skip the non-focusable elements and land on it). MDN button element: a button is "activated by a user with a mouse, keyboard, finger, voice command, or other assistive technology".',
        },
      },
      {
        key: 'g',
        type: 'short_answer',
        prompt: `What number does the paragraph show?\n\n${F(areaCode)}`,
        answerKey: { accept: ['14'], match: 'number' },
        difficulty: 3,
        hints: ['Call the arrow function twice, once for each pair of numbers, then add the results.'],
        verify: { checks: [{ files: app(areaCode), text: '14' }] },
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
      sources: [tut('state', 'Your first rune'), docs('what-are-runes', 'What are runes?'), docs('$state', '$state')],
      steps: [
        {
          kind: 'explain',
          title: 'State: what the page remembers',
          text: 'Most pages change while you use them: a counter goes up, a menu opens. The values that change over time and decide what is on screen are called state. Svelte\'s job is to keep the page in step with your state: you change a variable and the page follows, without writing code to find and update the right element. You mark a variable as state with `$state`, which is a rune: a keyword built into Svelte, starting with `$`. Runes look like function calls but are instructions to the compiler, so they only work in Svelte files: `.svelte`, and modules named `.svelte.js` or `.svelte.ts`. In the example, each click flips `open`, and the button text follows.',
          code: L('<script>', '  let open = $state(false);', '  function toggle() {', '    open = !open;', '  }', '</script>', '', "<button onclick={toggle}>{open ? 'Close' : 'Open'} menu</button>"),
        },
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
          title: 'Why a plain let stays put',
          text: 'The markup is first drawn from the values the variables have when the component is created. A click handler can change a variable later, but with a plain `let` nothing tells Svelte to draw that part again, so the page keeps showing the old value. In the example, each click really does add 1 to `n`, yet the button keeps saying Clicks: 0, and Svelte warns that `n` is updated but not declared with `$state`; a warning is a note, and the component still runs. This is the rule in runes mode, which this course always uses: a component that uses any rune, like `$state` for `label` here, is in runes mode. (Older Svelte code without runes worked differently.)',
          code: counterGuess,
        },
        {
          kind: 'explain',
          title: 'Declare it with $state',
          text: 'To make a variable state, wrap its starting value in `$state(...)`: `let likes = $state(0);`. Use `let`, not `const`, because state is meant to change. The variable still holds an ordinary value, here a number you read and change as usual. What changes is behind the scenes: Svelte now knows which parts of the markup read `likes`, and redraws exactly those whenever `likes` gets a new value. This is the plain-`let` example fixed: each click now updates the label, Likes: 1, Likes: 2, and so on.',
          code: L('<script>', '  let likes = $state(0);', '</script>', '', '<button onclick={() => likes++}>Likes: {likes}</button>'),
        },
        {
          kind: 'explain',
          title: 'Change it like any variable',
          text: 'There is no special function for updating state: use `=`, `+=`, `++` or `!` as on any variable, usually inside an event handler. Svelte updates the page after your handler finishes. To set a value on a click, wrap the assignment in an arrow function, as in `() => (name = \'Ada\')`; the parentheses around the assignment are optional and only make it easier to read. `lit = !lit` flips between true and false, which is how a switch works. Here the paragraph starts as Hello, nobody. The light is off. and follows each button.',
          code: L('<script>', "  let name = $state('nobody');", '  let lit = $state(false);', '</script>', '', "<button onclick={() => (name = 'Ada')}>Set name</button>", '<button onclick={() => (lit = !lit)}>Switch</button>', "<p>Hello, {name}. The light is {lit ? 'on' : 'off'}.</p>"),
          verify: { actions: [{ click: 'button:nth-of-type(2)' }], texts: ['Set name Switch Hello, nobody. The light is off.', 'Set name Switch Hello, nobody. The light is on.'] },
        },
        {
          kind: 'explain',
          title: 'Several pieces of state',
          text: 'A component can have as many state variables as it needs, holding any kind of value: numbers, text, true or false, arrays. Each change redraws only the parts of the markup that read that variable. In the example, the button reads `likes`, and the paragraph reads `comment`, which the text box updates on every key: the `oninput` handler copies `event.target.value`, the text typed so far, into `comment`. Clicking the button leaves the paragraph alone; typing leaves the button alone.',
          code: L('<script>', '  let likes = $state(0);', "  let comment = $state('');", '</script>', '', '<button onclick={() => likes++}>Likes: {likes}</button>', '<input oninput={(event) => (comment = event.target.value)} />', '<p>{comment.length} characters</p>'),
        },
        {
          kind: 'watch',
          text: 'Press "Render the snippet" and click the first button a few times in the preview. Its label counts up, and after the third click the paragraph changes to That is a lot of clicks, because both read `count`. Then press Reset: `count` goes back to 0 and both follow.',
        },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            'State is a value that changes and decides what the page shows.',
            '`let x = $state(start)` makes a variable the page follows.',
            'Change it as usual (`x++`, `x = 0`, `x = !x`); the markup updates.',
            'In runes mode, a plain `let` never updates the page.',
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
      {
        key: 'e',
        type: 'short_answer',
        prompt: `The user clicks Star, Visit, Star, Visit, Visit. What does the paragraph show?\n\n${F(counterE)}`,
        answerKey: { accept: ['Stars: 2', 'Stars:2'], match: 'text' },
        difficulty: 3,
        hints: ['Only `stars` is read by the paragraph; clicks that change `visits` leave it alone.'],
        verify: {
          checks: [
            {
              files: app(counterE),
              actions: [{ click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(1)' }, { click: 'button:nth-of-type(2)' }, { click: 'button:nth-of-type(2)' }],
              text: 'Star Visit Stars: 2',
            },
          ],
        },
      },
      {
        key: 'f',
        type: 'multi_select',
        prompt: `Clicking the first button changes nothing on screen, and the second button never resets the count. Select every change that is needed to make both buttons work.\n\n${F(counterF)}`,
        choices: [
          '`let count = 0;` becomes `let count = $state(0);`',
          '`onclick={reset()}` becomes `onclick={reset}`',
          '`onclick={add}` becomes `onclick={add()}`',
          '`let count = 0;` becomes `const count = 0;`',
          '`count += 1;` becomes `count++;`',
        ],
        answerKey: { correct: [0, 1] },
        difficulty: 4,
        hints: ['Two separate bugs: one variable the page cannot follow, and one handler that is a call instead of a function.'],
        verify: {
          checks: [
            { files: app(counterF), actions: capActions, texts: [capText(0), capText(0), capText(0), capText(0)] },
            { files: app(withA(counterF)), actions: capActions, texts: [capText(0), capText(1), capText(2), capText(2)] },
            { files: app(withB(counterF)), actions: capActions, texts: [capText(0), capText(0), capText(0), capText(0)] },
            { files: app(withB(withA(counterF))), actions: capActions, texts: [capText(0), capText(1), capText(2), capText(0)] },
            { files: app(withB(withA(counterF)).replace('onclick={add}', 'onclick={add()}')), actions: capActions, texts: [capText(0), capText(0), capText(0), capText(0)] },
            { files: app(counterF.replace('let count = 0;', 'const count = 0;')), error: 'constant' },
            { files: app(withB(withA(counterF)).replace('count += 1;', 'count++;')), actions: capActions, texts: [capText(0), capText(1), capText(2), capText(0)] },
          ],
          reasoning: 'Only the first two changes together make both buttons work: the others either break the file (const cannot be assigned, add() is a call) or change nothing visible (count++ is the same as count += 1).',
        },
      },
    ],
  },
];

export default entries;
