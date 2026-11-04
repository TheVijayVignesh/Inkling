// React Chapter 2 · Effects and refs: lesson steps. WORKED EXAMPLE for the React track (react-effects, overnight engine worker,
// 2026-11-10): copy its shape. Every code sample is rendered by build-stage1.mjs on React 19.3's development build in jsdom
// (content/tools/reactrun.mjs) and must show what its `verify` says; a sample without `verify` must render without an uncaught
// error or a React warning. Facts checked against react.dev: Synchronizing with Effects, useEffect, Lifecycle of Reactive Effects.
import { L, app, clicks, guess, explain, watch, gotcha, recap, learn, api } from '../lib.mjs';

export const sources = {
  'react-effects': [
    learn('synchronizing-with-effects', 'Synchronizing with Effects'),
    api('react/useEffect', 'useEffect'),
    learn('lifecycle-of-reactive-effects', 'Lifecycle of Reactive Effects'),
    learn('you-might-not-need-an-effect', 'You Might Not Need an Effect'),
  ],
};

const guessCode = L(
  "import { useEffect } from 'react';",
  '',
  'export default function App() {',
  "  useEffect(() => { console.log('B'); });",
  "  console.log('A');",
  '  return <p>Hello</p>;',
  '}',
);
const afterCommit = L(
  "import { useEffect } from 'react';",
  '',
  'export default function App() {',
  "  console.log('render: no <p> on screen yet');",
  '  useEffect(() => {',
  "    console.log('effect: the screen shows', document.querySelector('p').textContent);",
  '  });',
  '  return <p>Saved</p>;',
  '}',
);
const depsCode = L(
  "import { useState, useEffect } from 'react';",
  '',
  'export default function App() {',
  '  const [n, setN] = useState(0);',
  '  const [other, setOther] = useState(0);',
  "  useEffect(() => { console.log('every render'); });",
  "  useEffect(() => { console.log('first render only'); }, []);",
  "  useEffect(() => { console.log('n changed:', n); }, [n]);",
  '  return <>',
  '    <button onClick={() => setN(n + 1)}>n is {n}</button>',
  '    <button onClick={() => setOther(other + 1)}>other is {other}</button>',
  '  </>;',
  '}',
);
const cleanupCode = L(
  "import { useState, useEffect } from 'react';",
  'function Chat({ room }) {',
  '  useEffect(() => {',
  "    console.log('connect to', room);",
  "    return () => console.log('disconnect from', room);",
  '  }, [room]);',
  '  return <p>Room: {room}</p>;',
  '}',
  'export default function App() {',
  "  const [room, setRoom] = useState('general');",
  '  const [open, setOpen] = useState(true);',
  '  return <>',
  "    <button onClick={() => setRoom('music')}>Switch</button> <button onClick={() => setOpen(false)}>Close</button>",
  '    {open && <Chat room={room} />}',
  '  </>;',
  '}',
);
const staleCode = L(
  "import { useState, useEffect } from 'react';",
  'function Greeting({ name }) {',
  '  useEffect(() => {',
  "    console.log('sending a greeting to', name);",
  '  }, []); // name is missing from the list',
  '  return <p>Hello, {name}</p>;',
  '}',
  'export default function App() {',
  "  const [name, setName] = useState('Ada');",
  '  return <>',
  "    <button onClick={() => setName('Bo')}>Switch</button>",
  '    <Greeting name={name} />',
  '  </>;',
  '}',
);

export default {
  'react-effects': [
    guess(
      'Both lines print when the component first appears. In which order?',
      guessCode,
      ['A, then B', 'B, then A', 'Only A: the effect waits for a click'],
      0,
      'A comes first. The body of a component runs while React renders it; React runs the effect only after it has put the result on the screen, so B comes second. An effect needs no click: it runs after the first render too.',
      { output: 'A\nB', text: 'Hello' },
    ),
    explain(
      'Render first, effect after the commit',
      'React shows a component in two phases. Render: React calls your function, which only works out the JSX. Commit: React changes the page to match. `useEffect(fn)` asks React to call `fn` after the commit. That is why the effect can read the finished page: the `<p>` exists when the effect runs, but not while the body is still running. Rendering must stay pure (no timers, network calls or page changes in the body), so code that reaches outside React, such as a subscription, a timer or `document.title`, belongs in an effect.',
      afterCommit,
      { output: 'render: no <p> on screen yet\neffect: the screen shows Saved' },
    ),
    explain(
      'The dependency array',
      'The second argument decides when the effect runs again. No array: after every render. `[]`: after the first render only. `[n]`: after the first render, then after any render in which `n` changed; React compares each value with the one from the last render using `Object.is`. Click "other" in this example: only "every render" prints, because `n` did not change. Click "n": "every render" and "n changed: 1" print. The array lists the values from the component that the effect reads; it is not a list of events to react to.',
      depsCode,
      { actions: [{ click: 'button ~ button' }, { click: 'button' }], output: 'every render\nfirst render only\nn changed: 0\nevery render\nevery render\nn changed: 1' },
    ),
    explain(
      'Cleanup: undoing what the effect did',
      'An effect may return a function: the cleanup. React calls it before it runs the effect again with new values, and once more when the component leaves the screen. Here, switching rooms prints "disconnect from general" and then "connect to music": the old connection is closed before the new one opens. Closing the chat prints "disconnect from music". Every subscription, timer or listener an effect starts needs a cleanup that stops it. Order in a tree: effects run children first, then the parent; when a tree is removed, cleanups run parent first, then children.',
      cleanupCode,
      { actions: [{ click: 'button' }, { click: 'button ~ button' }], output: 'connect to general\ndisconnect from general\nconnect to music\ndisconnect from music' },
    ),
    watch('Render the snippet and click the button twice. Each click prints "render" first and the effect line second, and the tab title (set by the effect) follows the count.'),
    gotcha(
      'A value missing from the dependency array is a classic bug. Click Switch: the page says "Hello, Bo", but no greeting goes to Bo, because the effect ran once with the first render\'s `name` and the empty list tells React never to run it again. List every value from the component that the effect reads (`[name]`); the React linter rule `react-hooks/exhaustive-deps` flags the missing one.',
      staleCode,
      { actions: clicks(1), texts: ['SwitchHello, Ada', 'SwitchHello, Bo'], output: 'sending a greeting to Ada' },
    ),
    recap(
      'The component body renders; React commits the result to the page and then runs the effects.',
      'No array: after every render. `[]`: after the first. `[a, b]`: after the first and whenever `a` or `b` changed (`Object.is`).',
      'The cleanup runs before the next run of the effect and when the component is removed.',
      'List every value the effect reads in its array; a missing one leaves the effect working with old values.',
    ),
  ],
};
