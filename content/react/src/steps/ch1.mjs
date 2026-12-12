// React Chapter 1 · The rendering model: lesson steps. Assumes JavaScript Chapters 0-3 and React Chapter 0. Every code sample is
// rendered by build-stage1.mjs on React 19.3's development build in jsdom and must show what its `verify` says. Facts checked against
// react.dev: Render and Commit, State as a Snapshot, Queueing a Series of State Updates, Updating Objects/Arrays in State, Choosing
// the State Structure, Sharing State Between Components, Preserving and Resetting State, Keeping Components Pure, StrictMode.
import { J, clicks, guess, explain, watch, gotcha, recap, learn, api } from '../lib.mjs';

export const sources = {
  'react-render-commit': [learn('render-and-commit', 'Render and Commit'), learn('keeping-components-pure', 'Keeping Components Pure'), learn('responding-to-events', 'Responding to Events')],
  'react-state-snapshot': [learn('state-as-a-snapshot', 'State as a Snapshot'), learn('queueing-a-series-of-state-updates', 'Queueing a Series of State Updates'), api('react/useState', 'useState (the updater function, batching)')],
  'react-state-objects': [learn('updating-objects-in-state', 'Updating Objects in State'), learn('updating-arrays-in-state', 'Updating Arrays in State'), { title: 'MDN: Object.is()', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/is' }],
  'react-state-structure': [learn('choosing-the-state-structure', 'Choosing the State Structure'), learn('sharing-state-between-components', 'Sharing State Between Components'), learn('thinking-in-react', 'Thinking in React')],
  'react-reconciliation': [learn('preserving-and-resetting-state', 'Preserving and Resetting State'), learn('rendering-lists#keeping-list-items-in-order-with-key', 'Rendering Lists: keeping items in order with key')],
  'react-keys-deep': [learn('rendering-lists', 'Rendering Lists'), learn('preserving-and-resetting-state#option-2-resetting-state-with-a-key', 'Resetting state with a key'), api('react/Fragment', 'Fragment')],
  'react-purity-strict': [api('react/StrictMode', 'StrictMode'), learn('keeping-components-pure', 'Keeping Components Pure'), learn('you-might-not-need-an-effect#how-to-handle-the-effect-firing-twice-in-development', 'The Effect firing twice in development')],
};

export default {
  'react-render-commit': [
    guess('The button is clicked once. How many times has `Child` printed in total, counting the first render?', J`
import { useState } from 'react';

function Child() { console.log('child'); return <i>child</i>; }

export default function App() {
  const [n, setN] = useState(0);
  console.log('app');
  return <><button onClick={() => setN(n + 1)}>{n}</button><Child /></>;
}
`, ['Once: its props did not change', 'Twice: it renders again with its parent', 'Never: it has no state'], 1, 'A render of a component renders everything below it, whether or not the props changed. `Child` runs on the first render and again after the click. (Lesson 33 shows how to skip it on purpose.)', { actions: clicks(1), output: 'app\nchild\napp\nchild' }),
    explain(
      'Trigger, render, commit',
      'Showing something takes three steps. A trigger starts it: the first render of the app, or a state setter being called. Render: React calls your component functions to work out what the screen should show. Commit: React writes the result to the page. If the result is the same as before, it writes nothing. The browser paints after the commit. Rendering is only calling functions: no page has changed yet. The example logs in the body, so each click prints a line for one render.',
      J`
import { useState } from 'react';

export default function App() {
  const [n, setN] = useState(0);
  console.log('render', n);
  return <button onClick={() => setN(n + 1)}>Clicked {n}</button>;
}
`,
      { actions: clicks(2), output: 'render 0\nrender 1\nrender 2' },
    ),
    explain(
      'A render renders the children',
      'When a component renders, React renders every component it returns, and theirs, down the tree. The trigger is the state of one component; what re-runs is that component and everything below it. Components above it, and siblings next to it, do not run again. In the example, a click in `Counter` runs `Counter` and `Label`, but not `Footer`: it is a sibling, not a child. Props do not matter for this rule: a child renders again even with the same props.',
      J`
import { useState } from 'react';

function Label({ n }) { console.log('label'); return <b>{n}</b>; }
function Footer() { console.log('footer'); return <small>end</small>; }
function Counter() {
  const [n, setN] = useState(0);
  console.log('counter');
  return <button onClick={() => setN(n + 1)}><Label n={n} /></button>;
}
export default function App() { return <><Counter /><Footer /></>; }
`,
      { actions: clicks(1), output: 'counter\nlabel\nfooter\ncounter\nlabel' },
    ),
    explain(
      'Rendering must be pure',
      'React may call a component function several times, and may throw a result away, so the function must be pure like a math function: the same props and state give the same JSX, and it changes nothing that existed before the call. Local changes are fine: the `cups` array below is created during this call, filled and returned. Changing a variable outside the function, writing to the page, or starting a request while rendering is not fine; that work belongs in event handlers and effects. React Chapter 2 covers effects.',
      J`
function Cups({ count }) {
  const cups = [];
  for (let i = 1; i <= count; i++) {
    cups.push(<li key={i}>Cup {i}</li>);
  }
  return <ul>{cups}</ul>;
}

export default function App() {
  return <Cups count={3} />;
}
`,
      { text: 'Cup 1Cup 2Cup 3' },
    ),
    explain(
      'Commit: only the differences reach the page',
      'After render, React compares the new JSX with the previous JSX and changes only the DOM nodes whose output differs. The heading and the input below are the same in both renders, so React keeps the same DOM elements: the typed text stays, and `heading` is still the same node. Only the button\'s text changes. In the example, type in the input and click: the log says the heading is the same node and the typed text is still there, although a render has happened since the first click.',
      J`
import { useState } from 'react';
let heading;

export default function App() {
  const [n, setN] = useState(0);
  function handleClick() {
    heading ??= document.querySelector('h1');
    console.log('same h1:', heading === document.querySelector('h1'), 'typed:', document.querySelector('input').value);
    setN(n + 1);
  }
  return <><h1>Title</h1><input /><button onClick={handleClick}>Clicked {n}</button></>;
}
`,
      { actions: [{ input: 'input', value: 'hi' }, { click: 'button' }, { click: 'button' }], output: 'same h1: true typed: hi\nsame h1: true typed: hi' },
    ),
    watch('Render the snippet and click the button. Each click is a trigger, then a render (the console line from the body), then a commit that changes only the button text. The preview is the page React committed.'),
    gotcha(
      'Changing something outside the component while rendering breaks the "same input, same output" rule. Here a module variable grows on every render, so an unrelated click makes the total jump: the component shows 30 and then 60. The same bug appears with an array pushed to from the body, or a variable read from elsewhere.',
      J`
import { useState } from 'react';
let total = 0;

export default function Cart() {
  const [coupon, setCoupon] = useState(false);
  total += 30;
  return <button onClick={() => setCoupon(!coupon)}>Total: {total}</button>;
}
`,
      { actions: clicks(1), texts: ['Total: 30', 'Total: 60'] },
    ),
    recap(
      'Trigger (first render or a state setter), render (call the components), commit (write the page).',
      'A render renders the component and everything below it; its siblings and parents do not run.',
      'Rendering must be pure: no changes to outside variables, the page or the network in the body. A local array you build and return is fine.',
      'React commits only the differences, so unchanged DOM nodes (and what you typed into them) are kept.',
    ),
  ],

  'react-state-snapshot': [
    guess('One click. What does the button show?', J`
import { useState } from 'react';

export default function App() {
  const [n, setN] = useState(0);
  function handleClick() { setN(n + 1); setN(n + 1); setN(n + 1); }
  return <button onClick={handleClick}>n is {n}</button>;
}
`, ['n is 3', 'n is 1', 'n is 0'], 1, 'In this render `n` is 0, and each line says "set it to 0 + 1". Three times "set to 1" ends at 1. A state variable is fixed for the whole render and does not change while the handler runs.', { actions: clicks(1), texts: ['n is 0', 'n is 1'] }),
    explain(
      'State is a snapshot',
      'Each render has its own copy of the state, like a photograph. The values in your handlers, effects and JSX are the ones from that render, and they do not change when you call a setter. `setN(n + 1)` asks React for the next render; it does not change `n` in the current one. So a line right after the setter still reads the old value. In the example, the click logs 0 and then 1 on the second click: each handler is the one created by the render before it.',
      J`
import { useState } from 'react';

export default function App() {
  const [n, setN] = useState(0);
  function handleClick() {
    setN(n + 1);
    console.log('after set, n is still', n);
  }
  return <button onClick={handleClick}>n is {n}</button>;
}
`,
      { actions: clicks(2), output: 'after set, n is still 0\nafter set, n is still 1' },
    ),
    explain(
      'Updater functions',
      'To make several changes from the latest value, pass a function: `setN(n => n + 1)`. React keeps the updates in a queue and, when it renders, runs them in order, each one receiving the result of the previous. Three updaters add 3. A plain value replaces the state, and an updater changes whatever came before it, so with `n` at 3, `setN(n + 5); setN(n => n + 1)` replaces it with 8, then adds 1: 9. Name the parameter after the state (`n => n + 1`, `items => [...items, x]`).',
      J`
import { useState } from 'react';

export default function App() {
  const [n, setN] = useState(0);
  return <>
    <button onClick={() => { setN((x) => x + 1); setN((x) => x + 1); setN((x) => x + 1); }}>three updaters</button>
    <button onClick={() => { setN(n + 5); setN((x) => x + 1); }}>replace, then add</button>
    <p>n is {n}</p>
  </>;
}
`,
      { actions: [{ click: 'button' }, { click: 'button ~ button' }], texts: ['three updatersreplace, then addn is 0', 'three updatersreplace, then addn is 3', 'three updatersreplace, then addn is 9'] },
    ),
    explain(
      'Batching: one render for many updates',
      'React waits until the handler has finished, then processes all its updates together and renders once. This is batching. It means that a handler that sets two state values causes one render, not two, and the screen never shows a half-updated mix. Since React 18 this holds everywhere: in handlers, in promise callbacks and after an `await`. In the example, two setters run after an `await`, and the component still renders once for them.',
      J`
import { useState } from 'react';

export default function App() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  console.log('render', a, b);
  async function handleClick() {
    await Promise.resolve();
    setA(a + 1);
    setB(b + 1);
  }
  return <button onClick={handleClick}>{a} {b}</button>;
}
`,
      { actions: clicks(1), output: 'render 0 0\nrender 1 1' },
    ),
    watch('Render the snippet and click once: the console shows what the handler read (the old value) and the next render (the new one). Then click again: each handler works with the snapshot of the render that created it.'),
    gotcha(
      'Calling `setCount(count + 1)` three times adds 1, not 3, because all three read the same snapshot. If the next value depends on the previous one, use the updater form. Likewise a timer started in a handler still sees the value from the render that started it, even if the state changed since: that is a snapshot too, and Chapter 2 returns to it.',
      J`
import { useState } from 'react';

export default function App() {
  const [count, setCount] = useState(0);
  function add3() {
    setCount(count + 1);
    setCount(count + 1);
    setCount(count + 1);
  }
  return <button onClick={add3}>Count {count}</button>;
}
`,
      { actions: clicks(2), texts: ['Count 0', 'Count 1', 'Count 2'] },
    ),
    recap(
      'State is a snapshot: within one render, the value never changes; a setter only schedules the next render.',
      'Reading state right after a setter gives the old value.',
      '`setN(n => n + 1)` queues an update on the latest value; plain values replace, updaters transform, in order.',
      'Updates in one handler (even after an `await`) are batched into one render.',
    ),
  ],

  'react-state-objects': [
    guess('One click. What does the screen show?', J`
import { useState } from 'react';

export default function App() {
  const [user, setUser] = useState({ name: 'Ada', age: 30 });
  function birthday() { user.age = user.age + 1; setUser(user); }
  return <button onClick={birthday}>{user.name} is {user.age}</button>;
}
`, ['Ada is 31', 'Ada is 30', 'An error'], 1, 'The object was changed in place and the same object was passed back. React compares old and new state with `Object.is`: same object, nothing changed, so it does not render again. The screen stays on 30.', { actions: clicks(1), texts: ['Ada is 30', 'Ada is 30'] }),
    explain(
      'State is replaced, not edited',
      'React decides whether state changed by comparing the new value with the old one using `Object.is` (JavaScript: reference equality for objects). A new object is a change; the same object, even with different contents, is not. So treat state objects and arrays as read-only: to change one, build a copy with the change and give React the copy. Numbers and strings are already replaced when you set them. The example logs how many renders happen: the in-place edit does not trigger one. (After an earlier change React may call the component once more before it gives up, but it does not render the children or touch the page.)',
      J`
import { useState } from 'react';

export default function App() {
  const [user, setUser] = useState({ age: 30 });
  console.log('render', user.age);
  return <>
    <button onClick={() => { user.age = 99; setUser(user); }}>mutate</button>
    <button onClick={() => setUser({ ...user, age: 31 })}>replace</button>
  </>;
}
`,
      { actions: [{ click: 'button' }, { click: 'button ~ button' }], output: 'render 30\nrender 31' },
    ),
    explain(
      'Copy objects with spread',
      'Spread makes the copy: `{ ...user, age: 31 }` copies every property of `user` and then overrides `age`. Only one level is copied. When the object holds another object, copy that level too, or the new object still shares the inner one with the old state: `{ ...user, address: { ...user.address, city: "Oslo" } }`. Each level on the path to the changed value is copied; everything else is shared, which is cheap and safe because nothing is edited in place.',
      J`
import { useState } from 'react';

export default function App() {
  const [user, setUser] = useState({ name: 'Ada', address: { city: 'Rome', zip: '001' } });
  function move() {
    setUser({ ...user, address: { ...user.address, city: 'Oslo' } });
  }
  return <button onClick={move}>{user.name}, {user.address.city} {user.address.zip}</button>;
}
`,
      { actions: clicks(1), texts: ['Ada, Rome 001', 'Ada, Oslo 001'] },
    ),
    explain(
      'Arrays: add, remove, change',
      'The array methods that edit in place (`push`, `pop`, `splice`, `sort`, `reverse`, index assignment) are off limits for state. Use the ones that return a new array: add with `[...items, x]`, remove with `filter`, change one with `map` (return a copy of the matching item, the others as they are), sort with `toSorted`. Each handler builds the next array from the current one and hands it to the setter. The example adds a task, toggles one and removes one.',
      J`
const next = (items) => items.map((t) => (t.id === 1 ? { ...t, done: !t.done } : t));
export default function App() {
  const [items, setItems] = useState([{ id: 1, text: 'Tea', done: false }]);
  return <>
    <button onClick={() => setItems([...items, { id: items.length + 1, text: 'Cake', done: false }])}>add</button>
    <button onClick={() => setItems(next(items))}>toggle first</button>
    <button onClick={() => setItems(items.filter((t) => t.id !== 1))}>remove first</button>
    <ul>{items.map((t) => <li key={t.id}>{t.text} {String(t.done)}</li>)}</ul>
  </>;
}
`.replace("const next", "import { useState } from 'react';\n\nconst next"),
      { actions: [{ click: 'button' }, { click: 'button ~ button' }, { click: 'button ~ button ~ button' }], texts: ['addtoggle firstremove firstTea false', 'addtoggle firstremove firstTea falseCake false', 'addtoggle firstremove firstTea trueCake false', 'addtoggle firstremove firstCake false'] },
    ),
    watch('Render the snippet. The Edit button builds a new object with spread; compare it with the console output of the render counter. Try replacing the spread with an in-place edit in the Experiment console to see the screen stop updating.'),
    gotcha(
      '`items.push(x); setItems(items)` is the classic: the array is edited in place and the same array is handed back, so `Object.is` says nothing changed and React skips the render. (Worse, it sometimes seems to work because something else triggers a render later.) Always build a new array: `setItems([...items, x])`.',
      J`
import { useState } from 'react';

export default function App() {
  const [items, setItems] = useState(['a']);
  function add() {
    items.push('x');
    setItems(items);
  }
  return <button onClick={add}>{items.join(',')}</button>;
}
`,
      { actions: clicks(1), texts: ['a', 'a'] },
    ),
    recap(
      'React compares state with `Object.is`: a new object or array is a change, the same one edited in place is not.',
      'Objects: `{ ...old, field: value }`, and copy every level on the path to a nested value.',
      'Arrays: `[...items, x]`, `filter`, `map`, `toSorted`; never `push`, `splice`, `sort`, `reverse` or index assignment on state.',
      'Everything not on the path is shared with the old state, which is cheap.',
    ),
  ],

  'react-state-structure': [
    guess('Click add, then click remove. What does the screen show?', J`
import { useState } from 'react';

export default function App() {
  const [items, setItems] = useState(['a']);
  const [count, setCount] = useState(1);
  const add = () => { setItems([...items, 'x']); setCount(count + 1); };
  const remove = () => setItems(items.slice(1));
  return <><button onClick={add}>add</button><button onClick={remove}>remove</button><p>{items.length} items, count {count}</p></>;
}
`, ['1 items, count 1', '1 items, count 2', '2 items, count 2'], 1, 'The count was kept in a second state and `remove` forgot to update it, so the two disagree. Duplicated state has to be updated in every place; a value computed from `items` cannot be wrong.', { actions: [{ click: 'button' }, { click: 'button ~ button' }], texts: ['addremove1 items, count 1', 'addremove2 items, count 2', 'addremove1 items, count 2'] }),
    explain(
      'Derive what you can compute',
      'The smallest state that describes the screen is the right state. Anything that can be computed from state or props is not state: compute it in the body on every render. A full name from `first` and `last`, a count from `items.length`, the visible rows from `items` and a filter text: all plain JavaScript variables. They are always in step with their source, because they are recomputed whenever it changes. There is no "derived state" feature to learn: it is a `const` in the body.',
      J`
import { useState } from 'react';

export default function App() {
  const [first, setFirst] = useState('Ada');
  const [last, setLast] = useState('Lovelace');
  const full = first + ' ' + last;
  return <>
    <input value={first} onChange={(e) => setFirst(e.target.value)} />
    <input value={last} onChange={(e) => setLast(e.target.value)} />
    <p>{full} ({full.length} letters)</p>
  </>;
}
`,
      { actions: [{ input: 'input', value: 'Bo' }], texts: ['Ada Lovelace (12 letters)', 'Bo Lovelace (11 letters)'] },
    ),
    explain(
      'Store ids, not copies',
      'Do not copy an object from one state into another. The copy is a second object that no longer follows the first: edit the item in the list and the copy is stale. Keep one list, and store the identity of the chosen item (an id); find the item in the list when you render. Then there is one object per fact, and the selected row is always the current version of the item.',
      J`
import { useState } from 'react';

export default function App() {
  const [items, setItems] = useState([{ id: 1, name: 'Tea' }, { id: 2, name: 'Cake' }]);
  const [selectedId, setSelectedId] = useState(1);
  const selected = items.find((i) => i.id === selectedId);
  const rename = () => setItems(items.map((i) => (i.id === selectedId ? { ...i, name: 'Chai' } : i)));
  return <><button onClick={rename}>rename</button><p>Selected: {selected.name}</p></>;
}
`,
      { actions: clicks(1), texts: ['renameSelected: Tea', 'renameSelected: Chai'] },
    ),
    explain(
      'No contradictions; lift state up',
      'State that can hold impossible combinations will, sooner or later. Two booleans `isLoading` and `isDone` allow both to be true; one `status` string that is `"idle"`, `"loading"` or `"done"` cannot. And when two components need the same value, keep it in their closest common parent and pass it down as props, with the setter (or a handler) passed down too. The two children then show one value, because they get it from one place. This is called lifting state up.',
      J`
import { useState } from 'react';

function Field({ value, onChange }) { return <input value={value} onChange={(e) => onChange(e.target.value)} />; }
function Preview({ value }) { return <p>You typed: {value}</p>; }

export default function App() {
  const [text, setText] = useState('hi');
  return <><Field value={text} onChange={setText} /><Preview value={text} /></>;
}
`,
      { actions: [{ input: 'input', value: 'hello' }], texts: ['You typed: hi', 'You typed: hello'] },
    ),
    watch('Render the snippet and type in the input: the only state is `query`, and the visible fruits and the count are worked out from it in the body, so they always match what you typed. In the Experiment console, keep `visible` in a second `useState` instead and watch it stop following the input.'),
    gotcha(
      'A copy kept in state goes stale. `useState(items[0])` takes a copy once; later edits to `items` create new objects and the copy still shows the old name. The same happens with `useState(props.value)` when the prop changes later: the initial value is used only on the first render. Store ids, or derive.',
      J`
import { useState } from 'react';

export default function App() {
  const [items, setItems] = useState([{ id: 1, name: 'Tea' }]);
  const [selected] = useState(items[0]);
  const rename = () => setItems(items.map((i) => ({ ...i, name: 'Chai' })));
  return <><button onClick={rename}>rename</button><p>{items[0].name} / {selected.name}</p></>;
}
`,
      { actions: clicks(1), texts: ['renameTea / Tea', 'renameChai / Tea'] },
    ),
    recap(
      'Keep the smallest state that describes the screen; compute everything else in the body with plain variables.',
      'Never copy an object into a second state: store its id and look it up.',
      'Prefer one `status` over booleans that can contradict each other.',
      'Shared state lives in the closest common parent, passed down with props and handlers.',
    ),
  ],

  'react-reconciliation': [
    guess('Click the counter twice, then click toggle. What does the counter show?', J`
import { useState } from 'react';

function Counter({ label }) {
  const [n, setN] = useState(0);
  return <button id="c" onClick={() => setN(n + 1)}>{label} {n}</button>;
}
export default function App() {
  const [a, setA] = useState(true);
  return <><button id="t" onClick={() => setA(!a)}>toggle</button>{a ? <Counter label="A" /> : <Counter label="B" />}</>;
}
`, ['B 0: it is a different counter', 'B 2: it is the same counter, with a new label', 'Nothing: it disappears'], 1, 'Both branches put a `Counter` in the same place, so React keeps the one it has and only changes its props. The state (2) survives; the label changes.', { actions: [{ click: '#c' }, { click: '#c' }, { click: '#t' }], texts: ['toggleA 0', 'toggleA 1', 'toggleA 2', 'toggleB 2'] }),
    explain(
      'Identity is position and type',
      'React does not know which component you "meant". It keeps a tree of what it rendered, and on the next render it compares new and old at each position: the same type in the same place is the same component, so its state is kept and its props are updated; a different type, or nothing, in that place means the old one is removed with its state and a new one starts. State is not stored in your function; it hangs on that place in the tree.',
      J`
import { useState } from 'react';

function Counter() {
  const [n, setN] = useState(0);
  return <button id="c" onClick={() => setN(n + 1)}>n {n}</button>;
}
export default function App() {
  const [flag, setFlag] = useState(true);
  return <><button id="t" onClick={() => setFlag(!flag)}>swap</button>{flag ? <Counter /> : <p>other</p>}</>;
}
`,
      { actions: [{ click: '#c' }, { click: '#t' }, { click: '#t' }], texts: ['swapn 0', 'swapn 1', 'swapother', 'swapn 0'] },
    ),
    explain(
      'Slots are positions',
      'Position means the slot in the parent\'s list of children. A ternary is one slot, whatever branch is chosen. `{a && <X />}{!a && <X />}` are two slots, so switching moves the component from one slot to another, and state is lost. Change the type at a position (a `div` to a `section`) and everything inside is rebuilt. This is why the same code can keep or lose state depending on how the condition is written, and why layout changes that wrap or unwrap a component can reset it.',
      J`
import { useState } from 'react';

function Counter() {
  const [n, setN] = useState(0);
  return <button id="c" onClick={() => setN(n + 1)}>n {n}</button>;
}
export default function App() {
  const [a, setA] = useState(true);
  return <><button id="t" onClick={() => setA(!a)}>swap</button>{a && <Counter />}{!a && <Counter />}</>;
}
`,
      { actions: [{ click: '#c' }, { click: '#t' }], texts: ['swapn 0', 'swapn 1', 'swapn 0'] },
    ),
    explain(
      'A key resets on purpose',
      'A `key` is part of a component\'s identity. Give the same component a different key and React treats it as a different one: the old is removed with its state, a new one starts. This is the tool for resetting state. A chat form that should start empty for each recipient: `<Chat key={to} to={to} />`. The key goes on the component, and its value is whatever identifies the thing. The example keeps the draft with the same key and drops it when the key changes.',
      J`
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
      { actions: [{ input: 'input', value: 'hi' }, { click: 'button' }], texts: ['BoTo AdaDraft:', 'BoTo AdaDraft: hi', 'BoTo BoDraft:'] },
    ),
    explain(
      'Never define a component inside another',
      'A function declared inside a component is a new function on every render. The element\'s type is that function, so every render React compares a new type with the old one, decides they differ, and rebuilds the component and its state. The symptom: a counter that resets, or an input that loses focus, whenever the parent updates. Define components at the top level of a file and pass what they need as props. In the example, a click on "tick" resets the counter, though `tick` is unrelated to it.',
      J`
import { useState } from 'react';

export default function App() {
  const [tick, setTick] = useState(0);
  function Counter() {
    const [n, setN] = useState(0);
    return <button id="c" onClick={() => setN(n + 1)}>n {n}</button>;
  }
  return <><button id="t" onClick={() => setTick(tick + 1)}>tick {tick}</button><Counter /></>;
}
`,
      { actions: [{ click: '#c' }, { click: '#c' }, { click: '#t' }], texts: ['tick 0n 0', 'tick 0n 1', 'tick 0n 2', 'tick 1n 0'] },
    ),
    watch('Render the snippet, type a draft for Ada, then click "Bo": the heading changes and the draft is empty, because `key={to}` makes the chat for Bo a different component. Remove the `key` in the Experiment console and render again: the draft typed for Ada stays in the box for Bo.'),
    gotcha(
      'Two different things rendered at the same position with the same type share state. Switch a chat from Ada to Bo with the same `<Chat to={to} />` and the draft you typed for Ada is still in the box for Bo. That is correct React behaviour, and the bug is in the code that wanted a fresh form: give it `key={to}`.',
      J`
import { useState } from 'react';

function Chat({ to }) {
  const [draft, setDraft] = useState('');
  return <><h2>To {to}</h2><input value={draft} onChange={(e) => setDraft(e.target.value)} /><p>Draft: {draft}</p></>;
}
export default function App() {
  const [to, setTo] = useState('Ada');
  return <><button onClick={() => setTo('Bo')}>Bo</button><Chat to={to} /></>;
}
`,
      { actions: [{ input: 'input', value: 'hi' }, { click: 'button' }], texts: ['BoTo AdaDraft:', 'BoTo AdaDraft: hi', 'BoTo BoDraft: hi'] },
    ),
    recap(
      'React keeps a tree of what it rendered; the same type at the same position is the same component and keeps its state.',
      'A different type, or nothing, at a position removes the old one with its state; two conditional slots are two positions.',
      'A `key` is part of identity: change it to reset state on purpose.',
      'Never define a component inside another: it is a new type on every render, so it is rebuilt every time.',
    ),
  ],

  'react-keys-deep': [
    guess('Click the counter of B once, then click "delete first". What does the screen show?', J`
import { useState } from 'react';

function Row({ name }) {
  const [n, setN] = useState(0);
  return <li><button onClick={() => setN(n + 1)}>{name}: {n}</button></li>;
}
export default function App() {
  const [names, setNames] = useState(['A', 'B', 'C']);
  return <><button id="d" onClick={() => setNames(names.slice(1))}>delete first</button><ul>{names.map((t, i) => <Row key={i} name={t} />)}</ul></>;
}
`, ['B: 1 and C: 0', 'B: 0 and C: 1', 'B: 0 and C: 0'], 1, 'The key is the index, so the row in slot 0 stays the same instance and just gets a new name; the 1 that was in slot 1 stays in slot 1, and now sits next to C. State follows the key, not the name.', { actions: [{ click: 'li:nth-child(2) button' }, { click: '#d' }], texts: ['delete firstA: 0B: 0C: 0', 'delete firstA: 0B: 1C: 0', 'delete firstB: 0C: 1'] }),
    explain(
      'Index keys follow positions, not items',
      'A key tells React which item is which between renders. With `key={index}`, key 0 always means "the first row" whichever item that is. When items are inserted, deleted or sorted, the item in a slot changes but the key does not, so React reuses the instance (and its state) for the wrong item: a checked box, a typed text or a counter stays at its position instead of moving with the item. The index is only safe for a list that is never reordered, inserted into or deleted from.',
      J`
import { useState } from 'react';

function Row({ name }) {
  const [n, setN] = useState(0);
  return <li><button onClick={() => setN(n + 1)}>{name}: {n}</button></li>;
}
export default function App() {
  const [names, setNames] = useState(['A', 'B', 'C']);
  return <><button id="d" onClick={() => setNames(names.slice(1))}>delete first</button><ul>{names.map((t) => <Row key={t} name={t} />)}</ul></>;
}
`,
      { actions: [{ click: 'li:nth-child(2) button' }, { click: '#d' }], texts: ['delete firstA: 0B: 0C: 0', 'delete firstA: 0B: 1C: 0', 'delete firstB: 1C: 0'] },
    ),
    explain(
      'Use a stable id from the data',
      'The right key belongs to the item and never changes: a database id, a slug, a unique name. Then deleting A removes A\'s instance, and B keeps its own state, as the example shows. If the data has no id, create one when the item is created (in the handler that adds it, not in render) and store it with the item. A key made from the index and the name changes whenever the item moves, so the row is rebuilt and its state lost. Keys only need to be unique among siblings: two lists can use the same ids.',
      J`
import { useState } from 'react';

let nextId = 3;
export default function App() {
  const [tags, setTags] = useState([{ id: 1, text: 'red' }, { id: 2, text: 'blue' }]);
  function add() {
    const id = nextId++;
    setTags([...tags, { id, text: 'new' + id }]);
  }
  return <>
    <button onClick={add}>add</button>
    <ul>{tags.map((t) => <li key={t.id}>{t.id}:{t.text}</li>)}</ul>
  </>;
}
`,
      { actions: clicks(1), texts: ['add1:red2:blue', 'add1:red2:blue3:new3'] },
    ),
    explain(
      'Random keys destroy state on every render',
      'A key from `Math.random()` or `Date.now()` is different on every render, so React sees a new component every time, removes the old and builds a new one. Every render loses state, input focus and any DOM state, and everything remounts: slow and surprising. Keys must be stable between renders. The other direction is useful on purpose: one key for one thing, changed only when you want a fresh start (lesson 12).',
      J`
import { useState } from 'react';

function Counter() {
  const [n, setN] = useState(0);
  return <button id="c" onClick={() => setN(n + 1)}>n {n}</button>;
}
export default function App() {
  const [tick, setTick] = useState(0);
  return <><button id="t" onClick={() => setTick(tick + 1)}>tick {tick}</button><Counter key={Math.random()} /></>;
}
`,
      { actions: [{ click: '#c' }, { click: '#t' }], texts: ['tick 0n 0', 'tick 0n 1', 'tick 1n 0'] },
    ),
    watch('Render the snippet. Click the Cake counter, then "delete first": Tea goes and Cake keeps its count, because each row is keyed by its name. Change the key to the index in the Experiment console and repeat: the count stays in the second slot and lands on Jam.'),
    gotcha(
      'The bug that shows up in real apps: a sortable list keyed by index where each row has its own state or an uncontrolled input. After sorting, the rows come out in the right order but the typed text or checked state sits at the old position. A key by id fixes it. If a key is missing at the item level, React warns (lesson 5); a key at the wrong level, such as inside the component, warns as well.',
      J`
import { useState } from 'react';

function Row({ name }) {
  const [n, setN] = useState(0);
  return <li><button onClick={() => setN(n + 1)}>{name}: {n}</button></li>;
}
export default function App() {
  const [names, setNames] = useState(['A', 'B']);
  return <><button id="s" onClick={() => setNames(names.toReversed())}>reverse</button><ul>{names.map((t, i) => <Row key={i} name={t} />)}</ul></>;
}
`,
      { actions: [{ click: 'li:nth-child(1) button' }, { click: '#s' }], texts: ['reverseA: 0B: 0', 'reverseA: 1B: 0', 'reverseB: 1A: 0'] },
    ),
    recap(
      'State follows the key: with `key={index}` it follows the position, so inserts, deletes and sorts put state on the wrong item.',
      'Use a stable id from the data; create it when the item is created, never during render.',
      '`Math.random()` and `Date.now()` as keys remount everything on every render.',
      'Keys only need to be unique among siblings. A changed key deliberately resets a component.',
    ),
  ],

  'react-purity-strict': [
    guess('The tree is wrapped in `<StrictMode>`. How many times does "render" print on the first render?', J`
import { StrictMode } from 'react';

function Hello() {
  console.log('render');
  return <p>Hello</p>;
}
export default function App() {
  return <StrictMode><Hello /></StrictMode>;
}
`, ['Once', 'Twice', 'Never'], 1, 'In development, Strict Mode calls each component function twice and uses one result, to expose code that is not pure. A pure component gives the same result both times, so you cannot see the difference; a component with a side effect in the body can.', { output: 'render\nrender' }),
    explain(
      'What Strict Mode does',
      '`<StrictMode>` is a wrapper that adds extra checks to its subtree, in development only: it calls component bodies, state initializers and updater functions twice, and it runs every effect one extra time (mount, cleanup, mount again) when a component first appears. Nothing happens in a production build. It does not change what your app shows; it makes impure code and missing cleanups fail while you develop, instead of rarely in production. Most projects wrap the whole app in it. The lessons do not, unless a lesson says so.',
      J`
import { StrictMode, useState } from 'react';

function Row() {
  const [n] = useState(() => { console.log('init'); return 0; });
  console.log('render', n);
  return <i>{n}</i>;
}
export default function App() {
  return <StrictMode><Row /></StrictMode>;
}
`,
      { output: 'init\ninit\nrender 0\nrender 0' },
    ),
    explain(
      'Why: it finds impurity',
      'A pure function gives the same output for the same input, so calling it twice is harmless. If a component changes something outside itself while rendering, the second call changes it again and the result is visibly wrong. That is the point: the double call turns a rare, hard-to-see bug into one you see at once. Below, the module variable `calls` is updated in the body. The page shows 2 instead of 1, and the count does not mean what the author thought. React is not wrong: the component is.',
      J`
import { StrictMode } from 'react';

let calls = 0;
function Card() {
  calls = calls + 1;
  return <p>Rendered {calls} time(s)</p>;
}
export default function App() {
  return <StrictMode><Card /></StrictMode>;
}
`,
      { text: 'Rendered 2 time(s)' },
    ),
    explain(
      'Effects run an extra time: mount, cleanup, mount',
      'The second check is for effects (code React runs after the screen is updated; Chapter 2). In development, Strict Mode runs the effect, runs its cleanup, and runs the effect again, as if the component had left the screen and come back. If your effect and cleanup are a matching pair (connect and disconnect), nothing is visible. If the cleanup is missing, you see two connections. This is how the `main.jsx` of a real project wraps the whole app. The extra cycle is development only; the fix is a cleanup, not removing Strict Mode.',
      J`
import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';

function Chat() {
  useEffect(() => {
    console.log('connect');
    return () => console.log('disconnect');
  }, []);
  return <p>chat</p>;
}
createRoot(document.getElementById('root')).render(<StrictMode><Chat /></StrictMode>);
`,
      { output: 'connect\ndisconnect\nconnect' },
    ),
    watch('Render the snippet and read the console: with Strict Mode on, the body runs twice and the effect runs as start, stop, start. Remove the wrapper in the Experiment console to see the single calls a production build makes.'),
    gotcha(
      'A module-level counter (or list) mutated while rendering is the classic Strict Mode failure: ids that skip numbers, a "render count" that doubles, an array that fills twice. Do not "fix" it by removing Strict Mode or by checking a flag: make the render pure by passing the value in as a prop, deriving it from state, or moving the change into an event handler or effect.',
      J`
import { StrictMode } from 'react';

let nextId = 1;
function Item({ text }) {
  const id = nextId++;
  return <li>#{id} {text}</li>;
}
export default function App() {
  return <StrictMode><ul><Item text="a" /><Item text="b" /></ul></StrictMode>;
}
`,
      { text: '#2 a#4 b' },
    ),
    recap(
      'Strict Mode runs only in development: it renders everything twice and runs each effect as mount, cleanup, mount.',
      'It exposes impure renders (outside variables changed in the body) and missing cleanups.',
      'A pure component and a matching effect and cleanup are unaffected.',
      'Fix the code, not the wrapper: derive from props and state, and write the cleanup.',
    ),
  ],
};
