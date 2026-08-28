// Fuller explanations for the Chapter 0 parts (M10 follow-up). Keyed by concept, then by the part's title; the code
// samples stay as they are. Facts follow the Svelte tutorial and docs (svelte.dev).
export default {
  'svelte-file': {
    'Three parts':
      'A component file usually has three sections. The `<script>` block holds JavaScript: variables, functions and imports. The markup, everything outside the script and style blocks, is HTML describing what appears on the page. The `<style>` block holds CSS for this component. All three are optional, and their order doesn\'t matter to Svelte, but script, markup, style is the convention. When the app is built, Svelte compiles the file into JavaScript that creates these elements, fills in the values and keeps them up to date.',
    'The markup is HTML':
      'The markup is ordinary HTML, so everything you know (or will learn) about HTML applies: headings `<h1>`–`<h6>`, paragraphs `<p>`, lists `<ul>`/`<li>`, links `<a href>`, images, buttons and form fields. Tags must be properly closed and nested, or the compiler stops with an error. A component is a piece of a page, so it has no `<html>`, `<head>` or `<body>`: the app provides those. Svelte adds a few extras to HTML, such as `{...}` for values and `{#if}` blocks, which you will meet next.',
    'The script runs first':
      'The `<script>` block runs once, when the component is created, before anything is shown. Whatever it declares (variables, functions) is then available to the markup by name inside curly braces. In the example, the script works out `greeting` from `hour`, and the markup only displays it. Keep the work in the script and the markup simple: the markup should mostly say what to show, not how to calculate it. Variables declared in one component are private to it; other components can\'t see them.',
  },
  'svelte-expressions': {
    'Any expression':
      'Curly braces in the markup accept any JavaScript expression, that is, anything that produces a value: what you could write on the right of `const x = …`. That includes names, maths (`{price * qty}`), property reads (`{word.length}`), method calls (`{word.toUpperCase()}`) and combinations of these. Svelte evaluates the expression and inserts the result as text. Numbers become their digits, `true`/`false` print as words, and `null` or `undefined` print as nothing.',
    'Choosing what to show':
      'The conditional operator `condition ? whenTrue : whenFalse` picks one of two values, and because it is an expression it can go straight into braces. It is ideal for small choices: singular or plural, "Open" or "Closed", a label for a button. Read `count === 1 ? \'item\' : \'items\'` as "if count is 1 then \'item\', otherwise \'items\'". For bigger choices, where whole sections of markup change, Svelte has `{#if}` blocks, which you will meet in Chapter 3.',
    'Inside attributes':
      'Attributes like `href`, `src`, `alt` and `class` can be computed too. Either mix braces into quoted text, as in `href="/users/{user}"`, which builds the string /users/kim, or use braces alone as the whole value: `href={url}`. With braces alone the value is passed as is, which matters for non-text values such as `disabled={isBusy}`: when `isBusy` is false Svelte leaves the attribute out entirely, so the button is enabled.',
  },
  'svelte-styles': {
    'Only this component':
      'The `<style>` block takes ordinary CSS: selectors and declarations, exactly as in a stylesheet. The difference is the reach. Rules in a component apply only to elements written in that same file. That means you can use short, simple selectors such as `p` or `.note` without worrying that another component\'s paragraphs or notes will change, and two components can both have a `.note` class that looks completely different. If no element in the file matches a selector, Svelte warns you that it is unused and leaves it out.',
    'How it works':
      'Svelte scopes styles at compile time. It gives each component a unique class name such as `svelte-1abc2de` (a hash of its CSS), adds that class to every element in the component that one of its selectors could match, and rewrites each selector to require it: `.note` becomes `.note.svelte-1abc2de`. Elements in other components never get that class, so the rule can\'t reach them. You never write these class names yourself, but you will see them if you inspect the page in the browser\'s developer tools.',
    'Classes from values':
      'The `class` attribute takes an expression like any other attribute, so the script can decide which class an element gets: `class={done ? \'done\' : \'todo\'}`. Change `done` and the paragraph switches style. This is the usual way to show state visually (selected, disabled, error) while keeping the actual look in the `<style>` block. These rules are still scoped: an element whose class is computed gets the component\'s scoping class too, because Svelte can\'t rule out a match.',
  },
  'svelte-onclick': {
    'A function, not a call':
      'An event attribute needs a function the browser can call later, when the click actually happens. Writing the function\'s name without parentheses, `onclick={shout}`, hands over the function itself. Writing `onclick={shout()}` would call `shout` immediately, while the page is being built, and hand over its result (here `undefined`) instead. The browser calls your function once per click, with an event object describing what happened.',
    'Passing arguments':
      'Often the handler needs some information, such as which item was clicked. Since `onclick={greet(\'Ada\')}` would call `greet` straight away, wrap the call in an arrow function: `onclick={() => greet(\'Ada\')}`. The arrow function is a small new function created right there; the button calls it on each click, and it then calls `greet` with your argument. Each button can wrap a different call, as the two buttons here do, while sharing one `greet` function.',
    'The event':
      'The browser passes your handler one argument: an event object with details about what happened. `event.type` is the kind of event ("click"), `event.target` is the element it happened on, and for keyboard events `event.key` says which key. Most click handlers don\'t need it and simply ignore the argument. For forms, `event.preventDefault()` stops the browser\'s default action, such as reloading the page when a form is submitted.',
  },
  'svelte-counter': {
    'Declare it with $state':
      'To make a variable state, wrap its starting value in `$state(...)`: `let likes = $state(0);`. Use `let`, not `const`, because state is meant to change. The variable still holds an ordinary value: here a plain number you can read, compare and do maths with. What changes is behind the scenes: Svelte now tracks every place in the markup that reads `likes` and redraws exactly those parts whenever `likes` is assigned a new value.',
    'Change it like any variable':
      'There is no special function for updating state: you change it like any variable, with `=`, `+=`, `++` and so on, usually inside an event handler. Svelte notices the assignment and updates every part of the markup that uses the variable, after your handler finishes. In the example, one button changes `name`, the other `likes`, and the paragraph reads both, so it updates whichever you click. Arrays and objects in state work too: `items.push(x)` updates the page.',
  },
};
