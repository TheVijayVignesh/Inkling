// React Chapter 2 · Effects and refs (lessons 16-22; lesson 15, react-effects, is the worked example in ch2.mjs). Assumes JavaScript
// Chapters 0-4 (closures, promises, timers) and React Chapters 0-1. Every sample is rendered by build-stage1.mjs on React 19.3's
// development build in jsdom. Timers longer than the run's 400 ms quiet window use a `wait` action. Facts checked against react.dev:
// Synchronizing with Effects, Lifecycle of Reactive Effects, Separating Events from Effects, You Might Not Need an Effect,
// Referencing Values with Refs, Manipulating the DOM with Refs, useRef, useEffectEvent, useLayoutEffect.
import { J, clicks, guess, explain, watch, gotcha, recap, learn, api } from '../lib.mjs';

export const sources = {
  'react-effect-cleanup': [learn('synchronizing-with-effects', 'Synchronizing with Effects'), learn('synchronizing-with-effects#how-to-handle-the-effect-firing-twice-in-development', 'The Effect firing twice in development'), api('react/useEffect', 'useEffect')],
  'react-effect-deps': [learn('lifecycle-of-reactive-effects', 'Lifecycle of Reactive Effects'), learn('removing-effect-dependencies', 'Removing Effect Dependencies'), api('react/useEffect', 'useEffect (dependencies)')],
  'react-stale-closures': [learn('separating-events-from-effects', 'Separating Events from Effects'), api('react/useEffectEvent', 'useEffectEvent'), learn('state-as-a-snapshot', 'State as a Snapshot'), { title: 'MDN: Closures', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Closures' }],
  'react-no-effect': [learn('you-might-not-need-an-effect', 'You Might Not Need an Effect'), learn('preserving-and-resetting-state', 'Preserving and Resetting State')],
  'react-fetching': [learn('you-might-not-need-an-effect#fetching-data', 'Fetching data in Effects'), learn('synchronizing-with-effects#fetching-data', 'Synchronizing with Effects: fetching data'), { title: 'MDN: AbortController', url: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortController' }],
  'react-refs': [learn('referencing-values-with-refs', 'Referencing Values with Refs'), learn('manipulating-the-dom-with-refs', 'Manipulating the DOM with Refs'), api('react/useRef', 'useRef'), api('react/useImperativeHandle', 'useImperativeHandle')],
  'react-layout-effects': [api('react/useLayoutEffect', 'useLayoutEffect'), api('react/useInsertionEffect', 'useInsertionEffect'), api('react/useEffect', 'useEffect')],
};

export default {
  'react-effect-cleanup': [
    guess('Click hide, then click ping. What does the console show?', J`
import { useState, useEffect } from 'react';

function Tracker() {
  useEffect(() => {
    window.addEventListener('ping', () => console.log('pinged'));
  }, []);
  return <p>tracking</p>;
}
export default function App() {
  const [on, setOn] = useState(true);
  return <><button onClick={() => setOn(false)}>hide</button><button onClick={() => window.dispatchEvent(new Event('ping'))}>ping</button>{on && <Tracker />}</>;
}
`, ['pinged', 'Nothing: the component is gone', 'An error'], 0, 'The listener is on `window`, not on the component, so it outlives it. Removing the component from the screen does not remove what the effect started. This leftover is a leak, and it is what a cleanup function is for.', { actions: clicks(1).concat([{ click: 'button ~ button' }]), output: 'pinged' }),
    explain(
      'Undo in the cleanup',
      'An effect starts something outside React: a listener, a timer, a connection. If the component then leaves the screen, or the effect runs again with new values, the old one must be stopped, or it keeps working for a component that is gone. The effect returns a cleanup function that does the reverse. To remove a listener you must pass the same function you added: keep it in a variable. Here, after the component is hidden, ping prints nothing. When a whole tree is removed, cleanups run parent first, then children.',
      J`
import { useState, useEffect } from 'react';

function Tracker() {
  useEffect(() => {
    const onPing = () => console.log('pinged');
    window.addEventListener('ping', onPing);
    return () => window.removeEventListener('ping', onPing);
  }, []);
  return <p>tracking</p>;
}
export default function App() {
  const [on, setOn] = useState(true);
  return <><button onClick={() => setOn(false)}>hide</button><button onClick={() => window.dispatchEvent(new Event('ping'))}>ping</button>{on && <Tracker />}</>;
}
`,
      { actions: [{ click: 'button ~ button' }, { click: 'button' }, { click: 'button ~ button' }], output: 'pinged' },
    ),
    explain(
      'Timers and subscriptions too',
      'The same rule covers everything an effect starts. `setTimeout` is stopped with `clearTimeout`, `setInterval` with `clearInterval`, a store subscription with its unsubscribe function, a connection with its close method. This toast dismisses itself after one second. If you click "close now" first and the effect has no cleanup, the timer still fires later for a toast that is gone, and its callback runs against old values. With the cleanup, closing the toast cancels the timer.',
      J`
import { useState, useEffect } from 'react';

function Toast() {
  useEffect(() => {
    const id = setTimeout(() => console.log('auto-dismissed'), 1000);
    return () => clearTimeout(id);
  }, []);
  return <p>Saved!</p>;
}
export default function App() {
  const [show, setShow] = useState(true);
  return <><button onClick={() => setShow(false)}>close now</button>{show && <Toast />}</>;
}
`,
      { actions: [{ click: 'button' }, { wait: 1200 }], output: '' },
    ),
    explain(
      'Strict Mode shows you the missing cleanup',
      'In development, Strict Mode runs each effect, its cleanup, and the effect again when a component first appears (lesson 14). With a missing cleanup that is not a mystery: the listener is added twice, and one ping prints twice. The doubled run does not happen in production; it is a check that your effect and cleanup undo each other. If the second run breaks something, the cleanup is incomplete. The example is a `main.jsx`-style root, which is where Strict Mode is usually switched on.',
      J`
import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';

function Tracker() {
  useEffect(() => {
    window.addEventListener('ping', () => console.log('pinged'));
  }, []);
  return <button onClick={() => window.dispatchEvent(new Event('ping'))}>ping</button>;
}
createRoot(document.getElementById('root')).render(<StrictMode><Tracker /></StrictMode>);
`,
      { actions: clicks(1), output: 'pinged\npinged' },
    ),
    watch('Render the snippet. Click "ping", then change the tag and ping again: after each change the old listener is removed before the new one is added, so only one tag answers. "hide" removes the last one.'),
    gotcha(
      'The most common slip: `removeEventListener(\'ping\', () => ...)` with a new arrow function. It is a different function from the one that was added, so nothing is removed and the listener stays, silently. Add and remove with the same variable. The matching mistake for timers is to forget to store the id that `clearTimeout` and `clearInterval` need.',
      J`
import { useState, useEffect } from 'react';

function Tracker() {
  useEffect(() => {
    const onPing = () => console.log('pinged');
    window.addEventListener('ping', onPing);
    return () => window.removeEventListener('ping', () => onPing());
  }, []);
  return <p>tracking</p>;
}
export default function App() {
  const [on, setOn] = useState(true);
  return <><button onClick={() => setOn(false)}>hide</button><button onClick={() => window.dispatchEvent(new Event('ping'))}>ping</button>{on && <Tracker />}</>;
}
`,
      { actions: [{ click: 'button' }, { click: 'button ~ button' }], output: 'pinged' },
    ),
    recap(
      'Whatever an effect starts outside React (listener, timer, subscription, connection) its cleanup must stop.',
      'React runs the cleanup before the effect runs again and when the component leaves the screen.',
      'Remove a listener with the same function you added; keep timer ids for `clearTimeout`/`clearInterval`.',
      'Strict Mode\'s extra mount, cleanup, mount exposes a missing or incomplete cleanup.',
    ),
  ],

  'react-effect-deps': [
    guess('One click on the button. How many `search` lines have printed in total?', J`
import { useState, useEffect } from 'react';

function Search({ query }) {
  const options = { query, limit: 10 };
  useEffect(() => { console.log('search', options.query); }, [options]);
  return <p>{query}</p>;
}
export default function App() {
  const [n, setN] = useState(0);
  return <><button onClick={() => setN(n + 1)}>{n}</button><Search query="tea" /></>;
}
`, ['One: the query did not change', 'Two: the effect ran again', 'Zero'], 1, '`options` is a new object on every render, and React compares dependencies with `Object.is`, so a new object always counts as changed. The effect ran again although nothing in it changed.', { actions: clicks(1), output: 'search tea\nsearch tea' }),
    explain(
      'Dependencies are the reactive values',
      'The dependency list is not a setting you tune; it is a description of what the effect reads. A reactive value is any prop, state or variable declared in the component body, including values computed from them. List every one the effect uses. Things that never change need no entry: imports, module-level constants, and the setter functions from `useState`. Below, `query` is listed and `API` is not. When `query` changes, React runs the old cleanup and then the effect with the new value.',
      J`
import { useState, useEffect } from 'react';
const API = '/api/search';

function Search({ query }) {
  useEffect(() => {
    console.log('GET', API + '?q=' + query);
  }, [query]);
  return <p>{query}</p>;
}
export default function App() {
  const [q, setQ] = useState('tea');
  return <><button onClick={() => setQ('milk')}>milk</button><Search query={q} /></>;
}
`,
      { actions: clicks(1), output: 'GET /api/search?q=tea\nGET /api/search?q=milk' },
    ),
    explain(
      'Objects and functions are new every render',
      'Two objects with the same contents are still different objects, and a function declared in the body is a new function each render. Put either in the dependency list and the effect runs after every render, which is what the guess showed. The fix is not to leave it out. Prefer values that stay equal: depend on the primitive (`query`), or create the object or function inside the effect, where it is not a dependency at all. Then the effect runs only when `query` really changes.',
      J`
import { useState, useEffect } from 'react';

function Search({ query }) {
  useEffect(() => {
    const options = { query, limit: 10 };
    console.log('search', options.query);
  }, [query]);
  return <p>{query}</p>;
}
export default function App() {
  const [n, setN] = useState(0);
  return <><button onClick={() => setN(n + 1)}>{n}</button><Search query="tea" /></>;
}
`,
      { actions: clicks(1), output: 'search tea' },
    ),
    explain(
      'Do not lie to the linter',
      'The rule `react-hooks/exhaustive-deps` checks the list against what the effect reads. A warning is not a style opinion: a missing value means the effect keeps old values (lesson 18), an extra changing value means it runs too often. Silencing the rule with a comment, or writing `[]` to make a warning go away, hides a bug instead of removing it. Change the code so that the right list is also the list you want: move values inside, pass primitives, or split one effect into two. An effect that sets state each time it runs, with a dependency that changes every render, loops until React logs "Maximum update depth exceeded".',
    ),
    watch('Render the snippet and click both buttons: the counter renders `Search` again, but a `GET` line is printed only when "milk" changes the query. Then move `options` out of the effect into the body of `Search`, list `options` instead of `query`, and watch the effect run on every click of the counter.'),
    gotcha(
      'Writing `[]` with a lint comment "to run once" is the usual lie. This effect reads `level`, so the first value stays in the effect for good: after the click the screen says 1 and the effect reports the old one. If you really want an effect to run once, it must read nothing that changes.',
      J`
import { useState, useEffect } from 'react';

function Logger({ level }) {
  useEffect(() => {
    console.log('level is', level);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <p>level {level}</p>;
}
export default function App() {
  const [level, setLevel] = useState(0);
  return <><button onClick={() => setLevel(1)}>up</button><Logger level={level} /></>;
}
`,
      { actions: clicks(1), output: 'level is 0', texts: ['uplevel 0', 'uplevel 1'] },
    ),
    recap(
      'The dependency list describes what the effect reads: every prop, state and body variable it uses.',
      'Imports, module constants and state setters are not dependencies.',
      'Objects and functions made in the body are new on every render: depend on primitives, or build them inside the effect.',
      'Never silence the linter; change the code so the correct list is the list you want.',
    ),
  ],

  'react-stale-closures': [
    guess('Click the button once. One second after the page loaded the timer fires. What does it log?', J`
import { useState, useEffect } from 'react';

export default function App() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => console.log('count is', count), 1000);
    return () => clearTimeout(id);
  }, []);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
`, ['count is 1', 'count is 0', 'Nothing: the click cancels the timer'], 1, 'The timer callback was created in the first render, where `count` is 0, and it keeps that value for good: it is a closure over one render\'s snapshot. The click made a new render with `count` 1, but the old callback never sees it.', { actions: [{ click: 'button' }, { wait: 1200 }], output: 'count is 0' }),
    explain(
      'A callback remembers its own render',
      'Each render creates new functions, and each function remembers the values of that render (JavaScript: closures). Usually that is invisible, because React replaces the old functions with the new ones. It shows when something outside React keeps an old function alive: a timer, a listener, a promise. The effect below has an empty list, so it ran once and its timer function keeps `count` from that run. A click renders `count` 1, but the timer still reports 0, a "stale" value.',
      J`
import { useState, useEffect } from 'react';

export default function App() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => console.log('timer sees', count), 1000);
    return () => clearTimeout(id);
  }, []);
  console.log('render', count);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
`,
      { actions: [{ click: 'button' }, { wait: 1200 }], output: 'render 0\nrender 1\ntimer sees 0' },
    ),
    explain(
      'Fix one: let the effect run again',
      'List `count` in the dependencies. When it changes, React runs the cleanup (which clears the old timer) and starts a new effect with a new callback that sees the new value. This is the correct fix for anything that reads state: the effect and its closure stay in step with the render. The timer restarts on every change, which is what you want for a timer that reports the current value.',
      J`
import { useState, useEffect } from 'react';

export default function App() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => console.log('timer sees', count), 1000);
    return () => clearTimeout(id);
  }, [count]);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
`,
      { actions: [{ click: 'button' }, { wait: 1200 }], output: 'timer sees 1' },
    ),
    explain(
      'Fix two: an updater; fix three: an Effect Event',
      'When the callback only changes state from its old value, use an updater (lesson 9): `setN(n => n + 1)` needs no outside `n`, so nothing can go stale. When an effect must read a value without re-running because of it, use `useEffectEvent` (React 19.2): the function it returns always sees the latest props and state, and it is not a dependency. In the example, changing the theme does not reconnect, but the connect message reads the current theme. Call an Effect Event only from inside effects.',
      J`
import { useState, useEffect, useEffectEvent } from 'react';

export default function App() {
  const [room, setRoom] = useState('general');
  const [theme, setTheme] = useState('light');
  const onConnected = useEffectEvent(() => console.log(room, 'uses', theme));
  useEffect(() => {
    console.log('connecting', room);
    onConnected();
  }, [room]);
  return <><button onClick={() => setTheme('dark')}>dark</button><button onClick={() => setRoom('music')}>music</button></>;
}
`,
      { actions: [{ click: 'button' }, { click: 'button ~ button' }], output: 'connecting general\ngeneral uses light\nconnecting music\nmusic uses dark' },
    ),
    explain(
      'Before useEffectEvent: keep the latest callback in a ref',
      'Code written before `useEffectEvent`, and much code still in use, solves the same problem with a ref. Store the newest callback in `latest.current` in an effect that runs after every render, and let the long-lived timer call `latest.current()`. The interval effect then depends only on `delay`: it is not restarted when the callback changes, yet it always calls the newest one. This is the usual shape of a custom `useInterval(callback, delay)`. Without the ref the interval keeps the callback of the render that started it, and a counter driven by it sticks at its first result. Write the ref in an effect, not during the render, so a discarded render cannot leave a callback behind.',
      J`
import { useState, useEffect, useRef } from 'react';
function useInterval(callback, delay) {
  const latest = useRef(callback);
  useEffect(() => { latest.current = callback; });
  useEffect(() => {
    if (delay === null) return undefined;
    const id = setInterval(() => latest.current(), delay);
    return () => clearInterval(id);
  }, [delay]);
}
export default function App() {
  const [count, setCount] = useState(0);
  const [delay, setDelay] = useState(1000);
  useInterval(() => { console.log('tick sees', count); setDelay(null); }, delay);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
`,
      { actions: [{ click: 'button' }, { wait: 1200 }], output: 'tick sees 1' },
    ),
    watch('Render the snippet, click the button, and wait a second: the console shows both the new render and what the timer saw. Add `count` to the list in the Experiment console and render again to see the difference.'),
    gotcha(
      'A listener added once with `[]` reads the state of the first render, forever. Click twice and press Enter: the page says 20 but the log says 0. This is the bug behind "my keyboard shortcut uses an old value". Re-subscribe with `[score]`, or read the latest value through an Effect Event.',
      J`
import { useState, useEffect } from 'react';

export default function Score() {
  const [score, setScore] = useState(0);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Enter') console.log('score', score); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return <button onClick={() => setScore(score + 10)}>{score}</button>;
}
`,
      { actions: [{ click: 'button' }, { click: 'button' }, { key: 'button', value: 'Enter' }], output: 'score 0', texts: ['0', '10', '20', '20'] },
    ),
    recap(
      'A function remembers the values of the render that created it; an old function kept by a timer or listener keeps old values.',
      'Fix by listing the value (the effect re-runs with a fresh callback), by an updater for state-only changes, or by an Effect Event.',
      'An Effect Event always reads the latest props and state, is not a dependency, and is called only from effects. Before it, the idiom was a ref: write the newest callback to `latest.current` in an effect and call it from the long-lived timer.',
      'Never fix a stale value by deleting a dependency.',
    ),
  ],

  'react-no-effect': [
    guess('Click the button once. Which lines does the console add?', J`
import { useState, useEffect } from 'react';

function Child({ price }) {
  const [total, setTotal] = useState(price * 2);
  useEffect(() => { setTotal(price * 2); }, [price]);
  console.log('render', price, total);
  return <p>{total}</p>;
}
export default function App() {
  const [price, setPrice] = useState(1);
  return <><button onClick={() => setPrice(price + 1)}>+1</button><Child price={price} /></>;
}
`, ['`render 2 4`', '`render 2 2`, then `render 2 4`', '`render 2 2`'], 1, 'The first render after the click still has the old `total` (2), because the effect has not run yet. The effect then sets the new total and causes a second render. The screen briefly shows a wrong value, and the work was done twice.', { actions: clicks(1), output: 'render 1 2\nrender 2 2\nrender 2 4' }),
    explain(
      'Compute it while rendering',
      'The effect in the guess only copies a value that can be worked out from props: `price * 2`. Do that in the body: `const total = price * 2`. Then there is one render, the value is right in it, and there is no second state to keep in step. As a rule, if you are about to write an effect that calls a setter to mirror other state or props, compute during rendering instead. Effects are for synchronizing with things outside React: the page, the network, timers, listeners.',
      J`
import { useState } from 'react';

function Child({ price }) {
  const total = price * 2;
  console.log('render', price, total);
  return <p>{total}</p>;
}
export default function App() {
  const [price, setPrice] = useState(1);
  return <><button onClick={() => setPrice(price + 1)}>+1</button><Child price={price} /></>;
}
`,
      { actions: clicks(1), output: 'render 1 2\nrender 2 4' },
    ),
    explain(
      'Do event work in the handler',
      'If something should happen because the user did something, do it in the event handler. A handler knows exactly what happened. An effect that watches state and then acts ("when `sent` becomes true, post it") cannot tell a click from a first render or a value restored from elsewhere, and it runs again whenever its dependencies change. Notifying a parent works the same way: call `onChange(next)` in the handler instead of letting an effect report the change after the render.',
      J`
import { useState } from 'react';

function Toggle({ onChange }) {
  const [on, setOn] = useState(false);
  function handleClick() {
    const next = !on;
    setOn(next);
    onChange(next);
  }
  return <button onClick={handleClick}>{String(on)}</button>;
}
export default function App() {
  return <Toggle onChange={(v) => console.log('parent got', v)} />;
}
`,
      { actions: clicks(2), output: 'parent got true\nparent got false' },
    ),
    explain(
      'Reset state with a key, not an effect',
      'To start a component fresh when an id changes, do not write an effect that clears its state: it renders once with the old state first, as the console below would show for the effect version. Give the component a `key` (lesson 12): React then makes a new instance with the initial state. In the example the draft is cleared when the key changes, in a single render per change, with no stale frame.',
      J`
import { useState } from 'react';

function Editor({ userId }) {
  const [draft, setDraft] = useState('');
  console.log('render', userId, JSON.stringify(draft));
  return <input value={draft} onChange={(e) => setDraft(e.target.value)} />;
}
export default function App() {
  const [id, setId] = useState('Ada');
  return <><button onClick={() => setId('Bo')}>Bo</button><Editor key={id} userId={id} /></>;
}
`,
      { actions: [{ input: 'input', value: 'hi' }, { click: 'button' }], output: 'render Ada ""\nrender Ada "hi"\nrender Bo ""' },
    ),
    explain(
      'Adjust state while rendering, when a key will not do',
      'Sometimes state must follow a prop only in part, so a `key` (which resets all the state below it) is too much. Then keep the previous prop in state and compare in the body: `if (items !== prev) { setPrev(items); setPicked(items[0]); }`. A component may set its own state while rendering: React discards that render\'s output and renders it again at once, before its children and before anything reaches the screen, so there is no stale frame as with an effect. The condition is required (without it the update repeats forever), and only the component\'s own state may be set this way. react.dev calls the pattern rare: try a `key` or a value computed during render first.',
      J`
import { useState } from 'react';

function List({ items }) {
  const [prev, setPrev] = useState(items);
  const [picked, setPicked] = useState(items[0]);
  if (items !== prev) {
    setPrev(items);
    setPicked(items[0]);
  }
  console.log('render', items.join(), picked);
  return <p>{picked}</p>;
}
export default function App() {
  const [items, setItems] = useState(['a', 'b']);
  return <><button onClick={() => setItems(['x', 'y'])}>swap</button><List items={items} /></>;
}
`,
      { actions: clicks(1), texts: ['swapa', 'swapx'], output: 'render a,b a\nrender x,y a\nrender x,y x' },
    ),
    watch('Render the snippet and click the button: one render per click, and the value is right in that render. In the Experiment console turn `total` back into state plus an effect and compare the console lines.'),
    gotcha(
      'A chain of effects, each setting state that triggers the next, makes a cascade of renders that is hard to follow, and each step can show an inconsistent frame. When two values must change together, change them together in the handler, or derive the second from the first. Keep an effect for the outside world, and ask of each effect: what external system does this synchronise with?',
      J`
import { useState, useEffect } from 'react';

export default function App() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  useEffect(() => { setB(a + 1); }, [a]);
  console.log('render', a, b);
  return <button onClick={() => setA(a + 1)}>{a} {b}</button>;
}
`,
      { actions: clicks(1), output: 'render 0 0\nrender 0 1\nrender 1 1\nrender 1 2' },
    ),
    recap(
      'If a value can be computed from props or state, compute it in the body: no effect, no second state.',
      'Work caused by an event belongs in the event handler, including telling a parent.',
      'Reset state with a `key`; an effect would render the old state first.',
      'Effects are for synchronising with outside systems; chains of effects that set state are a smell.',
    ),
  ],

  'react-fetching': [
    guess('The effect loads data from a fake server (a promise that resolves after 50 ms). What does the console show, in order?', J`
import { useState, useEffect } from 'react';
const load = () => new Promise((r) => setTimeout(() => r('Ada'), 50));

export default function App() {
  const [user, setUser] = useState(null);
  useEffect(() => { load().then(setUser); }, []);
  console.log('render', user);
  return <p>{user ?? 'loading'}</p>;
}
`, ['`render null`, then `render Ada`', '`render Ada` only', '`render null` only'], 0, 'The first render has no data yet, so it shows the loading state. When the promise resolves, `setUser` triggers a second render with the data. Every fetch in an effect starts from "nothing yet".', { output: 'render null\nrender Ada' }),
    explain(
      'Loading, data and error',
      'A request has three outcomes the screen must handle: still waiting, success, failure. Keep them in state (a `status` and the data or error, rather than separate booleans that can contradict) and render each case. The effect starts the request when the component first appears or when the thing it loads (a `query`, an `id`) changes, which is why that value is in the dependency list. The fake server below fails for the query "bad".',
      J`
import { useState, useEffect } from 'react';
const search = (q) => new Promise((ok, fail) => setTimeout(() => (q === 'bad' ? fail(new Error('nope')) : ok('results for ' + q)), 30));

function Results({ q }) {
  const [state, setState] = useState({ status: 'loading' });
  useEffect(() => {
    search(q).then((data) => setState({ status: 'ok', data }), (e) => setState({ status: 'error', message: e.message }));
  }, [q]);
  return <p>{state.status === 'loading' ? 'Loading...' : state.status === 'error' ? 'Failed: ' + state.message : state.data}</p>;
}
export default function App() { return <><Results q="tea" /><Results q="bad" /></>; }
`,
      { text: 'results for teaFailed: nope' },
    ),
    explain(
      'Responses can arrive out of order',
      'Two requests can be in flight at once, and the older may finish last. Type "a", then "ab": if "a" is slow, its response lands after the one for "ab", and the screen says "results for a" next to an input that says "ab". Nothing in the code looks wrong; the bug is the order of events. Here a button types "a" and then "ab" ten milliseconds apart, and the answer for "a" takes 150 ms, so it arrives last and overwrites the right one.',
      J`
import { useState, useEffect } from 'react';
const search = (q) => new Promise((r) => setTimeout(() => r('results for ' + q), q === 'a' ? 150 : 30));

export default function App() {
  const [q, setQ] = useState('');
  const [result, setResult] = useState('');
  useEffect(() => {
    if (q) search(q).then(setResult);
  }, [q]);
  function typeFast() { setQ('a'); setTimeout(() => setQ('ab'), 10); }
  return <><button onClick={typeFast}>type</button><p>{q}: {result}</p></>;
}
`,
      { actions: clicks(1), texts: ['type:', 'typeab: results for a'] },
    ),
    explain(
      'Ignore the stale response',
      'The cleanup runs before the next effect, so it can mark the previous request as stale. Declare `let ignore = false` in the effect, set it to `true` in the cleanup, and only apply a response when `ignore` is still false. The old request still finishes, but its result is thrown away. With a real `fetch`, an `AbortController` can also cancel the request itself (`controller.abort()` in the cleanup); the flag is enough for the screen to be right. Because every query starts a request again, many apps use a library that caches and dedupes for them.',
      J`
import { useState, useEffect } from 'react';
const search = (q) => new Promise((r) => setTimeout(() => r('results for ' + q), q === 'a' ? 150 : 30));

export default function App() {
  const [q, setQ] = useState('');
  const [result, setResult] = useState('');
  useEffect(() => {
    let ignore = false;
    if (q) search(q).then((r) => { if (!ignore) setResult(r); });
    return () => { ignore = true; };
  }, [q]);
  function typeFast() { setQ('a'); setTimeout(() => setQ('ab'), 10); }
  return <><button onClick={typeFast}>type</button><p>{q}: {result}</p></>;
}
`,
      { actions: clicks(1), texts: ['type:', 'typeab: results for ab'] },
    ),
    explain(
      'Cancel the request with an AbortController',
      'The flag throws a stale answer away; an `AbortController` stops the work itself. Create one in the effect, give its `signal` to the request, and call `controller.abort()` in the cleanup. A real `fetch(url, { signal })` then rejects with an `AbortError`, which is not a failure to show the user: handle it quietly. The fake request below listens to the signal, so the slow answer for "a" never arrives.',
      J`
import { useState, useEffect } from 'react';
const load = (q, signal) => new Promise((ok, fail) => {
  const t = setTimeout(() => ok('results for ' + q), q === 'a' ? 150 : 30);
  signal.onabort = () => { clearTimeout(t); fail(new Error('aborted')); };
});
export default function App() {
  const [q, setQ] = useState('');
  const [result, setResult] = useState('');
  useEffect(() => {
    if (!q) return;
    const controller = new AbortController();
    load(q, controller.signal).then(setResult, () => {});
    return () => controller.abort();
  }, [q]);
  return <><button onClick={() => { setQ('a'); setTimeout(() => setQ('ab'), 10); }}>type</button><p>{q}: {result}</p></>;
}
`,
      { actions: clicks(1), texts: ['type:', 'typeab: results for ab'] },
    ),
    watch('Render the snippet and click "type": the answer for "a" arrives after the one for "ab", and the flag throws it away. Remove `if (!ignore)` in the Experiment console and render again to see the race.'),
    gotcha(
      'The flag only helps if the cleanup really sets it. A cleanup that sets `ignore = false` (or one that was never written) leaves the race in place, and the bug appears only on a slow network: the page works in every test and fails in use. Look for two things in a fetching effect: a cleanup, and a check on the result.',
      J`
import { useState, useEffect } from 'react';
const search = (q) => new Promise((r) => setTimeout(() => r('results for ' + q), q === 'a' ? 150 : 30));

export default function App() {
  const [q, setQ] = useState('');
  const [result, setResult] = useState('');
  useEffect(() => {
    let ignore = false;
    if (q) search(q).then((r) => { if (!ignore) setResult(r); });
    return () => { ignore = false; };
  }, [q]);
  function typeFast() { setQ('a'); setTimeout(() => setQ('ab'), 10); }
  return <><button onClick={typeFast}>type</button><p>{q}: {result}</p></>;
}
`,
      { actions: clicks(1), texts: ['type:', 'typeab: results for a'] },
    ),
    recap(
      'An effect-driven request starts with nothing: render loading, success and error states.',
      'List the thing you load (`query`, `id`) in the dependencies so a change loads again.',
      'Responses can arrive out of order: set a flag in the cleanup and ignore the stale response (or abort the request).',
      'Libraries add caching and deduplication; the effect pattern leaves that to you.',
    ),
  ],

  'react-refs': [
    guess('The button is clicked twice. What does it show?', J`
import { useRef } from 'react';

export default function App() {
  const clicks = useRef(0);
  function handleClick() {
    clicks.current = clicks.current + 1;
    console.log('clicked', clicks.current);
  }
  return <button onClick={handleClick}>Clicked {clicks.current} times</button>;
}
`, ['Clicked 2 times', 'Clicked 0 times', 'Clicked 1 times'], 1, 'A ref holds a value that React keeps between renders, but changing it does not cause a render, so the screen keeps showing what the last render drew. The console shows the ref did change (1, then 2).', { actions: clicks(2), texts: ['Clicked 0 times', 'Clicked 0 times', 'Clicked 0 times'], output: 'clicked 1\nclicked 2' }),
    explain(
      'A ref is a box that survives renders',
      '`useRef(initial)` returns an object `{ current: initial }` that is the same object on every render. You may read and write `current` freely, and React does not track it: writing it never renders. Use a ref for values that matter to your code but not to the screen: a timer id, a previous value, a flag. Do not read or write `ref.current` while rendering (it makes the output depend on something React cannot see); do it in handlers and effects. Anything shown on screen belongs in state.',
      J`
import { useRef, useState } from 'react';

export default function App() {
  const timerId = useRef(null);
  const [running, setRunning] = useState(false);
  function start() { timerId.current = setTimeout(() => console.log('timer done'), 100); setRunning(true); }
  function cancel() { clearTimeout(timerId.current); setRunning(false); }
  return <><button onClick={start}>start</button><button onClick={cancel}>cancel</button><p>{running ? 'running' : 'idle'}</p></>;
}
`,
      { actions: [{ click: 'button' }, { click: 'button ~ button' }], texts: ['startcancelidle', 'startcancelrunning', 'startcancelidle'] },
    ),
    explain(
      'A ref to a DOM element',
      'Pass a ref to the `ref` attribute of an element and React sets `ref.current` to the DOM node when it appears, and to `null` when it leaves. That lets you call the browser\'s own methods that props cannot express: `focus()`, `scrollIntoView()`, `play()`. Do it in a handler or an effect, after the node exists. The ref is `null` during the first render, because the node is not made yet. Prefer props and state for anything that can be described by rendering.',
      J`
import { useRef } from 'react';

export default function App() {
  const inputRef = useRef(null);
  console.log('during render:', inputRef.current);
  function focusIt() {
    inputRef.current.focus();
    console.log('focused:', document.activeElement === inputRef.current);
  }
  return <><input ref={inputRef} /><button onClick={focusIt}>focus</button></>;
}
`,
      { actions: clicks(1), output: 'during render: null\nfocused: true' },
    ),
    explain(
      'ref as a prop, and a handle for the parent',
      'In React 19 `ref` is an ordinary prop of function components, so a component passes it to an element without `forwardRef`: `function Field({ ref })`. A parent can then focus the input inside `Field`. To give the parent a smaller, deliberate interface instead of the raw node, a component can use `useImperativeHandle(ref, () => ({ focus }))` to expose only some methods. Keep that rare; props and state are the normal way to talk to children.',
      J`
import { useRef, useImperativeHandle } from 'react';

function Field({ ref }) {
  const inputRef = useRef(null);
  useImperativeHandle(ref, () => ({ focus: () => inputRef.current.focus() }));
  return <input ref={inputRef} />;
}
export default function App() {
  const field = useRef(null);
  return <><Field ref={field} /><button onClick={() => { field.current.focus(); console.log(typeof field.current.focus, Object.keys(field.current)); }}>go</button></>;
}
`,
      { actions: clicks(1), output: "function [ 'focus' ]" },
    ),
    explain(
      'Callback refs and their cleanup',
      'A ref can also be a function. React calls it with the node when the element is attached; in React 19 the function may return a cleanup, which React calls when the element is detached. That is a good place for something tied to one element that appears and disappears, such as observing its size or measuring it. The function runs again if its identity changes between renders, so define it outside the component or keep it stable.',
      J`
import { useState } from 'react';

function attach(node) {
  console.log('attached', node.tagName);
  return () => console.log('detached');
}
export default function App() {
  const [show, setShow] = useState(true);
  return <><button onClick={() => setShow(false)}>remove</button>{show && <p ref={attach}>hello</p>}</>;
}
`,
      { actions: clicks(1), output: 'attached P\ndetached' },
    ),
    explain(
      'Refs in a list: one ref, a Map of nodes',
      'You cannot call `useRef` once per item, because hooks may not run in a loop. Keep one ref that holds a `Map` from item key to DOM node, and give each item a callback ref that fills it. In React 19 the callback can return a cleanup, which removes the entry when the item leaves the list, so the Map never holds a node that is gone. Read the Map in handlers and effects, for example to scroll to or focus one item by its key.',
      J`
import { useRef, useState } from 'react';

export default function App() {
  const [names, setNames] = useState(['ann', 'bo', 'cy']);
  const nodes = useRef(new Map());
  return <>
    <ul>{names.map((name) => (
      <li key={name} ref={(node) => { nodes.current.set(name, node); return () => nodes.current.delete(name); }}>{name}</li>
    ))}</ul>
    <button onClick={() => console.log([...nodes.current.keys()].join(), nodes.current.has('bo'))}>report</button>
    <button onClick={() => setNames(['ann', 'cy'])}>remove bo</button>
  </>;
}
`,
      { actions: [{ click: 'button' }, { click: 'button ~ button' }, { click: 'button' }], output: 'ann,bo,cy true\nann,cy false' },
    ),
    watch('Render the snippet: during the render the console shows `null`, because the input does not exist yet. Press the button: the handler runs after the commit, `inputRef.current` is the input, and focusing it prints `focused: true`. In the Experiment console, call `focus()` in the body instead and watch it fail.'),
    gotcha(
      'Two classic mistakes: showing `ref.current` on screen and expecting it to update, and reading `ref.current` in the render body of a DOM ref (it is `null` on the first render). Both come from treating a ref like state. A value the user sees belongs in `useState`; a ref is for values that only your handlers and effects use.',
      J`
import { useRef } from 'react';

export default function App() {
  const boxRef = useRef(null);
  const width = boxRef.current ? 'has node' : 'no node yet';
  return <div ref={boxRef}>{width}</div>;
}
`,
      { text: 'no node yet' },
    ),
    recap(
      '`useRef(x)` gives a stable `{ current }` box; writing it does not render, so it is for values the screen does not show.',
      'Do not read or write `ref.current` during rendering; use handlers and effects.',
      'A DOM ref is `null` until the element is attached; call `focus()` and friends in handlers or effects.',
      'React 19: `ref` is a plain prop (no `forwardRef`), callback refs may return a cleanup, and `useImperativeHandle` exposes a small interface.',
    ),
  ],

  'react-layout-effects': [
    guess('Which line prints first on the first render?', J`
import { useEffect, useLayoutEffect } from 'react';

export default function App() {
  useEffect(() => { console.log('effect'); }, []);
  useLayoutEffect(() => { console.log('layout effect'); }, []);
  console.log('render');
  return <p>hello</p>;
}
`, ['`effect`, written first', '`render`, then `layout effect`, then `effect`', '`layout effect`, then `render`'], 1, '`useLayoutEffect` runs right after React updates the page and before the browser paints; `useEffect` runs after the paint. The component body always runs first, so the order is render, layout effect, effect, whatever order the hooks are written in.', { output: 'render\nlayout effect\neffect' }),
    explain(
      'Before paint or after paint',
      'After a commit the browser paints the screen. `useEffect` runs after that paint, so the user may see a frame before the effect has run. `useLayoutEffect` runs right after React has changed the page but before the paint, and the browser waits for it. It can read the page (sizes, positions) and set state, and React re-renders before the user sees anything. The cost is that it blocks painting, so keep it short and use it only when the effect must finish before the user sees the frame.',
      J`
import { useState, useEffect, useLayoutEffect } from 'react';

export default function App() {
  const [n, setN] = useState(0);
  console.log('render', n);
  useLayoutEffect(() => {
    console.log('layout', n);
    if (n === 0) setN(1);
  }, [n]);
  useEffect(() => { console.log('effect', n); }, [n]);
  return <p>{n}</p>;
}
`,
      { output: 'render 0\nlayout 0\neffect 0\nrender 1\nlayout 1\neffect 1', text: '1' },
    ),
    explain(
      'The measure-then-set pattern',
      'The standard use: render once, measure the real element, set state from the measurement, so that the second render is the one painted. With `useEffect` the user would see the first, unmeasured frame for an instant (a tooltip jumping into place, a flash). Layout effects read sizes and positions, which only exist in a real browser: this sandbox has no layout, so every size is 0, but the order of calls is the same and is what the lessons verify. `useInsertionEffect` runs even earlier, before any layout effect, and exists for CSS-in-JS libraries to insert style rules; app code almost never needs it.',
      J`
import { useRef, useState, useLayoutEffect } from 'react';

export default function App() {
  const ref = useRef(null);
  const [text, setText] = useState('measuring');
  useLayoutEffect(() => {
    setText('has node: ' + (ref.current.tagName === 'P'));
  }, []);
  return <p ref={ref}>{text}</p>;
}
`,
      { text: 'has node: true' },
    ),
    watch('Render the snippet: the console shows the render, the layout effect and the effect for each commit. The layout effect that sets state causes a second render, and both happen before the browser paints (React runs the pending effect first, then renders again).'),
    gotcha(
      'Do not reach for `useLayoutEffect` as a faster `useEffect`. It blocks painting, and most effects (fetching, subscriptions, logging) do not need to finish before paint. Use it only to measure and fix up the layout before the user sees it. Also, effects never run on the server, so a layout effect does nothing during server rendering (React 19 no longer warns about it, but the first HTML is built without it).',
      J`
import { useEffect, useLayoutEffect } from 'react';

export default function App() {
  useEffect(() => console.log('effect: after paint'), []);
  useLayoutEffect(() => console.log('layout: before paint'), []);
  return <p>order</p>;
}
`,
      { output: 'layout: before paint\neffect: after paint' },
    ),
    recap(
      'Order for one commit: render, then layout effects (before paint), then effects (after paint).',
      '`useLayoutEffect` is for reading layout and setting state before the user sees a frame; it blocks painting.',
      'Use `useEffect` for everything else.',
      '`useInsertionEffect` (before layout effects) is for CSS-in-JS libraries, not for app code.',
    ),
  ],
};
