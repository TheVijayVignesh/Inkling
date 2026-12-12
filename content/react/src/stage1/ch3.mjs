// React Chapter 3 · Sharing state and composition: the checks. Same contract as the earlier chapters: predict_output keys are console
// lines after mount (no clicks; state changes start from an effect, which the prompt explains), every other key is tied to a run
// except where verify.reasoning names the react.dev page, and every mcq/multi_select choice was probed with the same code.
import { J, F, app, clicks, po, mcq, multi, fb, spot } from '../lib.mjs';

const HS = "import { useState } from 'react';\n";
const EFFECT_NOTE = '(`useEffect(fn, [])` runs `fn` once, after the first render.)';

export default [
  {
    concept: 'react-lifting-state',
    lesson: {
      mentalModel:
        'When two components must agree, move the state to their closest common parent and pass it down as props, with a callback for changes: there is then one source of truth, and everything else is computed from it. A controlled component receives its value and an `onChange` from the parent; an uncontrolled one keeps its own state. Data flows down as props, and events flow up as calls to callback props (`onPick(item)`); only the owner of the state changes it.',
      snippet: J`
import { useState } from 'react';

function Filter({ value, onChange }) {
  return <input value={value} onChange={(e) => onChange(e.target.value)} />;
}
function List({ query }) {
  const all = ['tea', 'milk', 'cocoa'];
  return <p>{all.filter((t) => t.includes(query)).join(', ')}</p>;
}
export default function App() {
  const [query, setQuery] = useState('');
  return <><Filter value={query} onChange={setQuery} /><List query={query} /></>;
}
`,
      gotcha: 'Copying a prop into state (`useState(initial)`) reads it once, so the child stops following the parent. Make the child controlled, or reset it on purpose with a `key`.',
      verify: { actions: [{ input: 'input', value: 'co' }], texts: ['tea, milk, cocoa', 'cocoa'] },
    },
    questions: [
      mcq(
        'a',
        1,
        'Which description fits a controlled component?',
        ['It keeps its value in its own state', 'Its parent owns the value and passes it down with an `onChange` callback', 'It cannot be changed by the user', 'It reads its value from the DOM when asked'],
        1,
        ['Who owns the value: the component or its parent?'],
        { reasoning: 'react.dev <input> reference, "Controlling an input with a state variable": a controlled input gets its value from a prop and reports changes through onChange; an uncontrolled one keeps its own state.' },
      ),
      fb(
        'b',
        1,
        'Fill the blank so that the second button opens its own panel and closes the other.',
        J`
import { useState } from 'react';

function Panel({ title, isOpen, onShow }) {
  return <section><button onClick={onShow}>{title}</button>{isOpen && <p>about {title}</p>}</section>;
}
export default function App() {
  const [active, setActive] = useState(0);
  return <>
    <Panel title="Tea" isOpen={active === 0} onShow={() => setActive(0)} />
    <Panel title="Cake" isOpen={active === 1} onShow={() => ___(1)} />
  </>;
}
`,
        [['setActive']],
        { actions: [{ click: 'section ~ section button' }], texts: ['Teaabout TeaCake', 'TeaCakeabout Cake'] },
        ['Which function changes the value that the whole accordion depends on?'],
      ),
      spot(
        'c',
        2,
        'Typing in the field crashes the page instead of updating the text. Which line is wrong?',
        J`
import { useState } from 'react';

function Field({ value, onChange }) {
  return <input value={value} onChange={(e) => onChange(e)} />;
}
export default function App() {
  const [text, setText] = useState('hi');
  return <><Field value={text} onChange={setText} /><p>[{text}]</p></>;
}
`,
        [4, 8],
        { line: 4, text: '  return <input value={value} onChange={(e) => onChange(e.target.value)} />;' },
        { actions: [{ input: 'input', value: 'bye' }], texts: ['[hi]', '[bye]'] },
        ['What does the parent\'s callback expect to receive?'],
      ),
      po(
        'd',
        2,
        `The child tells the parent when it is ready, and the parent changes its state. What is printed? ${EFFECT_NOTE}`,
        J`
import { useState, useEffect } from 'react';

function Child({ onReady }) {
  console.log('child');
  useEffect(() => { onReady(); }, []);
  return <i>child</i>;
}
export default function App() {
  const [n, setN] = useState(0);
  console.log('parent', n);
  return <Child onReady={() => setN(1)} />;
}
`,
        'parent 0\nchild\nparent 1\nchild',
        ['A parent render renders its children again.'],
      ),
      multi(
        'e',
        3,
        'Which statements about lifting state up are true? Pick every one.',
        ['The state goes in the closest component that contains every component that needs it', 'A child changes the parent\'s state by calling a function the parent passed down', 'A child can assign directly to a prop to change the parent\'s value', 'After lifting, each child should keep its own copy to stay fast'],
        [0, 1],
        ['Which direction does data flow, and which direction do events flow?'],
        { reasoning: 'react.dev Sharing State Between Components: lift state to the closest common parent, pass it down as props and pass event handlers down so children can request changes ("inverse data flow"); props are read-only (Keeping Components Pure).' },
      ),
    ],
  },

  {
    concept: 'react-context',
    lesson: {
      mentalModel:
        'Context passes a value to a whole subtree without props. `createContext(default)` makes it, `<Ctx value={x}>` provides the value to everything inside, and `useContext(Ctx)` (or `use(Ctx)`) reads the nearest provider above the component. With no provider above, the default is used silently. Put state in a provider component that renders `children`, and pass the value and the setter. Use context for things many components need and that change rarely.',
      snippet: J`
import { createContext, useContext } from 'react';
const Lang = createContext('en');
const hello = { en: 'Hello', fr: 'Bonjour' };

function Hi() { return <p>{hello[useContext(Lang)]}</p>; }
export default function App() {
  return <><Hi /><Lang value="fr"><Hi /></Lang></>;
}
`,
      gotcha: 'A component outside the provider quietly gets the default value, and no error tells you. If the default looks like a real value the bug is invisible; a default of `null` makes a missing provider crash loudly.',
      verify: { text: 'HelloBonjour' },
    },
    questions: [
      mcq(
        'a',
        1,
        'A component calls `useContext(ThemeContext)`, but no provider for it is above it in the tree. What does it get?',
        ['An error', '`undefined`', '`null`', 'The default value passed to `createContext`'],
        3,
        ['What is the argument of `createContext` for?'],
        { checks: [{ files: app("import { createContext, useContext } from 'react';\nconst ThemeContext = createContext('light');\nexport default function App() { return <p>{useContext(ThemeContext)}</p>; }"), text: 'light' }] },
      ),
      po(
        'b',
        2,
        'Providers nest. What does each `Show` print?',
        J`
import { createContext, useContext } from 'react';
const Color = createContext('gray');

function Show({ id }) {
  console.log(id, useContext(Color));
  return null;
}
export default function App() {
  return <>
    <Show id="a" />
    <Color value="red"><Show id="b" /><Color value="blue"><Show id="c" /></Color></Color>
  </>;
}
`,
        'a gray\nb red\nc blue',
        ['Each component reads the closest provider above it.'],
      ),
      fb(
        'c',
        2,
        'Fill the blank (React 19) so that everything inside gets the value `dark`.',
        J`
import { createContext, useContext } from 'react';
const ThemeContext = createContext('light');

function Label() { return <b>{useContext(ThemeContext)}</b>; }
export default function App() {
  return <ThemeContext ___="dark"><Label /></ThemeContext>;
}
`,
        [['value']],
        { text: 'dark' },
        ['Which attribute carries the data of a provider?'],
      ),
      spot(
        'd',
        2,
        'The heading says `Hi, guest` but the user is Ada. Which line is wrong?',
        J`
import { createContext, useContext } from 'react';
const User = createContext('guest');

function Header() { return <h1>Hi, {useContext(User)}</h1>; }
export default function App() {
  return <><Header /><User value="Ada"><p>page</p></User></>;
}
`,
        [6],
        { line: 6, text: '  return <User value="Ada"><Header /><p>page</p></User>;' },
        { text: 'Hi, Adapage' },
        ['Is `Header` inside the provider?'],
      ),
      multi(
        'e',
        3,
        'Which statements about context are true? Pick every one.',
        ['`useContext` reads the closest provider above the component', 'With no provider above, the default value is used', 'When the provider\'s value changes, the components that read it render again', 'A child can use context to pass a value up to its parent', 'Providers of the same context cannot be nested'],
        [0, 1, 2],
        ['Which direction does context carry data?'],
        { checks: [{ files: app("import { createContext, useContext } from 'react';\nconst C = createContext('d');\nfunction S() { console.log(useContext(C)); return null; }\nexport default function App() { return <><S /><C value=\"a\"><S /><C value=\"b\"><S /></C></C></>; }"), output: 'd\na\nb' }], reasoning: 'react.dev useContext reference: reads the context value from the closest provider above (or the default); React re-renders every component that reads a context when its value changes (Object.is); context flows down only.' },
      ),
      mcq(
        'f',
        3,
        'Which of these can be called after an early `return` (under a condition) without breaking the Rules of Hooks?',
        ['`use(ThemeContext)`', '`useState(0)`', '`useEffect(fn)`', '`useRef(null)`'],
        0,
        ['One of them is documented as the exception to the "top level only" rule.'],
        { checks: [{ files: app("import { createContext, use } from 'react';\nconst T = createContext('t');\nfunction C({ show }) {\n  if (!show) return null;\n  return <b>{use(T)}</b>;\n}\nexport default function App() { return <><C show={false} /><C show /></>; }"), text: 't' }], reasoning: 'react.dev use reference: "Unlike React Hooks, use can be called within loops and conditional statements like if."' },
      ),
    ],
  },

  {
    concept: 'react-context-performance',
    lesson: {
      mentalModel:
        'When a provider\'s value changes (by `Object.is`), every component that reads that context renders again, wherever it is. An object written inline as the value is new on every provider render, so every provider render re-renders every consumer. Keep the value stable with `useMemo`, split the state and its setter into two contexts so dispatch-only components are left alone, and keep fast-changing state out of context. Elements the provider receives as `children` keep their identity, so the provider\'s own state changes do not re-render them.',
      snippet: J`
import { createContext, useContext, useMemo, useState } from 'react';
const Ctx = createContext(null);

function Provider({ children }) {
  const [theme, setTheme] = useState('light');
  const [noise, setNoise] = useState(0);
  const value = useMemo(() => ({ theme }), [theme]);
  return <Ctx value={value}>
    <button onClick={() => setNoise(noise + 1)}>noise {noise}</button><button onClick={() => setTheme('dark')}>theme</button>{children}
  </Ctx>;
}
function Consumer() { console.log('consumer'); return <b>{useContext(Ctx).theme}</b>; }
export default function App() { return <Provider><Consumer /></Provider>; }
`,
      gotcha: 'An inline `value={{ ... }}` works and quietly re-renders the whole consumer tree on every provider render. The symptom is slowness, not an error: measure render counts before and after.',
      verify: { actions: [{ click: 'button' }, { click: 'button ~ button' }], texts: ['noise 0themelight', 'noise 1themelight', 'noise 1themedark'], output: 'consumer\nconsumer' },
    },
    questions: [
      mcq(
        'a',
        1,
        'A provider has some unrelated state of its own. Its value is written inline: `value={{ theme }}`. What happens to the consumers when that unrelated state changes?',
        ['They render again, because the value is a new object', 'Nothing: the theme did not change', 'They are removed and recreated', 'Only the consumers that read `theme` render again'],
        0,
        ['How does React decide whether a context value has changed?'],
        { checks: [{ files: app("import { createContext, useContext, useState } from 'react';\nconst Ctx = createContext(null);\nfunction C() { console.log('consumer'); return <i>{useContext(Ctx).theme}</i>; }\nfunction P({ children }) {\n  const [n, setN] = useState(0);\n  const theme = 'dark';\n  return <Ctx value={{ theme }}><button onClick={() => setN(n + 1)}>{n}</button>{children}</Ctx>;\n}\nexport default function App() { return <P><C /></P>; }"), actions: clicks(1), output: 'consumer\nconsumer' }] },
      ),
      fb(
        'b',
        2,
        'Fill the blank so that the value is recreated only when `theme` changes.',
        J`
import { createContext, useContext, useMemo, useState } from 'react';
const Ctx = createContext(null);

function Provider({ children }) {
  const [theme] = useState('light');
  const [noise, setNoise] = useState(0);
  const value = useMemo(() => ({ theme }), [___]);
  return <Ctx value={value}><button onClick={() => setNoise(noise + 1)}>{noise}</button>{children}</Ctx>;
}
function Consumer() { console.log('consumer'); return <b>{useContext(Ctx).theme}</b>; }
export default function App() { return <Provider><Consumer /></Provider>; }
`,
        [['theme']],
        { actions: clicks(1), output: 'consumer' },
        ['What does the function inside `useMemo` read?'],
      ),
      spot(
        'c',
        2,
        'Every click on the noise button makes the consumer print again. Which line is wrong?',
        J`
import { createContext, useContext, useMemo, useState } from 'react';
const Ctx = createContext(null);

function Provider({ children }) {
  const [theme] = useState('light');
  const [noise, setNoise] = useState(0);
  const value = { theme };
  return <Ctx value={value}><button onClick={() => setNoise(noise + 1)}>{noise}</button>{children}</Ctx>;
}
function Consumer() { console.log('consumer'); return <b>{useContext(Ctx).theme}</b>; }
export default function App() { return <Provider><Consumer /></Provider>; }
`,
        [7],
        { line: 7, text: '  const value = useMemo(() => ({ theme }), [theme]);' },
        { actions: clicks(1), output: 'consumer' },
        ['Is `value` the same object on every render?'],
      ),
      po(
        'd',
        3,
        `The provider re-renders once after mount because its own state changes. What is printed? ${EFFECT_NOTE}`,
        J`
import { createContext, useContext, useState, useEffect } from 'react';
const Ctx = createContext(null);

function Provider({ children }) {
  const [n, setN] = useState(0);
  useEffect(() => { setN(1); }, []);
  return <Ctx value={{ label: 'x' }}>{children}</Ctx>;
}
function Consumer() {
  console.log('consumer', useContext(Ctx).label);
  return null;
}
export default function App() { return <Provider><Consumer /></Provider>; }
`,
        'consumer x\nconsumer x',
        ['Is the `value` object the same one after the provider renders again?'],
      ),
      mcq(
        'e',
        3,
        `The provider's state changes. Which of \`Inside\` and \`Outside\` render again?\n${F(J`
function Provider({ children }) {
  const [n, setN] = useState(0);
  return <><button onClick={() => setN(n + 1)}>{n}</button><Inside />{children}</>;
}
// <Provider><Outside /></Provider>
`)}`,
        ['Both', 'Neither', 'Only `Inside`', 'Only `Outside`'],
        2,
        ['Who created each element: the provider, or the component that wrote `<Provider>...</Provider>`?'],
        { checks: [{ files: app(`${HS}function Inside() { console.log('inside'); return <i>i</i>; }\nfunction Outside() { console.log('outside'); return <i>o</i>; }\nfunction Provider({ children }) {\n  const [n, setN] = useState(0);\n  return <><button onClick={() => setN(n + 1)}>{n}</button><Inside />{children}</>;\n}\nexport default function App() { return <Provider><Outside /></Provider>; }`), actions: clicks(2), output: 'inside\noutside\ninside\ninside' }] },
      ),
      multi(
        'f',
        3,
        'Which of these reduce needless consumer renders? Pick every one.',
        ['Wrapping the context value in `useMemo`', 'Putting the state and its setter in two separate contexts', 'Writing the value inline in the provider\'s JSX', 'Replacing `children` by components written directly inside the provider\'s JSX', 'Keeping a value that changes on every keystroke out of context'],
        [0, 1, 4],
        ['Which options keep the value stable, or keep it from changing often?'],
        { reasoning: 'react.dev useContext reference, "Optimizing re-renders when passing objects and functions": memoise the value with useMemo; react.dev Scaling Up with Reducer and Context: separate contexts for state and dispatch; React re-renders consumers whenever the value changes by Object.is.' },
      ),
    ],
  },

  {
    concept: 'react-reducers',
    lesson: {
      mentalModel:
        '`useReducer(reducer, initial)` returns `[state, dispatch]`. Handlers do not set state: they `dispatch(action)`, a description of what happened, and React calls `reducer(state, action)`; the value returned is the next state. The reducer is pure: it never mutates the state, returns a new value from every branch, and returns the same state for "no change". Name actions after events (`added`, `cleared`), end the `switch` with a `default` that throws, and share `state` and `dispatch` through context for state many components use.',
      snippet: J`
import { useReducer } from 'react';
function reducer(state, action) {
  switch (action.type) {
    case 'added': return { items: [...state.items, action.text] };
    case 'cleared': return { items: [] };
    default: throw Error('Unknown action: ' + action.type);
  }
}
export default function App() {
  const [state, dispatch] = useReducer(reducer, { items: [] });
  return <>
    <button onClick={() => dispatch({ type: 'added', text: 'x' })}>add</button>
    <button onClick={() => dispatch({ type: 'cleared' })}>clear</button>
    <p>{state.items.length}</p>
  </>;
}
`,
      gotcha: 'A reducer that mutates (`state.push(x); return state`) returns the same object, so React skips the render; a `case` with no `return` makes the next state `undefined`. Return a new value from every branch.',
      verify: { actions: [{ click: 'button' }, { click: 'button' }, { click: 'button ~ button' }], texts: ['addclear0', 'addclear1', 'addclear2', 'addclear0'] },
    },
    questions: [
      mcq(
        'a',
        1,
        'In a reducer-based component, what should an action describe?',
        ['The new value of the state', 'What happened, such as `{ type: "added", text }`', 'Which component to render next', 'Which line of the reducer to run'],
        1,
        ['The reducer decides how the state changes. What does it need to know?'],
        { reasoning: 'react.dev Extracting State Logic into a Reducer: "actions describe what the user just did", and the reducer specifies how the state updates in response; name action types after what happened.' },
      ),
      fb(
        'b',
        2,
        'Fill the blank with the action type the reducer handles.',
        J`
import { useReducer } from 'react';

function reducer(state, action) {
  if (action.type === 'added') return [...state, action.text];
  return state;
}
export default function App() {
  const [items, dispatch] = useReducer(reducer, []);
  return <><button onClick={() => dispatch({ type: ___, text: 'x' })}>add</button><p>{items.join(',')}</p></>;
}
`,
        [["'added'", '"added"']],
        { actions: clicks(2), texts: ['add', 'addx', 'addx,x'] },
        ['Compare the string in the `if` with the one that is dispatched.'],
      ),
      spot(
        'c',
        2,
        'After clicking add the list on screen is still empty. Which line is wrong?',
        J`
import { useReducer } from 'react';

function reducer(state, action) {
  switch (action.type) {
    case 'added': state.push(action.text); return state;
    default: throw Error('Unknown action: ' + action.type);
  }
}
export default function App() {
  const [items, dispatch] = useReducer(reducer, []);
  return <><button onClick={() => dispatch({ type: 'added', text: 'x' })}>add</button><p>{items.join(',')}</p></>;
}
`,
        [5],
        { line: 5, text: "    case 'added': return [...state, action.text];" },
        { actions: clicks(1), texts: ['add', 'addx'] },
        ['Does React see a different array after the dispatch?'],
      ),
      spot(
        'd',
        3,
        'Clicking add crashes the page. Which line is wrong?',
        J`
import { useReducer } from 'react';

function reducer(state, action) {
  switch (action.type) {
    case 'added': [...state, action.text]; break;
    default: throw Error('Unknown action: ' + action.type);
  }
}
export default function App() {
  const [items, dispatch] = useReducer(reducer, []);
  return <><button onClick={() => dispatch({ type: 'added', text: 'x' })}>add</button><p>{items.join(',')}</p></>;
}
`,
        [5],
        { line: 5, text: "    case 'added': return [...state, action.text];" },
        { actions: clicks(1), texts: ['add', 'addx'] },
        ['What does the function return after this `case`?'],
      ),
      po(
        'e',
        3,
        `Two actions are dispatched in one effect. What is printed? ${EFFECT_NOTE}`,
        J`
import { useReducer, useEffect } from 'react';

function reducer(n, action) {
  console.log('reduce', action, n);
  return n + 1;
}
export default function App() {
  const [n, dispatch] = useReducer(reducer, 0);
  useEffect(() => { dispatch('a'); dispatch('b'); }, []);
  console.log('render', n);
  return <p>{n}</p>;
}
`,
        'render 0\nreduce a 0\nreduce b 1\nrender 2',
        ['The reducer runs when React processes the queued actions, one after another.'],
      ),
      multi(
        'f',
        3,
        'Which of these are true of a reducer? Pick every one.',
        ['It must not change the state it receives', 'It receives the current state and the action', 'It may send a network request while computing the next state', 'It should return the next state from every branch', 'It should stamp each action with `Date.now()` so it is unique'],
        [0, 1, 3],
        ['Think of it as a pure function.'],
        { reasoning: 'react.dev useReducer reference, "Caveats": the reducer must be pure (no mutation, no side effects such as requests) and return the next state; Strict Mode calls it twice in development to check this.' },
      ),
    ],
  },

  {
    concept: 'react-custom-hooks',
    lesson: {
      mentalModel:
        'A custom hook is an ordinary function named `useSomething` that calls other hooks and returns what a component needs: it shares code, not state, so every call gets its own state inside the calling component. Wrap an effect with its cleanup in a hook so components use it in one line. React finds each hook\'s state by the order of the calls, so the Rules of Hooks apply: call hooks only at the top level of a component or custom hook, never in conditions, loops, nested functions or after an early return, and never from ordinary functions or event handlers.',
      snippet: J`
import { useState } from 'react';
function useCounter(step) {
  const [n, setN] = useState(0);
  return { n, inc: () => setN(n + step) };
}
function Counter({ step }) {
  const { n, inc } = useCounter(step);
  return <button onClick={inc}>+{step}: {n}</button>;
}
export default function App() {
  return <><Counter step={1} /><Counter step={5} /></>;
}
`,
      gotcha: 'A hook under a condition changes the number of hooks between renders and React stops with "Rendered more hooks than during the previous render" (or "fewer", after an early return). Put the condition inside the hook, or in a child component.',
      verify: { actions: [{ click: 'button' }, { click: 'button ~ button' }], texts: ['+1: 0+5: 0', '+1: 1+5: 0', '+1: 1+5: 5'] },
    },
    questions: [
      mcq(
        'a',
        1,
        'Where may a component call a hook such as `useState`?',
        ['Inside an `if` that checks a prop', 'Inside an event handler', 'At the top level of the component or of another hook', 'Inside a regular helper function called from the component'],
        2,
        ['React finds hooks by the order of the calls. What keeps that order the same?'],
        { reasoning: 'react.dev Rules of Hooks: "Only call Hooks at the top level" (not in loops, conditions, nested functions or event handlers) and "Only call Hooks from React functions" (components or custom hooks).' },
      ),
      fb(
        'b',
        2,
        'Fill both blanks with the name of the custom hook.',
        J`
import { useState } from 'react';

function ___() {
  const [on, setOn] = useState(false);
  return [on, () => setOn(!on)];
}
export default function App() {
  const [open, toggle] = ___();
  return <button onClick={toggle}>{open ? 'open' : 'closed'}</button>;
}
`,
        [['useToggle'], ['useToggle']],
        { actions: clicks(1), texts: ['closed', 'open'] },
        ['The name must start with `use`, and both places must use the same name.'],
      ),
      spot(
        'c',
        2,
        'Clicking the button never changes the label. Which line is wrong?',
        J`
import { useState } from 'react';
function useToggle() { let on = false; return [on, () => { on = !on; }]; }
export default function App() {
  const [open, toggle] = useToggle();
  return <button onClick={toggle}>{open ? 'open' : 'closed'}</button>;
}
`,
        [2],
        { line: 2, text: 'function useToggle() { const [v, setV] = useState(false); return [v, () => setV(!v)]; }' },
        { actions: clicks(1), texts: ['closed', 'open'] },
        ['Does React know when the variable changes, and does it survive the next render?'],
      ),
      po(
        'd',
        2,
        'Two custom hooks are called from one component. In which order is everything printed?',
        J`
function useA() { console.log('useA'); return 1; }
function useB() { console.log('useB'); return 2; }

function Show() {
  const a = useA();
  console.log('render');
  const b = useB();
  return <p>{a + b}</p>;
}
export default function App() { return <Show />; }
`,
        'useA\nrender\nuseB',
        ['A hook is a function call: it runs where it is written.'],
      ),
      mcq(
        'e',
        3,
        'Two components both call `useToggle()`. The user changes the toggle in the first one. What happens in the second?',
        ['It changes too, because they share the hook\'s state', 'It re-renders but keeps its own value', 'It keeps its own value and does not render', 'It crashes'],
        2,
        ['What does a call of a hook get: shared state or its own?'],
        { checks: [{ files: app(`${HS}function useToggle() { const [on, setOn] = useState(false); return [on, () => setOn(!on)]; }\nfunction T({ id }) { const [on, toggle] = useToggle(); console.log('render', id); return <button onClick={toggle}>{id}{String(on)}</button>; }\nexport default function App() { return <><T id="a" /><T id="b" /></>; }`), actions: clicks(1), output: 'render a\nrender b\nrender a', texts: ['afalsebfalse', 'atruebfalse'] }] },
      ),
      multi(
        'f',
        3,
        'Which of these break the Rules of Hooks? Pick every one.',
        ['Calling `useState` inside an `if`', 'Calling a hook after an early `return`', 'Calling `useState` inside a `for` loop', 'Calling `useState` at the top of a custom hook named `useCounter`', 'Calling two different hooks one after the other at the top of a component'],
        [0, 1, 2],
        ['Which options can change how many hooks run, or their order, between renders?'],
        { reasoning: 'react.dev Rules of Hooks: do not call hooks inside conditions or loops, or after a conditional return; top-level calls in components and custom hooks are fine.' },
      ),
    ],
  },

  {
    concept: 'react-composition',
    lesson: {
      mentalModel:
        'Components compose by passing JSX: `children` for one slot, element props for several (`footer={<Buy />}`), and function props (render props) when the caller decides how one piece looks but the component decides what and when. Components that only make sense together can share state through context (compound components). `createPortal(children, node)` draws children into another DOM node while they stay in the React tree, so events and context follow the React parents, not the DOM parents.',
      snippet: J`
function Card({ title, footer, children }) {
  return <section>
    <h2>{title}</h2>
    {children}
    <footer>{footer}</footer>
  </section>;
}
export default function App() {
  return <Card title="Tea" footer={<button>buy</button>}>
    <p>Green, 4 euro</p>
  </Card>;
}
`,
      gotcha: 'A click inside a portal bubbles to the React parent, not the DOM parent: a row that opens on click, or a "click outside" handler, fires for clicks in the modal. Stop propagation at the portal\'s root.',
      verify: { text: 'TeaGreen, 4 eurobuy' },
    },
    questions: [
      mcq(
        'a',
        1,
        'A `Card` accepts a `footer` prop and draws it at the bottom. Which line gives it a Buy button?',
        ['`<Card footer="<button>buy</button>" />`', '`<Card footer=button />`', '`<Card footer={buy} />`, where `buy` is the text "buy"', '`<Card footer={<button>buy</button>} />`'],
        3,
        ['A prop can hold JSX, which is a value like any other.'],
        { checks: [{ files: app("function Card({ footer }) { return <section>{footer}</section>; }\nexport default function App() { return <Card footer={<button>buy</button>} />; }"), html: '<div id="root"><section><button>buy</button></section></div>' }], reasoning: 'react.dev Passing Props to a Component, "Passing JSX as children": JSX is a value that can be passed in props; the string form renders as text, not as a button.' },
      ),
      fb(
        'b',
        2,
        'Fill the blank so that the list draws every item with the function it was given.',
        J`
function List({ items, renderItem }) {
  return <ul>{items.map((x) => <li key={x}>{renderItem(___)}</li>)}</ul>;
}
export default function App() {
  return <List items={['tea', 'milk']} renderItem={(s) => <b>{s}</b>} />;
}
`,
        [['x']],
        { text: 'teamilk' },
        ['What should the render function be called with, for each item?'],
      ),
      spot(
        'c',
        2,
        'Clicking `close` in the modal also prints `row opened`. The modal must stay inside the row. Which line is wrong?',
        J`
import { createPortal } from 'react-dom';

function Modal() {
  return createPortal(<div><button onClick={() => console.log('close')}>close</button></div>, document.body);
}
export default function App() {
  return <div onClick={() => console.log('row opened')}><Modal /></div>;
}
`,
        [4],
        { line: 4, text: "  return createPortal(<div onClick={(e) => e.stopPropagation()}><button onClick={() => console.log('close')}>close</button></div>, document.body);" },
        { actions: clicks(1), output: 'close' },
        ['Events bubble along the React tree, even through a portal.'],
      ),
      po(
        'd',
        2,
        'A render prop is called once per item. What is printed?',
        J`
function List({ items, renderItem }) {
  console.log('list');
  return <ul>{items.map((x) => <li key={x}>{renderItem(x)}</li>)}</ul>;
}
export default function App() {
  console.log('app');
  return <List items={['a', 'b']} renderItem={(x) => { console.log('item', x); return x; }} />;
}
`,
        'app\nlist\nitem a\nitem b',
        ['The function runs when the list calls it.'],
      ),
      mcq(
        'e',
        3,
        'A button is rendered through `createPortal` into `document.body`. The component that rendered the portal sits inside `<div onClick={...}>`. The button is clicked. Does the div\'s handler run?',
        ['No: the button is not inside the div in the DOM', 'Yes: events bubble along the React tree', 'Only if the portal target is inside the div', 'Only for keyboard events'],
        1,
        ['Where does the portal sit in the React tree?'],
        { checks: [{ files: app("import { createPortal } from 'react-dom';\nfunction P() { return createPortal(<button onClick={() => console.log('button')}>b</button>, document.body); }\nexport default function App() { return <div onClick={() => console.log('div')}><P /></div>; }"), actions: clicks(1), output: 'button\ndiv' }] },
      ),
      multi(
        'f',
        3,
        'Which statements about portals are true? Pick every one.',
        ['The children are placed in another DOM node', 'Context from the component that renders the portal still reaches the children', 'Events from the children bubble to the React parent', 'The children are no longer part of the React tree', 'Portals can only be used for modals'],
        [0, 1, 2],
        ['What does a portal change: where nodes go in the DOM, or where components sit in the React tree?'],
        {
          checks: [{ files: app("import { createContext, useContext } from 'react';\nimport { createPortal } from 'react-dom';\nconst C = createContext('none');\nfunction In() { return <i>{useContext(C)}</i>; }\nexport default function App() { return <C value=\"yes\">{createPortal(<In />, document.body)}</C>; }"), text: 'yes' }],
          reasoning: 'react.dev createPortal reference: a portal only changes the physical placement of the DOM node; the portal content stays in the React tree, so context works and events propagate to React parents.',
        },
      ),
    ],
  },
];
