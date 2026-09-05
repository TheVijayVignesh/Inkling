// Primer (2026-10-14): reading before lesson 1 of the Svelte track. How a web page gets to the screen, what HTML, CSS,
// JavaScript and the DOM are, and what a framework like Svelte does about it. Explain pages, then self-checks (never
// scored), then a recap; code samples are compiled and mounted by build-stage1.mjs. Facts follow MDN and svelte.dev.
const L = (...lines) => lines.join('\n');
const app = (code) => ({ 'App.svelte': code });
const explain = (title, text, code, verify) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(verify ? { verify } : {}) });

const byHand = L(
  '<script>',
  '  function update() {',
  "    const p = document.querySelector('p');",
  "    p.textContent = 'Clicked!';",
  '  }',
  '</script>',
  '',
  '<p>Waiting</p>',
  '<button onclick={update}>Click</button>',
);
const declared = L('<script>', "  let message = $state('Waiting');", '</script>', '', '<p>{message}</p>', "<button onclick={() => (message = 'Clicked!')}>Click</button>");

export default {
  id: 'svelte-primer',
  title: 'How web pages work',
  blurb: 'Before the first lesson: how a page reaches your screen, what HTML, CSS, JavaScript and the DOM each do, and what Svelte adds. Assumes JavaScript Chapter 0.',
  minutes: 20,
  steps: [
    explain(
      'From address to page',
      'When you open a web address, your browser (the client) sends a request over the internet to a computer that stores the site (the server). The server answers with files: HTML, CSS and JavaScript, plus images and other assets. The browser reads those files and builds the page you see. Everything that happens after that, such as a menu opening when you click, happens inside your browser, run by the JavaScript it downloaded. Svelte is a tool for writing that part: the page and how it reacts.',
    ),
    explain(
      'Three languages, three jobs',
      'Each file type has one job. HTML says what is on the page: headings, paragraphs, buttons, images. CSS says how those things look: colours, sizes, spacing, layout. JavaScript says what the page does: it reacts to clicks and typing, fetches new data, and changes what is shown. You already know some JavaScript from its Chapter 0. The first Svelte lessons teach the HTML and CSS you need, one piece at a time; this primer gives you the big picture first.',
    ),
    explain(
      'HTML is a tree of elements',
      'HTML is written as elements: an opening tag such as `<p>`, the content, and a closing tag `</p>`. Elements go inside other elements, so a page forms a tree: the whole page contains a list, the list contains items, an item contains a link. In the example, the `<ul>` list contains two `<li>` items, and the second item contains a `<strong>` element. The browser shows the content and never the tags. The first lesson explains elements, tags and attributes in detail.',
      L('<h1>Shopping</h1>', '<ul>', '  <li>Bread</li>', '  <li>Milk <strong>(urgent)</strong></li>', '</ul>'),
      { text: 'Shopping Bread Milk (urgent)' },
    ),
    explain(
      'The DOM: the page as objects',
      'When the browser reads HTML, it builds the Document Object Model, or DOM: the same tree, but made of objects that JavaScript can read and change. Every element becomes an object with properties, such as `textContent`, the text inside it. `document` is the object for the whole page, and `document.querySelector(\'p\')` finds the first `<p>` element in it. Changing an object in the DOM changes the screen straight away: set `textContent` and the new text appears.',
    ),
    explain(
      'Changing the page by hand',
      'Here is the plain way to make a page react, with no help from Svelte: when the button is clicked, `update` finds the paragraph in the DOM and sets its text to Clicked! This works, but your code has to remember which element shows which value and update each one itself. On a real page, with dozens of values shown in many places, that bookkeeping grows quickly, and forgetting one place leaves the page showing something out of date.',
      byHand,
      { actions: [{ click: 'button' }], texts: ['Waiting Click', 'Clicked! Click'] },
    ),
    explain(
      'What Svelte does instead',
      'With Svelte you describe what the page should show for the current values, and Svelte keeps the DOM in step for you. In the example, the paragraph shows `{message}`; clicking changes `message`, and Svelte updates the paragraph. Your code never touches the DOM. The `$state(...)` around the starting value tells Svelte this value can change; Chapter 0 explains it step by step. Svelte is a compiler: before the page reaches the browser, it turns this into plain JavaScript that does the DOM updates.',
      declared,
      { actions: [{ click: 'button' }], texts: ['Waiting Click', 'Clicked! Click'] },
    ),
    explain(
      'Components',
      'A Svelte app is built from components: self-contained pieces such as a button, a product card or a menu. Each component is one `.svelte` file holding its own HTML, CSS and JavaScript, and components can contain other components, so an app is a tree of them, starting from one root component. Splitting a page this way keeps each piece small enough to understand. Chapter 0 works with one component at a time; Chapter 1 combines them.',
      L('<script>', "  import Header from './Header.svelte';", '</script>', '', '<Header />', '<p>The rest of the page.</p>'),
    ),
    explain(
      'Which JavaScript you need, and when',
      'Svelte code is JavaScript plus a few additions, so each Svelte chapter builds on JavaScript you have already learnt. Every chapter says which JavaScript chapters to do first. Svelte Chapter 0 needs only JavaScript Chapter 0, and teaches the few extra pieces it uses (such as arrow functions) itself. Later chapters need more: objects and arrays (JavaScript Chapter 3) for Chapters 1 and 2, promises (Chapter 4) from Chapter 3 on. Nothing is locked; the advice is there so every lesson makes sense.',
    ),
    explain(
      'How Svelte lessons work here',
      'Svelte lessons follow the same parts as all lessons: a warm-up guess (not scored), explanations, Watch it run, Watch out, a recap and the checks. Code examples can be rendered: press "Render the snippet" and a live preview appears, showing the component as an app would. You can click and type in the preview, and anything the code prints with `console.log` appears in a box under it. The Experiment console under each lesson lets you edit the component and render your own version.',
    ),
    {
      kind: 'selfcheck',
      prompt: 'You open a web page. Which part runs the page\'s JavaScript when you click a button?',
      choices: ['The server, for every click', 'Your browser', 'The DNS address book', 'Nothing: JavaScript only runs while the page loads'],
      correct: 1,
      reveal: 'The server sends the files once; after that, the JavaScript runs in your browser and reacts to your clicks. (Page: From address to page.)',
      verify: { reasoning: 'MDN How the web works: files are downloaded from the server to the client and run/rendered by the browser.' },
    },
    {
      kind: 'selfcheck',
      prompt: 'What is the DOM?',
      choices: ['A file the server sends next to the HTML', 'The browser\'s tree of objects for the page, which JavaScript can change', 'Another name for CSS', 'A Svelte feature'],
      correct: 1,
      reveal: 'The browser builds the DOM from the HTML. Changing it, for example setting `textContent`, changes what you see. (Page: The DOM.)',
      verify: { reasoning: 'MDN Introduction to the DOM: the DOM represents the page as a tree of nodes and objects that programs can change.' },
    },
    {
      kind: 'selfcheck',
      prompt: 'The button is clicked once. What does the paragraph show?',
      code: declared,
      choices: ['Waiting', 'Clicked!', 'message'],
      correct: 1,
      reveal: 'Clicking sets `message` to Clicked!, and Svelte updates the paragraph that shows `{message}`. (Page: What Svelte does instead.)',
      verify: { checks: [{ files: app(declared), actions: [{ click: 'button' }], texts: ['Waiting Click', 'Clicked! Click'] }] },
    },
    {
      kind: 'selfcheck',
      prompt: 'You want to start Svelte Chapter 1. Which JavaScript chapters does this primer suggest doing first?',
      choices: ['None', 'Chapter 0 only', 'Chapters 0 to 3', 'All of them'],
      correct: 2,
      reveal: 'Chapters 1 and 2 of Svelte use objects and arrays from JavaScript Chapter 3, so do JavaScript Chapters 0 to 3 first. (Page: Which JavaScript you need.)',
      verify: { reasoning: "content/svelte/src/chapters.mjs: chapter 1 needs { language: 'js', upTo: 3 }." },
    },
    {
      kind: 'recap',
      points: [
        'The server sends HTML, CSS and JavaScript; the browser builds the page and runs the JavaScript.',
        'HTML is the content, CSS the look, JavaScript the behaviour.',
        'The DOM is the page as a tree of objects; changing it changes the screen.',
        'Svelte lets you describe the page for the current values and keeps the DOM up to date.',
        'An app is a tree of components; each Svelte chapter says which JavaScript to learn first.',
      ],
    },
  ],
  sources: [
    { title: 'MDN: How the web works', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works' },
    { title: 'MDN: Introduction to the DOM', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model/Introduction' },
    { title: 'Svelte docs: Overview', url: 'https://svelte.dev/docs/svelte/overview' },
    { title: 'Svelte tutorial: Welcome to Svelte', url: 'https://svelte.dev/tutorial/svelte/welcome-to-svelte' },
  ],
};
