// React Chapter 0 · Your first components: the checks. Same contract as the worked example (stage1/ch2.mjs): predict_output states its
// key in verify.output (console lines after mount, no clicks); every other key is tied to a run (verify.checks, fix/intended,
// filled blanks) except where verify.reasoning names the react.dev page. mcq/multi_select keys are not tied to the checks by the
// build: each choice was probed by hand (see content/react/VERIFICATION.stage1.md for the runs).
import { J, app, clicks, po, mcq, multi, fb, spot } from '../lib.mjs';

const R = (h) => `<div id="root">${h}</div>`;
const comp = (body, extra = '') => app(`${extra}export default function App() {\n${body}\n}`);

export default [
  {
    concept: 'react-jsx',
    lesson: {
      mentalModel:
        'JSX is JavaScript written like markup. Braces switch back to JavaScript and hold any expression, as content or as an attribute value. Attribute names follow JavaScript (`className`, `htmlFor`, camelCase), `style` takes an object, and a component returns one root (or a fragment) with every tag closed. Each JSX element is an ordinary object created where it is written, so it can be stored, passed and returned like any other value.',
      snippet: J`
export default function Profile() {
  const user = { name: 'Ada Lovelace', born: 1815 };
  const style = { color: 'teal', fontWeight: 'bold' };
  return (
    <section className="card">
      <h2 style={style}>{user.name}</h2>
      <p>Born in {user.born}, {2026 - user.born} years ago</p>
      <label htmlFor="note">Note</label> <input id="note" />
    </section>
  );
}
`,
      gotcha: 'Quotes around braces make a plain string: `href="{url}"` is the text `{url}`, not the variable. Write `href={url}`. `class=` is also wrong (React warns and wants `className`), and a second root next to the first is a syntax error.',
      verify: { text: 'Ada LovelaceBorn in 1815, 211 years agoNote' },
    },
    questions: [
      mcq(
        'a',
        1,
        'Which opening tag gives the paragraph the CSS class `note`?',
        ['`<p class="note">`', '`<p css="note">`', '`<p classes={note}>`', '`<p className="note">`'],
        3,
        ['JSX is JavaScript, and `class` is already a word in JavaScript.'],
        {
          checks: [
            { files: comp('  return <p className="note">x</p>;'), html: R('<p class="note">x</p>') },
            { files: comp('  return <p class="note">x</p>;'), warns: 'className', allowWarnings: true },
          ],
        },
      ),
      fb(
        'b',
        1,
        'Fill the blank so that clicking the label text focuses the input.',
        J`
export default function App() {
  return <>
    <label ___="email">Email</label>
    <input id="email" />
  </>;
}
`,
        [['htmlFor']],
        { html: R('<label for="email">Email</label><input id="email">') },
        ['The label points at the input by its id. `for` is a reserved word in JavaScript.'],
      ),
      po(
        'c',
        2,
        'What does this print?',
        J`
const el = <h1>Hi</h1>;
console.log(typeof el, el.type, el.props.children);

export default function App() {
  return el;
}
`,
        'object h1 Hi',
        ['A JSX element is a value like any other.'],
      ),
      mcq(
        'd',
        2,
        'Which `return` statement puts both headings on the page?',
        ['`return <><h1>A</h1><h2>B</h2></>;`', '`return <h1>A</h1><h2>B</h2>;`', '`return <h1>A</h1>, <h2>B</h2>;`', '`return <h1>A</h1>; <h2>B</h2>;`'],
        0,
        ['A function returns one value. Which options return one value that holds both?'],
        {
          checks: [
            { files: comp('  return <><h1>A</h1><h2>B</h2></>;'), text: 'AB' },
            { files: comp('  return <h1>A</h1>, <h2>B</h2>;'), text: 'B' },
            { files: comp('  return <h1>A</h1>; <h2>B</h2>;'), text: 'A' },
          ],
          reasoning: 'react.dev Writing Markup with JSX, rule 1 "Return a single root element": two sibling elements need a parent or a fragment; the first option is a syntax error ("Adjacent JSX elements must be wrapped"), which the build cannot run, the other three were run.',
        },
      ),
      spot(
        'e',
        2,
        'The avatar image is broken: its `src` is the text `{user.photo}`, not the address. Which line is wrong?',
        J`
export default function Avatar() {
  const user = { name: 'Bo', photo: '/bo.png' };
  return (
    <img src="{user.photo}" alt={user.name} />
  );
}
`,
        [4],
        { line: 4, text: '    <img src={user.photo} alt={user.name} />' },
        { html: R('<img alt="Bo" src="/bo.png">') },
        ['Compare how the two attributes pass their values.'],
      ),
      multi(
        'f',
        3,
        'Which of these can go inside braces `{ }` in JSX? Pick every one.',
        ['A variable name such as `title`', 'A ternary such as `ok ? "yes" : "no"`', 'A method call such as `tags.join(", ")`', 'An `if` statement', 'A `for` loop'],
        [0, 1, 2],
        ['Braces take an expression: something that has a value.'],
        { reasoning: 'react.dev JavaScript in JSX with Curly Braces: "you can only use curly braces in two ways" and only JavaScript expressions go inside; statements such as if and for are not expressions (MDN: Expressions and operators).' },
      ),
      spot(
        'g',
        3,
        'This component crashes when it renders. Which line is wrong?',
        J`
export default function Banner() {
  const size = 32;
  return (
    <h1 style="font-size: 32px">Sale</h1>
  );
}
`,
        [4],
        { line: 4, text: '    <h1 style={{ fontSize: size }}>Sale</h1>' },
        { html: R('<h1 style="font-size: 32px;">Sale</h1>') },
        ['In JSX, what kind of value does `style` take?'],
      ),
      po(
        'h',
        4,
        'JSX is evaluated where it is written. What is printed?',
        J`
function label(n) {
  console.log('label', n);
  return 'L' + n;
}

export default function App() {
  console.log('start');
  const a = <p>{label(1)}</p>;
  console.log('middle');
  const b = <p>{label(2)}</p>;
  return <>{b}{a}</>;
}
`,
        'start\nlabel 1\nmiddle\nlabel 2',
        ['Where does the braces expression run: when the element is written, or when it reaches the screen?'],
      ),
    ],
  },

  {
    concept: 'react-components',
    lesson: {
      mentalModel:
        'A component is a function with a capital-letter name that returns JSX (or `null`). You never call it yourself: you write it as a tag, and React calls it once for each use, so one definition can appear in many places. Components contain other components and form a tree whose root is the default export. The capital letter is how React tells your component from an HTML element, and every component belongs at the top level of a file, never inside another component.',
      snippet: J`
function Star() { return <b>*</b>; }

function Rating() {
  return <span><Star /><Star /><Star /></span>;
}

export default function App() {
  return <div>
    <p>Pasta <Rating /></p>
    <p>Soup <Rating /></p>
  </div>;
}
`,
      gotcha:
        'A lower-case tag is an HTML element: `<badge />` never calls your `badge` function. And a component defined inside another component is a new function on every render, so React treats it as a different component each time and rebuilds it, losing its state.',
      verify: { text: 'Pasta ***Soup ***' },
    },
    questions: [
      mcq(
        'a',
        1,
        'The file defines `function Hello() { return <b>Hi</b>; }`. Which line of JSX shows the text Hi on the page?',
        ['`<hello />`', '`{Hello}`', '`<Hello />`', '`Hello`'],
        2,
        ['A component is used like a tag, and the first letter matters.'],
        {
          checks: [
            { files: comp('  return <p><Hello /></p>;', 'function Hello() { return <b>Hi</b>; }\n'), text: 'Hi' },
            { files: comp('  return <p><hello /></p>;', 'function Hello() { return <b>Hi</b>; }\n'), text: '', warns: 'unrecognized', allowWarnings: true },
            { files: comp('  return <p>{Hello}</p>;', 'function Hello() { return <b>Hi</b>; }\n'), text: '', warns: 'Functions are not valid', allowWarnings: true },
            { files: comp('  return <p>Hello</p>;', 'function Hello() { return <b>Hi</b>; }\n'), text: 'Hello' },
          ],
        },
      ),
      po(
        'b',
        1,
        'In which order do the components print?',
        J`
function Dot() { console.log('dot'); return <i>.</i>; }

function Line() {
  console.log('line');
  return <p><Dot /><Dot /></p>;
}

export default function App() {
  console.log('app');
  return <Line />;
}
`,
        'app\nline\ndot\ndot',
        ['React calls a component when it reaches its tag, starting from the root.'],
      ),
      fb(
        'c',
        2,
        'Fill both blanks so that the rating shows two stars.',
        J`
function Star() { return <b>*</b>; }

export default function App() {
  return <p>Rating: <___ /><___ /></p>;
}
`,
        [['Star'], ['Star']],
        { text: 'Rating: **' },
        ['Use the name of the component, with its capital letter.'],
      ),
      spot(
        'd',
        2,
        'The list should show Tea and Milk, but nothing appears. Which line is wrong?',
        J`
function ListItem({ text }) {
  return <li>{text}</li>;
}

export default function App() {
  return <ul><listItem text="Tea" /><listItem text="Milk" /></ul>;
}
`,
        [6],
        { line: 6, text: '  return <ul><ListItem text="Tea" /><ListItem text="Milk" /></ul>;' },
        { text: 'TeaMilk' },
        ['Is the function itself defined correctly? Look at how the tags name it.'],
      ),
      multi(
        'e',
        3,
        '`Card.jsx` has `export default function Card`; `Row.jsx` has `export function Row`. Which imports in `App.jsx` give you the working components? Pick every one.',
        ["`import Card from './Card'`", "`import Panel from './Card'`", "`import { Card } from './Card'`", "`import { Row } from './Row'`", "`import Row from './Row'`"],
        [0, 1, 3],
        ['A default export is imported without braces, under any name you like. A named export keeps its name, in braces.'],
        {
          checks: [
            { files: app("import Card from './Card';\nexport default function App() { return <Card />; }", { 'Card.jsx': 'export default function Card() { return <b>ok</b>; }' }), text: 'ok' },
            { files: app("import Panel from './Card';\nexport default function App() { return <Panel />; }", { 'Card.jsx': 'export default function Card() { return <b>ok</b>; }' }), text: 'ok' },
            { files: app("import { Card } from './Card';\nexport default function App() { return <Card />; }", { 'Card.jsx': 'export default function Card() { return <b>ok</b>; }' }), error: 'does not provide an export' },
            { files: app("import { Row } from './Row';\nexport default function App() { return <Row />; }", { 'Row.jsx': 'export function Row() { return <b>ok</b>; }' }), text: 'ok' },
            { files: app("import Row from './Row';\nexport default function App() { return <Row />; }", { 'Row.jsx': 'export function Row() { return <b>ok</b>; }' }), error: 'does not provide an export' },
          ],
        },
      ),
      po(
        'f',
        3,
        'Elements are created in one order and drawn in another. What is printed?',
        J`
function Child({ n }) {
  console.log('child', n);
  return <i>{n}</i>;
}

export default function App() {
  console.log('app');
  const a = <Child n={1} />;
  const b = <Child n={2} />;
  console.log('built');
  return <p>{b}{a}</p>;
}
`,
        'app\nbuilt\nchild 2\nchild 1',
        ['Writing `<Child />` makes an element; when does React call the function?'],
      ),
    ],
  },

  {
    concept: 'react-props',
    lesson: {
      mentalModel:
        'Props are the arguments of a component: the attributes on its tag arrive as one object, usually destructured in the parameter list, with defaults for missing ones. Quotes pass a string, braces pass any value, a bare name passes `true`, and the content between the tags arrives as `children`. Data flows one way, parent to child, and a component must never assign to its props: a value it changes belongs in state.',
      snippet: J`
function Product({ name, price, onSale = false }) {
  return <li>{name}: \${price}{onSale && ' (sale)'}</li>;
}

export default function App() {
  return <ul>
    <Product name="Tea" price={4} />
    <Product name="Cake" price={9} onSale />
    <Product name="Jam" price={6} />
  </ul>;
}
`,
      gotcha: 'Quotes make strings: `count="5"` is the text 5, so `count + 1` is `"51"`. Use `count={5}`. And never write to a prop, or to an array or object that arrived as a prop: it changes the parent\'s data behind its back.',
      verify: { text: 'Tea: $4Cake: $9 (sale)Jam: $6' },
    },
    questions: [
      fb(
        'a',
        1,
        'Fill the blank so that `Welcome` says `Hello, friend` when it gets no name.',
        J`
function Welcome({ name = ___ }) {
  return <p>Hello, {name}</p>;
}

export default function App() {
  return <Welcome />;
}
`,
        [["'friend'", '"friend"']],
        { text: 'Hello, friend' },
        ['A default value is a JavaScript expression, so text needs quotes.'],
      ),
      po(
        'b',
        1,
        'What does `Show` print?',
        J`
function Show({ a, b, c, d }) {
  console.log(typeof a, typeof b, c, Array.isArray(d));
  return null;
}

export default function App() {
  return <Show a={'1'} b="true" c={false} d={[1]} />;
}
`,
        'string string false true',
        ['Quotes always give a string, even around the word true.'],
      ),
      mcq(
        'c',
        2,
        'What does `Frame` draw here?\n```jsx\nfunction Frame({ children }) {\n  return <div>[{children}]</div>;\n}\n// used as:\n<Frame><b>x</b><i>y</i></Frame>\n```',
        ['`[xy]`', '`[]`', '`[children]`', 'An error: `children` is not declared'],
        0,
        ['What arrives in `children` when a tag has content between its opening and closing tag?'],
        { checks: [{ files: app("function Frame({ children }) {\n  return <div>[{children}]</div>;\n}\nexport default function App() { return <Frame><b>x</b><i>y</i></Frame>; }"), text: '[xy]' }] },
      ),
      multi(
        'd',
        3,
        'Given `function Row({ id, label = "none", ...rest })`, which statements are true? Pick every one.',
        ['Omitting `label` gives `none`', 'Passing `label={undefined}` gives `none`', 'Passing `label={null}` gives `none`', '`rest` holds every prop except `id` and `label`', '`rest` is an array of the extra prop values'],
        [0, 1, 3],
        ['Is `null` the same as a missing value in JavaScript?'],
        {
          checks: [
            { files: app("function Row({ id, label = 'none', ...rest }) {\n  console.log(String(label), Object.keys(rest).join());\n  return null;\n}\nexport default function App() {\n  return <><Row id={1} /><Row id={2} label={undefined} /><Row id={3} label={null} /><Row id={4} label=\"x\" a=\"1\" b=\"2\" /></>;\n}"), output: 'none \nnone \nnull \nx a,b' },
          ],
        },
      ),
      spot(
        'e',
        3,
        'Two `Tags` are shown, and both should say `2 tags`, but the second says `3 tags`. `App` passes the shared list on purpose. Which line is wrong?',
        J`
const tags = ['red'];

function Tags({ list }) {
  const all = list; all.push('new');
  return <p>{all.length} tags</p>;
}

export default function App() {
  return <><Tags list={tags} /><Tags list={tags} /></>;
}
`,
        [4],
        { line: 4, text: "  const all = [...list]; all.push('new');" },
        { text: '2 tags2 tags' },
        ['Where does the array that `list` points to live?'],
      ),
      po(
        'f',
        4,
        'Props are built left to right, and `children` is added last. What is printed?',
        J`
function Box(props) {
  console.log(props.size, Object.keys(props).join());
  return <div>{props.children}</div>;
}

export default function App() {
  return <Box size={2} {...{ color: 'red', size: 3 }}>text</Box>;
}
`,
        '3 size,color,children',
        ['In a JavaScript object, what happens to a key that is assigned twice?'],
      ),
    ],
  },

  {
    concept: 'react-conditional',
    lesson: {
      mentalModel:
        'JSX has no `if`, so conditions are JavaScript expressions: `cond && <X />` shows X when cond is truthy, `cond ? <A /> : <B />` picks one, an `if` before `return` can return early or return `null`, and a variable can hold JSX you assemble first. React draws nothing for `false`, `null`, `undefined` and `true`, but it does draw `0` and `NaN`, which is why the left side of `&&` should be a real boolean.',
      snippet: J`
function Notice({ user, unread }) {
  if (!user) return <p>Please sign in</p>;
  return <p>
    Hi {user}
    {unread > 0 && <b> ({unread} new)</b>}
    {unread === 0 ? ' - all read' : ''}
  </p>;
}

export default function App() {
  return <><Notice /><Notice user="Ada" unread={3} /><Notice user="Bo" unread={0} /></>;
}
`,
      gotcha: '`{items.length && <List />}` draws a 0 when the list is empty, because `0 && x` is `0` and React shows numbers. Compare to make a boolean: `{items.length > 0 && <List />}`.',
      verify: { text: 'Please sign inHi Ada (3 new)Hi Bo - all read' },
    },
    questions: [
      mcq(
        'a',
        1,
        'Which expression shows `<Alert />` only when `open` is true?',
        ['`{open || <Alert />}`', '`{open && <Alert />}`', '`{if (open) <Alert />}`', '`{open ? <Alert />}`'],
        1,
        ['`&&` returns its right side only when the left side is truthy.'],
        {
          checks: [
            { files: app("function Alert() { return <b>!</b>; }\nexport default function App() { const open = true; return <p>{open && <Alert />}</p>; }"), text: '!' },
            { files: app("function Alert() { return <b>!</b>; }\nexport default function App() { const open = false; return <p>{open && <Alert />}</p>; }"), text: '' },
            { files: app("function Alert() { return <b>!</b>; }\nexport default function App() { const open = false; return <p>{open || <Alert />}</p>; }"), text: '!' },
          ],
          reasoning: 'react.dev Conditional Rendering; `{if (open) ...}` and `{open ? <Alert />}` are syntax errors (statements are not allowed in braces; a ternary needs both branches), which the build cannot run.',
        },
      ),
      fb(
        'b',
        1,
        'Fill the blank so that `Empty` shows when the list has no items, and nothing shows otherwise.',
        J`
export default function App() {
  const items = [];
  return <div>{items.___ === 0 && <p>Empty</p>}</div>;
}
`,
        [['length']],
        { text: 'Empty' },
        ['Which property tells how many items an array holds?'],
      ),
      multi(
        'c',
        2,
        'Which of these values make React draw nothing visible? Pick every one.',
        ['`false`', '`0`', '`null`', '`NaN`', '`undefined`', '`""` (an empty string)'],
        [0, 2, 4, 5],
        ['Think about which of them are numbers.'],
        { checks: [{ files: app("const values = [false, 0, null, NaN, undefined, ''];\nexport default function App() {\n  return <div>{values.map((v, i) => <p key={i}>[{v}]</p>)}</div>;\n}"), text: '[][0][][NaN][][]' }] },
      ),
      spot(
        'd',
        2,
        'With nothing unread the heading reads `Inbox 0`, but it should read just `Inbox`. Which line is wrong?',
        J`
export default function Inbox() {
  const unread = 0;
  return (
    <h2>
      Inbox {unread && <span>({unread} new)</span>}
    </h2>
  );
}
`,
        [5],
        { line: 5, text: '      Inbox {unread > 0 && <span>({unread} new)</span>}' },
        { text: 'Inbox' },
        ['What does `0 && something` evaluate to?'],
      ),
      po(
        'e',
        3,
        'An early return skips the rest of the body. What is printed?',
        J`
function Panel({ user }) {
  console.log('panel', user ?? 'nobody');
  if (!user) return null;
  console.log('has user');
  return <p>{user}</p>;
}

export default function App() {
  return <><Panel /><Panel user="Ada" /></>;
}
`,
        'panel nobody\npanel Ada\nhas user',
        ['`null` is a valid return value: the function still ran.'],
      ),
      mcq(
        'f',
        4,
        'With `loggedIn` false and `admin` true, what does this show?\n```jsx\n<p>[{loggedIn && admin ? "Admin" : "Member"}] [{loggedIn && (admin ? "Admin" : "Member")}]</p>\n```',
        ['`[Admin] [Admin]`', '`[Member] [Member]`', '`[Member] []`', '`[] []`'],
        2,
        ['`&&` binds tighter than `? :`, so the first expression is `(loggedIn && admin) ? ... : ...`.'],
        { checks: [{ files: app("export default function App() {\n  const loggedIn = false, admin = true;\n  return <p>[{loggedIn && admin ? 'Admin' : 'Member'}] [{loggedIn && (admin ? 'Admin' : 'Member')}]</p>;\n}"), text: '[Member] []' }] },
      ),
    ],
  },

  {
    concept: 'react-lists',
    lesson: {
      mentalModel:
        'A list on the screen is an array of elements built from an array of data with `map`. Every element in the array needs a `key`: a string or number, unique among its siblings, taken from the data (an id), which React uses to tell the rows apart when the list changes. Shape the data first with `filter` and `toSorted` (copies), then map. The key goes on the outermost element the callback returns, and a missing key is a warning in the console.',
      snippet: J`
const books = [
  { id: 'b1', title: 'Dune', year: 1965 },
  { id: 'b2', title: 'Emma', year: 1815 },
  { id: 'b3', title: 'Ulysses', year: 1922 },
];

export default function App() {
  const old = books.filter((b) => b.year < 1950);
  return <ul>
    {old.map((b) => <li key={b.id}>{b.title} ({b.year})</li>)}
  </ul>;
}
`,
      gotcha: 'Without a key React warns and cannot follow the rows when the list changes. A key on the wrong element does not count, and the array index is only safe for a list that never reorders, inserts or deletes (lessons 12 and 13).',
      verify: { text: 'Emma (1815)Ulysses (1922)' },
    },
    questions: [
      fb(
        'a',
        1,
        'Fill the blank so that every name becomes a list item.',
        J`
const names = ['Ada', 'Bo', 'Cy'];

export default function App() {
  return <ul>{names.___((n) => <li key={n}>{n}</li>)}</ul>;
}
`,
        [['map']],
        { text: 'AdaBoCy' },
        ['Which array method returns a new array with one result per item?'],
      ),
      mcq(
        'b',
        1,
        'Each user has an `id` and a `name`, and users can be added and removed. Which key is best for `<li>`?',
        ['`key={index}`', '`key={Math.random()}`', '`key={user}`', '`key={user.id}`'],
        3,
        ['A good key belongs to the item and does not change when the list does.'],
        {
          checks: [
            { files: app("const users = [{ id: 7, name: 'Ada' }, { id: 9, name: 'Bo' }];\nexport default function App() {\n  return <ul>{users.map((u) => <li key={u.id}>{u.name}</li>)}</ul>;\n}"), text: 'AdaBo' },
            { files: app("const users = [{ id: 7, name: 'Ada' }, { id: 9, name: 'Bo' }];\nexport default function App() {\n  return <ul>{users.map((u) => <li key={u}>{u.name}</li>)}</ul>;\n}"), text: 'AdaBo', warns: 'same key', allowWarnings: true },
          ],
          reasoning: 'react.dev Rendering Lists, "Rules of keys": keys must be unique among siblings and must not change; do not generate them while rendering (Math.random()); the index is only safe for static lists (react.dev: "Why does React need keys?").',
        },
      ),
      po(
        'c',
        2,
        'The list is filtered before it is drawn. What does this print?',
        J`
const nums = [1, 2, 3, 4];

function Item({ n }) {
  console.log('item', n);
  return <li>{n}</li>;
}

export default function App() {
  const evens = nums.filter((n) => n % 2 === 0);
  console.log('evens', evens.length);
  return <ul>{evens.map((n) => <Item key={n} n={n} />)}</ul>;
}
`,
        'evens 2\nitem 2\nitem 4',
        ['Which items survive the filter, and which line runs first?'],
      ),
      spot(
        'd',
        2,
        'React warns about a missing key, although `Row` has one. Which line is wrong?',
        J`
function Row({ city }) {
  return <li key={city}>{city}</li>;
}

export default function App() {
  const cities = ['Oslo', 'Rome'];
  return <ul>{cities.map((c) => <Row city={c} />)}</ul>;
}
`,
        [7],
        { line: 7, text: '  return <ul>{cities.map((c) => <Row key={c} city={c} />)}</ul>;' },
        { text: 'OsloRome' },
        ['React looks for the key on the element that `map` returns.'],
      ),
      multi(
        'e',
        3,
        'Which statements about keys are true? Pick every one.',
        ['Two different lists on a page may use the same keys', 'A key must be a number', 'A key can be a string such as an id', 'A component can read its key as `props.key`'],
        [0, 2],
        ['Keys only have to be distinguishable among siblings.'],
        {
          checks: [
            { files: app("const a = ['x', 'y'];\nexport default function App() {\n  return <><ul>{a.map((v) => <li key={v}>{v}</li>)}</ul><ul>{a.map((v) => <li key={v}>{v}</li>)}</ul></>;\n}"), text: 'xyxy' },
            { files: app("function Row({ n }) { return <li>{String(n)}</li>; }\nexport default function App() { return <ul><Row key=\"k\" n={1} /></ul>; }"), text: '1' },
            { files: app("function Row(props) { return <li>{String(props.key)}</li>; }\nexport default function App() { return <ul><Row key=\"k\" /></ul>; }"), text: 'undefined', warns: '`key` is not a prop', allowWarnings: true },
          ],
        },
      ),
      fb(
        'f',
        3,
        'Each item needs two sibling elements and no wrapper. Fill the blank with the component that can take a key.',
        J`
import { Fragment } from 'react';

const items = [{ id: 1, term: 'HTML', def: 'markup' }, { id: 2, term: 'CSS', def: 'style' }];

export default function App() {
  return <dl>{items.map((i) => <___ key={i.id}><dt>{i.term}</dt><dd>{i.def}</dd></___>)}</dl>;
}
`,
        [['Fragment'], ['Fragment']],
        { text: 'HTMLmarkupCSSstyle' },
        ['The short form `<>` has no place for a key.'],
      ),
      po(
        'g',
        4,
        'Sorting in place changes the original array. What is printed?',
        J`
const names = ['Cy', 'Ada', 'Bo'];

export default function App() {
  const sorted = names.sort();
  console.log(sorted === names, names.join());
  const copy = names.toSorted().reverse();
  console.log(copy.join(), names.join());
  return null;
}
`,
        'true Ada,Bo,Cy\nCy,Bo,Ada Ada,Bo,Cy',
        ['Does `sort` copy the array first?'],
      ),
    ],
  },

  {
    concept: 'react-events',
    lesson: {
      mentalModel:
        'An event prop such as `onClick` takes a function, and React calls it with an event object when the event happens. Pass the function itself (`onClick={handle}`) or an arrow that calls it with arguments (`onClick={() => remove(id)}`); writing `onClick={handle()}` calls it during rendering instead. The event object carries `target`, `preventDefault()` and `stopPropagation()`, events bubble from the element up through its parents, and a parent hands its handlers to children as `onSomething` props.',
      snippet: J`
export default function Form() {
  function handleSubmit(e) {
    e.preventDefault();
    console.log('sent', e.target.elements.who.value);
  }
  return <form onSubmit={handleSubmit}>
    <input name="who" defaultValue="Ada" />
    <button>Send</button>
  </form>;
}
`,
      gotcha: '`onClick={save()}` runs `save` while rendering, on every render, and passes its result as the handler. Pass `save`, or `() => save(id)`. And a custom component only reacts to `onClick` if it passes the prop on to a real element.',
      verify: { actions: [{ submit: 'form' }], output: 'sent Ada' },
    },
    questions: [
      mcq(
        'a',
        1,
        'Which button runs `save` when it is clicked, and not before?',
        ['`<button onClick={save}>`', '`<button onClick={save()}>`', '`<button click={save}>`', '`<button onclick={save}>`'],
        0,
        ['Do you hand React the function, or the result of calling it?'],
        {
          checks: [
            { files: app("function save() { console.log('saved'); }\nexport default function App() { return <button onClick={save}>Save</button>; }"), actions: clicks(1), output: 'saved' },
            { files: app("function save() { console.log('saved'); }\nexport default function App() { return <button onClick={save()}>Save</button>; }"), output: 'saved' },
            { files: app("function save() { console.log('saved'); }\nexport default function App() { return <button onclick={save}>Save</button>; }"), allowWarnings: true, warns: 'onclick', output: '' },
          ],
        },
      ),
      fb(
        'b',
        2,
        'Fill the blank so that submitting the form does not reload the page.',
        J`
export default function App() {
  function handleSubmit(e) {
    e.___();
    console.log('defaultPrevented:', e.defaultPrevented);
  }
  return <form onSubmit={handleSubmit}><button>Go</button></form>;
}
`,
        [['preventDefault']],
        { actions: [{ submit: 'form' }], output: 'defaultPrevented: true' },
        ['The browser has its own default action for a submit.'],
      ),
      po(
        'c',
        2,
        'Nobody clicks anything. What is printed?',
        J`
function log(m) {
  console.log(m);
  return () => console.log('handler ' + m);
}

export default function App() {
  return <>
    <button onClick={log('a')}>A</button>
    <button onClick={log('b')}>B</button>
  </>;
}
`,
        'a\nb',
        ['Which part of `log(\'a\')` runs while the JSX is being worked out?'],
      ),
      spot(
        'd',
        3,
        'Both rows report themselves as removed as soon as the page loads, and the buttons do nothing. Which line is wrong?',
        J`
function Row({ id, onRemove }) {
  return <li>Item {id} <button onClick={onRemove(id)}>x</button></li>;
}

export default function App() {
  const remove = (id) => console.log('removed', id);
  return <ul><Row id={1} onRemove={remove} /><Row id={2} onRemove={remove} /></ul>;
}
`,
        [2],
        { line: 2, text: '  return <li>Item {id} <button onClick={() => onRemove(id)}>x</button></li>;' },
        { actions: clicks(1), output: 'removed 1' },
        ['When does `onRemove(id)` run in this line?'],
      ),
      multi(
        'e',
        3,
        '`log` is `(n) => console.log(n)`. Which of these print 42 when the button is clicked, and nothing before? Pick every one.',
        ['`onClick={log(42)}`', '`onClick={() => log(42)}`', '`onClick={log.bind(null, 42)}`', '`onClick={() => () => log(42)}`', '`onClick={function () { log(42); }}`'],
        [1, 2, 4],
        ['A handler must be a function that, when called, prints.'],
        {
          checks: [
            { files: app("const log = (n) => console.log(n);\nexport default function App() { return <button onClick={log(42)}>x</button>; }"), actions: clicks(1), output: '42' },
            { files: app("const log = (n) => console.log(n);\nexport default function App() { return <button onClick={() => log(42)}>x</button>; }"), actions: clicks(1), output: '42' },
            { files: app("const log = (n) => console.log(n);\nexport default function App() { return <button onClick={log.bind(null, 42)}>x</button>; }"), actions: clicks(1), output: '42' },
            { files: app("const log = (n) => console.log(n);\nexport default function App() { return <button onClick={() => () => log(42)}>x</button>; }"), actions: clicks(1), output: '' },
            { files: app("const log = (n) => console.log(n);\nexport default function App() { return <button onClick={function () { log(42); }}>x</button>; }"), actions: clicks(1), output: '42' },
            { files: app("const log = (n) => console.log(n);\nexport default function App() { return <button onClick={() => log(42)}>x</button>; }"), output: '' },
            { files: app("const log = (n) => console.log(n);\nexport default function App() { return <button onClick={log.bind(null, 42)}>x</button>; }"), output: '' },
            { files: app("const log = (n) => console.log(n);\nexport default function App() { return <button onClick={function () { log(42); }}>x</button>; }"), output: '' },
          ],
        },
      ),
      mcq(
        'f',
        3,
        'Clicking a row opens it. The Delete button inside the row must delete without also opening the row. What goes in the Delete handler?',
        ['`e.preventDefault()`', '`return false`', '`e.target.remove()`', '`e.stopPropagation()`'],
        3,
        ['The click travels from the button up through its parents. What stops that trip?'],
        {
          checks: [
            { files: app("export default function App() {\n  return <div onClick={() => console.log('open')}><button onClick={(e) => { e.stopPropagation(); console.log('delete'); }}>Delete</button></div>;\n}"), actions: clicks(1), output: 'delete' },
            { files: app("export default function App() {\n  return <div onClick={() => console.log('open')}><button onClick={(e) => { e.preventDefault(); console.log('delete'); }}>Delete</button></div>;\n}"), actions: clicks(1), output: 'delete\nopen' },
            { files: app("export default function App() {\n  return <div onClick={() => console.log('open')}><button onClick={() => { console.log('delete'); return false; }}>Delete</button></div>;\n}"), actions: clicks(1), output: 'delete\nopen' },
          ],
        },
      ),
      spot(
        'g',
        4,
        'The Save button does nothing when clicked, although `App` gives it a handler. Which line is wrong?',
        J`
function Button({ label, onClick }) {
  return <button>{label}</button>;
}

export default function App() {
  return <Button label="Save" onClick={() => console.log('saved')} />;
}
`,
        [2],
        { line: 2, text: '  return <button onClick={onClick}>{label}</button>;' },
        { actions: clicks(1), output: 'saved' },
        ['A prop on your own component is only a value until you give it to something.'],
      ),
    ],
  },

  {
    concept: 'react-state-intro',
    lesson: {
      mentalModel:
        'A component function runs again on every render, so a local variable starts over each time and changing it never asks for a new render. State is the value React keeps between renders: `const [value, setValue] = useState(start)` returns the stored value (the start value only on the first render) and a setter whose call stores a new value and asks React to render again. State belongs to one use of a component, so three tags have three separate states, and a removed component loses its state.',
      snippet: J`
import { useState } from 'react';

export default function Likes() {
  const [likes, setLikes] = useState(0);
  console.log('render with', likes);
  return <button onClick={() => setLikes(likes + 1)}>{likes} likes</button>;
}
`,
      gotcha: 'Changing a plain `let` (or assigning to the state variable) does not reach the screen: only the setter does. A value that changes and appears on screen belongs in `useState`; one that can be computed from other values is computed in the body instead.',
      verify: { actions: clicks(3), texts: ['0 likes', '1 likes', '2 likes', '3 likes'], output: 'render with 0\nrender with 1\nrender with 2\nrender with 3' },
    },
    questions: [
      mcq(
        'a',
        1,
        'Which line makes a value that React keeps between renders and re-renders when it changes?',
        ['`let count = 0;`', '`const count = useState(0);`', '`const [count, setCount] = useState(0);`', '`const { count, setCount } = useState(0);`'],
        2,
        ['The hook returns two things, in a fixed order.'],
        {
          checks: [
            { files: app("import { useState } from 'react';\nexport default function App() {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => setCount(count + 1)}>{count}</button>;\n}"), actions: clicks(2), texts: ['0', '1', '2'] },
            { files: app("import { useState } from 'react';\nexport default function App() {\n  const { count, setCount } = useState(0);\n  return <button onClick={() => setCount(count + 1)}>{String(count)}</button>;\n}"), actions: clicks(1), texts: ['undefined', 'undefined'], error: 'setCount is not a function' },
          ],
        },
      ),
      po(
        'b',
        1,
        'What does this print when it first appears?',
        J`
import { useState } from 'react';

export default function App() {
  const [n, setN] = useState(10);
  const [label] = useState('ten');
  console.log(n, label, typeof setN);
  return <p>{label}</p>;
}
`,
        '10 ten function',
        ['The first element is the value, the second is the setter.'],
      ),
      fb(
        'c',
        2,
        'Fill the blank with the setter, so that each click adds one.',
        J`
import { useState } from 'react';

export default function App() {
  const [count, setCount] = useState(0);
  return <button onClick={() => ___(count + 1)}>{count}</button>;
}
`,
        [['setCount']],
        { actions: clicks(2), texts: ['0', '1', '2'] },
        ['Use the name from the left of the `useState` line.'],
      ),
      mcq(
        'd',
        2,
        'Click the counter three times, then click `toggle` twice (it hides the counter, then shows it again). What does the counter show?\n```jsx\nfunction Counter() {\n  const [n, setN] = useState(0);\n  return <button id="c" onClick={() => setN(n + 1)}>n = {n}</button>;\n}\n// App: <button id="t" onClick={() => setShow(!show)}>toggle</button> {show && <Counter />}\n```',
        ['`n = 3`', '`n = 0`', '`n = 2`', 'The counter is gone for good'],
        1,
        ['When a component leaves the screen, what happens to the state it kept?'],
        {
          checks: [
            {
              files: app("import { useState } from 'react';\nfunction Counter() {\n  const [n, setN] = useState(0);\n  return <button id=\"c\" onClick={() => setN(n + 1)}>n = {n}</button>;\n}\nexport default function App() {\n  const [show, setShow] = useState(true);\n  return <><button id=\"t\" onClick={() => setShow(!show)}>toggle</button>{show && <Counter />}</>;\n}"),
              actions: [{ click: '#c' }, { click: '#c' }, { click: '#c' }, { click: '#t' }, { click: '#t' }],
              texts: ['togglen = 0', 'togglen = 1', 'togglen = 2', 'togglen = 3', 'toggle', 'togglen = 0'],
            },
          ],
        },
      ),
      mcq(
        'e',
        3,
        'The button is clicked twice. How many times has `expensive()` been called in total, counting the first render?\n```jsx\nconst [list] = useState(expensive());\nconst [n, setN] = useState(0);\n// <button onClick={() => setN(n + 1)}>{n}</button>\n```',
        ['1', '3', '2', '0'],
        1,
        ['The argument is an expression like any other: it is evaluated each time the line runs.'],
        { checks: [{ files: app("import { useState } from 'react';\nfunction expensive() { console.log('called'); return [1, 2]; }\nexport default function App() {\n  const [list] = useState(expensive());\n  const [n, setN] = useState(0);\n  return <button onClick={() => setN(n + 1)}>{n}{list.length}</button>;\n}"), actions: clicks(2), output: 'called\ncalled\ncalled' }] },
      ),
      spot(
        'f',
        3,
        'The page crashes with "Too many re-renders" as soon as it loads. Which line is wrong?',
        J`
import { useState } from 'react';

export default function App() {
  const [n, setN] = useState(0);
  return <button onClick={setN(n + 1)}>{n}</button>;
}
`,
        [5],
        { line: 5, text: '  return <button onClick={() => setN(n + 1)}>{n}</button>;' },
        { actions: clicks(1), texts: ['0', '1'] },
        ['What does the setter do each time that line runs?'],
      ),
    ],
  },
];
