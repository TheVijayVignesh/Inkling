// React Chapter 5 · Performance and concurrency: the checks. Suspense and transitions are checked with `texts` and `wait` actions
// (fake delays of 600 ms so the fallback is on screen when the run settles), never with predicted console lines, which differ
// between the browser and Node for a component that suspends. Everything else is as in the earlier chapters.
import { J, F, app, clicks, po, mcq, multi, fb, spot } from '../lib.mjs';

const HS = "import { useState } from 'react';\n";
const EFFECT_NOTE = '(`useEffect(fn, [])` runs `fn` once, after the first render.)';
const LOAD = "const cache = new Map();\nconst load = (k) => cache.get(k) ?? cache.set(k, new Promise((r) => setTimeout(() => r(k + ' done'), 600))).get(k);\n";

const ASYNC_PLAIN = `import { Suspense, use, useState, useTransition } from 'react';

let reply, rows;
const request = new Promise((r) => (reply = r)), data = new Promise((r) => (rows = r));
function Posts() { return <p>{use(data)}</p>; }

export default function App() {
  const [tab, setTab] = useState('home');
  const [pending, start] = useTransition();
  const go = () => start(async () => { await request; setTab('posts'); });
  return <>
    <button onClick={go}>go</button><button onClick={() => reply()}>reply</button><button onClick={() => rows('posts loaded')}>rows</button>
    <span>{pending ? 'pending' : 'idle'}</span>
    <Suspense fallback={<i>loading</i>}>{tab === 'home' ? <p>home</p> : <Posts />}</Suspense>
  </>;
}`;
const ASYNC_WRAPPED = ASYNC_PLAIN.replace("import { Suspense, use,", "import { Suspense, startTransition, use,").replace("setTab('posts'); });", "startTransition(() => setTab('posts')); });");
const PRIORITY = `import { startTransition, useEffect, useState } from 'react';

export default function App() {
  const [count, setCount] = useState(0);
  const [tab, setTab] = useState('home');
  useEffect(() => { console.log('committed', count, tab); });
  function handleClick() {
    startTransition(() => setTab('posts'));
    setCount(count + 1);
  }
  return <button onClick={handleClick}>{count} {tab}</button>;
}`;
// Check g: a variant of the lesson's priority example (whose output the lesson prints), with both updates on one string, so the
// answer turns on the order in which the transition render replays the queue.
const REBASE = `import { startTransition, useEffect, useState } from 'react';

export default function App() {
  const [log, setLog] = useState('');
  useEffect(() => { console.log('committed', JSON.stringify(log)); });
  function handleClick() {
    startTransition(() => setLog((l) => l + 'T'));
    setLog((l) => l + 'U');
  }
  return <button onClick={handleClick}>{log || 'start'}</button>;
}`;
// Check h of react-error-boundaries: a route page in a boundary keyed by the route pattern (the router repo keys its boundary
// the same way). The statements about key={path} are run on the same code with only that key changed.
const EB_KEY = `import { Component, useState } from 'react';
const names = { 1: 'Site', 2: 'App' }, pattern = '/projects/:id';
class Boundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() { return this.state.error ? <p>Failed: {this.state.error.message}</p> : this.props.children; }
}
function Project({ id }) {
  const [tab, setTab] = useState('overview');
  if (!names[id]) throw new Error('no project ' + id);
  return <p>{names[id]} <button onClick={() => setTab('tasks')}>{tab}</button></p>;
}
export default function App() {
  const [path, setPath] = useState('/projects/1');
  const links = ['/projects/1', '/projects/2', '/projects/9'].map((p) => <button key={p} onClick={() => setPath(p)}>{p}</button>);
  return <>{links}<Boundary key={pattern}><Project id={path.split('/')[2]} /></Boundary></>;
}`;
const EB_KEY_PATH = EB_KEY.replace('<Boundary key={pattern}>', '<Boundary key={path}>');
const TO_2 = { click: '#root > button:nth-child(2)' }, TO_9 = { click: '#root > button:nth-child(3)' }, TASKS = { click: 'p button' };
const LINKS = '/projects/1/projects/2/projects/9';
const SLICING =`import { startTransition, useState } from 'react';

let timerRan = false;
function Slow({ last }) {
  for (const end = performance.now() + 8; performance.now() < end; ) {}
  if (last) console.log('timer ran before the last row:', timerRan);
  return <i>x</i>;
}
export default function App() {
  const [rows, setRows] = useState(0);
  const go = (update) => { timerRan = false; setTimeout(() => { timerRan = true; }, 0); update(); };
  return <>
    <button onClick={() => go(() => setRows(4))}>urgent</button><button onClick={() => go(() => startTransition(() => setRows(8)))}>transition</button>
    {Array.from({ length: rows }, (_, i) => <Slow key={i} last={i === rows - 1} />)}
  </>;
}`;

export default [
  {
    concept: 'react-memo',
    lesson: {
      mentalModel:
        '`memo(Component)` skips a re-render when every prop is equal to the previous one by `Object.is`; without it a child renders whenever its parent does. An object, array or function created in the parent\'s body or JSX is new on every render, so it defeats `memo` unless you keep it stable: a module constant, `useMemo` for a value, `useCallback` for a function. `useMemo(fn, deps)` also caches an expensive calculation until a dependency changes. These are speed hints, not guarantees, and cost something themselves: measure first. The React Compiler can add the memoisation automatically.',
      snippet: J`
import { memo, useCallback, useState } from 'react';

const Row = memo(function Row({ label, onPick }) {
  console.log('row', label);
  return <button onClick={() => onPick(label)}>{label}</button>;
});
export default function App() {
  const [n, setN] = useState(0);
  const pick = useCallback((l) => console.log('picked', l), []);
  return <><button onClick={() => setN(n + 1)}>{n}</button><Row label="tea" onPick={pick} /></>;
}
`,
      gotcha: 'A `memo` component that receives an inline object, array or arrow function renders on every parent render: the prop is new each time, and the `memo` saves nothing. Check each prop of a memoised component for values created during rendering.',
      verify: { actions: clicks(2), output: 'row tea' },
    },
    questions: [
      mcq(
        'a',
        1,
        'What does `memo(Component)` do?',
        ['It stores the component\'s state between renders', 'It stops the component from ever updating', 'It moves the component to a background thread', 'It skips re-rendering the component when its props are equal to the previous ones'],
        3,
        ['Which input does it compare, and what does it save?'],
        { checks: [{ files: app(`import { memo, useState } from 'react';\nconst C = memo(function C({ n }) { console.log('c', n); return <i>{n}</i>; });\nexport default function App() {\n  const [k, setK] = useState(0);\n  return <><button onClick={() => setK(k + 1)}>{k}</button><C n={1} /></>;\n}`), actions: clicks(2), output: 'c 1' }], reasoning: 'react.dev memo reference: "memo lets you skip re-rendering a component when its props are unchanged".' },
      ),
      po(
        'b',
        2,
        `The parent re-renders once after mount. The child is wrapped in \`memo\` and gets the same prop. What is printed? ${EFFECT_NOTE}`,
        J`
import { memo, useState, useEffect } from 'react';

const Child = memo(function Child({ name }) {
  console.log('child', name);
  return <i>{name}</i>;
});
export default function App() {
  const [n, setN] = useState(0);
  console.log('parent', n);
  useEffect(() => { setN(1); }, []);
  return <Child name="tea" />;
}
`,
        'parent 0\nchild tea\nparent 1',
        ['Is the `name` prop equal to the previous one?'],
      ),
      fb(
        'c',
        2,
        'Fill the blank so that `style` is the same object on every render until `color` changes.',
        J`
import { memo, useMemo, useState } from 'react';

const Child = memo(function Child({ style }) {
  console.log('child');
  return <i style={style}>c</i>;
});
export default function App() {
  const [n, setN] = useState(0);
  const color = 'red';
  const style = ___(() => ({ color }), [color]);
  return <><button onClick={() => setN(n + 1)}>{n}</button><Child style={style} /></>;
}
`,
        [['useMemo']],
        { actions: clicks(2), output: 'child' },
        ['A hook that remembers a computed value until its dependencies change.'],
      ),
      spot(
        'd',
        2,
        '`Child` is wrapped in `memo`, but it renders on every click of the button. Which line is wrong?',
        J`
import { memo, useState } from 'react';
const STYLE = { color: 'red' };

const Child = memo(function Child({ style }) {
  console.log('child');
  return <i style={style}>c</i>;
});
export default function App() {
  const [n, setN] = useState(0);
  return <><button onClick={() => setN(n + 1)}>{n}</button><Child style={{ color: 'red' }} /></>;
}
`,
        [10],
        { line: 10, text: '  return <><button onClick={() => setN(n + 1)}>{n}</button><Child style={STYLE} /></>;' },
        { actions: clicks(2), output: 'child' },
        ['Is the object passed as `style` the same object on every render?'],
      ),
      mcq(
        'e',
        3,
        `Which prop makes the \`memo\` wrapper useless, because it is new on every render of the parent?\n${F(J`
const Row = memo(RowBody);
// <Row id={7} />
// <Row label="tea" />
// <Row items={ITEMS} />        // ITEMS is declared at the top of the file
// <Row onPick={() => pick()} />
`)}`,
        ['`id={7}`', '`label="tea"`', '`onPick={() => pick()}`', '`items={ITEMS}`'],
        2,
        ['Which one creates a new value each time the parent function runs?'],
        { checks: [{ files: app(`import { memo, useState } from 'react';\nconst ITEMS = [1];\nconst Row = memo(function Row({ id, label, items, onPick }) { console.log('row'); return <i>{id}</i>; });\nexport default function App() {\n  const [n, setN] = useState(0);\n  return <><button onClick={() => setN(n + 1)}>{n}</button><Row id={7} label="tea" items={ITEMS} /></>;\n}`), actions: clicks(2), output: 'row' }, { files: app(`import { memo, useState } from 'react';\nconst Row = memo(function Row({ onPick }) { console.log('row'); return <i>r</i>; });\nexport default function App() {\n  const [n, setN] = useState(0);\n  return <><button onClick={() => setN(n + 1)}>{n}</button><Row onPick={() => 1} /></>;\n}`), actions: clicks(2), output: 'row\nrow\nrow' }] },
      ),
      multi(
        'f',
        3,
        'Which statements about memoisation are true? Pick every one.',
        ['`memo` compares each prop with `Object.is`', '`useCallback(fn, deps)` returns the same function until a dependency changes', '`useMemo` guarantees the calculation never runs twice', 'Every component should be wrapped in `memo`', 'The React Compiler can add this memoisation automatically'],
        [0, 1, 4],
        ['Which of these promise something React does not promise?'],
        { reasoning: 'react.dev memo reference (props compared with Object.is); useCallback reference (returns the cached function until dependencies change); useMemo "Caveats": React may throw away the cache, so it is a performance hint, not a semantic guarantee; React Compiler docs: automatically memoizes components and hooks; memo only pays when a render is slow and props are often equal.' },
      ),
    ],
  },

  {
    concept: 'react-profiling',
    lesson: {
      mentalModel:
        'Measure before optimising: a `console.log` in the body counts renders, the DevTools Profiler records every render and its cause, and `<Profiler id onRender>` reports the id, the phase (`"mount"` or `"update"`) and the time after each commit of the wrapped tree. The cheapest fixes come first: move state down into the small component that uses it, so rendering it leaves slow siblings alone; pass the slow part in as `children` so the wrapper\'s state does not render it; and for very long lists render only a window of the data (virtualisation). Reach for `memo` last.',
      snippet: J`
import { Profiler, useState } from 'react';

function SearchBox() {
  const [t, setT] = useState('');
  return <input value={t} onChange={(e) => setT(e.target.value)} />;
}
const List = () => <ul><li>row</li></ul>;
export default function App() {
  const onRender = (id, phase) => console.log(id, phase);
  return <>
    <Profiler id="box" onRender={onRender}><SearchBox /></Profiler>
    <Profiler id="list" onRender={onRender}><List /></Profiler>
  </>;
}
`,
      gotcha: 'A slow sibling that re-renders on every keystroke usually means the state lives too high. Look at where the state is declared and who uses it before wrapping anything in `memo`.',
      verify: { actions: [{ input: 'input', value: 'a' }], output: 'box mount\nlist mount\nbox update' },
    },
    questions: [
      mcq(
        'a',
        1,
        'Only a search box uses the text typed into it, but the text state lives in `App`, which also renders a slow list. Where should the state go?',
        ['Into a module variable', 'Into the slow list', 'Into a context shared by all of `App`', 'Into the search box component itself'],
        3,
        ['Which is the closest component that uses the state?'],
        { checks: [{ files: app(`${HS}function Box() {\n  const [t, setT] = useState('');\n  return <input value={t} onChange={(e) => setT(e.target.value)} />;\n}\nfunction List() { console.log('list'); return <ul><li>row</li></ul>; }\nexport default function App() { return <><Box /><List /></>; }`), actions: [{ input: 'input', value: 'a' }, { input: 'input', value: 'ab' }], output: 'list' }] },
      ),
      po(
        'b',
        2,
        'Two `Profiler`s wrap two components. In which order and with which phase are the lines printed on the first render?',
        J`
import { Profiler } from 'react';

const A = () => <i>a</i>;
const B = () => <b>b</b>;
const report = (id, phase) => console.log(id, phase);

export default function App() {
  return <>
    <Profiler id="first" onRender={report}><A /></Profiler>
    <Profiler id="second" onRender={report}><B /></Profiler>
  </>;
}
`,
        'first mount\nsecond mount',
        ['The phase is `mount` the first time the tree is committed.'],
      ),
      spot(
        'c',
        2,
        'The page should render a window of 5 rows out of 1000, but it renders all of them. Which line is wrong?',
        J`
import { useState } from 'react';
const rows = Array.from({ length: 1000 }, (_, i) => 'row ' + i);

export default function App() {
  const [start] = useState(0);
  const windowed = rows.slice(0, rows.length);
  return <p>rendering {windowed.length} of {rows.length}</p>;
}
`,
        [6],
        { line: 6, text: '  const windowed = rows.slice(start, start + 5);' },
        { text: 'rendering 5 of 1000' },
        ['Which part of the array should the window show?'],
      ),
      mcq(
        'd',
        3,
        'Typing in an input re-renders a slow sibling list because the text state lives in the parent. Which change stops that without `memo`?',
        ['Move the input and its state into its own component', 'Use `useRef` instead of `useState` for the list', 'Put a `key` on the list', 'Call `console.log` in the list'],
        0,
        ['A render renders everything below the component whose state changed.'],
        { checks: [{ files: app(`${HS}function List() { console.log('list'); return <ul><li>row</li></ul>; }\nexport default function App() {\n  const [t, setT] = useState('');\n  return <><input value={t} onChange={(e) => setT(e.target.value)} /><List /></>;\n}`), actions: [{ input: 'input', value: 'a' }, { input: 'input', value: 'ab' }], output: 'list\nlist\nlist' }] },
      ),
      multi(
        'e',
        3,
        'Which of these are sensible first steps for a slow screen? Pick every one.',
        ['Count renders with a log or the Profiler to find what is slow', 'Move state down into the component that uses it', 'Wrap every component in `memo` first', 'Render only the visible window of a very long list', 'Copy the state into a ref so React ignores it'],
        [0, 1, 3],
        ['What should come before any optimisation, and which options change how much is rendered?'],
        { reasoning: 'react.dev memo reference and "Render and Commit": measure first (React DevTools Profiler, <Profiler>); moving state down and passing children avoid renders without memo; windowing limits the number of rendered rows; memo everywhere costs comparisons and often saves nothing.' },
      ),
    ],
  },

  {
    concept: 'react-suspense',
    lesson: {
      mentalModel:
        'A component can suspend while it waits for something, with `use(promise)` or because it is `lazy`. The nearest `<Suspense fallback={...}>` above it shows its fallback until everything inside is ready, and the rest of the page stays visible. Boundaries nest, so an inner boundary lets the outer content appear first and fills in later. `lazy(() => import(...))` loads a component\'s code on first use. The promise must be the same one on every render: create it outside the component (a cache, a parent, a framework, a data library); a promise created during rendering never settles for React.',
      snippet: J`
import { Suspense, use } from 'react';
const cache = new Map();
const load = (k, ms) => cache.get(k) ?? cache.set(k, new Promise((r) => setTimeout(() => r(k.toUpperCase()), ms))).get(k);

function Part({ id, ms }) { return <b>{use(load(id, ms))} </b>; }
export default function App() {
  return <Suspense fallback={<p>page...</p>}>
    <Part id="a" ms={150} />
    <Suspense fallback={<p>side...</p>}><Part id="b" ms={600} /></Suspense>
  </Suspense>;
}
`,
      gotcha: 'A promise created during rendering (`use(fetchUser())`) is a new promise on every render, so the fallback never goes away. Create it outside the component, or in a cache or loader.',
      verify: { actions: [{ wait: 800 }], texts: ['A side...', 'A B'] },
    },
    questions: [
      mcq(
        'a',
        1,
        'A component inside a `Suspense` boundary is waiting for data. What does the user see in its place?',
        ['The `fallback` of the nearest `Suspense` boundary above it', 'An error message', 'The previous page', 'Nothing until the whole page is ready'],
        0,
        ['What is the `fallback` prop for?'],
        { checks: [{ files: app(`import { Suspense, use } from 'react';\nconst p = new Promise((r) => setTimeout(() => r('data'), 600));\nfunction D() { return <b>{use(p)}</b>; }\nexport default function App() { return <><h1>Page</h1><Suspense fallback={<i>wait</i>}><D /></Suspense></>; }`), actions: [{ wait: 800 }], texts: ['Pagewait', 'Pagedata'] }] },
      ),
      fb(
        'b',
        2,
        'Fill the blank with the prop that holds what is shown while the content waits.',
        J`
import { Suspense, use } from 'react';
const p = new Promise((r) => setTimeout(() => r('ready'), 600));

function Msg() { return <b>{use(p)}</b>; }
export default function App() {
  return <Suspense ___={<p>Loading...</p>}><Msg /></Suspense>;
}
`,
        [['fallback']],
        { actions: [{ wait: 800 }], texts: ['Loading...', 'ready'] },
        ['The word for what you fall back to when the real thing is not ready.'],
      ),
      spot(
        'c',
        2,
        'The page shows `Loading...` forever, although the data is only a promise that resolves after 600 ms. Which line is wrong?',
        J`
import { Suspense, use } from 'react';
const user = new Promise((r) => setTimeout(() => r('Ada'), 600));

function Name() {
  const name = use(new Promise((r) => setTimeout(() => r('Ada'), 600)));
  return <b>{name}</b>;
}
export default function App() {
  return <Suspense fallback={<p>Loading...</p>}><Name /></Suspense>;
}
`,
        [5],
        { line: 5, text: '  const name = use(user);' },
        { actions: [{ wait: 800 }], texts: ['Loading...', 'Ada'] },
        ['How many different promises does this component create over its renders?'],
      ),
      mcq(
        'd',
        3,
        'An outer `Suspense` contains a fast part (150 ms) and an inner `Suspense` with a slow part (600 ms). What is on screen when the fast part is ready but the slow one is not?',
        ['Only the outer fallback', 'The fast part and the slow part', 'The fast part and the inner fallback', 'Nothing: the outer boundary waits for the inner'],
        2,
        ['Where does the slow part\'s fallback come from, and what does the outer boundary wait for?'],
        { checks: [{ files: app(`import { Suspense, use } from 'react';\nconst cache = new Map();\nconst load = (k, ms) => cache.get(k) ?? cache.set(k, new Promise((r) => setTimeout(() => r(k.toUpperCase()), ms))).get(k);\nfunction Part({ id, ms }) { return <b>{use(load(id, ms))} </b>; }\nexport default function App() {\n  return <Suspense fallback={<p>page...</p>}><Part id="a" ms={150} /><Suspense fallback={<p>side...</p>}><Part id="b" ms={600} /></Suspense></Suspense>;\n}`), actions: [{ wait: 800 }], texts: ['A side...', 'A B'] }] },
      ),
      mcq(
        'e',
        3,
        'What does the function passed to `lazy` have to return?',
        ['A promise of a module whose `default` export is the component', 'The component itself', 'A string with the path of the file', 'A promise of a boolean'],
        0,
        ['`lazy(() => import("./Chart"))`: what does `import()` give back?'],
        { checks: [{ files: app("import { Suspense, lazy } from 'react';\nconst C = lazy(() => new Promise((r) => setTimeout(() => r({ default: () => <b>chart</b> }), 600)));\nexport default function App() { return <Suspense fallback=\"...\"><C /></Suspense>; }"), actions: [{ wait: 800 }], texts: ['...', 'chart'] }], reasoning: 'react.dev lazy reference: "load" returns a Promise or another thenable that resolves to a module object with a default export holding a React component (what dynamic import() returns).' },
      ),
      multi(
        'f',
        3,
        'Which statements about Suspense are true? Pick every one.',
        ['A lazy component needs a `Suspense` boundary above it', '`use(promise)` suspends while the promise is pending', 'A promise may be created inside the component that uses it', 'An inner boundary shows its own fallback without hiding the outer content', 'The fallback replaces the whole page, whatever the boundary'],
        [0, 1, 3],
        ['What must be true of a promise between two renders?'],
        { reasoning: 'react.dev Suspense, lazy and use references: lazy components and use(promise) suspend and show the nearest boundary\'s fallback; use must receive a promise that is stable across renders (created outside the component, e.g. cached or from a framework); inner boundaries reveal independently.' },
      ),
    ],
  },

  {
    concept: 'react-transitions',
    lesson: {
      mentalModel:
        'An update made inside `startTransition` (from `useTransition`, which also gives `isPending`) is not urgent: React prepares it in the background, may interrupt it for something urgent such as typing, and, when it would suspend, keeps showing the old content instead of the `Suspense` fallback. `useDeferredValue(value)` returns a value that lags behind during urgent updates, for a slow part that follows an input. Transition what you set, defer what you receive, and never put a controlled input\'s own value update in a transition: it must show every key at once.',
      snippet: J`
import { Suspense, use, useState, useTransition } from 'react';
const cache = new Map();
const load = (k) => cache.get(k) ?? cache.set(k, new Promise((r) => setTimeout(() => r(k + ' done'), 600))).get(k);

function Pane({ id }) { return <p>{use(load(id))}</p>; }
export default function App() {
  const [id, setId] = useState('one');
  const [isPending, startTransition] = useTransition();
  return <>
    <button onClick={() => startTransition(() => setId('two'))}>{isPending ? 'loading two' : 'open two'}</button>
    <Suspense fallback={<p>...</p>}><Pane id={id} /></Suspense>
  </>;
}
`,
      gotcha: 'Wrapping the `set` call of a controlled input in a transition lets React delay or interrupt it, so the field can lag or drop keys. Keep the input\'s own update urgent and put the slow, derived update in the transition (or defer the value you pass down).',
      verify: { actions: [{ wait: 800 }, { click: 'button' }, { wait: 800 }], texts: ['open two...', 'open twoone done', 'loading twoone done', 'open twotwo done'] },
    },
    questions: [
      mcq(
        'a',
        1,
        'Which state update should not be wrapped in `startTransition`?',
        ['Switching to another tab after a click', 'The `setText` call of a controlled text input', 'Filtering a long list after the text changed', 'Loading the next page of results'],
        1,
        ['Which update must show on the screen at once, with every key?'],
        { reasoning: 'react.dev useTransition reference, "Troubleshooting: I can\'t use a transition to control a text input": the input\'s own state update must be urgent; transitions are for non-urgent updates that may be interrupted.' },
      ),
      fb(
        'b',
        2,
        'Fill the blank with the hook that returns `[isPending, start]`, where `start` marks an update as a transition.',
        J`
import * as React from 'react';

export default function App() {
  const [tab, setTab] = React.useState('home');
  const [isPending, start] = React.___();
  return <>
    <button onClick={() => start(() => setTab('posts'))}>posts</button>
    <p>{tab}</p>
  </>;
}
`,
        [['useTransition']],
        { actions: clicks(1), texts: ['postshome', 'postsposts'] },
        ['It is named after what `start` begins.'],
      ),
      mcq(
        'c',
        3,
        'A tab switch is wrapped in a transition and the new tab suspends for 600 ms. What does the screen show during the wait?',
        ['The `Suspense` fallback', 'A blank area', 'The old tab, with `isPending` true', 'An error'],
        2,
        ['What does a transition do instead of showing the fallback?'],
        { checks: [{ files: app(`import { Suspense, use, useState, useTransition } from 'react';\n${LOAD}function Tab({ name }) { return <p>{use(load(name))}</p>; }\nexport default function App() {\n  const [tab, setTab] = useState('home');\n  const [pending, start] = useTransition();\n  return <><button onClick={() => start(() => setTab('posts'))}>posts{pending ? '...' : ''}</button><Suspense fallback={<p>loading</p>}><Tab name={tab} /></Suspense></>;\n}`), actions: [{ wait: 800 }, { click: 'button' }, { wait: 800 }], texts: ['postsloading', 'postshome done', 'posts...home done', 'postsposts done'] }] },
      ),
      multi(
        'd',
        3,
        'Which statements about transitions and deferred values are true? Pick every one.',
        ['`isPending` is true while a transition is in progress', '`useDeferredValue` keeps returning the previous value during an urgent update, then catches up', 'A transition is shown with the Suspense fallback', 'React can interrupt a transition when something urgent arrives', 'Giving the input a deferred copy as its own `value` keeps typing smooth'],
        [0, 1, 3],
        ['Which kinds of update are urgent, and what do transitions avoid showing?'],
        { reasoning: 'react.dev useTransition reference: isPending, transitions are interruptible and keep already revealed content instead of showing a Suspense fallback; useDeferredValue reference: during an urgent update it returns the old value first and re-renders with the new one in the background.' },
      ),
      fb(
        'e',
        3,
        'Fill the blank so the list can lag behind the input without making the input slow.',
        J`
import * as React from 'react';

export default function App() {
  const [q, setQ] = React.useState('');
  const deferred = React.___(q);
  return <>
    <input value={q} onChange={(e) => setQ(e.target.value)} />
    <p>list for [{deferred}]</p>
  </>;
}
`,
        [['useDeferredValue']],
        { actions: [{ input: 'input', value: 'tea' }], texts: ['list for []', 'list for [tea]'] },
        ['A hook that returns a copy of the value that may lag behind.'],
      ),
      multi(
        'f',
        4,
        'This tab switch is started by an async transition, and the update after the `await` is not wrapped again. Which statements are true? (go, reply and rows are three clicks, in that order; the third button stands for the data of the new tab.)\n' + F(ASYNC_PLAIN),
        ['While the request is waiting (after go), `isPending` is true', 'After reply, the `loading` fallback is shown and `isPending` is already false', 'After reply, `home` stays on screen with `isPending` true until rows arrive', 'Wrapping `setTab` in `startTransition` again keeps `home` and `pending` until rows arrive', 'The `loading` fallback is shown right after go, before reply'],
        [0, 1, 3],
        ['Which updates does React still count as part of the transition after an `await`?'],
        { checks: [
          { files: app(ASYNC_PLAIN), actions: [{ click: 'button' }], text: 'goreplyrowspendinghome' },
          { files: app(ASYNC_PLAIN), actions: [{ click: 'button' }, { click: 'button ~ button' }], text: 'goreplyrowsidlehomeloading' },
          { files: app(ASYNC_WRAPPED), actions: [{ click: 'button' }, { click: 'button ~ button' }], text: 'goreplyrowspendinghome' },
        ] },
      ),
    ],
  },

  {
    concept: 'react-error-boundaries',
    lesson: {
      mentalModel:
        'An error boundary is a class component with `static getDerivedStateFromError(error)` (return the state that renders the fallback) and optionally `componentDidCatch(error, info)`. It catches errors thrown while rendering the components below it, so one failing part does not unmount the app. It does not catch errors in event handlers, in asynchronous code, during server rendering, or in the boundary itself: use `try`/`catch` and state there. Reset a boundary with state or a changing `key`. `createRoot(node, { onCaughtError, onUncaughtError })` is where an app reports errors.',
      snippet: J`
import { Component, useState } from 'react';

class Boundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() { return this.state.error ? <p>Failed: {this.state.error.message}</p> : this.props.children; }
}
function Risky({ bad }) { if (bad) throw new Error('bad input'); return <p>fine</p>; }
export default function App() {
  const [bad, setBad] = useState(false);
  return <><button onClick={() => setBad(true)}>break</button><Boundary><Risky bad={bad} /></Boundary></>;
}
`,
      gotcha: 'A boundary does not catch an error thrown in `onClick`: the handler is not part of rendering, so the error is uncaught. Catch it with `try`/`catch` in the handler and keep it in state.',
      verify: { actions: clicks(1), texts: ['breakfine', 'breakFailed: bad input'], warns: 'Caught by an error boundary', allowWarnings: true },
    },
    questions: [
      mcq(
        'a',
        1,
        'Which error does an error boundary catch?',
        ['An error thrown in an `onClick` handler', 'An error thrown while a child component renders', 'An error in a `setTimeout` callback', 'An error in a rejected promise'],
        1,
        ['Which of these happens during rendering?'],
        { checks: [{ files: app("import { Component } from 'react';\nclass B extends Component {\n  state = { e: false };\n  static getDerivedStateFromError() { return { e: true }; }\n  render() { return this.state.e ? <p>caught</p> : this.props.children; }\n}\nfunction Bad() { throw new Error('x'); }\nexport default function App() { return <B><Bad /></B>; }"), text: 'caught', warns: 'Caught by an error boundary', allowWarnings: true }] },
      ),
      fb(
        'b',
        2,
        'Fill the blank with the static method that tells the boundary to show its fallback.',
        J`
import { Component } from 'react';

class Boundary extends Component {
  state = { failed: false };
  static ___() { return { failed: true }; }
  render() { return this.state.failed ? <p>fallback</p> : this.props.children; }
}
function Bad() { throw new Error('x'); }
export default function App() { return <Boundary><Bad /></Boundary>; }
`,
        [['getDerivedStateFromError']],
        { text: 'fallback', warns: 'Caught by an error boundary', allowWarnings: true },
        ['It derives new state from the error that was thrown.'],
      ),
      spot(
        'c',
        2,
        'The page crashes instead of showing the fallback. Which line is wrong?',
        J`
import { Component } from 'react';

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <p>Something went wrong</p> : this.props.children; }
}
function Broken() { throw new Error('boom'); }
export default function App() {
  return <><Broken /><Boundary><p>ok</p></Boundary></>;
}
`,
        [10],
        { line: 10, text: '  return <Boundary><Broken /><p>ok</p></Boundary>;' },
        { text: 'Something went wrong', warns: 'Caught by an error boundary', allowWarnings: true },
        ['A boundary only catches errors from components below it.'],
      ),
      mcq(
        'd',
        3,
        'A button inside an error boundary throws in its `onClick`. What happens?',
        ['The boundary shows its fallback', 'The page reloads', 'React ignores the error', 'The error is uncaught; the boundary does not show the fallback'],
        3,
        ['Is an event handler part of rendering?'],
        { checks: [{ files: app("import { Component } from 'react';\nclass B extends Component {\n  state = { e: false };\n  static getDerivedStateFromError() { return { e: true }; }\n  render() { return this.state.e ? <p>caught</p> : this.props.children; }\n}\nexport default function App() { return <B><button onClick={() => { throw new Error('in handler'); }}>go</button></B>; }"), actions: clicks(1), error: 'in handler', texts: ['go', 'go'] }] },
      ),
      spot(
        'e',
        3,
        'The save failure should be handled in the component, but it is reported as an uncaught error. `save` stands for a real request that can fail, and stays as it is. Which line is wrong?',
        J`
import { useState } from 'react';

export default function Save() {
  const [msg, setMsg] = useState('');
  const save = () => { throw new Error('save failed'); };
  return <>
    <button onClick={() => { save(); }}>save</button>
    <p>{msg}</p>
  </>;
}
`,
        [7],
        { line: 7, text: "    <button onClick={() => { try { save(); } catch (e) { setMsg(e.message); } }}>save</button>" },
        { actions: clicks(1), texts: ['save', 'savesave failed'] },
        ['Where can an error from an event handler be caught?'],
      ),
      multi(
        'f',
        3,
        'Which statements about error boundaries are true? Pick every one.',
        ['A boundary is a class component', 'A boundary catches errors in the components below it, not in itself', 'Changing the boundary\'s `key` gives it a fresh start', 'A boundary also catches errors in event handlers and timers', 'A boundary can be written as a function component with a hook'],
        [0, 1, 2],
        ['What does a boundary see: rendering, or everything?'],
        { reasoning: 'react.dev Component reference, "Catching rendering errors with an error boundary": only class components can be boundaries; they catch errors during rendering below them, not in event handlers, async code, SSR or themselves; a changed key remounts a component (Preserving and Resetting State).' },
      ),
      mcq(
        'g',
        3,
        'A boundary catches an error from a child that threw while rendering. Which of the two root options of `createRoot` receives that error?',
        ['`onUncaughtError`', '`onCaughtError`', 'Both of them, one after the other', 'Neither: only the boundary sees it'],
        1,
        ['A boundary handled the error, so the page did not crash. Which option is named for that case?'],
        {
          checks: [{
            files: app(J`
import { Component } from 'react';
import { createRoot } from 'react-dom/client';

class Guard extends Component {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? <p>fallback</p> : this.props.children; }
}
function Boom() { throw new Error('boom'); }
createRoot(document.getElementById('root'), {
  onCaughtError: (e) => console.log('caught', e.message),
  onUncaughtError: (e) => console.log('uncaught', e.message),
}).render(<Guard><Boom /></Guard>);
`),
            output: 'caught boom',
          }],
        },
      ),
      multi(
        'h',
        4,
        'A route page sits in an error boundary keyed by the route\'s pattern, the way a small router might write it. The three buttons stand for links. Which statements are true? (The statements about `key={path}` describe the same code with only the boundary\'s key changed.)\n' + F(EB_KEY),
        ['As written, after the link to `/projects/9` fails, the link to `/projects/2` still shows the failure', 'With `key={path}`, the link to `/projects/2` after the failure shows that project', 'With `key={path}`, a project switched to its tasks tab still shows the tasks tab after the link to the other project', 'As written, a project switched to its tasks tab still shows the tasks tab after the link to the other project', 'With `key={path}`, the boundary starts fresh on each link, but `Project` keeps its state'],
        [0, 1, 3],
        ['What does React compare to decide that the boundary is still the same component?', 'What else lives inside the boundary besides the error?'],
        { checks: [
          { files: app(EB_KEY), actions: [TO_9, TO_2], text: LINKS + 'Failed: no project 9', warns: 'Caught by an error boundary', allowWarnings: true },
          { files: app(EB_KEY_PATH), actions: [TO_9, TO_2], text: LINKS + 'App overview', warns: 'Caught by an error boundary', allowWarnings: true },
          { files: app(EB_KEY_PATH), actions: [TASKS, TO_2], texts: [LINKS + 'Site overview', LINKS + 'Site tasks', LINKS + 'App overview'] },
          { files: app(EB_KEY), actions: [TASKS, TO_2], texts: [LINKS + 'Site overview', LINKS + 'Site tasks', LINKS + 'App tasks'] },
        ] },
      ),
    ],
  },

  {
    concept: 'react-concurrent-internals',
    lesson: {
      mentalModel:
        'React renders by priority: a click or keystroke is urgent, a transition or deferred value is not, so React may pause a render, handle something urgent first, restart, or throw a render away. Only a commit changes the page, and it is never interrupted; this is why rendering must be pure. Updates are batched everywhere, and `flushSync` forces one to commit synchronously. A value that lives outside React and is read during rendering must go through `useSyncExternalStore(subscribe, getSnapshot)`, or updates are missed and components can tear (see different values in one render). `<Activity mode="hidden">` hides a subtree but keeps its state and DOM.',
      snippet: J`
import { useSyncExternalStore } from 'react';
const store = { count: 0, listeners: new Set() };
const subscribe = (fn) => { store.listeners.add(fn); return () => store.listeners.delete(fn); };
const inc = () => { store.count += 1; store.listeners.forEach((fn) => fn()); };

function Count({ label }) { return <span>{label}{useSyncExternalStore(subscribe, () => store.count)} </span>; }
export default function App() {
  return <><button onClick={inc}>+</button><Count label="a:" /><Count label="b:" /></>;
}
`,
      gotcha: 'Reading an external store during rendering without `useSyncExternalStore` misses updates: the screen shows the old value until something unrelated renders. Subscribe through the API, and return a cached snapshot.',
      verify: { actions: clicks(2), texts: ['+a:0 b:0', '+a:1 b:1', '+a:2 b:2'] },
    },
    questions: [
      mcq(
        'a',
        1,
        'Which React API should a component use to read a value that lives in an external store and re-render when it changes?',
        ['`useRef`', '`useEffect` with an empty list', '`useSyncExternalStore`', '`useMemo`'],
        2,
        ['It takes a `subscribe` function and a `getSnapshot` function.'],
        { reasoning: 'react.dev useSyncExternalStore reference: "lets you subscribe to an external store"; React re-renders when the snapshot changes and keeps all components consistent during concurrent rendering.' },
      ),
      po(
        'b',
        2,
        `Two state updates are made after an \`await\`. What is printed? ${EFFECT_NOTE}`,
        J`
import { useState, useEffect } from 'react';

export default function App() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  console.log('render', a, b);
  useEffect(() => {
    Promise.resolve().then(() => { setA(1); setB(2); });
  }, []);
  return <p>{a} {b}</p>;
}
`,
        'render 0 0\nrender 1 2',
        ['Since React 18, updates are batched even outside event handlers.'],
      ),
      fb(
        'c',
        2,
        'Fill the blank with the function that reads the current value of the store.',
        J`
import { useSyncExternalStore } from 'react';
const store = { count: 0, listeners: new Set() };
const subscribe = (fn) => { store.listeners.add(fn); return () => store.listeners.delete(fn); };
const getSnapshot = () => store.count;
const inc = () => { store.count += 1; store.listeners.forEach((fn) => fn()); };

export default function App() {
  const count = useSyncExternalStore(subscribe, ___);
  return <button onClick={inc}>count {count}</button>;
}
`,
        [['getSnapshot']],
        { actions: clicks(2), texts: ['count 0', 'count 1', 'count 2'] },
        ['The second argument tells React how to read the store.'],
      ),
      spot(
        'd',
        3,
        'After clicking change the page still shows `a`. Which line is wrong?',
        J`
import { useSyncExternalStore } from 'react';
const store = { value: 'a', listeners: new Set() };
const subscribe = (fn) => { store.listeners.add(fn); return () => store.listeners.delete(fn); };
const change = () => { store.value = 'b'; store.listeners.forEach((fn) => fn()); };

function Show() { return <p>{store.value}</p>; }
export default function App() { return <><button onClick={change}>change</button><Show /></>; }
`,
        [6],
        { line: 6, text: 'function Show() { return <p>{useSyncExternalStore(subscribe, () => store.value)}</p>; }' },
        { actions: clicks(1), texts: ['changea', 'changeb'] },
        ['The component reads a value React cannot see changing. How does React find out?'],
      ),
      mcq(
        'e',
        3,
        'What is the difference between `{show && <Panel />}` and `<Activity mode={show ? "visible" : "hidden"}><Panel /></Activity>` when `show` turns false and then true again?',
        ['`Activity` keeps the panel\'s state; the condition loses it', 'There is none', 'The condition keeps the state; `Activity` loses it', '`Activity` renders the panel twice'],
        0,
        ['What does a conditional do to a component that is no longer in the output?'],
        { checks: [{ files: app(`import { Activity, useState } from 'react';\nfunction Panel() { const [n, setN] = useState(0); return <button id="c" onClick={() => setN(n + 1)}>n {n}</button>; }\nexport default function App() {\n  const [show, setShow] = useState(true);\n  return <><button id="t" onClick={() => setShow(!show)}>t</button><Activity mode={show ? 'visible' : 'hidden'}><Panel /></Activity></>;\n}`), actions: [{ click: '#c' }, { click: '#t' }, { click: '#t' }], texts: ['tn 0', 'tn 1', 'tn 1', 'tn 1'] }, { files: app(`import { useState } from 'react';\nfunction Panel() { const [n, setN] = useState(0); return <button id="c" onClick={() => setN(n + 1)}>n {n}</button>; }\nexport default function App() {\n  const [show, setShow] = useState(true);\n  return <><button id="t" onClick={() => setShow(!show)}>t</button>{show && <Panel />}</>;\n}`), actions: [{ click: '#c' }, { click: '#t' }, { click: '#t' }], texts: ['tn 0', 'tn 1', 't', 'tn 0'] }] },
      ),
      multi(
        'f',
        3,
        'Which statements about concurrent rendering are true? Pick every one.',
        ['React may start rendering an update and pause it for something more urgent', 'A render can be discarded before it is committed, so rendering must be pure', 'A commit can be interrupted halfway', '`flushSync` forces an update to be rendered and committed synchronously', 'Urgent and non-urgent updates are rendered in the order they were called'],
        [0, 1, 3],
        ['What is interruptible: the render, or the commit?'],
        { reasoning: 'react.dev React v18 blog (concurrent rendering is interruptible), Keeping Components Pure (renders may be repeated or discarded), flushSync reference (forces synchronous flush); the commit phase is synchronous and not interruptible (React docs, Render and Commit).' },
      ),
      mcq(
        'g',
        4,
        'The page has just mounted, so the console shows `committed ""`. One click runs `handleClick`. Which lines does the click add to the console?\n' + F(REBASE),
        ['`committed "TU"`, once', '`committed "U"`, then `committed "TU"`', '`committed "U"`, then `committed "UT"`', '`committed "T"`, then `committed "TU"`'],
        1,
        ['Which update is urgent, and in which order does the later transition render apply the queued updates?'],
        { checks: [{ files: app(REBASE), actions: clicks(1), output: 'committed ""\ncommitted "U"\ncommitted "TU"' }] },
      ),
      multi(
        'h',
        4,
        'Which statements about priorities and time slicing are true? Pick every one.',
        ['An urgent update made after a transition in the same handler is committed first', 'When one handler queues a transition and then an urgent update, the page can be committed with the transition\'s update but without the urgent one', 'A transition render can pause so that a timer callback runs before the render finishes; the same update made urgently renders in one go', 'Once React has started a commit it may pause it for a timer callback'],
        [0, 2],
        ['Which phase is time-sliced: rendering, or committing?'],
        { checks: [
          { files: app(PRIORITY), actions: clicks(1), output: 'committed 0 home\ncommitted 1 home\ncommitted 1 posts' },
          { files: app(SLICING), actions: [{ click: 'button' }, { click: 'button ~ button' }], output: 'timer ran before the last row: false\ntimer ran before the last row: true' },
        ], reasoning: 'react.dev React v18 blog (concurrent rendering is interruptible): rendering can pause, the commit is synchronous and not interrupted.' },
      ),
    ],
  },
];
