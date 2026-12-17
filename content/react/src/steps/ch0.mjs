// React Chapter 0 · Your first components: lesson steps. Assumes JavaScript Chapters 0-3 (values, functions, arrow functions, objects,
// arrays, destructuring, spread, map/filter) and the primer. Every code sample is rendered by build-stage1.mjs on React 19.3's
// development build in jsdom; what the text says is what `verify` checks. Facts checked against react.dev: Writing Markup with JSX,
// JavaScript in JSX with Curly Braces, Your First Component, Passing Props to a Component, Conditional Rendering, Rendering Lists,
// Responding to Events, State: A Component's Memory.
import { J, app, clicks, guess, explain, watch, gotcha, recap, learn, api } from '../lib.mjs';

export const sources = {
  'react-jsx': [learn('writing-markup-with-jsx', 'Writing Markup with JSX'), learn('javascript-in-jsx-with-curly-braces', 'JavaScript in JSX with Curly Braces'), learn('react-components', 'React Components'), api('react/Fragment', 'Fragment')],
  'react-components': [learn('your-first-component', 'Your First Component'), learn('importing-and-exporting-components', 'Importing and Exporting Components'), learn('your-first-component#nesting-and-organizing-components', 'Nesting and organizing components')],
  'react-props': [learn('passing-props-to-a-component', 'Passing Props to a Component'), learn('keeping-components-pure#local-mutation-your-components-little-secret', 'Keeping Components Pure')],
  'react-conditional': [learn('conditional-rendering', 'Conditional Rendering'), { title: 'MDN: Logical AND (&&)', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Logical_AND' }],
  'react-lists': [learn('rendering-lists', 'Rendering Lists'), api('react/Fragment', 'Fragment (keyed fragments)')],
  'react-events': [learn('responding-to-events', 'Responding to Events'), api('react-dom/components/common', 'Common components (event props)')],
  'react-state-intro': [learn('state-a-components-memory', "State: A Component's Memory"), api('react/useState', 'useState')],
};

export default {
  'react-jsx': [
    guess('What does this component show?', J`
export default function App() {
  return <p>{2 + 3} apples</p>;
}
`, ['5 apples', '2 + 3 apples', 'An error'], 0, 'Curly braces run JavaScript: React shows the value of `2 + 3`, which is 5. Anything outside braces is plain text.', { text: '5 apples' }),
    explain(
      'Braces hold JavaScript expressions',
      'Inside JSX, `{ }` switches back to JavaScript. It takes any expression, meaning anything that has a value: a variable, arithmetic, a method call, a ternary. It cannot take a statement such as `if` or `for`. Braces work in two places: as the content of an element (`<h1>{name}</h1>`) and as the value of an attribute (`title={name}`). In both, React shows or uses the value the expression gives. This is how a component puts its data on the screen.',
      J`
export default function App() {
  const name = 'Ada';
  return <>
    <h1>{name.toUpperCase()}</h1>
    <p>Two plus two is {2 + 2}</p>
    <p title={name}>Name is {name.length > 5 ? 'long' : 'short'}</p>
  </>;
}
`,
      { text: 'ADATwo plus two is 4Name is short' },
    ),
    explain(
      'Attributes: names and values',
      'Attribute names follow JavaScript, so a few differ from HTML: `className` (because `class` is a reserved word), `htmlFor` for a label\'s `for`, and camelCase for the rest (`tabIndex`, `maxLength`, `onClick`). Quotes make a literal string (`id="n"`); braces pass any value (`tabIndex={0}`). `style` takes an object, so it needs two pairs of braces: the outer pair is JSX, the inner pair is the object, with camelCase keys. A number such as `20` becomes `20px`.',
      J`
export default function App() {
  return <div className="card" style={{ color: 'green', fontSize: 20 }}>
    <label htmlFor="n">Name</label> <input id="n" tabIndex={0} />
  </div>;
}
`,
      { html: '<div id="root"><div class="card" style="color: green; font-size: 20px;"><label for="n">Name</label><input id="n" tabindex="0"></div></div>' },
    ),
    explain(
      'One root, and every tag closed',
      'A component returns one value, so JSX needs one root element. To return siblings without adding an extra element to the page, wrap them in a fragment, `<>...</>`. Every tag must be closed, and a tag with no content closes itself: `<input />`, `<br />`. Comments inside JSX are JavaScript comments in braces. When the JSX spans several lines, wrap it in parentheses after `return`: JavaScript ends a statement at a line break right after `return`, and the JSX on the next line would be lost.',
      J`
export default function App() {
  return (
    <>
      <h1>Title</h1>
      {/* a comment: not shown */}
      <input /><br />
      <p>Body</p>
    </>
  );
}
`,
      { text: 'TitleBody' },
    ),
    explain(
      'JSX is a value',
      'Each JSX element is an expression that produces an object, so you can store it in a variable, put it in an array, pass it to a function or return it. The object has a `type` (`"h1"`) and `props` (its attributes and `children`). A build step turns `<h1>Title</h1>` into a call such as `jsx("h1", { children: "Title" })`, and that call runs at the place where the JSX is written, not where it ends up on the screen. In the example, `console.log` shows the object that `<h1>` became.',
      J`
export default function App() {
  const title = <h1>Title</h1>;
  const items = [<li key="a">A</li>, <li key="b">B</li>];
  console.log(typeof title, title.type, title.props.children);
  return <>{title}<ul>{items}</ul></>;
}
`,
      { output: 'object h1 Title' },
    ),
    watch('Render the snippet. The title is styled by an object, the age is computed inside braces, and the label is linked to its input with `htmlFor`: click the word "Note" and the input gets focus.'),
    gotcha(
      'Quotes around braces make a string, not a value. `<a href="{url}">` gives the link the text `{url}` itself, not the web address in the variable, and React shows no warning because a string is a valid value. Write `href={url}`. The other classic slips are `class=` (React warns and suggests `className`) and a second root element next to the first.',
      J`
export default function App() {
  const url = 'https://react.dev';
  return <a href="{url}">Docs</a>;
}
`,
      { html: '<div id="root"><a href="{url}">Docs</a></div>' },
    ),
    recap(
      '`{ }` in JSX holds a JavaScript expression, as content or as an attribute value; never a statement.',
      'Attributes: `className`, `htmlFor`, camelCase names; quotes for strings, braces for values; `style={{ ... }}` takes an object.',
      'A component returns one root; use `<>...</>` for siblings. Close every tag.',
      'A JSX element is an ordinary value (an object with `type` and `props`) created where it is written.',
    ),
  ],

  'react-components': [
    guess('How many times does "badge" print?', J`
function Badge() {
  console.log('badge');
  return <b>*</b>;
}
export default function App() {
  return <p><Badge /><Badge /><Badge /></p>;
}
`, ['Once', 'Three times', 'Never: only the browser calls it'], 1, 'React calls `Badge` once for every `<Badge />` in the output, so three times. A component is a recipe, and each use is a separate call with its own result.', { output: 'badge\nbadge\nbadge' }),
    explain(
      'A function that returns JSX',
      'A React component is a JavaScript function that returns what to show: JSX, or `null` for nothing. Its name starts with a capital letter. You never call it yourself: you write it as a tag, and React calls it when it draws that place. Here `Greeting` is defined once and used twice. Each use gets its own call and its own output. Changing the function changes every place that uses it, which is the reason to make a component: one definition, many places.',
      J`
function Greeting() {
  return <p>Hello from a component</p>;
}

export default function App() {
  return <>
    <Greeting />
    <Greeting />
  </>;
}
`,
      { text: 'Hello from a componentHello from a component' },
    ),
    explain(
      'Components inside components',
      'Components use other components, so an app is a tree: `Page` uses `Header` and `Profile`, `Profile` uses `Avatar`. Splitting a screen along its natural pieces keeps each function small enough to read. The root, here `App`, is the component the file exports as default; it is the one the lesson renders. A component can contain plain elements and other components in any mix. Order in the JSX is order on the screen.',
      J`
function Avatar() { return <span>[face]</span>; }
function Profile() { return <div><Avatar /> Ada</div>; }
function Header() { return <h1>Team</h1>; }

export default function App() {
  return <>
    <Header />
    <Profile />
    <Profile />
  </>;
}
`,
      { text: 'Team[face] Ada[face] Ada' },
    ),
    explain(
      'The capital letter decides',
      'React tells a component from an HTML element by the first letter. `<Badge />` calls your function `Badge`. `<badge />` is a lower-case tag, so React treats it as an HTML element called "badge", ignores your function, and React warns that the tag is unrecognized. The browser then shows an unknown element with no content. The rule has a reason: JSX must know whether `b` means the bold tag or a variable named `b`. In this example the function exists but is never called.',
      J`
function badge() {
  return <b>Gold</b>;
}

export default function App() {
  return <p>Rank: <badge /></p>;
}
`,
      { text: 'Rank: ', warns: 'unrecognized', allowWarnings: true },
    ),
    explain(
      'Exports and imports',
      'Real projects keep one component per file. `export default function Card()` makes the file\'s main component; another file imports it with any name: `import Card from "./Card"`. A named export, `export function Tag()`, is imported by its own name in braces: `import { Tag } from "./Tag"`. Here `Card.jsx` has the default export and `Tag.jsx` the named one. A file may have one default export and many named ones. Define a component at the top level of a file, never inside another component.',
      J`
import Card from './Card';
import { Tag } from './Tag';

export default function App() {
  return <Card title="Notes">
    <Tag />
  </Card>;
}
`,
      {
        files: {
          'Card.jsx': "export default function Card({ title, children }) { return <section><h2>{title}</h2>{children}</section>; }",
          'Tag.jsx': "export function Tag() { return <em>new</em>; }",
        },
        text: 'Notesnew',
      },
    ),
    watch('Render the snippet: `Star` is used three times by `Rating`, and `App` uses `Rating` twice, so one small function appears six times on the screen. Change `Star` in the Experiment console and render again to see every use change.'),
    gotcha(
      'Do not define a component inside another component. The inner function is a new function on every render, so React sees a different component each time, throws away its state and builds it again from scratch. Define it at the top level of the file and pass what it needs as props (next lesson). Lesson 12 shows this bug running.',
    ),
    recap(
      'A component is a function with a capital-letter name that returns JSX or `null`.',
      'Use it as a tag: React calls it, once per use; components nest into a tree rooted at the default export.',
      '`<badge />` (lower case) is an HTML element, not your function.',
      'One component per file; default export imported by any name, named export imported with braces; never define a component inside another.',
    ),
  ],

  'react-props': [
    guess('What does this show?', J`
function Tag({ label }) {
  return <b>[{label}]</b>;
}
export default function App() {
  return <Tag label="new" />;
}
`, ['[new]', '[label]', '[]'], 0, 'The attribute `label="new"` becomes a property of the props object, and `{ label }` takes it out. Props are how a parent hands data to a child.', { text: '[new]' }),
    explain(
      'Props are the component\'s arguments',
      'Attributes on a component tag become one object, the props, which React passes as the first and only argument. Destructuring in the parameter list (`{ name, role }`) picks values out of it. A default value applies when the prop is missing or `undefined`, not when it is `null`. Props flow one way, from parent to child: the child cannot reach back and change what the parent passed. Different props give different output from the same function.',
      J`
function Card({ name, role = 'guest' }) {
  return <p>{name} ({role})</p>;
}

export default function App() {
  return <>
    <Card name="Ada" role="admin" />
    <Card name="Bo" />
  </>;
}
`,
      { text: 'Ada (admin)Bo (guest)' },
    ),
    explain(
      'Strings, numbers and other values',
      'Quotes pass a string; braces pass any JavaScript value: a number, boolean, array, object or function. `start="5"` is the string "5", and `start={5}` is the number 5, which matters when the child does arithmetic: `"5" + 1` is "51". A prop written with no value, such as `<Switch on />`, is `true`. Several props can come from an object with a spread: `<Card {...person} />`. Here the child logs what it received.',
      J`
function Probe({ a, b, on }) {
  console.log(typeof a, typeof b, on);
  return <p>{a + 1} {b + 1}</p>;
}

export default function App() {
  return <Probe a="5" b={5} on />;
}
`,
      { text: '51 6', output: 'string number true' },
    ),
    explain(
      'Children: content between the tags',
      'Whatever you put between a component\'s opening and closing tag arrives as the special prop `children`. It can be text, elements, components or an array. This lets one component supply a frame (a card, a panel, a button) while the parent decides what goes inside. A component that draws `{children}` somewhere in its output is a wrapper. A child component can also receive other props at the same time, as `title` does here.',
      J`
function Panel({ title, children }) {
  return <section>
    <h2>{title}</h2>
    {children}
  </section>;
}

export default function App() {
  return <Panel title="Today"><p>Two meetings.</p></Panel>;
}
`,
      { text: 'TodayTwo meetings.' },
    ),
    explain(
      'Props are read-only',
      'A component must treat its props as read-only, like the arguments of a pure function: it may read them, compute from them, and never assign to them. React freezes the props object in development, so `props.name = "x"` throws an error in the strict mode that modules use. If a component needs a value it can change, it keeps that value in state (lesson 7) and starts from the prop. The data a parent passed stays exactly as the parent has it.',
      J`
function Shout(props) {
  props.name = props.name.toUpperCase();
  return <p>{props.name}</p>;
}

export default function App() {
  return <Shout name="ada" />;
}
`,
      { error: "Cannot assign to read only property 'name'" },
    ),
    watch('Render the snippet. The same `Product` function draws three different rows, because each use passes different props. Change a price in the Experiment console and render again.'),
    gotcha(
      '`count="5"` is a string, `count={5}` is a number. Pass a number in quotes and the child\'s arithmetic quietly turns into string joining: `"5" + 1` is `"51"`, and `"5" > 3` is true only by coercion. React does not warn, so when a number prop shows strange sums, look at the call site for quotes around the value.',
      J`
function Total({ count, price }) {
  return <p>{count + 1} items, {price * 2} total</p>;
}

export default function App() {
  return <Total count="5" price={3} />;
}
`,
      { text: '51 items, 6 total' },
    ),
    recap(
      'Attributes become the props object; destructure it in the parameter list; a default fills in a missing prop.',
      'Quotes pass a string, braces pass any value; a bare `on` means `true`; `{...obj}` spreads an object into props.',
      'Content between the tags arrives as `children`.',
      'Props are read-only: never assign to them. A value the component changes belongs in state.',
    ),
  ],

  'react-conditional': [
    guess('What does this show?', J`
export default function App() {
  const count = 0;
  return <p>Items: {count && <b>some</b>}</p>;
}
`, ['Items: 0', 'Items: (nothing)', 'Items: some'], 0, 'In JavaScript `0 && x` is `0`, and React shows the number 0. The next lessons come back to this: `&&` hands back its left side when that side is falsy.', { text: 'Items: 0' }),
    explain(
      'Show something only when true',
      'JSX has no `if`, but JavaScript expressions do the job. `{cond && <p>...</p>}` is `<p>...</p>` when `cond` is truthy, and `cond` itself when it is falsy. React draws nothing for `false`, `null`, `undefined` and `true`, so `isAdmin && <Panel />` shows the panel for an admin and nothing otherwise. For a choice between two things, the ternary `cond ? <A /> : <B />` picks exactly one. Both forms are expressions, so they fit inside braces.',
      J`
function Status({ online }) {
  return <p>
    {online && <b>Online </b>}
    {online ? 'Ready to chat' : 'Away'}
  </p>;
}

export default function App() {
  return <><Status online /><Status online={false} /></>;
}
`,
      { text: 'Online Ready to chatAway' },
    ),
    explain(
      'Return early, or return nothing',
      'A component can decide before it builds any JSX: an `if` before `return` can return something else, or `null`, which draws nothing. This keeps the main JSX free of conditions and reads top to bottom: first the cases that end early, then the normal output. Returning `null` is not an error. The component is still called, but it contributes nothing to the page, and a parent can keep using it without a check.',
      J`
function Greeting({ name }) {
  if (!name) return null;
  return <p>Hello, {name}</p>;
}

export default function App() {
  return <><Greeting name="Ada" /><Greeting /></>;
}
`,
      { text: 'Hello, Ada' },
    ),
    explain(
      'Keep JSX in a variable',
      'For bigger choices, build the JSX in a variable with ordinary `let` and `if`, then return it. Because JSX is a value (lesson 1), it can be assigned, replaced and returned like a string. This avoids nesting several ternaries inside the markup, which becomes unreadable fast. Choose the style by size: `&&` for show-or-hide, the ternary for either-or, a variable or early return when there are three or more cases.',
      J`
function Light({ level }) {
  let icon = <span>OK</span>;
  if (level > 90) icon = <span>HOT</span>;
  else if (level < 10) icon = <span>COLD</span>;
  return <p>Temperature: {icon}</p>;
}

export default function App() {
  return <><Light level={95} /><Light level={50} /><Light level={3} /></>;
}
`,
      { text: 'Temperature: HOTTemperature: OKTemperature: COLD' },
    ),
    watch('Render the snippet and read how each of the three styles is used. In the Experiment console, change a prop and render again to see a branch appear or vanish.'),
    gotcha(
      '`{items.length && <List />}` shows a 0 on the page when the list is empty, because `0 && x` is `0` and React draws the number 0 (it hides `false` and `null`, not `0`). Make the left side a real boolean: `{items.length > 0 && <List />}`, or use a ternary with `null`. The same trap exists for any number or empty string on the left of `&&`; NaN is drawn as well.',
      J`
export default function App() {
  const items = [];
  return <div>
    {items.length && <ul><li>row</li></ul>}
    {items.length > 0 && <ul><li>row</li></ul>}
  </div>;
}
`,
      { text: '0' },
    ),
    recap(
      '`cond && <X />` shows X when cond is truthy; `cond ? <A /> : <B />` picks one; `if` before `return` can return `null`.',
      'React draws nothing for `false`, `null`, `undefined`, `true`, but it does draw `0` and `NaN`.',
      'Use a real boolean on the left of `&&` (`n > 0 &&`), not a count.',
      'For three or more cases, put the JSX in a variable or return early.',
    ),
  ],

  'react-lists': [
    guess('How many list items does this render?', J`
const names = ['Ada', 'Bo', 'Cy'];
export default function App() {
  return <ul>{names.map((n) => <li>{n}</li>)}</ul>;
}
`, ['3', '1', '0'], 0, 'An array of elements is drawn in order, so there are three items. The code also triggers a React warning about keys: it is the subject of this lesson, and the warning is visible in the console.', { text: 'AdaBoCy', warns: 'key', allowWarnings: true }),
    explain(
      'map turns data into elements',
      'To show a list, turn an array of data into an array of elements with `map` (JavaScript: array methods). React draws an array of elements in order. The callback returns JSX, and braces hold the whole expression. The array is data, the list on the screen follows from it, and adding an item to the data adds a row. Each row here is an element built from one object, which makes the data the single source of the list.',
      J`
const people = [
  { id: 1, name: 'Ada', born: 1815 },
  { id: 2, name: 'Bo', born: 1990 },
];

export default function App() {
  return <ul>
    {people.map((p) => <li key={p.id}>{p.name}, {p.born}</li>)}
  </ul>;
}
`,
      { text: 'Ada, 1815Bo, 1990' },
    ),
    explain(
      'The key identifies each row',
      'Each element in a list needs a `key`: a string or number that is unique among its siblings and stays with the item. React uses it to know which row is which when the list changes, so it can keep, move or remove the right one instead of rebuilding everything. Take the key from the data (an id), not from the position. The key is read by React and is not passed to the component as a prop. Lessons 12 and 13 show what goes wrong with keys taken from the index.',
      J`
function Row({ name }) {
  return <li>{name}</li>;
}

export default function App() {
  const users = [{ id: 'u7', name: 'Ada' }, { id: 'u9', name: 'Bo' }];
  return <ul>{users.map((u) => <Row key={u.id} name={u.name} />)}</ul>;
}
`,
      { text: 'AdaBo' },
    ),
    explain(
      'filter and sort before map',
      'Derive the rows you want to show with ordinary array methods, then `map` them. `filter` keeps some items; `toSorted` returns a sorted copy (plain `sort` changes the original array in place, which must never happen to props or state). The data stays as it is and the screen shows a view of it. A group of elements per item, with no wrapper, needs `<Fragment key={id}>`: the short form `<>` cannot take a key.',
      J`
const todos = [
  { id: 1, text: 'Pay rent', done: true },
  { id: 2, text: 'Call Bo', done: false },
  { id: 3, text: 'Buy milk', done: false },
];

export default function App() {
  const open = todos.filter((t) => !t.done).toSorted((a, b) => a.text.localeCompare(b.text));
  return <ul>{open.map((t) => <li key={t.id}>{t.text}</li>)}</ul>;
}
`,
      { text: 'Buy milkCall Bo' },
    ),
    watch('Render the snippet and compare the data array with the list on the screen. In the Experiment console add an object to the array and render again; the new row appears with no other change.'),
    gotcha(
      'A list without keys still draws, but React warns `Each child in a list should have a unique "key" prop`, because it cannot track the rows when the list changes. Putting the key on the wrong element is the same mistake: it goes on the outermost element returned by `map`, not on something inside it. A key of `Math.random()` is worse than none, and the index only works for lists that never change order.',
      J`
const names = ['Ada', 'Bo'];

export default function App() {
  return <ul>
    {names.map((n) => <li>{n}</li>)}
  </ul>;
}
`,
      { text: 'AdaBo', warns: 'unique "key"', allowWarnings: true },
    ),
    recap(
      '`array.map(x => <El key={x.id} />)` turns data into rows; React draws an array of elements in order.',
      'The key is unique among siblings, comes from the data, and sits on the outermost element of the callback.',
      'Prepare the rows with `filter` and `toSorted` (copies) before `map`; never sort props or state in place.',
      'A missing key is a warning, not an error: read the console.',
    ),
  ],

  'react-events': [
    guess('The button is clicked once. What does the console show after the page has loaded?', J`
export default function App() {
  return <button onClick={() => console.log('clicked')}>Go</button>;
}
`, ['Nothing before the click, then "clicked"', '"clicked" printed on load', 'An error'], 0, 'The handler is a function that React stores and calls later, when the click happens. Writing it does not run it.', { actions: clicks(1), output: 'clicked' }),
    explain(
      'Pass the function, do not call it',
      'An event prop such as `onClick` takes a function, and React calls it when the event happens. `onClick={handle}` passes the function `handle`. `onClick={handle()}` calls `handle` while the component renders and passes its result, which is usually `undefined`. A handler declared inside the component, as here, can read the component\'s values. By convention handler names start with `handle` and event props with `on`: `onClick`, `onChange`, `onSubmit`, `onKeyDown`, `onMouseEnter`.',
      J`
export default function App() {
  function handleSave() {
    console.log('saved');
  }
  return <>
    <button onClick={handleSave}>Save</button>
    <button onClick={() => console.log('inline')}>Inline</button>
  </>;
}
`,
      { actions: [{ click: 'button' }, { click: 'button ~ button' }], output: 'saved\ninline' },
    ),
    explain(
      'The event object',
      'React calls the handler with an event object. It has the DOM event\'s fields: `target` (the element), `type`, `key` for keyboard events, and the methods `preventDefault()` and `stopPropagation()`. `preventDefault()` stops the browser\'s own action: a form\'s submit reloads the page unless the handler cancels it. React\'s `onChange` fires for every edit of an input, as the user types; `e.target.value` is the current text, always a string.',
      J`
export default function App() {
  function handleSubmit(e) {
    e.preventDefault();
    console.log('submit prevented:', e.defaultPrevented);
  }
  return <form onSubmit={handleSubmit}>
    <input onChange={(e) => console.log('typed', e.target.value)} />
    <button>Send</button>
  </form>;
}
`,
      { actions: [{ input: 'input', value: 'hi' }, { submit: 'form' }], output: 'typed hi\nsubmit prevented: true' },
    ),
    explain(
      'Handlers with arguments, handlers as props',
      'To give a handler extra information, wrap the call in an arrow function: `onClick={() => remove(id)}`. React calls the arrow on click, and the arrow calls `remove(id)`. A parent can pass its handler to a child as an ordinary prop, so the child decides when and the parent decides what. By convention the prop is named `onSomething`. Events bubble from the element up through its parents: a click on the button also reaches `onClick` on the `div`, until a handler calls `e.stopPropagation()`.',
      J`
function Item({ id, onRemove }) {
  return <button onClick={() => onRemove(id)}>remove {id}</button>;
}

export default function App() {
  return <div onClick={() => console.log('div saw it')}>
    <Item id={7} onRemove={(id) => console.log('removing', id)} />
  </div>;
}
`,
      { actions: clicks(1), output: 'removing 7\ndiv saw it' },
    ),
    explain(
      'currentTarget, and the capture phase',
      '`e.target` is the element that was clicked, which can be a child such as the `span` inside a button; `e.currentTarget` is the element whose handler is running, so it is the one you attached the prop to. An event first travels down from the root (the capture phase) and then back up (the bubble phase). `onClick` runs on the way up; add `Capture` (`onClickCapture`) to run on the way down, before the handlers of the elements below. Use capture rarely, for example to see a click before a child can stop it.',
      J`
export default function App() {
  return (
    <div
      onClickCapture={() => console.log('div capture')}
      onClick={(e) => console.log('div bubble:', e.currentTarget.tagName, 'from', e.target.tagName)}
    >
      <button onClick={(e) => console.log('button:', e.currentTarget.tagName, 'from', e.target.tagName)}>
        <span>go</span>
      </button>
    </div>
  );
}
`,
      { actions: [{ click: 'span' }], output: 'div capture\nbutton: BUTTON from SPAN\ndiv bubble: DIV from SPAN' },
    ),
    watch('Render the snippet and click Send. The handler cancels the browser\'s reload with `preventDefault()` and reads the field through the form element, so the console prints `sent Ada` and the page stays. Change the text and send again.'),
    gotcha(
      '`onClick={save()}` runs `save` during rendering, once on every render, instead of on a click, and passes its return value (usually `undefined`) as the handler, so a click then does nothing. The usual symptom is an action firing on page load. Write `onClick={save}` or `onClick={() => save(id)}`. The same applies to `onChange={update(id)}` and to every other event prop.',
      J`
function save() {
  console.log('saving...');
}

export default function App() {
  return <button onClick={save()}>Save</button>;
}
`,
      { actions: clicks(1), output: 'saving...' },
    ),
    recap(
      'An event prop takes a function; React calls it with an event object when the event happens.',
      '`onClick={fn}` passes it; `onClick={fn()}` calls it during render. Use `() => fn(id)` to add arguments.',
      '`e.preventDefault()` cancels the browser\'s action; `e.stopPropagation()` stops bubbling; `e.target.value` is a string.',
      'A parent passes handlers down as `onSomething` props.',
    ),
  ],

  'react-state-intro': [
    guess('The button is clicked twice. What does it show?', J`
export default function App() {
  let count = 0;
  return <button onClick={() => { count = count + 1; }}>Clicked {count}</button>;
}
`, ['Clicked 2', 'Clicked 0', 'Clicked 1'], 1, 'The handler changes a local variable, but React is never told, so it never renders again and the screen keeps showing 0. (Even after a render, a new call of the function would start with `count = 0` again.)', { actions: clicks(2), texts: ['Clicked 0', 'Clicked 0', 'Clicked 0'] }),
    explain(
      'Why a variable is not enough',
      'Two things stop a plain variable from working. First, changing it does not tell React to render again, so the screen stays as it was. Second, each render is a fresh call of the function, so a local variable starts over every time. A component needs a place for a value that React keeps between renders and that asks for a render when it changes. That place is state. The example logs the variable: it changes, but the button text does not, and a render would show it reset.',
      J`
export default function App() {
  let count = 0;
  function handleClick() {
    count = count + 1;
    console.log('count is now', count);
  }
  return <button onClick={handleClick}>Clicked {count}</button>;
}
`,
      { actions: clicks(2), output: 'count is now 1\ncount is now 2', texts: ['Clicked 0', 'Clicked 0', 'Clicked 0'] },
    ),
    explain(
      'useState',
      '`const [count, setCount] = useState(0)` gives you two things: the current value and a setter. The `0` is the starting value, used on the first render only (the expression is evaluated on every render, though React ignores it after the first; `useState(() => compute())` runs `compute` once). Calling `setCount(next)` stores the new value and asks React to render the component again; in that new call, `useState` returns the stored value. The function name begins with `use` because it is a hook: a function that lets a component use a React feature. Hooks are called at the top of the component, never inside conditions or loops.',
      J`
import { useState } from 'react';

export default function App() {
  const [count, setCount] = useState(0);
  console.log('render with', count);
  return <button onClick={() => setCount(count + 1)}>Clicked {count}</button>;
}
`,
      { actions: clicks(2), texts: ['Clicked 0', 'Clicked 1', 'Clicked 2'], output: 'render with 0\nrender with 1\nrender with 2' },
    ),
    explain(
      'Each component keeps its own state',
      'State belongs to one use of a component, not to the function. Three `<Counter />` tags are three separate instances, each with its own count, so clicking one leaves the others alone. If the component is removed from the screen and later comes back, its state starts again from the initial value. State can hold any value: a number, string, boolean, object or array. The setter\'s argument replaces the whole value.',
      J`
import { useState } from 'react';

function Counter({ label }) {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>{label}: {n}</button>;
}

export default function App() {
  return <><Counter label="A" /><Counter label="B" /></>;
}
`,
      { actions: [{ click: 'button' }, { click: 'button' }, { click: 'button ~ button' }], texts: ['A: 0B: 0', 'A: 1B: 0', 'A: 2B: 0', 'A: 2B: 1'] },
    ),
    watch('Render the snippet and click the button. The console prints "render" each time: the click set state, React called the component again, and the new value is on the screen. Check the console to see every call.'),
    gotcha(
      'The most common first bug: updating a plain `let` and wondering why the screen did not change. Assigning to the state variable itself (`count++`) is no better: it is a `const`, so it fails with an error (in the example, when the button is clicked). A change only reaches the screen through the setter. If a value changes while the page is running and shows on the screen, it belongs in `useState`; if it is computed from other values, compute it in the body instead (lesson 11). The setter also must not be called during rendering.',
      J`
import { useState } from 'react';

export default function App() {
  const [count, setCount] = useState(0);
  return <button onClick={() => { count++; }}>Clicked {count}</button>;
}
`,
      { actions: clicks(1), error: 'Assignment to constant variable', texts: ['Clicked 0', 'Clicked 0'] },
    ),
    recap(
      'A plain variable is reset on every render and changing it never triggers one.',
      '`const [value, setValue] = useState(start)`: the value React keeps, and the setter that stores a new one and renders again.',
      'State belongs to each use of a component; three tags, three separate states.',
      'Hooks go at the top of a component, never in conditions or loops.',
    ),
  ],
};
