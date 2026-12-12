// React Chapter 2 · Effects and refs, lessons 16-22 (lesson 15 is the worked example in ch2.mjs). Same contract as Chapters 0-1.
// Timers longer than the run's 400 ms quiet window are checked with a `wait` action; fake delays in predict_output stay <= 200 ms.
import { J, F, app, clicks, po, mcq, multi, fb, spot } from '../lib.mjs';

const HE = "import { useState, useEffect } from 'react';\n";
const EFFECT_NOTE = '(`useEffect(fn, [])` runs `fn` once, after the first render.)';
const hidePing = [{ click: 'button' }, { click: 'button ~ button' }];

export default [
  {
    concept: 'react-effect-cleanup',
    lesson: {
      mentalModel:
        'An effect that starts something outside React (a listener, a timer, a subscription, a connection) must return a cleanup function that stops it. React runs the cleanup before the effect runs again with new values, and when the component leaves the screen, so the old listener never outlives the values it was made for. Remove a listener with the same function you added, and keep timer ids for `clearTimeout`. In development, Strict Mode runs effect, cleanup, effect again, which exposes a cleanup that is missing or incomplete.',
      snippet: J`
import { useState, useEffect } from 'react';
function Tracker({ tag }) {
  useEffect(() => {
    const onPing = () => console.log(tag, 'got ping');
    window.addEventListener('ping', onPing);
    return () => window.removeEventListener('ping', onPing);
  }, [tag]);
  return <p>tracking {tag}</p>;
}
export default function App() {
  const [tag, setTag] = useState('A');
  const [on, setOn] = useState(true);
  return <>
    <button onClick={() => setTag('B')}>B</button><button onClick={() => window.dispatchEvent(new Event('ping'))}>ping</button><button onClick={() => setOn(false)}>hide</button>
    {on && <Tracker tag={tag} />}
  </>;
}
`,
      gotcha: '`removeEventListener(name, () => ...)` with a new arrow function removes nothing, because it is a different function from the one that was added. Keep the handler in a variable and use it in both places.',
      verify: { actions: [{ click: 'button ~ button' }, { click: 'button' }, { click: 'button ~ button' }, { click: 'button ~ button ~ button' }, { click: 'button ~ button' }], output: 'A got ping\nB got ping' },
    },
    questions: [
      mcq(
        'a',
        1,
        'Which of these effects needs a cleanup function?',
        ['One that adds a listener to `window`', 'One that sets `document.title`', 'One that logs a message', 'One that computes a total'],
        0,
        ['Which one starts something that keeps going after the effect has finished?'],
        { checks: [{ files: app(`${HE}function T() {\n  useEffect(() => { window.addEventListener('ping', () => console.log('pinged')); }, []);\n  return <i>t</i>;\n}\nexport default function App() {\n  const [on, setOn] = useState(true);\n  return <><button onClick={() => setOn(false)}>x</button><button onClick={() => window.dispatchEvent(new Event('ping'))}>p</button>{on && <T />}</>;\n}`), actions: hidePing, output: 'pinged' }], reasoning: 'react.dev Synchronizing with Effects, "Step 3: Add cleanup if needed": a listener or timer started in an effect must be stopped by the cleanup; setting document.title or logging starts nothing that continues.' },
      ),
      fb(
        'b',
        2,
        'Fill the blank so that the listener is really removed when the component is hidden.',
        J`
import { useState, useEffect } from 'react';

function Tracker() {
  useEffect(() => {
    const handlePing = () => console.log('pinged');
    window.addEventListener('ping', handlePing);
    return () => window.removeEventListener('ping', ___);
  }, []);
  return <p>tracking</p>;
}
export default function App() {
  const [on, setOn] = useState(true);
  return <><button onClick={() => setOn(false)}>hide</button><button onClick={() => window.dispatchEvent(new Event('ping'))}>ping</button>{on && <Tracker />}</>;
}
`,
        [['handlePing']],
        { actions: hidePing, output: '' },
        ['A listener is removed by giving the browser the same function you gave it before.'],
      ),
      spot(
        'c',
        2,
        'After the component is hidden, a ping still prints `pinged`. Which line is wrong?',
        J`
import { useState, useEffect } from 'react';

function Tracker() {
  useEffect(() => {
    window.addEventListener('ping', handlePing);
    return () => window.removeEventListener('ping', () => handlePing());
  }, []);
  return <p>tracking</p>;
}
function handlePing() { console.log('pinged'); }
export default function App() {
  const [on, setOn] = useState(true);
  return <><button onClick={() => setOn(false)}>hide</button><button onClick={() => window.dispatchEvent(new Event('ping'))}>ping</button>{on && <Tracker />}</>;
}
`,
        [6],
        { line: 6, text: "    return () => window.removeEventListener('ping', handlePing);" },
        { actions: hidePing, output: '' },
        ['Are the two functions passed to the browser the same function?'],
      ),
      po(
        'd',
        3,
        'The whole app is in Strict Mode (a real `main.jsx`) and two components each have an effect with a cleanup. In which order do the lines print?',
        J`
import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';

function A() {
  useEffect(() => { console.log('A mount'); return () => console.log('A cleanup'); }, []);
  return <i>a</i>;
}
function B() {
  useEffect(() => { console.log('B mount'); return () => console.log('B cleanup'); }, []);
  return <i>b</i>;
}
createRoot(document.getElementById('root')).render(<StrictMode><A /><B /></StrictMode>);
`,
        'A mount\nB mount\nA cleanup\nB cleanup\nA mount\nB mount',
        ['Does React finish the whole mount, cleanup, mount cycle for one component before the next, or run each step for all components?'],
      ),
      mcq(
        'e',
        3,
        `The parent is removed from the screen. Which cleanup runs first?\n${F(J`
function Child() {
  useEffect(() => () => console.log('child cleanup'), []);
  return <i>c</i>;
}
function Parent() {
  useEffect(() => () => console.log('parent cleanup'), []);
  return <Child />;
}
`)}`,
        ['`child cleanup`, then `parent cleanup`', 'Neither: cleanups run only when dependencies change', 'They run in a random order', '`parent cleanup`, then `child cleanup`'],
        3,
        ['Think about how React removes a tree: from the top, or from the bottom?'],
        { checks: [{ files: app(`${HE}function Child() {\n  useEffect(() => () => console.log('child cleanup'), []);\n  return <i>c</i>;\n}\nfunction Parent() {\n  useEffect(() => () => console.log('parent cleanup'), []);\n  return <Child />;\n}\nexport default function App() { const [on, setOn] = useState(true); return <><button onClick={() => setOn(false)}>x</button>{on && <Parent />}</>; }`), actions: clicks(1), output: 'parent cleanup\nchild cleanup' }] },
      ),
      multi(
        'f',
        3,
        'Which of these effects leak if they have no cleanup? Pick every one.',
        ['`setInterval(tick, 1000)`', '`window.addEventListener("resize", onResize)`', '`const off = store.subscribe(render)`', '`document.title = "Inbox"`', '`console.log("mounted")`'],
        [0, 1, 2],
        ['Which of these keep running after the effect function has returned?'],
        { reasoning: 'react.dev Synchronizing with Effects: timers, event listeners and subscriptions started in an effect need a cleanup (clearInterval, removeEventListener, unsubscribe); assigning document.title and logging start nothing that continues.' },
      ),
      spot(
        'g',
        3,
        'The toast should cancel its timer when it is closed, but the message still prints one second later. Which line is wrong?',
        J`
import { useState, useEffect } from 'react';

function Toast() {
  useEffect(() => {
    const id = setTimeout(() => console.log('dismissed'), 1000);
    return () => {};
  }, []);
  return <p>Saved</p>;
}
export default function App() {
  const [show, setShow] = useState(true);
  return <><button onClick={() => setShow(false)}>close</button>{show && <Toast />}</>;
}
`,
        [6],
        { line: 6, text: '    return () => clearTimeout(id);' },
        { actions: [{ click: 'button' }, { wait: 1200 }], output: '' },
        ['What does the cleanup do with the timer?'],
      ),
    ],
  },

  {
    concept: 'react-effect-deps',
    lesson: {
      mentalModel:
        'The dependency list describes what the effect reads: every prop, state and variable declared in the component body that the effect uses. Imports, module-level constants and state setters need no entry. React compares each with `Object.is`, and an object or function made in the body is new on every render, so as a dependency it makes the effect run every time. Depend on primitives, or build the object inside the effect. Never silence the linter or write `[]` to hide a warning: that leaves the effect with old values.',
      snippet: J`
import { useState, useEffect } from 'react';
const API = '/api/search';

function Search({ query }) {
  useEffect(() => {
    const options = { query, limit: 10 };
    console.log('GET', API, options.query);
  }, [query]);
  return <p>{query}</p>;
}
export default function App() {
  const [q, setQ] = useState('tea');
  const [n, setN] = useState(0);
  return <><button onClick={() => setQ('milk')}>milk</button><button onClick={() => setN(n + 1)}>{n}</button><Search query={q} /></>;
}
`,
      gotcha: 'Writing `[]` with a lint comment to "run once" while the effect reads a changing value leaves it with the first value for good. If an effect must run once it must read nothing that changes.',
      verify: { actions: [{ click: 'button ~ button' }, { click: 'button' }], output: 'GET /api/search tea\nGET /api/search milk' },
    },
    questions: [
      mcq(
        'a',
        1,
        `Which dependency list is correct?\n${F(J`
const API_URL = 'https://api.example.com';

function Results({ query }) {
  const [page, setPage] = useState(1);
  useEffect(() => {
    load(API_URL, query, page);
  }, [ /* ? */ ]);
}
`)}`,
        ['`[]`', '`[API_URL, query, page, setPage]`', '`[query, page]`', '`[query]`'],
        2,
        ['List the props and state the effect reads. Does a constant outside the component ever change?'],
        { reasoning: 'react.dev Lifecycle of Reactive Effects, "All variables declared in the component body are reactive" and "Effects with empty dependencies": props and state the effect reads are dependencies; module-level constants (API_URL) and setState functions are stable and need no entry.' },
      ),
      fb(
        'b',
        2,
        'Fill the blank so that the effect joins a new room when `roomId` changes, and only then.',
        J`
import { useState, useEffect } from 'react';

function Room({ roomId }) {
  useEffect(() => {
    console.log('join', roomId);
  }, [___]);
  return <p>{roomId}</p>;
}
export default function App() {
  const [id, setId] = useState(1);
  return <><button onClick={() => setId(2)}>next</button><Room roomId={id} /></>;
}
`,
        [['roomId']],
        { actions: clicks(1), output: 'join 1\njoin 2' },
        ['What does the effect read?'],
      ),
      spot(
        'c',
        2,
        'Every time `App` renders for any reason, `search` prints again, although the query is the same. Which line is wrong?',
        J`
import { useState, useEffect } from 'react';

function Search({ query }) {
  const options = { query, limit: 10 };
  useEffect(() => {
    console.log('search', options.query);
  }, [options]);
  return <p>{query}</p>;
}
export default function App() {
  const [n, setN] = useState(0);
  return <><button onClick={() => setN(n + 1)}>{n}</button><Search query="tea" /></>;
}
`,
        [7],
        { line: 7, text: '  }, [options.query]);' },
        { actions: clicks(1), output: 'search tea' },
        ['Is the object the same object on every render?'],
      ),
      po(
        'd',
        3,
        `Four effects use different dependencies. What is printed? ${'(`console.log` returns nothing, so these effects have no cleanup.)'}`,
        J`
import { useState, useEffect } from 'react';

export default function App() {
  const [n, setN] = useState(0);
  const list = [1];
  const text = 'a';
  useEffect(() => console.log('list'), [list]);
  useEffect(() => console.log('text'), [text]);
  useEffect(() => console.log('n'), [n]);
  useEffect(() => setN(1), []);
  return <p>{n}</p>;
}
`,
        'list\ntext\nn\nlist\nn',
        ['After the first render the last effect sets state. Which dependencies differ in the second render?'],
      ),
      multi(
        'e',
        3,
        'Which of these must be listed in the dependency list of an effect that reads them? Pick every one.',
        ['A prop', 'A state variable', 'A variable computed in the body from a prop', 'A constant declared at the top of the file', 'The setter returned by `useState`'],
        [0, 1, 2],
        ['Which of these can change from one render to the next?'],
        { reasoning: 'react.dev Lifecycle of Reactive Effects: props, state and all variables declared in the component body (including values computed from them) are reactive; values outside the component (module constants, imports) are not, and the set function from useState is stable and may be omitted.' },
      ),
      spot(
        'f',
        3,
        'The effect should run once on mount, but it runs after every render. Which line should change?',
        J`
import { useState, useEffect } from 'react';

export default function App() {
  const [n, setN] = useState(0);
  const load = () => console.log('load');
  useEffect(() => load(), [load]);
  return <button onClick={() => setN(n + 1)}>{n}</button>;
}
`,
        [6],
        { line: 6, text: "  useEffect(() => console.log('load'), []);" },
        { actions: clicks(1), output: 'load' },
        ['What happens to a function declared in the body on every render?'],
      ),
    ],
  },

  {
    concept: 'react-stale-closures',
    lesson: {
      mentalModel:
        'Each render creates new functions, and each function remembers the values of that render (JavaScript: closures). React swaps in the new ones, so this is invisible until something outside React keeps an old function alive: a timer, a listener, a promise. That function reports the old values, a stale closure. Fix it by listing the value in the dependencies so the effect restarts with a fresh function, by an updater for state-only changes (`n => n + 1`), or with `useEffectEvent`, whose function always sees the latest props and state and is not a dependency. Never fix it by deleting a dependency.',
      snippet: J`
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
      gotcha: 'A window listener added once with `[]` reads the first render\'s state forever: the page says 20 and the log says 0. Re-subscribe with the value in the list, or read it through an Effect Event.',
      verify: { actions: [{ click: 'button' }, { wait: 1200 }], output: 'render 0\nrender 1\ntimer sees 0' },
    },
    questions: [
      mcq(
        'a',
        2,
        `The timer should report the latest count one second after the last click. What is the smallest correct change?\n${F(J`
useEffect(() => {
  const id = setTimeout(() => console.log('count is', count), 1000);
  return () => clearTimeout(id);
}, []);
`)}`,
        ['Add `count` to the dependency list', 'Remove the cleanup', 'Replace `setTimeout` by `setInterval`', 'Add `console.log` in the render'],
        0,
        ['The callback was made in the first render. What makes React make a new one?'],
        { checks: [{ files: app(`${HE}export default function App() {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    const id = setTimeout(() => console.log('count is', count), 1000);\n    return () => clearTimeout(id);\n  }, [count]);\n  return <button onClick={() => setCount(count + 1)}>{count}</button>;\n}`), actions: [{ click: 'button' }, { wait: 1200 }], output: 'count is 1' }] },
      ),
      fb(
        'b',
        2,
        'Three timers each add 1 after 50 ms. Fill the blank so the count ends at 3.',
        J`
import { useState } from 'react';

export default function App() {
  const [total, setTotal] = useState(0);
  function addThree() {
    for (let i = 0; i < 3; i++) setTimeout(() => setTotal(___), 50);
  }
  return <button onClick={addThree}>{total}</button>;
}
`,
        [['t => t + 1', '(t) => t + 1', 'n => n + 1', '(n) => n + 1', 'x => x + 1', '(x) => x + 1']],
        { actions: clicks(1), texts: ['0', '3'] },
        ['The three callbacks share one snapshot of `total`. What can they use instead?'],
      ),
      spot(
        'c',
        2,
        'After the click the page says `Bo`, but the greeting logged one second later says `hello Ada`. Which line is wrong?',
        J`
import { useState, useEffect } from 'react';

function Greeter({ name }) {
  useEffect(() => {
    const id = setTimeout(() => console.log('hello', name), 1000);
    return () => clearTimeout(id);
  }, []);
  return <p>{name}</p>;
}
export default function App() {
  const [name, setName] = useState('Ada');
  return <><button onClick={() => setName('Bo')}>Bo</button><Greeter name={name} /></>;
}
`,
        [7],
        { line: 7, text: '  }, [name]);' },
        { actions: [{ click: 'button' }, { wait: 1200 }], output: 'hello Bo' },
        ['Which values does the effect use, and does its list say so?'],
      ),
      po(
        'd',
        3,
        `The timer is started in the first render; the effect then changes the state. What is printed? ${EFFECT_NOTE}`,
        J`
import { useState, useEffect } from 'react';

export default function App() {
  const [n, setN] = useState(0);
  console.log('render', n);
  useEffect(() => {
    setN(1);
    setTimeout(() => console.log('timer sees', n), 100);
  }, []);
  return <p>{n}</p>;
}
`,
        'render 0\nrender 1\ntimer sees 0',
        ['Which render created the timer\'s function?'],
      ),
      mcq(
        'e',
        3,
        `The effect depends only on \`room\`. What does \`onConnected\` print when the room changes after the theme was set to dark?\n${F(J`
const onConnected = useEffectEvent(() => console.log(room, 'uses', theme));
useEffect(() => {
  onConnected();
}, [room]);
`)}`,
        ['The theme from the render in which the effect was created', '`undefined` for the theme', 'Nothing: an Effect Event cannot be called in an effect', 'The latest theme'],
        3,
        ['What is the point of an Effect Event?'],
        { checks: [{ files: app(`import { useState, useEffect, useEffectEvent } from 'react';\nexport default function App() {\n  const [room, setRoom] = useState('general');\n  const [theme, setTheme] = useState('light');\n  const onConnected = useEffectEvent(() => console.log(room, 'uses', theme));\n  useEffect(() => { onConnected(); }, [room]);\n  return <><button onClick={() => setTheme('dark')}>dark</button><button onClick={() => setRoom('music')}>music</button></>;\n}`), actions: [{ click: 'button' }, { click: 'button ~ button' }], output: 'general uses light\nmusic uses dark' }] },
      ),
      multi(
        'f',
        3,
        'Which statements about stale closures are true? Pick every one.',
        ['A timer created in an effect with `[]` sees the state of the first render', 'An updater function `n => n + 1` does not depend on the `n` of the render', 'Deleting a dependency from the list is a fix', 'A new render changes the value that an old timer remembers', 'A value read inside `useEffectEvent` does not have to be in the effect\'s dependencies'],
        [0, 1, 4],
        ['Which statements still hold when the value changes after the effect was created?'],
        {
          checks: [
            { files: app(`${HE}export default function App() {\n  const [n, setN] = useState(0);\n  useEffect(() => { const id = setTimeout(() => console.log('timer', n), 600); return () => clearTimeout(id); }, []);\n  return <button onClick={() => setN(n + 1)}>{n}</button>;\n}`), actions: [{ click: 'button' }, { wait: 800 }], output: 'timer 0' },
            { files: app(`${HE}export default function App() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => { setN((x) => x + 1); setN((x) => x + 1); }}>{n}</button>;\n}`), actions: clicks(1), texts: ['0', '2'] },
          ],
          reasoning: 'react.dev Separating Events from Effects: reactive values read inside an Effect Event are not dependencies; react.dev Removing Effect Dependencies: do not suppress or delete a dependency to silence the linter.',
        },
      ),
      mcq(
        'g',
        3,
        `An interval is started once and adds 1 to the count every 100 ms. What does the page show half a second later?\n${F(J`
const [count, setCount] = useState(0);
useEffect(() => {
  const id = setInterval(() => setCount(count + 1), 100);
  return () => clearInterval(id);
}, []);
// <p>{count}</p>
`)}`,
        ['It keeps counting up: 1, 2, 3, 4 ...', '`1`, and it stays there', '`0`, and it stays there', 'It counts up to 5 and stops'],
        1,
        ['Which render created the function that the interval calls, and what is `count` in it?'],
        {
          checks: [{
            files: app(J`
import { useState, useEffect } from 'react';

export default function App() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setCount(count + 1), 100);
    return () => clearInterval(id);
  }, []);
  return <p>{count}</p>;
}
`),
            actions: [{ wait: 500 }, { wait: 500 }],
            texts: ['0', '1', '1'],
          }],
        },
      ),
      fb(
        'h',
        3,
        'The interval should always call the newest `callback` without being restarted when the callback changes. Fill the blank so that the timer reports the count after the click.',
        J`
import { useState, useEffect, useRef } from 'react';
function useInterval(callback, delay) {
  const latest = useRef(callback);
  useEffect(() => { latest.___ = callback; });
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
        [['current']],
        { actions: [{ click: 'button' }, { wait: 1200 }], output: 'tick sees 1' },
        ['Which property of a ref object holds its value?'],
      ),
    ],
  },

  {
    concept: 'react-no-effect',
    lesson: {
      mentalModel:
        'An effect synchronises React with something outside it. Most things people reach for an effect for are not that: a value computed from props or state belongs in the body, work caused by an event belongs in the handler (including telling a parent), and resetting state when an id changes belongs to a `key`. An effect that copies one state into another renders once with the stale value and again with the right one, and chains of such effects make a cascade of renders. Ask of every effect what external system it synchronises with.',
      snippet: J`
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
      gotcha: 'An effect that sets state from other state shows a wrong frame first, and chains of them make several renders per change. When two values must change together, change them in the handler or derive one from the other.',
      verify: { actions: clicks(2), texts: ['+12', '+14', '+16'], output: 'render 1 2\nrender 2 4\nrender 3 6' },
    },
    questions: [
      mcq(
        'a',
        1,
        'Which of these is a real job for an Effect?',
        ['Computing the total of the items in state', 'Posting a form when the user clicks Save', 'Showing only the todos that match the search text', 'Subscribing to the browser\'s `online` and `offline` events'],
        3,
        ['Which one synchronises with something outside React?'],
        { reasoning: 'react.dev You Might Not Need an Effect: effects are for synchronising with external systems such as browser events (useSyncExternalStore or a subscription effect); derived values are computed during rendering and user actions belong in event handlers.' },
      ),
      po(
        'b',
        2,
        'The effect copies one state into another. What is printed?',
        J`
import { useState, useEffect } from 'react';

export default function App() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  useEffect(() => { setB(a + 1); }, [a]);
  console.log('render', a, b);
  return <p>{a} {b}</p>;
}
`,
        'render 0 0\nrender 0 1',
        ['The first render uses the initial value of `b`; the effect runs afterwards.'],
      ),
      fb(
        'c',
        2,
        'Fill the blank so that the editor starts empty for each user, without an effect.',
        J`
import { useState } from 'react';

function Editor({ userId }) {
  const [draft, setDraft] = useState('');
  return <><p>{userId}</p><input value={draft} onChange={(e) => setDraft(e.target.value)} /><p>[{draft}]</p></>;
}
export default function App() {
  const [id, setId] = useState('Ada');
  return <><button onClick={() => setId('Bo')}>Bo</button><Editor ___={id} userId={id} /></>;
}
`,
        [['key']],
        { actions: [{ input: 'input', value: 'hi' }, { click: 'button' }], texts: ['BoAda[]', 'BoAda[hi]', 'BoBo[]'] },
        ['A special attribute that is part of a component\'s identity.'],
      ),
      spot(
        'd',
        2,
        'After add, the list should show `tea,cake`, but it still shows `tea`. Which line is wrong?',
        J`
import { useState } from 'react';

function List({ items }) {
  const [visible] = useState(items.filter((t) => t.length > 2));
  return <p>{visible.join(',')}</p>;
}
export default function App() {
  const [items, setItems] = useState(['tea', 'ox']);
  return <><button onClick={() => setItems([...items, 'cake'])}>add</button><List items={items} /></>;
}
`,
        [4],
        { line: 4, text: '  const visible = items.filter((t) => t.length > 2);' },
        { actions: clicks(1), texts: ['addtea', 'addtea,cake'] },
        ['When is the starting value of `useState` used?'],
      ),
      multi(
        'e',
        3,
        'Which of these are good uses of an Effect? Pick every one.',
        ['Keeping `document.title` in step with a value', 'Starting and stopping a timer', 'Filtering a list for display', 'Sending a request because the user clicked Save', 'Resetting a form when the user id changes'],
        [0, 1],
        ['Which of them involve something outside React that must be kept in step, and which are about rendering or events?'],
        { reasoning: 'react.dev You Might Not Need an Effect: effects synchronise with external systems (the document, timers, subscriptions); filtering is computed during rendering, requests caused by a click belong in the handler, and resetting state on an id change is done with a key.' },
      ),
    ],
  },

  {
    concept: 'react-fetching',
    lesson: {
      mentalModel:
        'Loading data in an effect starts from nothing: render a loading state, then the data or an error, and keep the three outcomes in state. List the thing you load (`query`, `id`) in the dependencies so a change loads again. Responses can arrive out of order, so a slow earlier response can overwrite a newer one: set `let ignore = false` in the effect, flip it in the cleanup, and only apply a response while it is false (or abort the request). Real apps often use a data library that adds caching and deduplication.',
      snippet: J`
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
      gotcha: 'A cleanup that does not set the flag, or a response applied without checking it, leaves the race in place; it shows only on a slow network. Look for both a cleanup and a check on the result.',
      verify: { actions: clicks(1), texts: ['type:', 'typeab: results for ab'] },
    },
    questions: [
      mcq(
        'a',
        1,
        'A component loads data in an effect. Which state describes what the screen should show before the data arrives?',
        ['`loading`: render a placeholder', '`error`: render the failure message', '`success`: render the data', 'None: an effect cannot render anything'],
        0,
        ['At the first render, has the request even finished?'],
        { checks: [{ files: app(`${HE}const load = () => new Promise((r) => setTimeout(() => r('Ada'), 50));\nexport default function App() {\n  const [user, setUser] = useState(null);\n  useEffect(() => { load().then(setUser); }, []);\n  return <p>{user ?? 'loading'}</p>;\n}`), texts: ['Ada'] }], reasoning: 'react.dev Synchronizing with Effects, "Fetching data": the first render has no data yet and must render a loading state until the request resolves.' },
      ),
      po(
        'b',
        2,
        'A fake request takes 50 ms. What is printed?',
        J`
import { useState, useEffect } from 'react';
const load = () => new Promise((r) => setTimeout(() => r('Ada'), 50));

export default function App() {
  const [user, setUser] = useState(null);
  useEffect(() => { load().then(setUser); }, []);
  console.log('render', user);
  return <p>{user ?? 'loading'}</p>;
}
`,
        'render null\nrender Ada',
        ['The data arrives after the first render has finished.'],
      ),
      fb(
        'c',
        2,
        'Fill the blank so that the cleanup marks the old request as stale.',
        J`
import { useState, useEffect } from 'react';
const load = (id) => new Promise((r) => setTimeout(() => r('user ' + id), id === 1 ? 150 : 30));

export default function App() {
  const [id, setId] = useState(0);
  const [name, setName] = useState('');
  useEffect(() => {
    let ignore = false;
    load(id).then((n) => { if (!ignore) setName(n); });
    return () => { ignore = ___; };
  }, [id]);
  return <><button onClick={() => { setId(1); setTimeout(() => setId(2), 10); }}>go</button><p>{name}</p></>;
}
`,
        [['true']],
        { actions: clicks(1), texts: ['gouser 0', 'gouser 2'] },
        ['The response that arrives from an old request must not be applied.'],
      ),
      spot(
        'd',
        2,
        'The page shows the answer for the old id after a quick change, although the cleanup sets `ignore`. Which line is wrong?',
        J`
import { useState, useEffect } from 'react';
const load = (id) => new Promise((r) => setTimeout(() => r('user ' + id), id === 1 ? 150 : 30));

export default function App() {
  const [id, setId] = useState(0);
  const [name, setName] = useState('');
  useEffect(() => {
    let ignore = false;
    load(id).then(setName);
    return () => { ignore = true; };
  }, [id]);
  return <><button onClick={() => { setId(1); setTimeout(() => setId(2), 10); }}>go</button><p>{name}</p></>;
}
`,
        [9],
        { line: 9, text: '    load(id).then((n) => { if (!ignore) setName(n); });' },
        { actions: clicks(1), texts: ['gouser 0', 'gouser 2'] },
        ['The flag is set, but is it ever read?'],
      ),
      mcq(
        'e',
        3,
        'What does the cleanup of a fetching effect do in the "ignore" pattern?',
        ['It cancels the network request', 'It marks the previous run as stale, so its late response is thrown away', 'It retries the request', 'It stores the response in a cache'],
        1,
        ['The request has already been sent. What can the cleanup still change?'],
        { reasoning: 'react.dev Synchronizing with Effects, "Fetching data": the cleanup sets ignore to true so a response from a stale request does not overwrite newer state; the request itself is not cancelled (an AbortController would do that).' },
      ),
      po(
        'f',
        4,
        `The query changes right after the first render. What is printed? ${EFFECT_NOTE}`,
        J`
import { useState, useEffect } from 'react';
const load = (q) => new Promise((r) => setTimeout(() => r(q), 30));

export default function App() {
  const [q, setQ] = useState('a');
  const [out, setOut] = useState('');
  useEffect(() => {
    let ignore = false;
    console.log('start', q);
    load(q).then((r) => { console.log(ignore ? 'ignored' : 'applied', r); if (!ignore) setOut(r); });
    return () => { ignore = true; };
  }, [q]);
  useEffect(() => { setQ('b'); }, []);
  return <p>{out}</p>;
}
`,
        'start a\nstart b\nignored a\napplied b',
        ['The first request was made for the old query. What did the cleanup do to its flag?'],
      ),
      mcq(
        'g',
        4,
        'An effect starts `fetch(url, { signal: controller.signal })` and its cleanup calls `controller.abort()`. What happens to the promise of the request that was aborted?',
        ['It rejects with an `AbortError`, which the code should handle quietly', 'It resolves with `undefined`', 'It stays pending forever', 'It resolves with the previous response'],
        0,
        ['Aborting is a way for the request to fail on purpose.'],
        { checks: [{ files: app("const c = new AbortController();\nconst p = new Promise((_, reject) => c.signal.addEventListener('abort', () => reject(c.signal.reason)));\np.catch((e) => console.log(e.name));\nc.abort();"), output: 'AbortError' }] },
      ),
    ],
  },

  {
    concept: 'react-refs',
    lesson: {
      mentalModel:
        '`useRef(x)` returns the same `{ current: x }` box on every render. Writing `current` does not render, so a ref holds values your handlers and effects need but the screen does not show (a timer id, a previous value, a DOM node). Never read or write `ref.current` during rendering. Passing a ref to an element\'s `ref` attribute makes React set `current` to the DOM node after commit (`null` before that), which lets you call `focus()` and similar. In React 19 `ref` is a plain prop (no `forwardRef`), a callback ref may return a cleanup, and `useImperativeHandle` exposes a small interface.',
      snippet: J`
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
      gotcha: 'Do not show `ref.current` on screen and expect it to update, and do not read a DOM ref in the render body: it is `null` on the first render. A value the user sees belongs in state.',
      verify: { actions: clicks(1), output: 'during render: null\nfocused: true' },
    },
    questions: [
      mcq(
        'a',
        1,
        'What happens when you change `ref.current`?',
        ['The component renders again', 'React throws an error', 'The DOM is updated', 'Nothing renders: the value is just changed'],
        3,
        ['Does React track a ref?'],
        { checks: [{ files: app("import { useRef } from 'react';\nexport default function App() {\n  const r = useRef(0);\n  console.log('render', r.current);\n  return <button onClick={() => { r.current += 1; console.log('now', r.current); }}>{r.current}</button>;\n}"), actions: clicks(2), output: 'render 0\nnow 1\nnow 2', texts: ['0', '0', '0'] }] },
      ),
      po(
        'b',
        2,
        'A DOM ref is read in the body and in an effect. What is printed?',
        J`
import { useEffect, useRef } from 'react';

export default function App() {
  const ref = useRef(null);
  console.log('render', ref.current);
  useEffect(() => { console.log('effect', ref.current.tagName); });
  return <input ref={ref} />;
}
`,
        'render null\neffect INPUT',
        ['When does React put the element into the ref?'],
      ),
      fb(
        'c',
        2,
        'Fill the blank so that clicking the button puts the cursor in the input.',
        J`
import { useRef } from 'react';

export default function App() {
  const ref = useRef(null);
  return <>
    <input ref={ref} />
    <button onClick={() => { ref.current.___(); console.log('active:', document.activeElement === ref.current); }}>go</button>
  </>;
}
`,
        [['focus']],
        { actions: clicks(1), output: 'active: true' },
        ['A method every input element has, which moves the keyboard cursor to it.'],
      ),
      spot(
        'd',
        2,
        'The parent clicks and the page crashes: `field.current` is null. `Field` receives the ref but the input never gets it. Which line is wrong?',
        J`
import { useRef } from 'react';

function Field({ ref }) {
  return <input />;
}
export default function App() {
  const field = useRef(null);
  return <><Field ref={field} /><button onClick={() => { field.current.focus(); console.log('focused'); }}>go</button></>;
}
`,
        [4],
        { line: 4, text: '  return <input ref={ref} />;' },
        { actions: clicks(1), output: 'focused' },
        ['A prop is only a value until you give it to something.'],
      ),
      mcq(
        'e',
        3,
        'When is `ref.current` of a DOM element set to the element?',
        ['Before the first render', 'During the first render, as soon as `<input ref={ref}>` is written', 'After React has put the element in the page, so in effects and handlers', 'Only after the first click'],
        2,
        ['The ref cannot point to an element that does not exist yet.'],
        { checks: [{ files: app("import { useEffect, useRef } from 'react';\nexport default function App() {\n  const ref = useRef(null);\n  console.log('render', ref.current);\n  useEffect(() => { console.log('effect', ref.current.tagName); });\n  return <input ref={ref} />;\n}"), output: 'render null\neffect INPUT' }] },
      ),
      multi(
        'f',
        3,
        'Which of these belong in a ref rather than state? Pick every one.',
        ['A timer id that only `clearTimeout` needs', 'A DOM node you want to focus', 'The text a user typed and that is shown on screen', 'The list of items drawn in the UI'],
        [0, 1],
        ['Does the screen depend on the value?'],
        { reasoning: 'react.dev Referencing Values with Refs, "When to use refs": refs hold values that are not used for rendering, such as timeout ids and DOM elements; anything shown on screen belongs in state because changing a ref does not re-render.' },
      ),
      po(
        'g',
        4,
        'A callback ref, a layout effect and an effect all run after the first render. In which order is everything printed?',
        J`
import { useEffect, useLayoutEffect } from 'react';

export default function App() {
  console.log('render');
  useLayoutEffect(() => { console.log('layout'); });
  useEffect(() => { console.log('effect'); });
  return <p ref={(node) => { console.log('ref', node.tagName); }}>x</p>;
}
`,
        'render\nref P\nlayout\neffect',
        ['React attaches refs while it commits, before it runs layout effects.'],
      ),
    ],
  },

  {
    concept: 'react-layout-effects',
    lesson: {
      mentalModel:
        'After a commit the browser paints. `useEffect` runs after that paint; `useLayoutEffect` runs right after React changes the page and before the paint, and the browser waits for it. So a layout effect can read the real layout, set state, and have the re-render happen before the user sees a frame: the measure-then-set pattern, without a flicker. For one commit the order is render, layout effects (children before parents), then effects (children before parents). Layout effects block painting, so use them only when needed; `useInsertionEffect` runs even earlier and is for CSS-in-JS libraries.',
      snippet: J`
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
      gotcha: 'Do not use `useLayoutEffect` as a faster `useEffect`: it blocks painting, and most effects do not need to finish before paint. It also does not run on the server.',
      verify: { text: '1', output: 'render 0\nlayout 0\neffect 0\nrender 1\nlayout 1\neffect 1' },
    },
    questions: [
      mcq(
        'a',
        1,
        'Both hooks are written in this order. Which line prints first on the first render?\n```jsx\nuseEffect(() => { console.log("effect"); }, []);\nuseLayoutEffect(() => { console.log("layout"); }, []);\nconsole.log("render");\n```',
        ['`effect`', '`render`', '`layout`', 'It depends on the browser'],
        1,
        ['What runs while React is still working out what to show?'],
        { checks: [{ files: app("import { useEffect, useLayoutEffect } from 'react';\nexport default function App() {\n  useEffect(() => { console.log('effect'); }, []);\n  useLayoutEffect(() => { console.log('layout'); }, []);\n  console.log('render');\n  return <p>x</p>;\n}"), output: 'render\nlayout\neffect' }] },
      ),
      po(
        'b',
        2,
        'A parent and its child both have a layout effect and an effect. In which order do the four lines print?',
        J`
import { useEffect, useLayoutEffect } from 'react';

function Child() {
  useEffect(() => { console.log('child effect'); });
  useLayoutEffect(() => { console.log('child layout'); });
  return <i>c</i>;
}
export default function App() {
  useEffect(() => { console.log('parent effect'); });
  useLayoutEffect(() => { console.log('parent layout'); });
  return <Child />;
}
`,
        'child layout\nparent layout\nchild effect\nparent effect',
        ['All layout effects run before any ordinary effect; within a kind, children go first.'],
      ),
      fb(
        'c',
        2,
        'Fill the blank with the hook that runs before the browser paints.',
        J`
import { ___ } from 'react';

export default function App() {
  ___(() => { console.log('before paint'); }, []);
  return <p>x</p>;
}
`,
        [['useLayoutEffect'], ['useLayoutEffect']],
        { output: 'before paint' },
        ['The ordinary effect waits for the paint. Its sibling with the same arguments runs right after React has changed the DOM, while the browser waits.'],
      ),
      mcq(
        'd',
        3,
        'When is `useLayoutEffect` the right choice over `useEffect`?',
        ['Whenever the effect must run quickly', 'When the effect must measure the page and set state before the user sees a frame', 'When the component is rendered on the server', 'When fetching data'],
        1,
        ['Which hook runs before the paint?'],
        { reasoning: 'react.dev useLayoutEffect reference: a version of useEffect that fires before the browser repaints the screen; use it to measure layout and re-render synchronously; it hurts performance (blocks painting) and does not run on the server.' },
      ),
      multi(
        'e',
        3,
        'Which statements about layout effects are true? Pick every one.',
        ['A layout effect runs before the browser paints the commit', 'A layout effect that sets state causes a re-render before the paint', 'A layout effect runs after the ordinary effects of the same commit', 'Layout effects block painting, so they should be short', '`useInsertionEffect` runs after the layout effects'],
        [0, 1, 3],
        ['Think about the order: render, layout effects, paint, effects.'],
        {
          checks: [{ files: app("import { useState, useEffect, useLayoutEffect } from 'react';\nexport default function App() {\n  const [n, setN] = useState(0);\n  console.log('render', n);\n  useLayoutEffect(() => { console.log('layout', n); if (n === 0) setN(1); }, [n]);\n  useEffect(() => { console.log('effect', n); }, [n]);\n  return <p>{n}</p>;\n}"), output: 'render 0\nlayout 0\neffect 0\nrender 1\nlayout 1\neffect 1' }],
          reasoning: 'react.dev useLayoutEffect reference: runs before the browser repaints; state updates inside it are processed synchronously before the paint; blocking painting is the stated cost.',
        },
      ),
    ],
  },
];
