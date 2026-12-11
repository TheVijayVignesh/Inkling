// React Chapter 1 · The rendering model: the checks. Same contract as stages 1 of Chapter 0. predict_output keys are console lines
// after mount (no clicks: state changes in these checks start from an effect, which the prompt explains); every other key is tied
// to a run, and every mcq/multi_select choice was probed by hand with the same code.
import { J, F, app, clicks, po, mcq, multi, fb, spot } from '../lib.mjs';

const R = (h) => `<div id="root">${h}</div>`;
const HEAD = "import { useState } from 'react';\n";
const EFFECT_NOTE = '(`useEffect(fn, [])` runs `fn` once, after the first render.)';

export default [
  {
    concept: 'react-render-commit',
    lesson: {
      mentalModel:
        'Showing a component takes three steps. A trigger starts it (the first render, or a state setter). Render: React calls your component functions to work out the JSX, for the component and every component below it. Commit: React compares the new JSX with the old and writes only the differences to the page. Rendering must be pure: the same props and state give the same JSX, and nothing that existed before the call is changed; local variables you create in the call are fine.',
      snippet: J`
import { useState } from 'react';

function Label({ n }) {
  console.log('Label renders');
  return <b>{n}</b>;
}

export default function Counter() {
  const [n, setN] = useState(0);
  console.log('Counter renders');
  return <button onClick={() => setN(n + 1)}>Clicked <Label n={n} /></button>;
}
`,
      gotcha: 'Changing an outside variable, the page or the network from the body breaks purity: the component then shows different things for the same input. Do that work in event handlers or effects instead.',
      verify: { actions: clicks(2), texts: ['Clicked 0', 'Clicked 1', 'Clicked 2'], output: 'Counter renders\nLabel renders\nCounter renders\nLabel renders\nCounter renders\nLabel renders' },
    },
    questions: [
      mcq(
        'a',
        1,
        `After the first render the button is clicked once. Which lines does the click add to the console?\n${F(J`
function Icon() { console.log('icon'); return <i>*</i>; }
function Toolbar() { console.log('toolbar'); return <b><Icon /></b>; }
function Editor() {
  const [n, setN] = useState(0);
  console.log('editor');
  return <button onClick={() => setN(n + 1)}>save {n}<Toolbar /></button>;
}
function Preview() { console.log('preview'); return <p>preview</p>; }
export default function App() { console.log('app'); return <><Editor /><Preview /></>; }
`)}`,
        ['`editor`', '`editor` and `toolbar`', '`editor`, `toolbar` and `icon`', '`app`, `editor`, `toolbar`, `icon` and `preview`'],
        2,
        ['Which component owns the state that changed, and what lies below it?'],
        { checks: [{ files: app(`${HEAD}function Icon() { console.log('icon'); return <i>*</i>; }\nfunction Toolbar() { console.log('toolbar'); return <b><Icon /></b>; }\nfunction Editor() {\n  const [n, setN] = useState(0);\n  console.log('editor');\n  return <button onClick={() => setN(n + 1)}>save {n}<Toolbar /></button>;\n}\nfunction Preview() { console.log('preview'); return <p>preview</p>; }\nexport default function App() { console.log('app'); return <><Editor /><Preview /></>; }`), actions: clicks(1), output: 'app\neditor\ntoolbar\nicon\npreview\neditor\ntoolbar\nicon' }] },
      ),
      po(
        'b',
        1,
        'In which order do the components print on the first render?',
        J`
function Header() { console.log('Header'); return <h1>Hi</h1>; }
function Sidebar() { console.log('Sidebar'); return <nav>nav</nav>; }
function Main() { console.log('Main'); return <main><Sidebar /></main>; }

export default function App() {
  console.log('App');
  return <><Header /><Main /></>;
}
`,
        'App\nHeader\nMain\nSidebar',
        ['React renders a component, then the components it returned, top to bottom.'],
      ),
      spot(
        'c',
        2,
        'The total should stay 30 whenever the coupon button is clicked, but it grows. Which line is wrong?',
        J`
import { useState } from 'react';
const prices = [10, 20];
let total = 0;

export default function Cart() {
  const [coupon, setCoupon] = useState(false);
  prices.forEach((p) => { total += p; });
  return <button onClick={() => setCoupon(!coupon)}>Total: {total}</button>;
}
`,
        [7],
        { line: 7, text: '  const total = prices.reduce((sum, p) => sum + p, 0);' },
        { actions: clicks(1), texts: ['Total: 30', 'Total: 30'] },
        ['What happens to `total` each time the function runs?'],
      ),
      mcq(
        'd',
        2,
        `You type \`hello\` into the input, then click the button twice. The handler logs the input's text each time. What does the second log line say?\n${F(J`
function Form() {
  const [saved, setSaved] = useState(0);
  function handleClick() {
    console.log(document.querySelector('input').value);
    setSaved(saved + 1);
  }
  return <><input /><button onClick={handleClick}>saved {saved}</button></>;
}
`)}`,
        ['`hello`: React changed only the button text and kept the input', 'An empty line: the whole form is rebuilt', '`undefined`: the input is not in the page', '`saved 1`'],
        0,
        ['The second click happens after a render. What did that render change?'],
        { checks: [{ files: app(`${HEAD}export default function Form() {\n  const [saved, setSaved] = useState(0);\n  function handleClick() {\n    console.log(document.querySelector('input').value);\n    setSaved(saved + 1);\n  }\n  return <><input /><button onClick={handleClick}>saved {saved}</button></>;\n}`), actions: [{ input: 'input', value: 'hello' }, { click: 'button' }, { click: 'button' }], output: 'hello\nhello' }] },
      ),
      multi(
        'e',
        3,
        'Which of these are fine inside a component body, because they keep rendering pure? Pick every one.',
        ['Building an array with `push` and returning it as JSX', 'Computing a total from props with `reduce`', 'Adding 1 to a variable declared outside the component', 'Setting `document.title`', 'Showing `Math.random()` on the page'],
        [0, 1],
        ['A pure body gives the same result when React calls it twice with the same inputs.'],
        {
          checks: [
            { files: app(`${HEAD}export default function App() {\n  const [k, setK] = useState(0);\n  const rows = [];\n  for (let i = 0; i < 2; i++) rows.push(<b key={i}>{i}</b>);\n  return <button onClick={() => setK(k + 1)}>{rows}</button>;\n}`), actions: clicks(1), texts: ['01', '01'] },
            { files: app(`${HEAD}export default function App(props) {\n  const [k, setK] = useState(0);\n  const total = [1, 2, 3].reduce((s, x) => s + x, 0);\n  return <button onClick={() => setK(k + 1)}>{total}</button>;\n}`), actions: clicks(1), texts: ['6', '6'] },
            { files: app(`${HEAD}let hits = 0;\nexport default function App() {\n  const [k, setK] = useState(0);\n  hits += 1;\n  return <button onClick={() => setK(k + 1)}>{hits}</button>;\n}`), actions: clicks(1), texts: ['1', '2'] },
          ],
          reasoning: 'react.dev Keeping Components Pure: "Where you can cause side effects": changing the page (document.title) and reading Math.random() are impure; local mutation (creating and filling an array during the same render) is allowed.',
        },
      ),
      po(
        'f',
        3,
        'A component can return early. In which order do the lines print?',
        J`
function Row({ label }) {
  console.log('row', label);
  return <li>{label}</li>;
}
function List({ items }) {
  console.log('list', items.length);
  if (items.length === 0) return <p>empty</p>;
  return <ul>{items.map((t) => <Row key={t} label={t} />)}</ul>;
}

export default function App() {
  console.log('app');
  return <><List items={['a', 'b']} /><List items={[]} /></>;
}
`,
        'app\nlist 2\nrow a\nrow b\nlist 0',
        ['Rows exist only for lists that have items.'],
      ),
    ],
  },

  {
    concept: 'react-state-snapshot',
    lesson: {
      mentalModel:
        'Every render has its own snapshot of state: inside it, a state variable never changes, and the handlers and JSX created in it keep those values. A setter does not change the current variable; it schedules the next render, so reading state right after a setter gives the old value. When the next value depends on the previous one, pass an updater (`n => n + 1`): React queues the updates and runs them in order on the latest value. Updates made in one handler, even after an `await`, are batched into one render.',
      snippet: J`
import { useState } from 'react';

export default function App() {
  const [n, setN] = useState(0);
  function handleClick() {
    setN(n + 1);
    console.log('handler saw', n, 'and asked for', n + 1);
  }
  return <button onClick={handleClick}>n is {n}</button>;
}
`,
      gotcha: 'Three `setN(n + 1)` calls add 1, not 3, because they all read the same snapshot: use `setN(x => x + 1)`. A timer or async callback also sees the state of the render that started it.',
      verify: { actions: clicks(2), texts: ['n is 0', 'n is 1', 'n is 2'], output: 'handler saw 0 and asked for 1\nhandler saw 1 and asked for 2' },
    },
    questions: [
      mcq(
        'a',
        2,
        `The score starts at 0. Click A once, then click B once. What is the score?\n${F(J`
function Game() {
  const [score, setScore] = useState(0);
  const a = () => { setScore(score + 2); setScore(score + 2); };
  const b = () => { setScore((s) => s + 2); setScore((s) => s + 2); };
  return <><button onClick={a}>A</button><button onClick={b}>B</button><p>{score}</p></>;
}
`)}`,
        ['4', '6', '8', '2'],
        1,
        ['Work out what each button adds when it starts from the score it is given.'],
        { checks: [{ files: app(`${HEAD}export default function Game() {\n  const [score, setScore] = useState(0);\n  const a = () => { setScore(score + 2); setScore(score + 2); };\n  const b = () => { setScore((s) => s + 2); setScore((s) => s + 2); };\n  return <><button onClick={a}>A</button><button onClick={b}>B</button><p>{score}</p></>;\n}`), actions: [{ click: 'button' }, { click: 'button ~ button' }], texts: ['AB0', 'AB2', 'AB6'] }] },
      ),
      po(
        'b',
        2,
        `Two setters run in one effect. What is printed? ${EFFECT_NOTE}`,
        J`
import { useState, useEffect } from 'react';

export default function App() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  console.log('render', a, b);
  useEffect(() => {
    setA(a + 1);
    setB(b + 2);
  }, []);
  return <p>{a} {b}</p>;
}
`,
        'render 0 0\nrender 1 2',
        ['React waits until the effect has finished before it renders again.'],
      ),
      fb(
        'c',
        2,
        'Fill the three blanks so that one click adds 3 to the count.',
        J`
import { useState } from 'react';

export default function App() {
  const [n, setN] = useState(0);
  function addThree() {
    setN(___);
    setN(___);
    setN(___);
  }
  return <button onClick={addThree}>{n}</button>;
}
`,
        [['n => n + 1', '(n) => n + 1', 'x => x + 1', '(x) => x + 1', 'c => c + 1'], ['n => n + 1', '(n) => n + 1', 'x => x + 1', '(x) => x + 1', 'c => c + 1'], ['n => n + 1', '(n) => n + 1', 'x => x + 1', '(x) => x + 1', 'c => c + 1']],
        { actions: clicks(1), texts: ['0', '3'] },
        ['Each call must start from the result of the one before it.'],
      ),
      spot(
        'd',
        2,
        'After one click the page says 1, but the console says `saved 0`. Which line is wrong?',
        J`
import { useState } from 'react';
function save(v) { console.log('saved', v); }

export default function App() {
  const [n, setN] = useState(0);
  return <button onClick={() => { setN(n + 1); save(n); }}>{n}</button>;
}
`,
        [6],
        { line: 6, text: '  return <button onClick={() => { setN(n + 1); save(n + 1); }}>{n}</button>;' },
        { actions: clicks(1), texts: ['0', '1'], output: 'saved 1' },
        ['What is the value of `n` in the line after `setN`?'],
      ),
      mcq(
        'e',
        3,
        `The button is clicked twice in a row, before the first timer fires. What is printed?\n${F(J`
function Timer() {
  const [n, setN] = useState(0);
  function handleClick() {
    setTimeout(() => console.log('later:', n), 100);
    setN(n + 5);
  }
  return <button onClick={handleClick}>{n}</button>;
}
`)}`,
        ['`later: 5` and `later: 5`', '`later: 0` and `later: 0`', '`later: 0` and `later: 10`', '`later: 0` and `later: 5`'],
        3,
        ['Each timer remembers the render in which its click happened.'],
        { checks: [{ files: app(`${HEAD}export default function Timer() {\n  const [n, setN] = useState(0);\n  function handleClick() {\n    setTimeout(() => console.log('later:', n), 100);\n    setN(n + 5);\n  }\n  return <button onClick={handleClick}>{n}</button>;\n}`), actions: clicks(2), output: 'later: 0\nlater: 5' }] },
      ),
      multi(
        'f',
        3,
        'Which statements are true? Pick every one.',
        ['After `setN(n + 1)`, the variable `n` in the same handler still holds the old value', '`setN(n + 1)` called three times adds 3', 'Two setters in one handler cause two renders', 'An updater `setN(x => x + 1)` receives the latest queued value', 'A handler from an earlier render still sees that render\'s state'],
        [0, 3, 4],
        ['Think about what a snapshot is, and what React does with a queue.'],
        {
          checks: [
            { files: app(`${HEAD}export default function App() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => { setN(n + 1); console.log(n); }}>{n}</button>;\n}`), actions: clicks(1), output: '0' },
            { files: app(`${HEAD}export default function App() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => { setN(n + 1); setN(n + 1); setN(n + 1); }}>{n}</button>;\n}`), actions: clicks(1), texts: ['0', '1'] },
            { files: app(`${HEAD}export default function App() {\n  const [a, setA] = useState(0);\n  const [b, setB] = useState(0);\n  console.log('render');\n  return <button onClick={() => { setA(a + 1); setB(b + 1); }}>{a}{b}</button>;\n}`), actions: clicks(1), output: 'render\nrender' },
            { files: app(`${HEAD}export default function App() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => { setN((x) => x + 1); setN((x) => x + 1); }}>{n}</button>;\n}`), actions: clicks(1), texts: ['0', '2'] },
            { files: app(`${HEAD}export default function App() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => { setTimeout(() => console.log('timer', n), 50); setN(n + 1); }}>{n}</button>;\n}`), actions: clicks(1), output: 'timer 0' },
          ],
        },
      ),
      po(
        'g',
        4,
        `Updates run in order on a queue. What is printed? ${EFFECT_NOTE}`,
        J`
import { useState, useEffect } from 'react';

export default function App() {
  const [n, setN] = useState(0);
  console.log('render', n);
  useEffect(() => {
    setN(n + 1);
    setN(n + 1);
    setN((x) => x + 10);
    console.log('effect sees', n);
  }, []);
  return <p>{n}</p>;
}
`,
        'render 0\neffect sees 0\nrender 11',
        ['A plain value replaces the state; an updater transforms what came before it.'],
      ),
    ],
  },

  {
    concept: 'react-state-objects',
    lesson: {
      mentalModel:
        'React decides whether state changed with `Object.is`: a new object or array counts as a change, the same one edited in place does not, so state is treated as read-only. To change an object, build a copy with spread and the new field (`{ ...user, age: 31 }`), copying every level on the path to a nested value. To change an array, use the methods that return a new one: `[...items, x]`, `filter`, `map`, `toSorted`; never `push`, `splice`, `sort`, `reverse` or assignment by index.',
      snippet: J`
import { useState } from 'react';

export default function Profile() {
  const [user, setUser] = useState({ name: 'Ada', age: 30 });
  console.log('render', user.age);
  return <button onClick={() => setUser({ ...user, age: user.age + 1 })}>
    {user.name} is {user.age}
  </button>;
}
`,
      gotcha: '`items.push(x); setItems(items)` edits the array in place and hands React the same array: nothing looks changed, so there is no render. Use `setItems([...items, x])`.',
      verify: { actions: clicks(2), texts: ['Ada is 30', 'Ada is 31', 'Ada is 32'], output: 'render 30\nrender 31\nrender 32' },
    },
    questions: [
      mcq(
        'a',
        1,
        `Which button shows \`Ada is 31\` after one click?\n${F(J`
const [user, setUser] = useState({ name: 'Ada', age: 30 });
// A: onClick={() => { user.age = 31; }}
// B: onClick={() => setUser({ ...user, age: 31 })}
// C: onClick={() => setUser(user.age = 31)}
// D: onClick={() => { user.age++; setUser(user); }}
`)}`,
        ['A, `user.age = 31`', 'B, `setUser({ ...user, age: 31 })`', 'C, `setUser(user.age = 31)`', 'D, `user.age++; setUser(user)`'].map((x, i) => x),
        1,
        ['Which options give React a new object?'],
        {
          checks: ['{ user.age = 31; }', 'setUser({ ...user, age: 31 })', 'setUser(user.age = 31)', '{ user.age++; setUser(user); }'].map((h, i) => ({
            files: app(`${HEAD}export default function App() {\n  const [user, setUser] = useState({ name: 'Ada', age: 30 });\n  return <button onClick={() => ${h.startsWith('{') ? h : h}}>{user.name} is {user.age}</button>;\n}`),
            actions: clicks(1),
            texts: ['Ada is 30', i === 1 ? 'Ada is 31' : i === 2 ? 'is' : 'Ada is 30'],
          })),
        },
      ),
      po(
        'b',
        1,
        'Which comparisons are true? (JavaScript: objects are compared by reference.)',
        J`
const a = { n: 1 };
const b = { ...a };
const c = a;
console.log(a === b, a === c, Object.is(a, b), Object.is(a.n, b.n));

export default function App() {
  return null;
}
`,
        'false true false true',
        ['Spread creates a new object; assignment copies a reference.'],
      ),
      fb(
        'c',
        2,
        'Fill the blank so that clicking removes the item with id 1.',
        J`
import { useState } from 'react';

export default function App() {
  const [todos, setTodos] = useState([{ id: 1, text: 'Tea' }, { id: 2, text: 'Cake' }]);
  return <>
    <button onClick={() => setTodos(todos.___((t) => t.id !== 1))}>remove</button>
    <p>{todos.map((t) => t.text).join()}</p>
  </>;
}
`,
        [['filter']],
        { actions: clicks(1), texts: ['removeTea,Cake', 'removeCake'] },
        ['Which array method keeps only the items that pass a test, and returns a new array?'],
      ),
      spot(
        'd',
        2,
        'Clicking add does nothing on screen, although the array does grow. Which line is wrong?',
        J`
import { useState } from 'react';

export default function App() {
  const [items, setItems] = useState(['a']);
  return <>
    <button onClick={() => { items.push('x'); setItems(items); }}>add</button>
    <p>{items.join(',')}</p>
  </>;
}
`,
        [6],
        { line: 6, text: "    <button onClick={() => setItems([...items, 'x'])}>add</button>" },
        { actions: clicks(1), texts: ['adda', 'adda,x'] },
        ['Does React see a different array after the click, or the same one?'],
      ),
      mcq(
        'e',
        3,
        `Only the city should change; the street must stay. Which update does that?\n${F(J`
const [user, setUser] = useState({ name: 'Ada', address: { city: 'Rome', street: 'Via 1' } });
// A: setUser({ ...user, city: 'Oslo' })
// B: setUser({ ...user, address: { city: 'Oslo' } })
// C: setUser({ ...user, address: { ...user.address, city: 'Oslo' } })
// D: user.address.city = 'Oslo'; setUser(user)
`)}`,
        ['A', 'B', 'C', 'D'],
        2,
        ['Which option copies the inner object and keeps its other fields?'],
        {
          checks: ["{ ...user, city: 'Oslo' }", "{ ...user, address: { city: 'Oslo' } }", "{ ...user, address: { ...user.address, city: 'Oslo' } }"].map((h, i) => ({
            files: app(`${HEAD}export default function App() {\n  const [user, setUser] = useState({ name: 'Ada', address: { city: 'Rome', street: 'Via 1' } });\n  return <button onClick={() => setUser(${h})}>{user.address.city} {user.address.street}</button>;\n}`),
            actions: clicks(1),
            texts: ['Rome Via 1', i === 0 ? 'Rome Via 1' : i === 1 ? 'Oslo' : 'Oslo Via 1'],
          })).concat([{ files: app(`${HEAD}export default function App() {\n  const [user, setUser] = useState({ name: 'Ada', address: { city: 'Rome', street: 'Via 1' } });\n  return <button onClick={() => { user.address.city = 'Oslo'; setUser(user); }}>{user.address.city} {user.address.street}</button>;\n}`), actions: clicks(1), texts: ['Rome Via 1', 'Rome Via 1'] }]),
        },
      ),
      multi(
        'f',
        3,
        '`items` is `["a", "b"]`. Which expressions give the setter a new array and leave `items` unchanged? Pick every one.',
        ['`[...items, "x"]`', '`items.concat("x")`', '`items.filter((t) => t !== "a")`', '`items.splice(0, 1)`', '`items.sort()`'],
        [0, 1, 2],
        ['Which of these change the array they are called on?'],
        { checks: [{ files: app("export default function App() {\n  const items = ['b', 'a'];\n  const x = [...items, 'x'], y = items.concat('x'), z = items.filter((t) => t !== 'a');\n  console.log(items.join(), x.join(), y.join(), z.join());\n  const removed = items.splice(0, 1);\n  console.log(items.join(), removed.join());\n  const s = items.sort();\n  console.log(s === items);\n  return null;\n}"), output: 'b,a b,a,x b,a,x b\na b\ntrue' }] },
      ),
      po(
        'g',
        4,
        'Which methods return a new array, and which edit it in place? What is printed?',
        J`
const a = [3, 1, 2];
console.log(a.sort() === a, a.toSorted() === a, a.reverse() === a);
console.log(a.concat() === a, a.with(0, 9) === a, a.toReversed().join());

export default function App() {
  return null;
}
`,
        'true false true\nfalse false 1,2,3',
        ['`sort` and `reverse` change `a`; remember its order before the later lines.'],
      ),
    ],
  },

  {
    concept: 'react-state-structure',
    lesson: {
      mentalModel:
        'Keep the smallest state that describes the screen and compute everything else in the body: a count, a full name or a filtered list is a plain variable, always in step with its source. Never copy an object into a second state; store its id and look it up. Prefer one `status` value to booleans that can contradict each other. When two components need the same value, keep it in their closest common parent and pass the value and a handler down as props.',
      snippet: J`
import { useState } from 'react';
const all = ['apple', 'banana', 'cherry'];

export default function App() {
  const [query, setQuery] = useState('');
  const visible = all.filter((f) => f.includes(query));
  return <>
    <input value={query} onChange={(e) => setQuery(e.target.value)} />
    <p>{visible.length} of {all.length}: {visible.join(', ')}</p>
  </>;
}
`,
      gotcha: 'A copy in state goes stale: `useState(items[0])` or `useState(props.value)` copies once, and later changes to the source never reach it. Store an id, or compute the value during render.',
      verify: { actions: [{ input: 'input', value: 'an' }], texts: ['3 of 3: apple, banana, cherry', '1 of 3: banana'] },
    },
    questions: [
      mcq(
        'a',
        1,
        'A form keeps `firstName` and `lastName` in state. Which of these should NOT be a third `useState`?',
        ['The text typed in a search box', 'Whether a dialog is open', 'The list of todos', '`fullName`, the two names joined'],
        3,
        ['Can the value be worked out from state that already exists?'],
        { checks: [{ files: app(`${HEAD}export default function App() {\n  const [first, setFirst] = useState('Ada');\n  const [last] = useState('Lovelace');\n  const fullName = first + ' ' + last;\n  return <button onClick={() => setFirst('Bo')}>{fullName}</button>;\n}`), actions: clicks(1), texts: ['Ada Lovelace', 'Bo Lovelace'] }] },
      ),
      fb(
        'b',
        1,
        'Fill the blank so that the number of finished todos is computed in the body, not stored.',
        J`
import { useState } from 'react';

export default function App() {
  const [todos] = useState([{ t: 'a', done: true }, { t: 'b', done: false }, { t: 'c', done: false }]);
  const done = todos.___((x) => x.done).length;
  return <p>{done} of {todos.length} done</p>;
}
`,
        [['filter']],
        { text: '1 of 3 done' },
        ['Which method keeps only some items?'],
      ),
      spot(
        'c',
        2,
        'After add and then remove the page should say `2 items`, but it still says `3 items`. Which line is wrong?',
        J`
import { useState } from 'react';

export default function App() {
  const [items, setItems] = useState(['a', 'b']);
  const [count, setCount] = useState(2);
  const add = () => { setItems([...items, 'x']); setCount(count + 1); };
  const remove = () => setItems(items.slice(1));
  return <><button onClick={add}>add</button><button onClick={remove}>remove</button><p>{count} items</p></>;
}
`,
        [7, 8],
        { line: 8, text: '  return <><button onClick={add}>add</button><button onClick={remove}>remove</button><p>{items.length} items</p></>;' },
        { actions: [{ click: 'button' }, { click: 'button ~ button' }], texts: ['addremove2 items', 'addremove3 items', 'addremove2 items'] },
        ['How many places must change whenever the list changes?'],
      ),
      mcq(
        'd',
        2,
        '`Filter` (a search input) and `List` (the matching rows) are siblings and both need the search text. Where should `useState` for the text go?',
        ['In `Filter`, and `List` reads it from the DOM', 'In `App`, their closest common parent, passed down as props', 'In both, kept in sync by hand', 'In a variable at the top of the file'],
        1,
        ['Who is the nearest component that contains both?'],
        { checks: [{ files: app(`${HEAD}function Filter({ value, onChange }) { return <input value={value} onChange={(e) => onChange(e.target.value)} />; }\nfunction List({ query }) { return <p>rows for {query}</p>; }\nexport default function App() {\n  const [query, setQuery] = useState('');\n  return <><Filter value={query} onChange={setQuery} /><List query={query} /></>;\n}`), actions: [{ input: 'input', value: 'tea' }], texts: ['rows for', 'rows for tea'] }], reasoning: 'react.dev Sharing State Between Components: lifting state up to the closest common parent; passing the value and the setter down as props.' },
      ),
      multi(
        'e',
        3,
        'A shop page keeps these in state. Which should be computed during render instead? Pick every one.',
        ['`isEmpty`, true when `items` is empty', '`total`, the sum of the prices in `items`', '`selectedItem`, a copy of one of the items', '`query`, the text typed by the user', '`items`, the list the user edits'],
        [0, 1, 2],
        ['Which values can be recomputed from other state at any time?'],
        { reasoning: 'react.dev Choosing the State Structure: "Avoid redundant state" and "Avoid duplication in state": values computable from other state or props are derived during render; store an id instead of a copy. The query and the edited list are sources of truth.' },
      ),
      spot(
        'f',
        3,
        'After Start and then Finish the page shows `Loading...Done` together. Which line is wrong?',
        J`
import { useState } from 'react';

export default function App() {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const start = () => setLoading(true);
  const finish = () => setDone(true);
  return <><button onClick={start}>Start</button><button onClick={finish}>Finish</button><p>{loading && 'Loading...'}{done && 'Done'}</p></>;
}
`,
        [7, 8],
        { line: 7, text: '  const finish = () => { setLoading(false); setDone(true); };' },
        { actions: [{ click: 'button' }, { click: 'button ~ button' }], texts: ['StartFinish', 'StartFinishLoading...', 'StartFinishDone'] },
        ['Which combinations of the two booleans are meaningful?'],
      ),
    ],
  },

  {
    concept: 'react-reconciliation',
    lesson: {
      mentalModel:
        'React keeps a tree of what it rendered and compares new and old at each position: the same component type at the same position is the same component, so its state is kept and its props updated; a different type, or nothing, there removes the old one with its state and starts a new one. State hangs on the position in the tree, not on your function. A `key` is part of the identity, so changing it resets a component on purpose. A component defined inside another is a new type on every render and is rebuilt every time.',
      snippet: J`
import { useState } from 'react';

function Chat({ to }) {
  const [draft, setDraft] = useState('');
  return <><h2>To {to}</h2><input value={draft} onChange={(e) => setDraft(e.target.value)} /><p>Draft: {draft}</p></>;
}
export default function App() {
  const [to, setTo] = useState('Ada');
  return <><button onClick={() => setTo('Bo')}>Bo</button><Chat key={to} to={to} /></>;
}
`,
      gotcha: 'Without the `key`, the draft typed for Ada is still there for Bo: the same type at the same position keeps its state. That is how React works; the bug is a missing `key={to}`.',
      verify: { actions: [{ input: 'input', value: 'hi' }, { click: 'button' }], texts: ['BoTo AdaDraft:', 'BoTo AdaDraft: hi', 'BoTo BoDraft:'] },
    },
    questions: [
      mcq(
        'a',
        2,
        `Click the counter twice, then click \`box\`. What does the counter show?\n${F(J`
function Counter() {
  const [n, setN] = useState(0);
  return <button id="c" onClick={() => setN(n + 1)}>n {n}</button>;
}
export default function App() {
  const [boxed, setBoxed] = useState(false);
  return <><button id="t" onClick={() => setBoxed(!boxed)}>box</button>{boxed ? <div><Counter /></div> : <Counter />}</>;
}
`)}`,
        ['`n 0`: the wrapper puts it at a different place in the tree', '`n 2`: it is the same component', '`n 1`', 'The counter disappears'],
        0,
        ['Is the `Counter` in the same position in both branches?'],
        { checks: [{ files: app(`${HEAD}function Counter() {\n  const [n, setN] = useState(0);\n  return <button id="c" onClick={() => setN(n + 1)}>n {n}</button>;\n}\nexport default function App() {\n  const [boxed, setBoxed] = useState(false);\n  return <><button id="t" onClick={() => setBoxed(!boxed)}>box</button>{boxed ? <div><Counter /></div> : <Counter />}</>;\n}`), actions: [{ click: '#c' }, { click: '#c' }, { click: '#t' }], texts: ['boxn 0', 'boxn 1', 'boxn 2', 'boxn 0'] }] },
      ),
      fb(
        'b',
        2,
        'Fill the blank so that the quiz starts fresh for each question.',
        J`
import { useState } from 'react';

function Quiz({ q }) {
  const [answer, setAnswer] = useState('');
  return <><p>{q}</p><input value={answer} onChange={(e) => setAnswer(e.target.value)} /><p>Answer: {answer}</p></>;
}
export default function App() {
  const [q, setQ] = useState('2+2');
  return <><button onClick={() => setQ('3+3')}>next</button><Quiz key={___} q={q} /></>;
}
`,
        [['q']],
        { actions: [{ input: 'input', value: '4' }, { click: 'button' }], texts: ['next2+2Answer:', 'next2+2Answer: 4', 'next3+3Answer:'] },
        ['What identifies the question the form belongs to?'],
      ),
      spot(
        'c',
        2,
        'Switching from Ada to Bo keeps the note that was typed for Ada. Which line is wrong?',
        J`
import { useState } from 'react';

function Note({ who }) {
  const [text, setText] = useState('');
  return <label>{who}: <input value={text} onChange={(e) => setText(e.target.value)} /> [{text}]</label>;
}
export default function App() {
  const [who, setWho] = useState('Ada');
  return <><button onClick={() => setWho('Bo')}>switch</button><Note who={who} /></>;
}
`,
        [9],
        { line: 9, text: "  return <><button onClick={() => setWho('Bo')}>switch</button><Note key={who} who={who} /></>;" },
        { actions: [{ input: 'input', value: 'x' }, { click: 'button' }], texts: ['switchAda: []', 'switchAda: [x]', 'switchBo: []'] },
        ['The same component type at the same position keeps its state. What can make it a different component?'],
      ),
      mcq(
        'd',
        3,
        `Clicking \`like\` works, but after clicking \`theme\` the like count goes back to 0. Why?\n${F(J`
export default function App() {
  const [dark, setDark] = useState(false);
  function Likes() {
    const [n, setN] = useState(0);
    return <button id="like" onClick={() => setN(n + 1)}>like {n}</button>;
  }
  return <><button id="theme" onClick={() => setDark(!dark)}>theme</button><Likes /></>;
}
`)}`,
        ['`useState` does not work inside a nested function', 'State is lost whenever the parent renders', '`Likes` is a new function on every render of `App`, so React sees a new component type and rebuilds it', 'The click handler of `theme` resets every counter'],
        2,
        ['What does React compare to decide it is the same component?'],
        {
          checks: [
            { files: app(`${HEAD}export default function App() {\n  const [dark, setDark] = useState(false);\n  function Likes() {\n    const [n, setN] = useState(0);\n    return <button id="like" onClick={() => setN(n + 1)}>like {n}</button>;\n  }\n  return <><button id="theme" onClick={() => setDark(!dark)}>theme</button><Likes /></>;\n}`), actions: [{ click: '#like' }, { click: '#theme' }], texts: ['themelike 0', 'themelike 1', 'themelike 0'] },
            { files: app(`${HEAD}function Likes() {\n  const [n, setN] = useState(0);\n  return <button id="like" onClick={() => setN(n + 1)}>like {n}</button>;\n}\nexport default function App() {\n  const [dark, setDark] = useState(false);\n  return <><button id="theme" onClick={() => setDark(!dark)}>theme</button><Likes /></>;\n}`), actions: [{ click: '#like' }, { click: '#theme' }], texts: ['themelike 0', 'themelike 1', 'themelike 1'] },
          ],
        },
      ),
      multi(
        'e',
        3,
        'Which of these reset the state of a `Counter`? Pick every one.',
        ['Giving it a different `key`', 'The parent re-rendering', 'Rendering `<p>` in its place and later `<Counter />` again', 'Passing it a different prop', 'Moving it into a `<div>` it was not in before'],
        [0, 2, 4],
        ['Does React still think it is the same component in the same place?'],
        {
          checks: [
            { files: app(`${HEAD}function C() { const [n, setN] = useState(0); return <button id="c" onClick={() => setN(n + 1)}>n {n}</button>; }\nexport default function App() {\n  const [k, setK] = useState(1);\n  return <><button id="t" onClick={() => setK(k + 1)}>t</button><C key={k} /></>;\n}`), actions: [{ click: '#c' }, { click: '#t' }], texts: ['tn 0', 'tn 1', 'tn 0'] },
            { files: app(`${HEAD}function C({ p }) { const [n, setN] = useState(0); return <button id="c" onClick={() => setN(n + 1)}>n {n} p{p}</button>; }\nexport default function App() {\n  const [k, setK] = useState(1);\n  return <><button id="t" onClick={() => setK(k + 1)}>t</button><C p={k} /></>;\n}`), actions: [{ click: '#c' }, { click: '#t' }], texts: ['tn 0 p1', 'tn 1 p1', 'tn 1 p2'] },
            { files: app(`${HEAD}function C() { const [n, setN] = useState(0); return <button id="c" onClick={() => setN(n + 1)}>n {n}</button>; }\nexport default function App() {\n  const [s, setS] = useState(true);\n  return <><button id="t" onClick={() => setS(!s)}>t</button>{s ? <C /> : <p>other</p>}</>;\n}`), actions: [{ click: '#c' }, { click: '#t' }, { click: '#t' }], texts: ['tn 0', 'tn 1', 'tother', 'tn 0'] },
            { files: app(`${HEAD}function C() { const [n, setN] = useState(0); return <button id="c" onClick={() => setN(n + 1)}>n {n}</button>; }\nexport default function App() {\n  const [s, setS] = useState(false);\n  return <><button id="t" onClick={() => setS(!s)}>t</button>{s ? <div><C /></div> : <C />}</>;\n}`), actions: [{ click: '#c' }, { click: '#t' }], texts: ['tn 0', 'tn 1', 'tn 0'] },
          ],
        },
      ),
      mcq(
        'f',
        4,
        `Click the counter, then click \`swap\` in each version. In which version does the counter keep its count?\n${F(J`
// Version 1
{a ? <Counter /> : <Counter />}
// Version 2
{a && <Counter />}
{!a && <Counter />}
`)}`,
        ['Neither version', 'Both versions', 'Version 2 only', 'Version 1 only'],
        3,
        ['Count the slots each version has among its parent\'s children.'],
        {
          checks: [
            { files: app(`${HEAD}function Counter() { const [n, setN] = useState(0); return <button id="c" onClick={() => setN(n + 1)}>n {n}</button>; }\nexport default function App() {\n  const [a, setA] = useState(true);\n  return <><button id="t" onClick={() => setA(!a)}>swap</button>{a ? <Counter /> : <Counter />}</>;\n}`), actions: [{ click: '#c' }, { click: '#t' }], texts: ['swapn 0', 'swapn 1', 'swapn 1'] },
            { files: app(`${HEAD}function Counter() { const [n, setN] = useState(0); return <button id="c" onClick={() => setN(n + 1)}>n {n}</button>; }\nexport default function App() {\n  const [a, setA] = useState(true);\n  return <><button id="t" onClick={() => setA(!a)}>swap</button>{a && <Counter />}{!a && <Counter />}</>;\n}`), actions: [{ click: '#c' }, { click: '#t' }], texts: ['swapn 0', 'swapn 1', 'swapn 0'] },
          ],
        },
      ),
    ],
  },

  {
    concept: 'react-keys-deep',
    lesson: {
      mentalModel:
        'State follows the key. With `key={index}` the key is the position, so when items are inserted, deleted or sorted the state of a row stays at its position instead of moving with its item. Use a stable id from the data, created when the item is created, never during render. A random key (`Math.random()`) is different on every render, so React removes and rebuilds every row each time, losing state and focus. Keys only have to be unique among siblings.',
      snippet: J`
import { useState } from 'react';

function Row({ name }) {
  const [n, setN] = useState(0);
  return <li><button onClick={() => setN(n + 1)}>{name}: {n}</button></li>;
}
export default function App() {
  const [names, setNames] = useState(['Tea', 'Cake', 'Jam']);
  return <><button id="d" onClick={() => setNames(names.slice(1))}>delete first</button><ul>{names.map((t) => <Row key={t} name={t} />)}</ul></>;
}
`,
      gotcha: 'The index key hides until the list changes: after a sort, delete or insert, rows show the right text but carry the state of another item. Replace it with an id.',
      verify: { actions: [{ click: 'li:nth-child(2) button' }, { click: '#d' }], texts: ['delete firstTea: 0Cake: 0Jam: 0', 'delete firstTea: 0Cake: 1Jam: 0', 'delete firstCake: 1Jam: 0'] },
    },
    questions: [
      mcq(
        'a',
        2,
        `Click the counter of Z once, then click \`delete first\`. What do the rows show?\n${F(J`
function Row({ name }) {
  const [n, setN] = useState(0);
  return <li><button onClick={() => setN(n + 1)}>{name}: {n}</button></li>;
}
export default function App() {
  const [names, setNames] = useState(['X', 'Y', 'Z']);
  return <><button id="d" onClick={() => setNames(names.slice(1))}>delete first</button><ul>{names.map((t, i) => <Row key={i} name={t} />)}</ul></>;
}
`)}`,
        ['`Y: 0` and `Z: 1`', '`Y: 0` and `Z: 0`', '`Y: 1` and `Z: 0`', 'Only `Z` is left'],
        1,
        ['With index keys, which instance does React remove when the list gets shorter?'],
        { checks: [{ files: app(`${HEAD}function Row({ name }) {\n  const [n, setN] = useState(0);\n  return <li><button onClick={() => setN(n + 1)}>{name}: {n}</button></li>;\n}\nexport default function App() {\n  const [names, setNames] = useState(['X', 'Y', 'Z']);\n  return <><button id="d" onClick={() => setNames(names.slice(1))}>delete first</button><ul>{names.map((t, i) => <Row key={i} name={t} />)}</ul></>;\n}`), actions: [{ click: 'li:nth-child(3) button' }, { click: '#d' }], texts: ['delete firstX: 0Y: 0Z: 0', 'delete firstX: 0Y: 0Z: 1', 'delete firstY: 0Z: 0'] }] },
      ),
      spot(
        'b',
        2,
        'Liking Ada and then deleting Ada leaves the like on Bo instead. Which line is wrong?',
        J`
import { useState } from 'react';

function Person({ name }) {
  const [likes, setLikes] = useState(0);
  return <li><button onClick={() => setLikes(likes + 1)}>{name} {likes}</button></li>;
}
export default function App() {
  const [people, setPeople] = useState(['Ada', 'Bo']);
  return <><button id="d" onClick={() => setPeople(people.slice(1))}>delete first</button><ul>{people.map((p, i) => <Person key={i} name={p} />)}</ul></>;
}
`,
        [9],
        { line: 9, text: '  return <><button id="d" onClick={() => setPeople(people.slice(1))}>delete first</button><ul>{people.map((p) => <Person key={p} name={p} />)}</ul></>;' },
        { actions: [{ click: 'li button' }, { click: '#d' }], texts: ['delete firstAda 0Bo 0', 'delete firstAda 1Bo 0', 'delete firstBo 0'] },
        ['Which row\'s instance does React remove when the list gets shorter, and which item is that?'],
      ),
      mcq(
        'c',
        3,
        'Why is `key={Math.random()}` worse than leaving the key out?',
        ['It gives a new key on every render, so every row is destroyed and rebuilt: state and focus are lost', 'It makes React sort the list randomly', 'Random numbers are not allowed as keys', 'It only breaks the first render'],
        0,
        ['What does React do when a key it saw last time is gone?'],
        { checks: [{ files: app(`${HEAD}function Counter() { const [n, setN] = useState(0); return <button id="c" onClick={() => setN(n + 1)}>n {n}</button>; }\nexport default function App() {\n  const [tick, setTick] = useState(0);\n  return <><button id="t" onClick={() => setTick(tick + 1)}>t {tick}</button><ul><Counter key={Math.random()} /></ul></>;\n}`), actions: [{ click: '#c' }, { click: '#t' }], texts: ['t 0n 0', 't 0n 1', 't 1n 0'], allowWarnings: true }] },
      ),
      po(
        'd',
        3,
        `A component logs when it is created, and the key changes after the first render. What is printed? ${EFFECT_NOTE}`,
        J`
import { useState, useEffect } from 'react';

function Row() {
  useState(() => console.log('created'));
  return <i>row</i>;
}
export default function App() {
  const [version, setVersion] = useState(1);
  useEffect(() => setVersion(2), []);
  return <Row key={version} />;
}
`,
        'created\ncreated',
        ['A different key makes it a different component.'],
      ),
      multi(
        'e',
        3,
        'The list can be reordered, and items added and deleted. Which keys are safe? Pick every one.',
        ['A database id such as `item.id`', 'A slug or code that is unique and never changes', 'The array index', '`Math.random()`', '`item.name + index`'],
        [0, 1],
        ['A safe key stays attached to the same item whatever happens to the list.'],
        { reasoning: 'react.dev Rendering Lists, "Rules of keys": keys must be unique among siblings, must not change, and must not be generated during render; an index (alone or mixed into a string) changes when items move.' },
      ),
      spot(
        'f',
        3,
        'Clicking the counter, then clicking `tick`, resets the counter to 0. Which line is wrong?',
        J`
import { useState } from 'react';

function Counter() {
  const [n, setN] = useState(0);
  return <li><button id="c" onClick={() => setN(n + 1)}>n {n}</button></li>;
}
export default function App() {
  const [tick, setTick] = useState(0);
  const items = [{ id: 'a' }];
  return <><button id="t" onClick={() => setTick(tick + 1)}>t {tick}</button><ul>{items.map((x) => <Counter key={Math.random()} />)}</ul></>;
}
`,
        [10],
        { line: 10, text: '  return <><button id="t" onClick={() => setTick(tick + 1)}>t {tick}</button><ul>{items.map((x) => <Counter key={x.id} />)}</ul></>;' },
        { actions: [{ click: '#c' }, { click: '#t' }], texts: ['t 0n 0', 't 0n 1', 't 1n 1'] },
        ['What should identify a row between renders?'],
      ),
      po(
        'g',
        4,
        `The first item is removed after the first render, and the list is keyed by index. What is printed? ${EFFECT_NOTE}`,
        J`
import { useState, useEffect } from 'react';

function Row({ name }) {
  useEffect(() => {
    console.log('mount', name);
    return () => console.log('unmount', name);
  }, []);
  return <li>{name}</li>;
}
export default function App() {
  const [names, setNames] = useState(['A', 'B', 'C']);
  useEffect(() => setNames((n) => n.slice(1)), []);
  return <ul>{names.map((t, i) => <Row key={i} name={t} />)}</ul>;
}
`,
        'mount A\nmount B\nmount C\nunmount C',
        ['Which instance disappears when a list keyed by index gets shorter?'],
      ),
    ],
  },

  {
    concept: 'react-purity-strict',
    lesson: {
      mentalModel:
        '`<StrictMode>` adds development-only checks to its subtree: it calls component bodies, state initializers and updaters twice, and runs every effect as mount, cleanup, mount again when a component first appears. Nothing changes in production, and a pure component with a matching effect and cleanup does not notice. It exists to expose impure renders (an outside variable changed in the body) and missing cleanups while you develop. Fix the code, not the wrapper.',
      snippet: J`
import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';

function Clock({ name }) {
  console.log('render', name);
  useEffect(() => {
    console.log('start', name);
    return () => console.log('stop', name);
  }, [name]);
  return <p>{name}</p>;
}
createRoot(document.getElementById('root')).render(<StrictMode><Clock name="A" /></StrictMode>);
`,
      gotcha: 'A module-level counter or list changed while rendering doubles under Strict Mode. Do not remove Strict Mode or guard with a flag: pass the value in as a prop, derive it from state, or move the change into a handler or effect.',
      verify: { text: 'A', output: 'render A\nrender A\nstart A\nstop A\nstart A' },
    },
    questions: [
      mcq(
        'a',
        1,
        `Why does \`render\` print twice on the first render?\n${F(J`
function Hello() {
  console.log('render');
  return <p>Hello</p>;
}
export default function App() {
  return <StrictMode><Hello /></StrictMode>;
}
`)}`,
        ['The parent rendered twice because of a state change', 'Strict Mode calls components twice in development to expose impure code', 'The effect ran and rendered again', 'React retried because the first render failed'],
        1,
        ['What does the wrapper in the code do?'],
        { checks: [{ files: app(`import { StrictMode } from 'react';\nfunction Hello() {\n  console.log('render');\n  return <p>Hello</p>;\n}\nexport default function App() {\n  return <StrictMode><Hello /></StrictMode>;\n}`), output: 'render\nrender' }, { files: app(`function Hello() {\n  console.log('render');\n  return <p>Hello</p>;\n}\nexport default function App() {\n  return <Hello />;\n}`), output: 'render' }] },
      ),
      po(
        'b',
        2,
        'Two sibling components are inside Strict Mode. In which order do the lines print?',
        J`
import { StrictMode } from 'react';

function A() { console.log('A'); return <i>a</i>; }
function B() { console.log('B'); return <i>b</i>; }

export default function App() {
  return <StrictMode><A /><B /></StrictMode>;
}
`,
        'A\nA\nB\nB',
        ['Does React render both components once, and then both again, or each one twice?'],
      ),
      spot(
        'c',
        2,
        'Under Strict Mode the two items are numbered #1 and #3, but they should be #0 and #1. Which line is wrong?',
        J`
import { StrictMode } from 'react';

let nextId = 0;
function Item({ i, text }) {
  const id = nextId++;
  return <li>#{id} {text}</li>;
}
export default function App() {
  return <StrictMode><ul><Item i={0} text="a" /><Item i={1} text="b" /></ul></StrictMode>;
}
`,
        [5],
        { line: 5, text: '  const id = i;' },
        { text: '#0 a#1 b' },
        ['Which of the two numbers does not depend on how often React calls the function?'],
      ),
      mcq(
        'd',
        2,
        `The effect opens and closes a connection. What does this print in Strict Mode?\n${F(J`
function Socket() {
  useEffect(() => {
    console.log('open');
    return () => console.log('close');
  }, []);
  return <p>socket</p>;
}
// main.jsx: createRoot(root).render(<StrictMode><Socket /></StrictMode>)
`)}`,
        ['`open`', '`open`, `open`', '`open`, `close`', '`open`, `close`, `open`'],
        3,
        ['Strict Mode simulates the component leaving the screen and coming back.'],
        { checks: [{ files: app(`import { StrictMode, useEffect } from 'react';\nimport { createRoot } from 'react-dom/client';\nfunction Socket() {\n  useEffect(() => {\n    console.log('open');\n    return () => console.log('close');\n  }, []);\n  return <p>socket</p>;\n}\ncreateRoot(document.getElementById('root')).render(<StrictMode><Socket /></StrictMode>);`), output: 'open\nclose\nopen' }] },
      ),
      multi(
        'e',
        3,
        'Which things does Strict Mode do? Pick every one.',
        ['Calls component bodies twice in development', 'Runs effects as mount, cleanup, mount when a component first appears', 'Does both of these in a production build too', 'Catches errors thrown in event handlers', 'Calls state initializers and updater functions twice in development'],
        [0, 1, 4],
        ['Which of these only exist while you develop?'],
        {
          checks: [
            { files: app(`import { StrictMode, useState } from 'react';\nfunction Row() {\n  const [n] = useState(() => { console.log('init'); return 0; });\n  console.log('render');\n  return <i>{n}</i>;\n}\nexport default function App() { return <StrictMode><Row /></StrictMode>; }`), output: 'init\ninit\nrender\nrender' },
          ],
          reasoning: 'react.dev StrictMode reference: "Strict Mode enables the following development-only behaviors" (double render, double effects, double ref callbacks); "The behaviors do not affect production"; it does not catch errors in event handlers (error boundaries do not either, lesson 37).',
        },
      ),
      po(
        'f',
        4,
        'The whole app is wrapped in Strict Mode, as in a real `main.jsx`, and the component has an effect with a cleanup. What is printed, in order?',
        J`
import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';

function Timer() {
  console.log('render');
  useEffect(() => {
    console.log('mount');
    return () => console.log('cleanup');
  }, []);
  return <p>timer</p>;
}
createRoot(document.getElementById('root')).render(<StrictMode><Timer /></StrictMode>);
`,
        'render\nrender\nmount\ncleanup\nmount',
        ['The double render comes first; the extra effect cycle comes after the commit.'],
      ),
    ],
  },
];
