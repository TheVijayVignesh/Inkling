// React Chapter 2 · Effects and refs: the checks. WORKED EXAMPLE for the React track (react-effects): copy its shape.
// predict_output states its key in verify.output (the console.log lines after the component has mounted and settled; no clicks):
// the build checks it by a real render and the app grades the learner against a real render in the browser. Every other key is
// tied to a run (verify.checks, fix/intended, filled blanks) except where verify.reasoning names the source.
import { L, app, clicks, po, mcq, multi, fb, spot } from '../lib.mjs';

const snippet = L(
  "import { useState, useEffect } from 'react';",
  '',
  'export default function TitleCounter() {',
  '  const [count, setCount] = useState(0);',
  "  console.log('render', count);",
  '  useEffect(() => {',
  '    document.title = `Clicked ${count} times`;',
  "    console.log('effect: title is', document.title);",
  '  }, [count]);',
  '  return <button onClick={() => setCount(count + 1)}>Clicked {count} times</button>;',
  '}',
);
const connect = (deps) => L("import { useState, useEffect } from 'react';", 'export default function App() {', '  const [n, setN] = useState(0);', `  useEffect(() => { console.log('connect'); }${deps});`, '  return <button onClick={() => setN(n + 1)}>{n}</button>;', '}');
const titleBug = L(
  "import { useState, useEffect } from 'react';",
  'export default function Inbox() {',
  '  const [unread, setUnread] = useState(3);',
  '  useEffect(() => {',
  '    document.title = `Inbox (${unread})`;',
  "    console.log('title:', document.title);",
  '  }, []);',
  '  return <button onClick={() => setUnread(unread - 1)}>Read one</button>;',
  '}',
);
const search = L(
  "import { useState, useEffect } from 'react';",
  'export default function Search() {',
  "  const [query, setQuery] = useState('');",
  "  const [theme, setTheme] = useState('light');",
  '  useEffect(() => {',
  "    console.log('searching for', JSON.stringify(query));",
  '  }, [___]);',
  '  return <div className={theme}>',
  '    <input value={query} onChange={(e) => setQuery(e.target.value)} />',
  "    <button onClick={() => setTheme('dark')}>Dark</button>",
  '  </div>;',
  '}',
);
const profileProbe = L(
  "import { useState, useEffect } from 'react';",
  'function Profile({ userId }) {',
  '  const [likes, setLikes] = useState(0);',
  '  useEffect(() => {',
  "    console.log('subscribe', userId);",
  "    return () => console.log('cancel', userId);",
  '  }, [userId]);',
  '  return <button id="like" onClick={() => setLikes(likes + 1)}>{likes}</button>;',
  '}',
  'export default function App() {',
  '  const [id, setId] = useState(1);',
  '  const [tick, setTick] = useState(0);',
  '  const [shown, setShown] = useState(true);',
  '  return <>',
  '    <button id="tick" onClick={() => setTick(tick + 1)}>re-render {tick}</button>',
  '    <button id="other" onClick={() => setId(2)}>other user</button>',
  '    <button id="hide" onClick={() => setShown(false)}>hide</button>',
  '    {shown && <Profile userId={id} />}',
  '  </>;',
  '}',
);

export default [
  {
    concept: 'react-effects',
    lesson: {
      mentalModel:
        'A component renders by running its body, which only works out the JSX; then React commits the result to the page. `useEffect(fn, deps)` runs `fn` after that commit, so effects are where code reaches outside React: subscriptions, timers, `document.title`, logging. The dependency array decides when it runs again: no array after every render, `[]` after the first only, `[a, b]` after the first and whenever `a` or `b` changed, compared with `Object.is`. An effect may return a cleanup, which React runs before the next run and when the component is removed.',
      snippet,
      gotcha:
        'The array must list every value from the component that the effect reads. Leave one out and the effect keeps the values of the render it last ran in: the page moves on, the effect does not. The React linter rule `react-hooks/exhaustive-deps` catches it.',
      verify: { actions: clicks(2), texts: ['Clicked 0 times', 'Clicked 1 times', 'Clicked 2 times'], output: 'render 0\neffect: title is Clicked 0 times\nrender 1\neffect: title is Clicked 1 times\nrender 2\neffect: title is Clicked 2 times' },
    },
    questions: [
      po(
        'a',
        1,
        'What does this component print when it first appears?',
        L("import { useEffect } from 'react';", 'export default function App() {', "  console.log('body start');", "  useEffect(() => { console.log('effect'); }, []);", "  console.log('body end');", '  return <h1>Ready</h1>;', '}'),
        'body start\nbody end\neffect',
        ['The whole body runs before React touches the page.'],
      ),
      mcq(
        'b',
        2,
        'A component must connect to a chat server once, when it first appears, and never again while it stays on screen, even when it re-renders. Which call does that?',
        ['`useEffect(() => connect())`', '`useEffect(() => connect(), [])`', '`connect()` at the top of the component body', '`useEffect(() => connect(), [count])`, where count changes on every click'],
        1,
        ['Which form of the second argument means "after the first render only"?'],
        {
          checks: [
            { files: app(connect('')), actions: clicks(2), output: 'connect\nconnect\nconnect' },
            { files: app(connect(', []')), actions: clicks(2), output: 'connect' },
            { files: app(connect(', [n]')), actions: clicks(2), output: 'connect\nconnect\nconnect' },
          ],
        },
      ),
      po(
        'c',
        3,
        'The effect below sets state. What does the component print before it settles?',
        L("import { useState, useEffect } from 'react';", 'export default function App() {', '  const [n, setN] = useState(0);', "  console.log('render', n);", '  useEffect(() => {', "    console.log('effect', n);", '    if (n < 2) setN(n + 1);', '  }, [n]);', '  return <p>{n}</p>;', '}'),
        'render 0\neffect 0\nrender 1\neffect 1\nrender 2\neffect 2',
        ['Setting state in an effect causes another render, and then the effect may run again.', 'The effect stops changing n once n is 2.'],
      ),
      spot(
        'd',
        3,
        'After one click the tab title should read `Inbox (2)`, but it stays `Inbox (3)`. Which line is wrong?',
        titleBug,
        [7],
        { line: 7, text: '  }, [unread]);' },
        { actions: clicks(1), output: 'title: Inbox (3)\ntitle: Inbox (2)' },
        ['Does the effect run again after unread changes?'],
      ),
      fb(
        'e',
        3,
        'Fill the blank so the search runs when the query changes, and not when only the theme changes.',
        search,
        [['query']],
        { actions: [{ input: 'input', value: 'ab' }, { click: 'button' }], output: 'searching for ""\nsearching for "ab"' },
        ['List what the effect reads, and nothing it does not read.'],
      ),
      multi(
        'f',
        4,
        'When does React call the cleanup function (`sub.cancel()`) of this effect? Pick every case.\n```jsx\nfunction Profile({ userId }) {\n  useEffect(() => {\n    const sub = subscribe(userId);\n    return () => sub.cancel();\n  }, [userId]);\n  return <Feed userId={userId} />;\n}\n```',
        ['When Profile is removed from the screen', 'When the parent passes a different userId', 'When the parent re-renders and passes the same userId', 'When Profile re-renders because some other state of its own changed', 'Before React runs the effect for the very first time'],
        [0, 1],
        ['Cleanup runs only when the effect is about to run again, or when the component goes away.'],
        { checks: [{ files: app(profileProbe), actions: [{ click: '#tick' }, { click: '#like' }, { click: '#other' }, { click: '#hide' }], output: 'subscribe 1\ncancel 1\nsubscribe 2\ncancel 2' }] },
      ),
      po(
        'g',
        4,
        'A parent hides its child from inside its own effect. What is printed?',
        L(
          "import { useState, useEffect } from 'react';",
          'function Child() {',
          '  useEffect(() => {',
          "    console.log('child effect');",
          "    return () => console.log('child cleanup');",
          '  }, []);',
          '  return <p>child</p>;',
          '}',
          'export default function App() {',
          '  const [show, setShow] = useState(true);',
          '  useEffect(() => {',
          "    console.log('app effect');",
          '    setShow(false);',
          '  }, []);',
          '  return show ? <Child /> : <p>gone</p>;',
          '}',
        ),
        'child effect\napp effect\nchild cleanup',
        ['After a commit, React runs the effects of children before the effects of their parent.', 'Removing a component runs its cleanup.'],
      ),
    ],
  },
];
