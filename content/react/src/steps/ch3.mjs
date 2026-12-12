// React Chapter 3 · Sharing state and composition: lesson steps. Assumes JavaScript Chapters 0-3 and React Chapters 0-2. Every sample is
// rendered by build-stage1.mjs on React 19.3's development build in jsdom. Facts checked against react.dev: Sharing State Between
// Components, Passing Data Deeply with Context, Scaling Up with Reducer and Context, Extracting State Logic into a Reducer,
// Reusing Logic with Custom Hooks, createContext, use, createPortal.
import { J, clicks, guess, explain, watch, gotcha, recap, learn, api } from '../lib.mjs';

export const sources = {
  'react-lifting-state': [learn('sharing-state-between-components', 'Sharing State Between Components'), learn('thinking-in-react', 'Thinking in React'), api('react-dom/components/input', '<input> (controlled and uncontrolled)')],
  'react-context': [learn('passing-data-deeply-with-context', 'Passing Data Deeply with Context'), api('react/createContext', 'createContext'), api('react/useContext', 'useContext'), api('react/use', 'use')],
  'react-context-performance': [api('react/useContext', 'useContext (optimizing re-renders)'), api('react/useMemo', 'useMemo'), learn('scaling-up-with-reducer-and-context', 'Scaling Up with Reducer and Context')],
  'react-reducers': [learn('extracting-state-logic-into-a-reducer', 'Extracting State Logic into a Reducer'), api('react/useReducer', 'useReducer'), learn('scaling-up-with-reducer-and-context', 'Scaling Up with Reducer and Context')],
  'react-custom-hooks': [learn('reusing-logic-with-custom-hooks', 'Reusing Logic with Custom Hooks'), { title: 'react.dev: Rules of Hooks', url: 'https://react.dev/reference/rules/rules-of-hooks' }],
  'react-composition': [learn('passing-props-to-a-component#passing-jsx-as-children', 'Passing JSX as children'), api('react-dom/createPortal', 'createPortal'), learn('passing-data-deeply-with-context', 'Passing Data Deeply with Context')],
};

export default {
  'react-lifting-state': [
    guess('Click Tea, then click Cake. What is open?', J`
import { useState } from 'react';

function Panel({ title }) {
  const [open, setOpen] = useState(false);
  return <section><button onClick={() => setOpen(true)}>{title}</button>{open && <p>about {title}</p>}</section>;
}
export default function App() {
  return <><Panel title="Tea" /><Panel title="Cake" /></>;
}
`, ['Only Cake', 'Both Tea and Cake', 'Neither'], 1, 'Each panel keeps its own `open`, and neither can see the other. A rule such as "only one panel at a time" needs one place that knows about both.', { actions: [{ click: 'button' }, { click: 'section ~ section button' }], texts: ['TeaCake', 'Teaabout TeaCake', 'Teaabout TeaCakeabout Cake'] }),
    explain(
      'Lift the state to the parent',
      'When two components need to agree, move the state to their closest common parent and pass it down. The parent holds one `active` value; each panel receives `isOpen` and a callback `onShow`. The panel no longer owns anything: it shows what it is given and reports what happened. Now "only one is open" is true by construction, because there is one value. Opening one panel changes `active`, and the parent renders both panels again with the new answer.',
      J`
import { useState } from 'react';

function Panel({ title, isOpen, onShow }) {
  return <section><button onClick={onShow}>{title}</button>{isOpen && <p>about {title}</p>}</section>;
}
export default function App() {
  const [active, setActive] = useState(0);
  return <>
    <Panel title="Tea" isOpen={active === 0} onShow={() => setActive(0)} />
    <Panel title="Cake" isOpen={active === 1} onShow={() => setActive(1)} />
  </>;
}
`,
      { actions: [{ click: 'section ~ section button' }], texts: ['Teaabout TeaCake', 'TeaCakeabout Cake'] },
    ),
    explain(
      'One source of truth',
      'Every fact in the UI should live in exactly one place. The `active` index is the truth here; the open panel, the heading and anything else that depends on it are computed from it, and cannot disagree with it. Adding a third panel adds one entry to the list and no new state. Compare a design where each panel kept a copy: with N copies, N places must change together, and one forgotten update is a bug.',
      J`
import { useState } from 'react';
const items = ['Tea', 'Cake', 'Jam'];

export default function App() {
  const [active, setActive] = useState(0);
  return <>
    <p>Open: {items[active]}</p>
    {items.map((t, i) => <button key={t} onClick={() => setActive(i)}>{i === active ? '[' + t + ']' : t}</button>)}
  </>;
}
`,
      { actions: [{ click: 'button ~ button' }], texts: ['Open: Tea[Tea]CakeJam', 'Open: CakeTea[Cake]Jam'] },
    ),
    explain(
      'Controlled and uncontrolled components',
      'A component is controlled when its parent owns the value: the parent passes `value` and an `onChange` callback and the component only displays and reports. It is uncontrolled when it keeps its own state and the parent at most gives a starting value (`defaultValue`) and reads the result later. Controlled is flexible (the parent can clear, validate or mirror the value); uncontrolled is simpler when nobody else needs it. Choose per component and make the choice part of its props. A controlled component with `value` but no `onChange` is stuck: it cannot change.',
      J`
import { useState } from 'react';

function SearchBox({ value, onChange }) {
  return <input value={value} onChange={(e) => onChange(e.target.value)} />;
}
export default function App() {
  const [q, setQ] = useState('tea');
  return <><SearchBox value={q} onChange={setQ} /><button onClick={() => setQ('')}>clear</button><p>[{q}]</p></>;
}
`,
      { actions: [{ input: 'input', value: 'milk' }, { click: 'button' }], texts: ['clear[tea]', 'clear[milk]', 'clear[]'] },
    ),
    explain(
      'Inverse data flow: children call callbacks',
      'Data flows down as props and events flow up as calls. A child that wants something to change cannot change its parent\'s state; it calls a function the parent passed in, usually with the information the parent needs: `onPick(item)`. The parent decides what to do (update state, log, navigate). By convention the prop is `onPick` and the parent\'s own function is `handlePick`. This keeps the flow easy to follow: look at where state lives, and every change to it comes from a handler in that component.',
      J`
function Row({ item, onPick }) {
  return <li><button onClick={() => onPick(item)}>{item.name}</button></li>;
}
export default function App() {
  const items = [{ id: 1, name: 'Tea' }, { id: 2, name: 'Cake' }];
  function handlePick(item) { console.log('picked', item.id, item.name); }
  return <ul>{items.map((i) => <Row key={i.id} item={i} onPick={handlePick} />)}</ul>;
}
`,
      { actions: [{ click: 'li ~ li button' }], output: 'picked 2 Cake' },
    ),
    watch('Render the snippet and type in the input: `query` lives in `App`, `Filter` shows it and reports each change through `onChange`, and `List` filters with it, so the two siblings always agree. Add a fourth drink to the array in the Experiment console and render: nothing else needs to change.'),
    gotcha(
      'Copying a prop into state breaks the one-way flow. `useState(initial)` uses the prop once, on the first render, so when the parent later passes a new value, the child keeps the old one and the two disagree. Either make the child controlled (read the prop, call a callback), or reset it deliberately with a `key`.',
      J`
import { useState } from 'react';

function Name({ initial }) {
  const [name, setName] = useState(initial);
  return <input value={name} onChange={(e) => setName(e.target.value)} />;
}
export default function App() {
  const [who, setWho] = useState('Ada');
  return <><button onClick={() => setWho('Bo')}>Bo</button><p>parent: {who}</p><Name initial={who} /></>;
}
`,
      { actions: clicks(1), texts: ['Boparent: Ada', 'Boparent: Bo'] },
    ),
    recap(
      'To make components agree, lift the state to their closest common parent and pass value and callbacks down.',
      'Keep one source of truth; compute everything else from it.',
      'A controlled component gets `value` and `onChange` from its parent; an uncontrolled one keeps its own state.',
      'Children report events by calling callback props (`onPick(item)`); the owner of the state decides what changes.',
    ),
  ],

  'react-context': [
    guess('What does each badge show?', J`
import { createContext, useContext } from 'react';
const ThemeContext = createContext('light');

function Badge() {
  return <b>{useContext(ThemeContext)}</b>;
}
export default function App() {
  return <><ThemeContext value="dark"><Badge /></ThemeContext><Badge /></>;
}
`, ['`dark` and `dark`', '`dark` and `light`', '`light` and `light`'], 1, 'A context value reaches the components inside its provider. The second badge is outside it, so it gets the default given to `createContext`, with no error. (Since React 19 the context itself is the provider: `<ThemeContext value=...>`.)', { text: 'darklight' }),
    explain(
      'Skip the prop drilling',
      'Passing a value through many layers of components that do not use it ("prop drilling") is tedious. Context lets a component provide a value to everything below it. Three steps: `createContext(default)` makes the context; `<Ctx value={x}>` provides the value to the tree inside it; `useContext(Ctx)` reads it anywhere inside, however deep. The components in between know nothing about it. Use it for things many components need and that change rarely: theme, current user, language.',
      J`
import { createContext, useContext } from 'react';
const UserContext = createContext('nobody');

function Greeting() { return <p>Hello, {useContext(UserContext)}</p>; }
function Page() { return <main><Greeting /></main>; }
export default function App() {
  return <UserContext value="Ada"><Page /></UserContext>;
}
`,
      { text: 'Hello, Ada' },
    ),
    explain(
      'The nearest provider wins; the default is the fallback',
      'Providers nest, and `useContext` reads the closest one above the component. Inside an inner provider the inner value hides the outer one; the outer value applies elsewhere; and with no provider at all the default applies. The default is a quiet fallback, not an error: forgetting a provider does not crash, it silently uses the default. In the example the same `Badge` shows three different values depending on where it sits.',
      J`
import { createContext, useContext } from 'react';
const Color = createContext('gray');

function Badge() { return <i>{useContext(Color)} </i>; }
export default function App() {
  return <>
    <Badge />
    <Color value="red"><Badge /><Color value="blue"><Badge /></Color><Badge /></Color>
  </>;
}
`,
      { text: 'gray red blue red' },
    ),
    explain(
      'Context with state, and use(Context)',
      'A context value can be anything, including state and the function that changes it, so deep components can both read and change shared state. Put the state in a provider component that wraps its `children`. React 19 also has `use(Ctx)`, which reads a context like `useContext` but may be called after an early return or in a condition. Older code writes `<Ctx.Provider value=...>` instead of `<Ctx value=...>`; it still works.',
      J`
import { createContext, use, useState } from 'react';
const Theme = createContext(null);

function ThemeProvider({ children }) {
  const [dark, setDark] = useState(false);
  return <Theme value={{ dark, toggle: () => setDark(!dark) }}>{children}</Theme>;
}
function Toggle({ show }) {
  if (!show) return null;
  const { dark, toggle } = use(Theme);
  return <button onClick={toggle}>{dark ? 'dark' : 'light'}</button>;
}
export default function App() { return <ThemeProvider><Toggle show /></ThemeProvider>; }
`,
      { actions: clicks(1), texts: ['light', 'dark'] },
    ),
    watch('Render the snippet: the same `Hi` says Hello outside the provider, from the default of `createContext`, and Bonjour inside `<Lang value="fr">`, without any props passed down. Wrap the first `Hi` in its own provider in the Experiment console and render again.'),
    gotcha(
      'A component outside the provider silently gets the default. If the default looks like a real value, a missing provider is invisible: here the header says `guest` while the page below says `Ada`. A default of `null` makes the mistake loud (the component crashes when it reads the value), which is often what you want for a context that must have a provider.',
      J`
import { createContext, useContext } from 'react';
const User = createContext({ name: 'guest' });

function Name({ label }) { return <p>{label}: {useContext(User).name}</p>; }
export default function App() {
  return <>
    <Name label="header" />
    <User value={{ name: 'Ada' }}><Name label="page" /></User>
  </>;
}
`,
      { text: 'header: guestpage: Ada' },
    ),
    recap(
      '`createContext(default)`, `<Ctx value={x}>`, `useContext(Ctx)` (or `use(Ctx)`): pass data to a whole subtree without props.',
      'The nearest provider above wins; with none, the default applies silently.',
      'Put state in a provider component that renders `children`; pass the value and the setter.',
      'Use context for things many components need and that change rarely.',
    ),
  ],

  'react-context-performance': [
    guess('One click on the counter button. Does `consumer` print again?', J`
import { createContext, useContext, useState } from 'react';
const ThemeContext = createContext(null);

function Provider({ children }) {
  const [clicks, setClicks] = useState(0);
  return <ThemeContext value={{ theme: 'dark' }}><button onClick={() => setClicks(clicks + 1)}>{clicks}</button>{children}</ThemeContext>;
}
function Consumer() {
  const { theme } = useContext(ThemeContext);
  console.log('consumer', theme);
  return <b>{theme}</b>;
}
export default function App() { return <Provider><Consumer /></Provider>; }
`, ['No: the theme did not change', 'Yes: the value is a new object', 'It prints twice more'], 1, 'The provider rendered, so `{ theme: "dark" }` is a new object, and React compares context values with `Object.is`. A new object means the value changed, so every consumer re-renders, even though what is inside is the same.', { actions: clicks(1), output: 'consumer dark\nconsumer dark' }),
    explain(
      'A new value re-renders every consumer',
      'When a provider\'s value changes, React re-renders every component that reads that context, wherever it is in the tree. Value changes are detected with `Object.is`. An object or array written inline in the provider (`value={{ theme }}`) is new on every render of the provider, so every render of the provider re-renders all its consumers, whether or not the contents changed. That is the cost of context: cheap for a small tree and for values that rarely change. There are no selectors: a consumer cannot subscribe to one field, and `memo` does not stop a context update.',
    ),
    explain(
      'Keep the value stable with useMemo',
      '`useMemo(fn, deps)` calls `fn` and keeps its result until a dependency changes (compared with `Object.is`). Wrapping the context value in it gives the same object on renders where `theme` did not change, so consumers are skipped. The provider\'s own unrelated state (the click count) can now change freely. The dependency list works as in an effect: list every value the function reads. Chapter 5 covers `useMemo` and `memo` in depth.',
      J`
import { createContext, useContext, useMemo, useState } from 'react';
const ThemeContext = createContext(null);

function Provider({ children }) {
  const [clicks, setClicks] = useState(0);
  const value = useMemo(() => ({ theme: 'dark' }), []);
  return <ThemeContext value={value}><button onClick={() => setClicks(clicks + 1)}>{clicks}</button>{children}</ThemeContext>;
}
function Consumer() {
  const { theme } = useContext(ThemeContext);
  console.log('consumer', theme);
  return <b>{theme}</b>;
}
export default function App() { return <Provider><Consumer /></Provider>; }
`,
      { actions: clicks(1), output: 'consumer dark' },
    ),
    explain(
      'Split state from the function that changes it',
      'Components that only need to change the state (a button that dispatches) should not re-render when the state changes. Put the state and its setter in two contexts. The setter from `useState` never changes, so the context that holds it never triggers a render. In the example, the button reads only the setter, so after a click only the display prints; if both lived in one object, the button would render too.',
      J`
import { createContext, useContext, useState } from 'react';
const CountContext = createContext(0);
const SetCountContext = createContext(null);

function Display() { console.log('display'); return <p>{useContext(CountContext)}</p>; }
function Button() {
  const setCount = useContext(SetCountContext);
  console.log('button');
  return <button onClick={() => setCount((c) => c + 1)}>+</button>;
}
function Provider({ children }) {
  const [count, setCount] = useState(0);
  return <SetCountContext value={setCount}><CountContext value={count}>{children}</CountContext></SetCountContext>;
}
export default function App() { return <Provider><Display /><Button /></Provider>; }
`,
      { actions: clicks(1), output: 'display\nbutton\ndisplay' },
    ),
    explain(
      'Elements passed as children are not re-rendered',
      'A component that the provider receives as `children` was created by the parent that wrote it, so when the provider\'s own state changes, React sees the same element objects and skips them (unless they read a changed context). A component written inside the provider\'s JSX is created again on every provider render and renders again. That is why providers take `children` rather than building their tree: the rest of the app does not render when the provider state changes.',
      J`
import { useState } from 'react';

function Provider({ children }) {
  const [n, setN] = useState(0);
  return <><button onClick={() => setN(n + 1)}>{n}</button><Inside />{children}</>;
}
function Inside() { console.log('inside'); return <i>i</i>; }
function Outside() { console.log('outside'); return <i>o</i>; }
export default function App() { return <Provider><Outside /></Provider>; }
`,
      { actions: clicks(1), output: 'inside\noutside\ninside' },
    ),
    watch('Render the snippet and click the counter button: the console shows which consumers render after each click. Replace `value` by an inline object in the Experiment console to see the extra render.'),
    gotcha(
      'The inline `value={{ ... }}` is the bug in most context-heavy code: it looks harmless and works, and then every keystroke or tick re-renders a large tree. The symptom is slowness, not an error, so measure render counts (a log in the consumers, or the Profiler in lesson 34) before changing anything. Fix with `useMemo`, by splitting contexts, or by keeping fast-changing state out of context.',
      J`
import { createContext, useContext, useState } from 'react';
const Ctx = createContext(null);

function A() { useContext(Ctx); console.log('A'); return <i>a</i>; }
function B() { useContext(Ctx); console.log('B'); return <i>b</i>; }
function Provider({ children }) {
  const [n, setN] = useState(0);
  return <Ctx value={{ n }}><button onClick={() => setN(n + 1)}>{n}</button>{children}</Ctx>;
}
export default function App() { return <Provider><A /><B /></Provider>; }
`,
      { actions: clicks(1), output: 'A\nB\nA\nB' },
    ),
    recap(
      'Every consumer re-renders when the provider\'s value changes by `Object.is`; an inline object is new on every provider render.',
      'Keep the value stable with `useMemo`, split state and setter into two contexts, and keep fast-changing state out of context.',
      'Elements passed as `children` are not re-rendered by the provider\'s own state changes.',
      'Measure render counts before optimising.',
    ),
  ],

  'react-reducers': [
    guess('One click. What does the button show?', J`
import { useReducer } from 'react';

function reducer(count, action) {
  return action === 'add' ? count + 1 : count;
}
export default function App() {
  const [count, dispatch] = useReducer(reducer, 0);
  return <button onClick={() => { dispatch('add'); dispatch('add'); }}>{count}</button>;
}
`, ['1', '2', '0'], 1, 'Each `dispatch` queues an action, and React feeds them through the reducer one after another, each starting from the previous result, like updater functions. Two "add" actions add two.', { actions: clicks(1), texts: ['0', '2'] }),
    explain(
      'useReducer: state changes in one function',
      '`const [state, dispatch] = useReducer(reducer, initialState)`. Event handlers no longer set state; they `dispatch(action)`, a description of what happened. React calls `reducer(state, action)` and the value it returns is the next state. All the rules for how the state may change sit in one place, the reducer, outside the component. It is a good fit when several handlers change the same state in related ways, or the next state depends on the previous one in several ways.',
      J`
import { useReducer } from 'react';

function reducer(todos, action) {
  if (action.type === 'added') return [...todos, { id: todos.length + 1, text: action.text }];
  if (action.type === 'removed') return todos.filter((t) => t.id !== action.id);
  return todos;
}
export default function App() {
  const [todos, dispatch] = useReducer(reducer, []);
  return <>
    <button onClick={() => dispatch({ type: 'added', text: 'Tea' })}>add</button>
    <ul>{todos.map((t) => <li key={t.id} onClick={() => dispatch({ type: 'removed', id: t.id })}>{t.text}</li>)}</ul>
  </>;
}
`,
      { actions: [{ click: 'button' }, { click: 'button' }, { click: 'li' }], texts: ['add', 'addTea', 'addTeaTea', 'addTea'] },
    ),
    explain(
      'Reducers are pure',
      'A reducer takes the state and an action and returns the next state, and it must be pure like a component: no editing the state in place, no random numbers, no requests. Return a new object or array (spread, `map`, `filter`), and return the same state to mean "nothing changed". Strict Mode calls reducers twice in development, so a reducer that mutates its input shows its bug at once. The immutable update rules of lesson 10 apply unchanged inside a reducer.',
      J`
import { useReducer } from 'react';

function reducer(state, action) {
  switch (action.type) {
    case 'incremented': return { ...state, count: state.count + 1 };
    case 'renamed': return { ...state, name: action.name };
    default: throw Error('Unknown action: ' + action.type);
  }
}
export default function App() {
  const [state, dispatch] = useReducer(reducer, { count: 0, name: 'Ada' });
  return <button onClick={() => dispatch({ type: 'incremented' })}>{state.name} {state.count}</button>;
}
`,
      { actions: clicks(2), texts: ['Ada 0', 'Ada 1', 'Ada 2'] },
    ),
    explain(
      'Name actions after what happened',
      'An action says what happened in the app (`added`, `removed`, `renamed`), not how to change the state (`setCount`). Then the reducer owns the "how", and one action can change several fields at once. Give actions a `type` and the data they need. End the `switch` with a `default` that throws on an unknown type: a typo then fails loudly instead of silently doing nothing. Here the unknown action throws an error, which shows up as an uncaught error in the console.',
      J`
import { useReducer } from 'react';

function reducer(state, action) {
  switch (action.type) {
    case 'incremented': return state + 1;
    default: throw Error('Unknown action: ' + action.type);
  }
}
export default function App() {
  const [n, dispatch] = useReducer(reducer, 0);
  return <button onClick={() => dispatch({ type: 'incrementd' })}>{n}</button>;
}
`,
      { actions: clicks(1), error: 'Unknown action: incrementd' },
    ),
    explain(
      'Reducer plus context',
      'For state that many components read and change, put `useReducer` in a provider and share `state` and `dispatch` through context (usually two contexts, so components that only dispatch do not re-render when the state changes, lesson 25). Any component, at any depth, then reads the list or calls `dispatch`. The reducer stays testable on its own, since it is a plain function; the components only describe events.',
      J`
import { createContext, useContext, useReducer } from 'react';
const Tasks = createContext([]);
const Dispatch = createContext(null);
const reducer = (tasks, a) => (a.type === 'added' ? [...tasks, a.text] : tasks);

function Add() { const dispatch = useContext(Dispatch); return <button onClick={() => dispatch({ type: 'added', text: 'Tea' })}>add</button>; }
function List() { return <p>{useContext(Tasks).join(',')}</p>; }
export default function App() {
  const [tasks, dispatch] = useReducer(reducer, []);
  return <Dispatch value={dispatch}><Tasks value={tasks}><Add /><List /></Tasks></Dispatch>;
}
`,
      { actions: clicks(2), texts: ['add', 'addTea', 'addTea,Tea'] },
    ),
    watch('Render the snippet and use the button: each click dispatches an action and the reducer returns the next list. Change the action name in the Experiment console to see the unknown-action behaviour.'),
    gotcha(
      'Mutating the state in a reducer breaks it twice. `state.push(x); return state` returns the same array, so React thinks nothing changed and skips the render. And a `case` without a `return` makes the reducer return `undefined`, which becomes the new state and crashes the next render. Always return a new value from every branch.',
      J`
import { useReducer } from 'react';

function reducer(list, action) {
  list.push(action.text);
  return list;
}
export default function App() {
  const [list, dispatch] = useReducer(reducer, []);
  return <button onClick={() => dispatch({ text: 'x' })}>{list.length}</button>;
}
`,
      { actions: clicks(2), texts: ['0', '0', '0'] },
    ),
    recap(
      '`useReducer(reducer, initial)` gives `[state, dispatch]`; `dispatch(action)` runs `reducer(state, action)` and the result is the next state.',
      'A reducer is pure: return a new value, never mutate; return the same state for "no change".',
      'Actions name what happened (`type` plus data); end the `switch` with a `default` that throws.',
      'Reducer + context shares complex state across a tree; keep `state` and `dispatch` in separate contexts.',
    ),
  ],

  'react-custom-hooks': [
    guess('The first counter is clicked once. What do the two counters show?', J`
import { useState } from 'react';

function useCounter() {
  const [n, setN] = useState(0);
  return [n, () => setN(n + 1)];
}
function Counter({ label }) {
  const [n, inc] = useCounter();
  return <button onClick={inc}>{label}{n}</button>;
}
export default function App() { return <><Counter label="A" /><Counter label="B" /></>; }
`, ['`A1` and `B1`', '`A1` and `B0`', '`A0` and `B0`'], 1, 'A custom hook shares code, not state. Each call to `useCounter` gets its own state inside the component that called it, so the two counters are independent.', { actions: clicks(1), texts: ['A0B0', 'A1B0'] }),
    explain(
      'Extract logic into a hook',
      'When several components repeat the same stateful logic, move it into a function whose name starts with `use` and call it from them. A custom hook is an ordinary function that calls other hooks (`useState`, `useEffect`, `useContext`, other custom hooks) and returns what the component needs. Nothing special is registered: the name is the convention that lets the linter and readers know it follows the Rules of Hooks. The component keeps its own state; the hook only packages the pattern.',
      J`
import { useState } from 'react';

function useToggle(start = false) {
  const [on, setOn] = useState(start);
  return [on, () => setOn(!on)];
}
export default function App() {
  const [open, toggleOpen] = useToggle();
  const [dark, toggleDark] = useToggle(true);
  return <><button onClick={toggleOpen}>{open ? 'open' : 'closed'}</button><button onClick={toggleDark}>{dark ? 'dark' : 'light'}</button></>;
}
`,
      { actions: clicks(1), texts: ['closeddark', 'opendark'] },
    ),
    explain(
      'A hook can use effects',
      'The most useful hooks wrap a subscription or timer together with its cleanup, so no component repeats it. The effect and its cleanup live in the hook, and the component reads `useOnEvent(\'ping\', handler)` as one line. A hook may take arguments (the event name) and return values or functions. Pass the dependencies the effect really uses, as in any effect. (An inline handler is new on every render, so this hook re-subscribes each time; a stable handler or `useEffectEvent` avoids that.)',
      J`
import { useEffect } from 'react';

function useOnEvent(name, handler) {
  useEffect(() => {
    window.addEventListener(name, handler);
    return () => window.removeEventListener(name, handler);
  }, [name, handler]);
}
function Listener() {
  useOnEvent('ping', () => console.log('pinged'));
  return <button onClick={() => window.dispatchEvent(new Event('ping'))}>ping</button>;
}
export default function App() { return <Listener />; }
`,
      { actions: clicks(1), output: 'pinged' },
    ),
    explain(
      'The Rules of Hooks',
      'React keeps each hook\'s state in a list for the component and finds it by the order of the calls: the first `useState` is slot 0, the second slot 1. So the order must be the same on every render. Rules: call hooks only at the top level of a component or custom hook (never in `if`, loops, nested functions, after an early `return`, or in `try`/`catch`), and only from components or other hooks, never from ordinary functions or event handlers. The `use` prefix lets the linter check both. A hook skipped on one render shifts every later slot, and React stops with an error.',
    ),
    watch('Render the snippet and press the buttons: the two `useCounter` calls are independent, and each remembers its own count and adds its own step. Change a step in the Experiment console and render again.'),
    gotcha(
      'A hook called under a condition makes the number of hooks change between renders. When `show` turns true, the component calls one more `useState` than before and React throws "Rendered more hooks than during the previous render". The reverse (a hook skipped after an early return) gives "Rendered fewer hooks than expected". Move the condition inside the hook, or into a child component.',
      J`
import { useState } from 'react';

export default function App() {
  const [show, setShow] = useState(false);
  if (show) {
    const [x] = useState(0);
  }
  return <button onClick={() => setShow(true)}>show</button>;
}
`,
      { actions: clicks(1), warns: 'order of Hooks', error: 'Rendered more hooks than during the previous render' },
    ),
    recap(
      'A custom hook is a function named `useX` that calls other hooks and returns what a component needs.',
      'Hooks share code, not state: every call gets its own state in the calling component.',
      'Wrap effect plus cleanup in a hook so components use it in one line.',
      'Rules of Hooks: same order on every render; top level of a component or hook only, never conditionally or in handlers.',
    ),
  ],

  'react-composition': [
    guess('Click the Modal button (it is drawn in `document.body`, outside the page\'s `div`). What does the console show?', J`
import { createPortal } from 'react-dom';

function Modal() {
  return createPortal(<button onClick={() => console.log('modal button')}>Modal</button>, document.body);
}
export default function App() {
  return <div onClick={() => console.log('parent div')}><Modal /></div>;
}
`, ['`modal button` only', '`modal button`, then `parent div`', 'Nothing: the button is outside the app'], 1, 'A portal changes where the DOM nodes go, not where the component sits in the React tree. Events bubble along the React tree, so the click still reaches the `onClick` of the component that rendered the portal.', { actions: clicks(1), output: 'modal button\nparent div' }),
    explain(
      'Children and slots',
      'Components are composed by passing them JSX. `children` is one slot; for several slots, pass elements as props: `<Layout header={<Title />} sidebar={<Menu />}>`. The layout decides where each goes and what surrounds it; the caller decides what each is. The layout does not need to know the pieces, and they can be any element, with their own state. This is how you build wrappers (cards, panels, pages) without a prop for every possible variation.',
      J`
function Layout({ header, sidebar, children }) {
  return <div>
    <header>{header}</header>
    <aside>{sidebar}</aside>
    <main>{children}</main>
  </div>;
}
export default function App() {
  return <Layout header={<h1>Shop</h1>} sidebar={<nav>menu</nav>}>
    <p>Welcome</p>
  </Layout>;
}
`,
      { text: 'ShopmenuWelcome' },
    ),
    explain(
      'Render props',
      'When the child should decide how something looks but the component decides what and when, pass a function: `renderItem={(item) => <b>{item}</b>}`. The component calls it for each item (or in the right state) and draws the result. The list owns the loop, the data and the empty state; the caller owns the look of one row. The same idea fits a component that exposes its state: `<Mouse render={(pos) => ...} />`. Hooks replaced many render props, but they remain good for list and layout components.',
      J`
function List({ items, renderItem }) {
  if (items.length === 0) return <p>empty</p>;
  return <ul>{items.map((item) => <li key={item}>{renderItem(item)}</li>)}</ul>;
}
export default function App() {
  return <>
    <List items={['tea', 'milk']} renderItem={(x) => <b>{x.toUpperCase()}</b>} />
    <List items={[]} renderItem={(x) => <i>{x}</i>} />
  </>;
}
`,
      { text: 'TEAMILKempty' },
    ),
    explain(
      'Compound components',
      'Components that only make sense together (Tabs and Tab, Menu and Item) can share state through context instead of passing props through each other. The parent holds the state and provides it; the children read it. The caller writes a readable tree, and no prop connects the parts. In the example, `Tabs` owns which tab is active and each `Tab` reads and changes it.',
      J`
import { createContext, useContext, useState } from 'react';
const TabsContext = createContext(null);

function Tabs({ children }) {
  const [active, setActive] = useState('a');
  return <TabsContext value={{ active, setActive }}>{children}</TabsContext>;
}
function Tab({ id, children }) {
  const { active, setActive } = useContext(TabsContext);
  return <button onClick={() => setActive(id)}>{children}{active === id ? ' *' : ''}</button>;
}
export default function App() { return <Tabs><Tab id="a">One</Tab><Tab id="b">Two</Tab></Tabs>; }
`,
      { actions: [{ click: 'button ~ button' }], texts: ['One *Two', 'OneTwo *'] },
    ),
    explain(
      'Portals and events',
      '`createPortal(children, domNode)` renders children into a different DOM node, such as `document.body`, while they stay part of the React tree. It is the tool for modals, tooltips and menus that must escape a parent\'s `overflow: hidden` or stacking order. Since the React tree is unchanged, context works through a portal and events bubble to the React parent, not the DOM parent, as in the guess. If a parent should not react to clicks inside the portal, stop them with `e.stopPropagation()`.',
      J`
import { createPortal } from 'react-dom';

function Modal({ children }) {
  return createPortal(<div onClick={(e) => e.stopPropagation()}>{children}</div>, document.body);
}
export default function App() {
  return <div onClick={() => console.log('row clicked')}>
    row <Modal><button onClick={() => console.log('modal clicked')}>ok</button></Modal>
  </div>;
}
`,
      { actions: clicks(1), output: 'modal clicked' },
    ),
    watch('Render the snippet: `Card` draws its `title` prop, its `children` and a `footer` that the caller passes as a whole element. In the Experiment console pass a different element as `footer`, or add a second slot prop, and render again.'),
    gotcha(
      'A click inside a portal reaches the React parents, which surprises code that assumed the DOM tree: a "click outside to close" handler, or a row that opens on click, fires for clicks in the modal. Stop propagation at the portal\'s root, or check `event.target` against the node you care about. The same bubbling rule applies to focus and keyboard events.',
      J`
import { createPortal } from 'react-dom';

function Menu() {
  return createPortal(<button onClick={() => console.log('menu item')}>item</button>, document.body);
}
export default function App() {
  return <div onClick={() => console.log('row opened')}><Menu /></div>;
}
`,
      { actions: clicks(1), output: 'menu item\nrow opened' },
    ),
    recap(
      'Compose by passing JSX: `children` for one slot, element props for several.',
      'A render prop is a function prop the component calls to draw one piece: the caller decides the look, the component the data and timing.',
      'Compound components share state through context so the caller writes a plain tree.',
      'Portals move DOM nodes, not the React tree: events and context follow the React parents.',
    ),
  ],
};
