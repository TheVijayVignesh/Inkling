// Chapter 0 theory (M10 follow-up) for Svelte: an introduction before each warm-up guess, deeper explanation parts
// before "Watch it run", and further reading. Written against the official Svelte tutorial and docs (svelte.dev, links
// checked 2026-10-14); every code sample is compiled by the build.
const L = (...lines) => lines.join('\n');
const tut = (path, title) => ({ title: `Svelte tutorial: ${title}`, url: `https://svelte.dev/tutorial/svelte/${path}` });
const docs = (path, title) => ({ title: `Svelte docs: ${title}`, url: `https://svelte.dev/docs/svelte/${path}` });

export default {
  'svelte-file': {
    intro: {
      title: 'What Svelte is for',
      text: 'A web page is built from HTML (what is on the page), CSS (how it looks) and JavaScript (what it does). As pages grow, keeping those three in step gets hard. Svelte lets you build a page from components: small, self-contained pieces such as a button, a card or a menu, each written in one `.svelte` file that holds its own HTML, CSS and JavaScript. Svelte is a compiler: before the page reaches the browser, it turns each component into plain, efficient JavaScript.',
      code: L('<h1>Hello, world!</h1>', '<p>This whole file is a component.</p>'),
    },
    more: [
      {
        title: 'Components build pages',
        text: 'A page is a tree of components: an `App` component might contain a `Header`, a `ProductList` and a `Footer`, and the list contains many `ProductCard`s. Each component looks after one part of the page. You will learn to combine them in Chapter 1; for now every example is a single component, the whole page.',
      },
      {
        title: 'What the compiler checks',
        text: 'Because Svelte compiles your component, it catches some mistakes before anything runs: an unclosed tag, two `<script>` blocks, or a `{` without a matching `}` stop the build with an error that points at the line. Other mistakes, such as using a name the script never declared, only show up when the component runs.',
        code: L('<script>', "  const site = 'Inkling';", '</script>', '', '<footer>Made with Svelte for {site}</footer>'),
      },
    ],
    sources: [tut('welcome-to-svelte', 'Welcome to Svelte'), tut('your-first-component', 'Your first component'), docs('svelte-files', '.svelte files')],
  },
  'svelte-expressions': {
    intro: {
      title: 'Data in the markup',
      text: 'A page that only ever shows fixed text is not very useful: you want to show the user\'s name, today\'s total, the number of unread messages. In Svelte, curly braces in the markup are a hole you fill with JavaScript. Write `{name}` and Svelte puts the current value of `name` there as text. This is how the script and the markup talk to each other.',
      code: L('<script>', "  const name = 'world';", '</script>', '', '<h1>Hello {name}!</h1>'),
    },
    more: [
      {
        title: 'Text is escaped',
        text: 'Whatever you put in braces is shown as text, never run as HTML. If `name` holds `<b>Ann</b>`, the page shows those angle brackets literally. That protects your page from text a user typed. (Svelte has a special `{@html ...}` tag for the rare cases where you really need HTML; avoid it with user data.)',
        code: L('<script>', "  const name = '<b>Ann</b>';", '</script>', '', '<p>Hello {name}</p>'),
      },
      {
        title: 'Shorthand attributes',
        text: 'When an attribute and a variable have the same name, `src={src}` can be written as just `{src}`. It is a small saving you will see a lot in Svelte code.',
        code: L('<script>', "  const src = '/images/logo.png';", "  const alt = 'Inkling logo';", '</script>', '', '<img {src} {alt} />'),
      },
    ],
    sources: [tut('your-first-component', 'Your first component'), tut('dynamic-attributes', 'Dynamic attributes'), docs('basic-markup', 'Basic markup')],
  },
  'svelte-styles': {
    intro: {
      title: 'CSS in one paragraph',
      text: 'CSS describes how things look. A rule has a selector, which picks elements, and declarations, which set properties: `p { color: teal; }` makes paragraphs teal. Selectors can pick by tag (`p`), by class (`.note` matches `class="note"`) or by id. On a normal web page every rule applies to the whole page, so two people styling different parts can easily clash. Svelte solves that by scoping each component\'s styles to that component.',
      code: L('<p class="note">A note</p>', '<p>Plain text</p>', '', '<style>', '  .note { font-style: italic; color: teal; }', '</style>'),
    },
    more: [
      {
        title: 'Classes describe roles',
        text: 'Prefer classes that describe what an element is (`.warning`, `.price`) over styling bare tags. An element can have several classes separated by spaces (`class="price sale"`), and a rule like `.price.sale` matches only elements with both.',
        code: L('<p class="price">10 EUR</p>', '<p class="price sale">8 EUR</p>', '', '<style>', '  .price { font-weight: bold; }', '  .price.sale { color: crimson; }', '</style>'),
      },
      {
        title: 'Global on purpose',
        text: 'Sometimes you do want a page-wide rule, for example a default font. Wrap the selector in `:global(...)` and Svelte leaves it unscoped. Use it rarely: scoped styles are what keep components from interfering with each other.',
        code: L('<p>Text</p>', '', '<style>', '  :global(body) { margin: 0; }', '  p { line-height: 1.5; }', '</style>'),
      },
    ],
    sources: [tut('styling', 'Styling'), docs('scoped-styles', 'Scoped styles')],
  },
  'svelte-onclick': {
    intro: {
      title: 'Events: the user did something',
      text: 'Pages react to people: a click, a key press, typing in a box. The browser reports each of these as an event, and your code can listen for it. In Svelte you attach a listener with an attribute named after the event, such as `onclick` or `oninput`, and give it a function. When the event happens, the browser calls your function. This is the first time code runs later, in response to the user, rather than top to bottom.',
      code: L('<button onclick={() => console.log(\'clicked!\')}>Click me</button>'),
    },
    more: [
      {
        title: 'Other events',
        text: '`onclick` is one of many: `oninput` fires as the user types in a text box, `onkeydown` on a key press, `onsubmit` when a form is sent, `onmouseenter` when the pointer moves over an element. They all work the same way: the attribute takes a function.',
        code: L("<input oninput={(event) => console.log(event.target.value)} placeholder=\"Type here\" />"),
      },
      {
        title: 'Buttons for actions',
        text: 'Put click handlers on `<button>` elements, not on paragraphs or `<div>`s. Buttons can be reached with the Tab key and pressed with Enter or Space, so keyboard and screen-reader users can use them too; a clickable `<div>` can\'t.',
        code: L('<script>', '  function save() {', "    console.log('saved');", '  }', '</script>', '', '<button onclick={save}>Save</button>'),
      },
    ],
    sources: [tut('dom-events', 'DOM events'), docs('basic-markup', 'Basic markup: events')],
  },
  'svelte-counter': {
    intro: {
      title: 'State: what the page remembers',
      text: 'Most pages change while you use them: a counter goes up, a menu opens, a form shows an error. The values that change over time and decide what is on screen are called state. Svelte\'s job is to keep the screen in step with your state, so you change a variable and the page follows, without writing code to find and update the right element yourself. You tell Svelte which variables are state with the `$state` rune.',
      code: L('<script>', '  let open = $state(false);', '</script>', '', '<button onclick={() => (open = !open)}>{open ? \'Close\' : \'Open\'} menu</button>'),
    },
    more: [
      {
        title: 'What a rune is',
        text: 'Runes are keywords that start with `$` and look like function calls: `$state`, `$derived`, `$effect`. They are instructions to the Svelte compiler, not ordinary functions, so they only work inside `.svelte` files (and `.svelte.js` modules). You will meet `$derived` and `$effect` in Chapter 2.',
      },
      {
        title: 'Several pieces of state',
        text: 'A component can have as many state variables as it needs, of any type: numbers, text, booleans, lists. Each change updates only the parts of the markup that use that variable.',
        code: L('<script>', '  let likes = $state(0);', "  let comment = $state('');", '</script>', '', '<button onclick={() => likes++}>♥ {likes}</button>', '<input oninput={(e) => (comment = e.target.value)} />', '<p>{comment.length} characters</p>'),
      },
    ],
    sources: [tut('state', 'Your first rune: $state'), docs('$state', '$state')],
  },
};
