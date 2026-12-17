// React Chapter 5 · Performance and concurrency: lesson steps. Assumes JavaScript Chapters 0-4 (promises, timers) and React Chapters 0-4.
// Every sample is rendered by build-stage1.mjs on React 19.3's development build in jsdom. Suspense and transitions are shown with
// `texts` (what is on screen after the run settles, with `wait` actions for fake delays of 600 ms), never with predicted console
// lines: how many times a suspending component renders differs between the browser and Node. While a boundary shows its fallback,
// React keeps the already shown content in the page, hidden, so `texts` of a re-suspended boundary include both.
// Facts checked against react.dev: memo, useMemo, useCallback, Profiler, Suspense, lazy, use, useTransition, useDeferredValue,
// Component (error boundaries), createRoot options, flushSync, useSyncExternalStore, Activity.
import { J, clicks, guess, explain, watch, gotcha, recap, learn, api } from '../lib.mjs';

export const sources = {
  'react-memo': [api('react/memo', 'memo'), api('react/useMemo', 'useMemo'), api('react/useCallback', 'useCallback'), { title: 'react.dev: React Compiler', url: 'https://react.dev/learn/react-compiler' }],
  'react-profiling': [api('react/Profiler', 'Profiler'), learn('render-and-commit', 'Render and Commit'), api('react/memo', 'memo (when to use it)')],
  'react-suspense': [api('react/Suspense', 'Suspense'), api('react/lazy', 'lazy'), api('react/use', 'use')],
  'react-transitions': [api('react/useTransition', 'useTransition'), api('react/startTransition', 'startTransition'), api('react/useDeferredValue', 'useDeferredValue')],
  'react-error-boundaries': [api('react/Component#catching-rendering-errors-with-an-error-boundary', 'Error boundaries'), api('react-dom/client/createRoot', 'createRoot (onCaughtError, onUncaughtError)')],
  'react-concurrent-internals': [api('react/useSyncExternalStore', 'useSyncExternalStore'), api('react-dom/flushSync', 'flushSync'), api('react/Activity', 'Activity'), { title: 'react.dev: React 18 (concurrent rendering)', url: 'https://react.dev/blog/2022/03/29/react-v18' }],
};

export default {
  'react-memo': [
    guess('One click. How many times has `child` printed in total, counting the first render?', J`
import { memo, useState } from 'react';

const Child = memo(function Child({ style }) {
  console.log('child');
  return <i style={style}>c</i>;
});
export default function App() {
  const [n, setN] = useState(0);
  return <><button onClick={() => setN(n + 1)}>{n}</button><Child style={{ color: 'red' }} /></>;
}
`, ['Once: `memo` skips it', 'Twice: the style object is new each render', 'Never'], 1, '`memo` skips a re-render when every prop is equal to the previous one by `Object.is`. The inline `{ color: "red" }` is a new object on every render, so the prop always looks changed and `memo` does nothing.', { actions: clicks(1), output: 'child\nchild' }),
    explain(
      'memo skips renders with equal props',
      'By default a component renders whenever its parent does (lesson 8). `memo(Component)` wraps it so that React compares its new props with the old ones, each by `Object.is`, and reuses the last result if all are equal. The child below receives a number that does not change, so clicking the parent button does not run it again. `memo` is only a hint for speed: your component must give the same output whether or not React skips it.',
      J`
import { memo, useState } from 'react';

const Row = memo(function Row({ label }) {
  console.log('row', label);
  return <li>{label}</li>;
});
export default function App() {
  const [n, setN] = useState(0);
  return <><button onClick={() => setN(n + 1)}>{n}</button><ul><Row label="tea" /></ul></>;
}
`,
      { actions: clicks(2), output: 'row tea' },
    ),
    explain(
      'Objects, arrays and functions break the comparison',
      'An object, array or function written in the parent\'s JSX or body is a new value on every render, so a `memo` child that receives one always renders. A JSX child (`<Row><b>x</b></Row>`) is a new element every render too. Keep the value the same between renders: move a constant out of the component, or use `useMemo` (for a value) and `useCallback` (for a function, which is `useMemo` returning a function). Both take a dependency list like an effect and give the previous value back until a dependency changes. Here the handler is stable, and the child is skipped.',
      J`
import { memo, useCallback, useState } from 'react';

const Button = memo(function Button({ onPick }) {
  console.log('button');
  return <button onClick={onPick}>pick</button>;
});
export default function App() {
  const [n, setN] = useState(0);
  const handlePick = useCallback(() => console.log('picked'), []);
  return <><button onClick={() => setN(n + 1)}>{n}</button><Button onPick={handlePick} /></>;
}
`,
      { actions: clicks(2), output: 'button' },
    ),
    explain(
      'useMemo for expensive values, and when not to bother',
      '`useMemo(fn, deps)` also saves the result of a slow calculation: it runs `fn` again only when a dependency changed, so an unrelated render reuses it. It is a performance hint, not a guarantee; React may discard the cache. None of these tools is free (they compare and keep values), so use them where a measurement shows a slow render that happens too often (lesson 34). The React Compiler (a build tool) can add this memoisation for you automatically; where it is on, hand-written `memo`, `useMemo` and `useCallback` are mostly unnecessary.',
      J`
import { useMemo, useState } from 'react';

export default function App() {
  const [n, setN] = useState(3);
  const [other, setOther] = useState(0);
  const squares = useMemo(() => {
    console.log('computing');
    return Array.from({ length: n }, (_, i) => i * i);
  }, [n]);
  return <><button onClick={() => setOther(other + 1)}>other {other}</button><button onClick={() => setN(n + 1)}>n {n}</button><p>{squares.join()}</p></>;
}
`,
      { actions: [{ click: 'button' }, { click: 'button ~ button' }], output: 'computing\ncomputing' },
    ),
    watch('Render the snippet and click the number a few times: `row tea` is printed only once, because `pick` is the same function on every render and `memo` skips the row. Click `tea` to see the handler still works. In the Experiment console, replace `pick` by an inline arrow and the row prints on every click.'),
    gotcha(
      '`memo` defeated by an inline function is the classic: the row is wrapped, but the parent writes `onPick={() => ...}` in its JSX, which is a new function each render, so every row renders on every update and the `memo` costs time and saves nothing. Look at the props of every `memo` component and ask which are created during rendering.',
      J`
import { memo, useState } from 'react';

const Row = memo(function Row({ onPick }) {
  console.log('row');
  return <button onClick={onPick}>pick</button>;
});
export default function App() {
  const [n, setN] = useState(0);
  return <><button onClick={() => setN(n + 1)}>{n}</button><Row onPick={() => console.log('picked')} /></>;
}
`,
      { actions: clicks(1), output: 'row\nrow' },
    ),
    recap(
      '`memo(Component)` skips the render when every prop is `Object.is`-equal to the previous one.',
      'Inline objects, arrays and functions are new each render: stabilise them with a module constant, `useMemo` or `useCallback`.',
      '`useMemo(fn, deps)` caches a result until a dependency changes; it is a speed hint, not a guarantee.',
      'Measure first. The React Compiler can add this automatically, so hand-written memoisation is for measured hot spots.',
    ),
  ],

  'react-profiling': [
    guess('Type `a`, then `ab` into the input. How many times has `list` printed in total?', J`
import { useState } from 'react';

function SlowList() {
  console.log('list');
  return <ul><li>row</li></ul>;
}
export default function App() {
  const [text, setText] = useState('');
  return <><input value={text} onChange={(e) => setText(e.target.value)} /><SlowList /></>;
}
`, ['1: the list does not depend on the text', '3: once on mount and once per change', '2'], 1, 'The state is in `App`, so every keystroke renders `App` and everything below it, including the list, which does not even use the text. The list renders on mount and after each of the two edits.', { actions: [{ input: 'input', value: 'a' }, { input: 'input', value: 'ab' }], output: 'list\nlist\nlist' }),
    explain(
      'Measure before you optimise',
      'Guessing at slow code wastes time. Measure: the React DevTools Profiler records every render and what caused it, and the `<Profiler id onRender>` component reports from code. `onRender` is called after each commit of the wrapped tree with the id, the phase (`"mount"`, `"update"` or `"nested-update"`) and the render time. A simple first measurement is a `console.log` in the body, which shows how often a component renders. Render counts, not milliseconds, are what you can compare reliably.',
      J`
import { Profiler, useState } from 'react';

export default function App() {
  const [n, setN] = useState(0);
  return <Profiler id="counter" onRender={(id, phase) => console.log(id, phase)}>
    <button onClick={() => setN(n + 1)}>{n}</button>
  </Profiler>;
}
`,
      { actions: clicks(1), output: 'counter mount\ncounter update' },
    ),
    explain(
      'Fix one: move the state down',
      'Rendering a component renders its children, so state that only a small part uses should live in a small component. Move the input and its text into their own component: `App` no longer holds `text`, so typing renders `SearchBox` alone and the slow list is not touched. This is the cheapest fix and needs no `memo`. Ask of each state: which components use it? Put it in the closest one that contains them all (lesson 11), no higher.',
      J`
import { useState } from 'react';

function SearchBox() {
  const [text, setText] = useState('');
  return <input value={text} onChange={(e) => setText(e.target.value)} />;
}
function SlowList() { console.log('list'); return <ul><li>row</li></ul>; }
export default function App() {
  return <><SearchBox /><SlowList /></>;
}
`,
      { actions: [{ input: 'input', value: 'a' }, { input: 'input', value: 'ab' }], output: 'list' },
    ),
    explain(
      'Fix two: lift content up; and long lists',
      'When the state is needed by a wrapper that also contains the slow part, pass the slow part in as `children` (lesson 25): elements created by the parent keep their identity, so the wrapper\'s state changes do not render them. For very long lists the lever is to render only what is visible, a technique called windowing or virtualisation: keep a window of, say, 5 rows out of 1000 and move it as the user scrolls. Libraries do this with scroll positions; the idea is a slice of the data.',
      J`
import { useState } from 'react';
const rows = Array.from({ length: 1000 }, (_, i) => 'row ' + i);

export default function App() {
  const [start, setStart] = useState(0);
  const windowed = rows.slice(start, start + 5);
  return <>
    <button onClick={() => setStart(start + 5)}>scroll</button>
    <p>rendering {windowed.length} of {rows.length}: {windowed[0]}</p>
  </>;
}
`,
      { actions: clicks(1), texts: ['scrollrendering 5 of 1000: row 0', 'scrollrendering 5 of 1000: row 5'] },
    ),
    watch('Render the snippet and type in the input: the console prints a `box` line for each keystroke and nothing for `list`, because the text state lives in `SearchBox`. In the Experiment console move the state up into `App` and watch `list` report as well.'),
    gotcha(
      'Typing into one input makes a slow sibling list re-render because the state lives too high. It is the commonest cause of a laggy form. Before adding `memo`, check where the state lives and whether the slow part can be moved out of its way. A `console.log` in the suspect component is enough to see it: three lines for two keystrokes.',
      J`
import { useState } from 'react';

function Results({ items }) {
  console.log('results', items.length);
  return <p>{items.length} results</p>;
}
export default function App() {
  const [q, setQ] = useState('');
  return <><input value={q} onChange={(e) => setQ(e.target.value)} /><Results items={['a', 'b']} /></>;
}
`,
      { actions: [{ input: 'input', value: 'x' }], output: 'results 2\nresults 2' },
    ),
    recap(
      'Measure render counts first: a log in the body, the DevTools Profiler, or `<Profiler onRender>` (id, phase, time).',
      'State that only a small part uses belongs in a small component: move it down.',
      'Slow content can be passed in as `children` so the wrapper\'s state does not render it.',
      'Very long lists render a window of the data (virtualisation) instead of every row.',
    ),
  ],

  'react-suspense': [
    guess('The data takes 600 ms to arrive. What does the page show right after it appears, and a second later?', J`
import { Suspense, use } from 'react';
const user = new Promise((r) => setTimeout(() => r('Ada'), 600));

function Name() { return <b>{use(user)}</b>; }
export default function App() {
  return <Suspense fallback={<p>Loading...</p>}><Name /></Suspense>;
}
`, ['`Loading...`, then `Ada`', '`Ada` at once', 'An error until the data arrives'], 0, 'While `Name` waits for the promise it suspends, and the nearest `Suspense` shows its `fallback`. When the promise resolves React renders `Name` again and shows the real content.', { actions: [{ wait: 800 }], texts: ['Loading...', 'Ada'] }),
    explain(
      'Suspense and the fallback',
      'A component can wait for something by suspending. `<Suspense fallback={...}>` marks the boundary: while any component inside is suspended, React shows the fallback instead of that part of the tree, and shows the content when everything inside is ready. `use(promise)` is the way a component waits for a promise: it returns the value if it is resolved, and suspends if not. The rest of the page stays visible, and only the suspended region shows a placeholder.',
      J`
import { Suspense, use } from 'react';
const user = new Promise((r) => setTimeout(() => r('Ada'), 600));

function Name() { return <b>{use(user)}</b>; }
export default function App() {
  return <>
    <h1>Profile</h1>
    <Suspense fallback={<p>Loading...</p>}><Name /></Suspense>
  </>;
}
`,
      { actions: [{ wait: 800 }], texts: ['ProfileLoading...', 'ProfileAda'] },
    ),
    explain(
      'lazy: load code when it is needed',
      '`lazy(() => import(\'./Chart\'))` makes a component whose code is fetched the first time it renders, and it suspends until the code arrives, so it needs a `Suspense` boundary too. Bundlers split such components into separate files, so a screen the user has not opened costs nothing yet. The function you give `lazy` returns a promise of a module with a `default` export. Here a timer stands in for the network.',
      J`
import { Suspense, lazy } from 'react';
const Chart = lazy(() => new Promise((r) => setTimeout(() => r({ default: () => <p>chart</p> }), 600)));

export default function App() {
  return <Suspense fallback={<p>loading chart</p>}><Chart /></Suspense>;
}
`,
      { actions: [{ wait: 800 }], texts: ['loading chart', 'chart'] },
    ),
    explain(
      'Nested boundaries and caching the promise',
      'Boundaries nest. A suspended component is replaced by the nearest boundary above it, so an inner boundary lets the rest of the outer area appear first, and the inner part fills in later: the page reveals in stages. The promise must be the same one on every render: the code below keeps promises in a cache outside the component, so a second render finds the first request. A promise created inside the component is new on every render and never settles for React (see Watch out).',
      J`
import { Suspense, use } from 'react';
const cache = new Map();
const load = (k, ms) => cache.get(k) ?? cache.set(k, new Promise((r) => setTimeout(() => r('data ' + k), ms))).get(k);

function A() { return <b>{use(load('a', 200))}</b>; }
function B() { return <i>{use(load('b', 600))}</i>; }
export default function App() {
  return <Suspense fallback="outer..."><A /><Suspense fallback="inner..."><B /></Suspense></Suspense>;
}
`,
      { actions: [{ wait: 800 }], texts: ['data ainner...', 'data adata b'] },
    ),
    explain(
      'A rejected promise goes to an error boundary',
      'If the promise given to `use` rejects, `use` throws the rejection while the component renders, and the nearest error boundary above it shows its fallback, exactly as for any error thrown in render. `Suspense` handles waiting and an error boundary handles failing, so a data component usually has both (react.dev\'s example puts the error boundary around the `Suspense`). `use` never returns the error as a value, and it may not be called inside `try`/`catch`. To show a value instead of failing, give `use` a promise that already handles the rejection, such as `promise.catch(() => \'unknown\')`.',
      J`
import { Component, Suspense, use } from 'react';

class Boundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() { return this.state.error ? <p>Failed: {this.state.error.message}</p> : this.props.children; }
}
const user = new Promise((_, reject) => setTimeout(() => reject(new Error('offline')), 600));

function Name() { return <b>{use(user)}</b>; }
export default function App() {
  return <Boundary><Suspense fallback={<p>Loading...</p>}><Name /></Suspense></Boundary>;
}
`,
      { actions: [{ wait: 800 }], texts: ['Loading...', 'Failed: offline'], warns: 'Caught by an error boundary', allowWarnings: true },
    ),
    explain(
      'Reveal throttling: content that arrives close together appears together',
      'When content behind a fallback that is already on screen becomes ready, React does not always reveal it at once: it holds the reveal until about 300 ms after the last fallback appeared, so pieces that arrive close together show up in one step instead of popping in one by one. Below, the details are ready the moment the page is shown, yet they appear about 300 ms later. The 300 ms is `FALLBACK_THROTTLE_MS` in react-dom 19.3.1: an implementation detail, not a documented guarantee, so never time anything by it. The run prints a yes or no rather than the milliseconds, which vary.',
      J`
import { Suspense, use, useEffect } from 'react';

let openInner, shownAt;
const page = new Promise((r) => setTimeout(r, 100)), details = new Promise((r) => (openInner = r));
function Page({ children }) {
  use(page);
  useEffect(() => { shownAt = performance.now(); openInner('details'); }, []);
  return <>page {children}</>;
}
function Details() {
  useEffect(() => console.log('details held back 200 ms or more:', performance.now() - shownAt >= 200), []);
  return <b>{use(details)}</b>;
}
export default function App() {
  return <Suspense fallback="loading page"><Page><Suspense fallback="loading details"><Details /></Suspense></Page></Suspense>;
}
`,
      { actions: [{ wait: 1000 }], output: 'details held back 200 ms or more: true' },
    ),
    watch('Render the snippet: the first part appears while the second still shows its own fallback, then the second fills in. Change the delays in the Experiment console and render again to change the order.'),
    gotcha(
      'A promise created during rendering suspends forever. `use(fetchUser())` calls `fetchUser` on every render, which makes a new promise each time, so React waits for a promise that is replaced before it can settle, and the fallback never goes away. Create the promise outside the component or in a cache, a parent, a framework loader or a data library, and pass or look it up.',
      J`
import { Suspense, use } from 'react';

function Name() {
  const name = use(new Promise((r) => setTimeout(() => r('Ada'), 50)));
  return <b>{name}</b>;
}
export default function App() {
  return <Suspense fallback={<p>Loading...</p>}><Name /></Suspense>;
}
`,
      { actions: [{ wait: 600 }], texts: ['Loading...', 'Loading...'] },
    ),
    recap(
      'A component can suspend (`use(promise)`, `lazy`); the nearest `<Suspense fallback>` shows its fallback until everything inside is ready.',
      '`lazy(() => import(...))` loads a component\'s code on first use; it needs a boundary too.',
      'Nested boundaries reveal in stages: inner placeholders do not block the outer content.',
      'The promise must be stable between renders: create it outside rendering, never inside the component.',
    ),
  ],

  'react-transitions': [
    guess('Click `posts`. The posts take 600 ms to load. What does the screen show while it waits?', J`
import { Suspense, use, useState, useTransition } from 'react';
const cache = new Map();
const load = (k) => cache.get(k) ?? cache.set(k, new Promise((r) => setTimeout(() => r(k + ' loaded'), 600))).get(k);

function Tab({ name }) { return <p>{use(load(name))}</p>; }
export default function App() {
  const [tab, setTab] = useState('home');
  const [pending, start] = useTransition();
  return <><button onClick={() => start(() => setTab('posts'))}>posts{pending ? '...' : ''}</button><Suspense fallback={<p>loading</p>}><Tab name={tab} /></Suspense></>;
}
`, ['The fallback, `loading`', 'The old content (`home loaded`) with `posts...` on the button', 'A blank page'], 1, 'An update wrapped in a transition is not urgent: React keeps showing the old content while it prepares the new, instead of replacing it with the fallback. `isPending` tells you it is waiting, so the button can say so.', { actions: [{ wait: 800 }, { click: 'button' }, { wait: 800 }], texts: ['postsloading', 'postshome loaded', 'posts...home loaded', 'postsposts loaded'] }),
    explain(
      'useTransition: mark an update as non-urgent',
      '`const [isPending, startTransition] = useTransition()`. State updates made inside `startTransition(() => ...)` are transitions: React works on them in the background, keeps the current screen responsive, and may interrupt them if something more urgent happens, such as the user typing. `isPending` is true while the transition is in progress. The standalone `startTransition` from `react` does the same without `isPending`. Urgent updates (typing, clicking, pressing) stay outside; transitions are for the result of those actions.',
      J`
import { useState, useTransition } from 'react';

export default function App() {
  const [tab, setTab] = useState('home');
  const [isPending, startTransition] = useTransition();
  return <>
    <button onClick={() => startTransition(() => setTab('posts'))}>posts</button>
    <p>{tab} {isPending ? '(pending)' : ''}</p>
  </>;
}
`,
      { actions: clicks(1), texts: ['postshome', 'postsposts'] },
    ),
    explain(
      'A transition keeps old content instead of a fallback',
      'Without a transition, an update that suspends hides the content and shows the nearest fallback (the page flashes to "loading"). Inside a transition, React keeps the old content on screen until the new content is ready, then swaps. In the example, the same click as the guess is made without `startTransition`: the old content is hidden at once and `loading` is shown. (React keeps the hidden content in the page, so a text read of the page includes both.)',
      J`
import { Suspense, use, useState } from 'react';
const cache = new Map();
const load = (k) => cache.get(k) ?? cache.set(k, new Promise((r) => setTimeout(() => r(k + ' loaded'), 600))).get(k);

function Tab({ name }) { return <p>{use(load(name))}</p>; }
export default function App() {
  const [tab, setTab] = useState('home');
  return <><button onClick={() => setTab('posts')}>posts</button><Suspense fallback={<p>loading</p>}><Tab name={tab} /></Suspense></>;
}
`,
      { actions: [{ wait: 800 }, { click: 'button' }, { wait: 800 }], texts: ['postsloading', 'postshome loaded', 'postshome loadedloading', 'postsposts loaded'] },
    ),
    explain(
      'useDeferredValue: a copy that lags',
      '`useDeferredValue(value)` returns the value, but during an urgent update it keeps returning the previous value first and updates in a background render, interrupted if the user types again. Use it for a slow part that follows an input: the input stays responsive with the real value, the list uses the deferred one. A controlled input\'s own value must never be deferred or put in a transition: it has to update on every key. Where you control the update, use a transition; where you only receive a value, defer it.',
      J`
import { useDeferredValue, useState } from 'react';

export default function App() {
  const [q, setQ] = useState('');
  const deferred = useDeferredValue(q);
  return <>
    <input value={q} onChange={(e) => setQ(e.target.value)} />
    <p>typed [{q}] showing [{deferred}] {q !== deferred ? 'stale' : 'fresh'}</p>
  </>;
}
`,
      { actions: [{ input: 'input', value: 'tea' }], texts: ['typed [] showing [] fresh', 'typed [tea] showing [tea] fresh'] },
    ),
    explain(
      'Async transitions: set the result inside another transition',
      '`startTransition` accepts an async function (an Action). `isPending` turns true at once and stays true until the function has finished and the updates it marked are on screen, which suits a save or a slow request. But React can only mark the updates made before the first `await`: JavaScript loses the transition\'s context there, so a `set` call after it is an ordinary urgent update. A tab that suspends then shows its fallback, and since the function has returned, `isPending` is false. Wrap each update after an `await` in `startTransition` again, as here (react.dev calls this a known limitation). Click go, reply, then rows (they stand for the request and the data).',
      J`
import { Suspense, startTransition, use, useState, useTransition } from 'react';

let reply, rows;
const request = new Promise((r) => (reply = r)), data = new Promise((r) => (rows = r));
function Posts() { return <p>{use(data)}</p>; }

export default function App() {
  const [tab, setTab] = useState('home');
  const [pending, start] = useTransition();
  const go = () => start(async () => { await request; startTransition(() => setTab('posts')); });
  return <>
    <button onClick={go}>go</button><button onClick={() => reply()}>reply</button><button onClick={() => rows('posts loaded')}>rows</button>
    <span>{pending ? 'pending' : 'idle'}</span>
    <Suspense fallback={<i>loading</i>}>{tab === 'home' ? <p>home</p> : <Posts />}</Suspense>
  </>;
}
`,
      { actions: [{ click: 'button' }, { click: 'button ~ button' }, { click: 'button ~ button ~ button' }], texts: ['goreplyrowsidlehome', 'goreplyrowspendinghome', 'goreplyrowspendinghome', 'goreplyrowsidleposts loaded'] },
    ),
    explain(
      'While an Action runs, other transitions wait for it',
      'While an async transition (an Action) is still running, React gathers the transitions started meanwhile into one batch: they share one pending state, and their results are committed together once all of them have finished. Below, x is answered first, yet its `isPending` and its new value wait for y. react.dev lists this batching as a current limitation that may be removed. Measured on 19.3.1: two plain (synchronous) transitions that suspend on different data are revealed separately, so here it is the running Action that holds the others back. Treat both as this version\'s behaviour, not a guarantee: a quick update started next to a slow Action can wait for it.',
      J`
import { startTransition, useState, useTransition } from 'react';

const gate = () => { let open; return [new Promise((r) => (open = r)), () => open()]; };
const [xDone, finishX] = gate(), [yDone, finishY] = gate();

export default function App() {
  const [x, setX] = useState('-'), [y, setY] = useState('-');
  const [px, runX] = useTransition(), [py, runY] = useTransition();
  return <>
    <button onClick={() => runX(async () => { await xDone; startTransition(() => setX('x done')); })}>x</button>
    <button onClick={() => runY(async () => { await yDone; startTransition(() => setY('y done')); })}>y</button>
    <button onClick={finishX}>finish x</button><button onClick={finishY}>finish y</button>
    <p>{'X ' + (px ? 'pending' : x) + ' / Y ' + (py ? 'pending' : y)}</p>
  </>;
}
`,
      { actions: [{ click: 'button' }, { click: 'button ~ button' }, { click: 'button ~ button ~ button' }, { click: 'button ~ button ~ button ~ button' }], texts: ['xyfinish xfinish yX - / Y -', 'xyfinish xfinish yX pending / Y -', 'xyfinish xfinish yX pending / Y pending', 'xyfinish xfinish yX pending / Y pending', 'xyfinish xfinish yX x done / Y y done'] },
    ),
    watch('Render the snippet and type: when rendering is cheap the deferred value catches up at once. The value only lags when the rest of the screen is slow, which is when `deferred` helps; the first paragraph tells you when the two differ.'),
    gotcha(
      'Putting a controlled input\'s state update inside a transition breaks typing: the input must show each key at once, but a transition is allowed to wait and be interrupted, so the field can lag or drop characters. Wrap only the work that follows from the input (the expensive state), or defer the value you pass to the slow child, and leave `setText` itself urgent.',
      J`
import { useState, useTransition } from 'react';

export default function App() {
  const [text, setText] = useState('');
  const [, startTransition] = useTransition();
  return <>
    <input value={text} onChange={(e) => startTransition(() => setText(e.target.value))} />
    <p>[{text}]</p>
  </>;
}
`,
      { actions: [{ input: 'input', value: 'a' }], texts: ['[]', '[a]'] },
    ),
    recap(
      '`startTransition` marks an update as non-urgent: React prepares it in the background and can interrupt it; `isPending` says it is waiting.',
      'In a transition, React keeps the old content instead of showing a Suspense fallback.',
      '`useDeferredValue(value)` lags behind during urgent updates: defer what you receive, transition what you set.',
      'Never wrap a controlled input\'s own state update in a transition.',
    ),
  ],

  'react-error-boundaries': [
    guess('A component throws while rendering. What does the page show?', J`
import { Component } from 'react';

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <p>Something went wrong</p> : this.props.children; }
}
function Broken() { throw new Error('boom'); }
export default function App() {
  return <><h1>App</h1><Boundary><Broken /></Boundary></>;
}
`, ['A blank page: the whole app unmounts', '`App` and `Something went wrong`', 'Only `App`'], 1, 'An error boundary catches errors thrown while rendering its children and shows a fallback in their place. The rest of the app stays on screen. Without a boundary the whole tree would unmount.', { texts: ['AppSomething went wrong'], warns: 'Caught by an error boundary', allowWarnings: true }),
    explain(
      'A class that catches',
      'Today an error boundary is a class component with `static getDerivedStateFromError(error)`, which returns the state that makes it render the fallback, and optionally `componentDidCatch(error, info)` for logging. React calls them when a child throws during rendering, in a lifecycle method or in a constructor. (There is no hook for this; libraries such as `react-error-boundary` wrap the class.) Place boundaries around parts that can fail independently, so one failure does not take down the page.',
      J`
import { Component } from 'react';

class Boundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.log('logged:', error.message); }
  render() { return this.state.error ? <p>Failed: {this.state.error.message}</p> : this.props.children; }
}
function Broken() { throw new Error('boom'); }
export default function App() { return <Boundary><Broken /></Boundary>; }
`,
      { text: 'Failed: boom', output: 'logged: boom', warns: 'Caught by an error boundary', allowWarnings: true },
    ),
    explain(
      'What a boundary does not catch',
      'A boundary catches errors from rendering of components below it. It does not catch errors thrown in event handlers (the handler is not part of rendering: the error is uncaught), in asynchronous code such as timers and promises, during server rendering, or in the boundary component itself (that error goes to the next boundary above). For handler and async errors use `try`/`catch` and set error state yourself, then render it.',
      J`
import { Component } from 'react';

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <p>caught</p> : this.props.children; }
}
function Button() {
  return <button onClick={() => { throw new Error('in handler'); }}>click</button>;
}
export default function App() { return <Boundary><Button /></Boundary>; }
`,
      { actions: clicks(1), error: 'in handler', texts: ['click', 'click'] },
    ),
    explain(
      'Reset a boundary, and root error hooks',
      'Once it shows the fallback a boundary stays failed. To try again, reset its state (a "retry" button that calls `setState({ failed: false })`), or give the boundary a `key` that changes, which makes a fresh boundary with fresh children (lesson 12). `createRoot` also takes `onCaughtError` and `onUncaughtError` options: React calls them for errors that a boundary caught and for errors nothing caught, which is where an app sends errors to a logging service.',
      J`
import { Component } from 'react';
import { createRoot } from 'react-dom/client';

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <p>failed</p> : this.props.children; }
}
function Broken() { throw new Error('boom'); }
createRoot(document.getElementById('root'), {
  onCaughtError: (error) => console.log('caught:', error.message),
  onUncaughtError: (error) => console.log('uncaught:', error.message),
}).render(<Boundary><Broken /></Boundary>);
`,
      { output: 'caught: boom', text: 'failed' },
    ),
    watch('Render the snippet and click "break": `Risky` throws while rendering, the boundary shows its fallback in its place, and the button outside the boundary keeps working. Remove the boundary in the Experiment console and see the error become uncaught and the page blank.'),
    gotcha(
      'The mistake: expecting a boundary to catch an error thrown in `onClick`. The click handler runs outside rendering, so React treats the error as uncaught, the boundary shows nothing, and the console shows it. Catch it in the handler (`try`/`catch`) and keep the failure in state: `const [error, setError] = useState(null)`, then render the message.',
      J`
import { Component, useState } from 'react';

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <p>caught</p> : this.props.children; }
}
function Save() {
  const [error, setError] = useState(null);
  function handleClick() {
    try { throw new Error('save failed'); } catch (e) { setError(e.message); }
  }
  return <><button onClick={handleClick}>save</button>{error && <p>{error}</p>}</>;
}
export default function App() { return <Boundary><Save /></Boundary>; }
`,
      { actions: clicks(1), texts: ['save', 'savesave failed'] },
    ),
    recap(
      'An error boundary is a class with `getDerivedStateFromError` (and optionally `componentDidCatch`); it shows a fallback for errors thrown while rendering below it.',
      'It does not catch errors in event handlers, async code, server rendering or itself: use `try`/`catch` and state there.',
      'Reset a boundary with state or a changing `key`.',
      '`createRoot(..., { onCaughtError, onUncaughtError })` is where an app reports errors.',
    ),
  ],

  'react-concurrent-internals': [
    guess('A plain module store is changed after the page appears. What does the page show?', J`
import { useState } from 'react';
const store = { count: 0 };

function Counter() { return <p>count {store.count}</p>; }
export default function App() {
  const [n, setN] = useState(0);
  return <>
    <button onClick={() => { store.count += 1; }}>store +1</button>
    <button onClick={() => setN(n + 1)}>render {n}</button>
    <Counter />
  </>;
}
`, ['The new count immediately', 'The old count until something else renders', 'An error'], 1, 'Nothing told React that the store changed, so it did not render again. The component reads a value that lives outside React during rendering, and React cannot see changes to it. `useSyncExternalStore` is the API for exactly this.', { actions: [{ click: 'button' }, { click: 'button ~ button' }], texts: ['store +1render 0count 0', 'store +1render 0count 0', 'store +1render 1count 1'] }),
    explain(
      'Rendering can be paused, restarted and thrown away',
      'Since React 18, rendering is not one uninterruptible pass. React assigns each update a priority (a "lane"): a click or keystroke is urgent; a transition or a deferred value is not. It may start rendering a low-priority update, stop when something urgent arrives, do the urgent update first, then start the low-priority one again, and it may throw away a half-finished render. That is why rendering must be pure (lesson 8): a render can run more than once and be discarded before it is committed. Only a commit changes the page, and a commit is never interrupted.',
    ),
    explain(
      'Batching everywhere, and flushSync',
      'Updates are batched: all the `set` calls in one event, timer, promise or `await` continuation are applied together in one render (lesson 9). Rarely you need the page updated right now, for example to read the DOM straight after a change. `flushSync(() => setN(n + 1))` forces React to render and commit that update synchronously before it returns. Use it sparingly, since it gives up batching and priority. In the example the first log reads the old page, and the second, after `flushSync`, the new one.',
      J`
import { useState } from 'react';
import { flushSync } from 'react-dom';

export default function App() {
  const [n, setN] = useState(0);
  function handleClick() {
    setN(n + 1);
    console.log('after setN:', document.querySelector('p').textContent);
    flushSync(() => setN(n + 2));
    console.log('after flushSync:', document.querySelector('p').textContent);
  }
  return <><button onClick={handleClick}>go</button><p>{n}</p></>;
}
`,
      { actions: clicks(1), output: 'after setN: 0\nafter flushSync: 2' },
    ),
    explain(
      'Tearing and useSyncExternalStore',
      'If a component reads an external value during rendering and the render is split across time, two components could read different values of the same store in one render: a tear. `useSyncExternalStore(subscribe, getSnapshot)` solves it. React calls `subscribe` to be told about changes (again only if you pass a different function, so define it outside the component), calls `getSnapshot` to read the value, and makes sure every component sees a consistent one; a change to the store re-renders the components that read it. The snapshot must be cached: return the same value until the store really changes.',
      J`
import { useSyncExternalStore } from 'react';
const store = { count: 0, listeners: new Set() };
const subscribe = (fn) => { store.listeners.add(fn); return () => store.listeners.delete(fn); };
const inc = () => { store.count += 1; store.listeners.forEach((fn) => fn()); };

export default function App() {
  const count = useSyncExternalStore(subscribe, () => store.count);
  return <button onClick={inc}>count {count}</button>;
}
`,
      { actions: clicks(2), texts: ['count 0', 'count 1', 'count 2'] },
    ),
    explain(
      'Activity: hidden but alive',
      'Hiding a component with a condition (`{show && <Panel />}`) unmounts it and loses its state. `<Activity mode="hidden">` hides its children (they get `display: none`) but keeps their state and DOM, and React stops running their effects while hidden, restoring them when the mode becomes `"visible"`. It is for a tab or panel the user is likely to come back to, so the draft they typed is still there. Hidden content renders at a lower priority, so it does not slow the visible page.',
      J`
import { Activity, useState } from 'react';

function Draft() {
  const [text, setText] = useState('');
  return <input value={text} onChange={(e) => setText(e.target.value)} />;
}
export default function App() {
  const [shown, setShown] = useState(true);
  return <><button onClick={() => setShown(!shown)}>toggle</button><Activity mode={shown ? 'visible' : 'hidden'}><Draft /></Activity></>;
}
`,
      { actions: clicks(1), html: '<div id="root"><button>toggle</button><input value="" style="display: none;"></div>' },
    ),
    explain(
      'Priority order: the urgent update first, the transition rebased',
      'Each update gets a lane. Here a handler queues a transition first and an urgent `setCount` second. React still renders and commits the urgent one first, skipping the transition, so the page shows the new count with the old tab. Then it renders the transition: it replays the queued updates in the order they were made (the transition is rebased), so this render includes the count too and commits `1 posts`. The page never shows the new tab with the old count. The effect logs every commit.',
      J`
import { startTransition, useEffect, useState } from 'react';

export default function App() {
  const [count, setCount] = useState(0);
  const [tab, setTab] = useState('home');
  useEffect(() => { console.log('committed', count, tab); });
  function handleClick() {
    startTransition(() => setTab('posts'));
    setCount(count + 1);
  }
  return <button onClick={handleClick}>{count} {tab}</button>;
}
`,
      { actions: clicks(1), output: 'committed 0 home\ncommitted 1 home\ncommitted 1 posts' },
    ),
    explain(
      'Time slicing: a transition render gives way',
      'A transition (or deferred) render is cut into slices. Between components React checks the clock; once its slice is used up it hands control back to the browser so events, timers and painting can run, then continues (one slow component is never split). In 19.3.1 a slice is 5 ms (`frameInterval` in the `scheduler` package): an implementation detail, not a documented number, that can change. An urgent update is rendered in one go. Each `Slow` row below busy-waits 8 ms. A timer set at the click runs in the middle of the transition render, before its last row, but only after the urgent render has finished.',
      J`
import { startTransition, useState } from 'react';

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
}
`,
      { actions: [{ click: 'button' }, { click: 'button ~ button' }], output: 'timer ran before the last row: false\ntimer ran before the last row: true' },
    ),
    watch('Render the snippet and press +: both counters read the store through `useSyncExternalStore`, so a change re-renders both and they always agree. In the Experiment console, make one of them read `store.count` directly instead: it stays at 0 while the other counts.'),
    gotcha(
      'Reading an external store during render without `useSyncExternalStore` misses updates: the screen shows an old value until something unrelated renders, and with concurrent rendering two components may even show different values. The bug is quiet, since the first render is right. Subscribe through `useSyncExternalStore` (or a library that does), and return a cached snapshot, or React loops. For server rendering, pass `getServerSnapshot` as a third argument.',
      J`
import { useState } from 'react';
const store = { value: 'a' };

function Show() { return <p>{store.value}</p>; }
export default function App() {
  const [, force] = useState(0);
  return <><button onClick={() => { store.value = 'b'; }}>change</button><Show /></>;
}
`,
      { actions: clicks(1), texts: ['changea', 'changea'] },
    ),
    recap(
      'React renders by priority and may pause, restart or discard a render; only a commit changes the page, and it is never interrupted.',
      'Updates are batched everywhere; `flushSync` forces a synchronous commit and is rarely needed.',
      'An external store read during render must go through `useSyncExternalStore(subscribe, getSnapshot)` to avoid missed updates and tearing.',
      '`<Activity mode="hidden">` hides a subtree but keeps its state and DOM; effects pause while hidden.',
    ),
  ],
};
