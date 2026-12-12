// React Chapter 6 · React in real codebases: lesson steps. Assumes JavaScript Chapters 0-5 (modules, tooling) and React Chapters 0-5.
// Type claims are checked by the TypeScript compiler with @types/react 19.3 (`types`); tests by the Testing Library in script entries;
// server rendering by renderToString and hydrateRoot. Server Components, Server Functions, frameworks and the React Compiler cannot run
// in the sandbox: they are taught as reading, with the react.dev page named in `sources` and verify.reasoning.
import { J, clicks, guess, explain, watch, gotcha, recap, learn, api } from '../lib.mjs';

export const sources = {
  'react-typescript': [{ title: 'react.dev: Using TypeScript', url: 'https://react.dev/learn/typescript' }, { title: 'TypeScript handbook: Narrowing', url: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html' }],
  'react-testing': [{ title: 'Testing Library: React introduction', url: 'https://testing-library.com/docs/react-testing-library/intro/' }, { title: 'Testing Library: About queries', url: 'https://testing-library.com/docs/queries/about' }, { title: 'Testing Library: user-event', url: 'https://testing-library.com/docs/user-event/intro' }],
  'react-ssr-hydration': [api('react-dom/server/renderToString', 'renderToString'), api('react-dom/client/hydrateRoot', 'hydrateRoot'), api('react/useId', 'useId'), { title: 'react.dev: Server Components', url: 'https://react.dev/reference/rsc/server-components' }],
  'react-project-structure': [learn('thinking-in-react', 'Thinking in React'), learn('start-a-new-react-project', 'Start a New React Project'), { title: 'Vite: Getting started', url: 'https://vite.dev/guide/' }],
  'react-bug-patterns': [learn('you-might-not-need-an-effect', 'You Might Not Need an Effect'), learn('state-as-a-snapshot', 'State as a Snapshot'), { title: 'react.dev: Rules of Hooks', url: 'https://react.dev/reference/rules/rules-of-hooks' }],
  'react-frontier': [{ title: 'react.dev: Server Components', url: 'https://react.dev/reference/rsc/server-components' }, { title: 'react.dev: Server Functions', url: 'https://react.dev/reference/rsc/server-functions' }, { title: 'react.dev: React Compiler', url: 'https://react.dev/learn/react-compiler' }, api('react/ViewTransition', 'ViewTransition')],
};

export default {
  'react-typescript': [
    guess('This code runs in the browser. What do the compiler and the browser say?', J`
type Props = { label: string };

function Badge({ label }: Props) { return <b>{label}</b>; }
export default function App() {
  return <Badge label={5} />;
}
`, ['Both accept it', 'The compiler reports a type error; the page still renders `5`', 'The page crashes'], 1, 'Types exist only for the compiler: the browser never sees them, so the page renders. But TypeScript checks the program before it ships and reports that a number is not a string.', { files: { 'App.tsx': "type Props = { label: string };\n\nfunction Badge({ label }: Props) { return <b>{label}</b>; }\nexport default function App() {\n  return <Badge label={5} />;\n}" }, entry: 'App.tsx', text: '5', types: 'TS2322' }),
    explain(
      'Reading the syntax',
      'TypeScript is JavaScript with types written after names. `count: number` says what a variable or parameter holds; `string | null` means "a string or null"; `title?: string` makes a property optional; `type Props = { ... }` names a shape; `useState<User | null>(null)` gives a generic function its type in angle brackets. Types are erased before the code runs, so a type error never stops the page: it is reported by the type checker (your editor, `tsc`, or a build step that runs it; Vite and esbuild only strip the types and do not check them). This lesson only needs these five forms; every example is checked by the real compiler.',
      J`
type User = { name: string; age?: number };

const ada: User = { name: 'Ada' };
let id: string | null = null;
id = 'u7';
console.log(ada.name, id);
`,
      { output: 'Ada u7' },
    ),
    explain(
      'Typing props and children',
      'Describe a component\'s props with a type: `type Props = { title: string; count?: number; children: ReactNode }`. A `?` makes a prop optional. `ReactNode` is the type of anything React can render (elements, strings, numbers, `null`, arrays of them), so it is the right type for `children`. Destructure with the type on the whole object: `function Card({ title, children }: Props)`. The compiler then rejects a missing required prop, a wrong type and an unknown prop at every place the component is used.',
      J`
import type { ReactNode } from 'react';

type Props = { title: string; count?: number; children: ReactNode };

function Card({ title, count = 0, children }: Props) {
  return <section><h2>{title} ({count})</h2>{children}</section>;
}
export default function App() {
  return <Card title="Tea" count={2}><p>green</p></Card>;
}
`,
      { as: 'App.tsx', text: 'Tea (2)green', types: true },
    ),
    explain(
      'State, events and refs',
      'Type state when TypeScript cannot guess it: `useState<User | null>(null)` (a union with `null`, because it starts empty). Events have generic types: `ChangeEvent<HTMLInputElement>` gives `e.target.value` as a string. A DOM ref starts as `null`, so `useRef<HTMLInputElement>(null)` has type `HTMLInputElement | null` and TypeScript makes you check it before use: `ref.current?.focus()`. The compiler turns "undefined is not a function" and "cannot read properties of null" into errors you see before running.',
      J`
import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

export default function App() {
  const [name, setName] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const onChange = (e: ChangeEvent<HTMLInputElement>) => setName(e.target.value);
  return <>
    <input ref={ref} onChange={onChange} />
    <button onClick={() => ref.current?.focus()}>{name ?? 'empty'}</button>
  </>;
}
`,
      { as: 'App.tsx', text: 'empty', types: true },
    ),
    explain(
      'Reducers with discriminated unions, and ComponentProps',
      'Model reducer actions as a union with a literal `type`: `{ type: "added"; text: string } | { type: "cleared" }`. Inside a `switch (action.type)` TypeScript narrows each case to the right shape, so `action.text` exists only in `"added"`, and a typo in a case is an error. `ComponentProps<"button">` gives the props of a built-in element, so a wrapper can accept all of them: `type Props = ComponentProps<"button"> & { tone: string }`, then spread `{...rest}` onto the real button.',
      J`
import type { ComponentProps } from 'react';

type Props = ComponentProps<'button'> & { tone: string };

function Tone({ tone, children, ...rest }: Props) {
  return <button data-tone={tone} {...rest}>{children}</button>;
}
export default function App() {
  return <Tone tone="warm" disabled>go</Tone>;
}
`,
      { as: 'App.tsx', text: 'go', types: true },
    ),
    watch('Render the snippet: the page works whether or not the types are right. Try changing a prop to the wrong type in the Experiment console; the page still renders, and only the compiler (your editor, `tsc`, the build) complains.'),
    gotcha(
      'A DOM ref is `null` until the element is attached, so `ref.current.focus()` does not type-check: `\'ref.current\' is possibly \'null\'`. The fix is the check the compiler asks for (`ref.current?.focus()`), not a cast. The same goes for state that starts as `null`. If you silence these with `!` or `as`, nothing checks them any more: a ref read before its element is attached, or after it is removed, crashes at runtime.',
      J`
import { useRef } from 'react';

export default function App() {
  const ref = useRef<HTMLInputElement>(null);
  return <>
    <input ref={ref} />
    <button onClick={() => ref.current.focus()}>focus</button>
  </>;
}
`,
      { as: 'App.tsx', types: 'TS18047', text: 'focus' },
    ),
    recap(
      'Types are erased at runtime: the browser runs the code either way; the compiler is the safety net.',
      'Props: `type Props = {...}`, optional with `?`, `ReactNode` for `children`; events: `ChangeEvent<HTMLInputElement>`.',
      'State that starts empty is a union with `null`; a DOM ref is `useRef<HTMLInputElement>(null)` and must be checked.',
      'Reducer actions are a discriminated union; `ComponentProps<"button">` reuses the native props.',
    ),
  ],

  'react-testing': [
    guess('The button is clicked and shows `Saved` 50 ms later. What does `getByText("Saved")` do right after the click?', J`
import { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';

function App() {
  const [done, setDone] = useState(false);
  return <><button onClick={() => setTimeout(() => setDone(true), 50)}>Save</button>{done && <p>Saved</p>}</>;
}
render(<App />);
fireEvent.click(screen.getByRole('button', { name: 'Save' }));
try { screen.getByText('Saved'); } catch (e) { console.log('getByText threw'); }
`, ['Finds the paragraph', 'Throws because it is not there yet', 'Returns `null`'], 1, '`getBy...` throws at once if nothing matches, and the text appears only after 50 ms. For something that shows up later, wait for it with `findBy...`; `queryBy...` returns `null` instead of throwing.', { output: 'getByText threw' }),
    explain(
      'Render, then query like a user',
      'The Testing Library renders your component into a real DOM and gives you `screen`, a set of queries that find elements the way a person or a screen reader does: by role and accessible name (`getByRole("button", { name: "Save" })`), by label (`getByLabelText`), by visible text (`getByText`). Prefer role and label queries: they test what the user perceives and break only when the meaning changes. A `data-testid` is the last resort. There is no test runner here, so the examples print what the queries find; in a real project a runner provides `expect`.',
      J`
import { render, screen } from '@testing-library/react';

function Login() {
  return <form>
    <label>Email <input type="email" /></label>
    <button>Sign in</button>
  </form>;
}
render(<Login />);
console.log(screen.getByLabelText('Email').getAttribute('type'));
console.log(screen.getByRole('button', { name: 'Sign in' }).textContent);
`,
      { output: 'email\nSign in' },
    ),
    explain(
      'getBy, queryBy, findBy',
      'The prefix says what to do when nothing matches. `getBy` throws, which suits "this must be there". `queryBy` returns `null`, which suits "this must not be there". `findBy` is asynchronous: it waits (up to 1 s by default), retrying until the element appears, which suits content that arrives later; `waitFor(() => ...)` retries any check. The `All` variants (`getAllByRole`) return arrays. Picking the wrong one is the commonest test failure: `getBy` for something that appears after a delay fails before it appears.',
      J`
import { useEffect, useState } from 'react';
import { render, screen } from '@testing-library/react';

function Later() {
  const [show, setShow] = useState(false);
  useEffect(() => { setTimeout(() => setShow(true), 50); }, []);
  return show ? <p>Loaded</p> : null;
}
render(<Later />);
console.log(screen.queryByText('Loaded'));
console.log((await screen.findByText('Loaded')).tagName);
`,
      { output: 'null\nP' },
    ),
    explain(
      'userEvent and behaviour, not implementation',
      '`userEvent` simulates what a user does (a click includes hover, focus and the mouse events; typing sends one key at a time) and is asynchronous: `await userEvent.click(...)`. Test behaviour: what the user sees after an action, not how the component is built. A test that reads state or calls a handler directly breaks when you refactor; a test that clicks and then looks for text survives. React warns "not wrapped in act(...)" when a state update happens outside the helpers the library wraps; the library\'s own `render`, `fireEvent`, `userEvent` and `findBy` handle that for you.',
      J`
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

function Counter() {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>Clicked {n}</button>;
}
render(<Counter />);
await userEvent.click(screen.getByRole('button'));
await userEvent.click(screen.getByRole('button'));
console.log(screen.getByRole('button').textContent);
`,
      { output: 'Clicked 2' },
    ),
    explain(
      'Testing a hook: renderHook',
      'A custom hook can only run inside a component. `renderHook(() => useThing(args))` mounts a throwaway component that calls it and gives you `result.current`, the value of the latest call. Wrap anything that changes state in `act(...)` so React finishes the update before you read `result.current`. `rerender(newProps)` renders the same component again with new props; the hook keeps its state, so an argument that only seeds `useState` is ignored the second time.',
      J`
import { useState } from 'react';
import { renderHook, act } from '@testing-library/react';

function useCounter(start) {
  const [n, setN] = useState(start);
  return { n, inc: () => setN(n + 1) };
}
const { result, rerender } = renderHook(({ start }) => useCounter(start), { initialProps: { start: 5 } });
console.log(result.current.n);
act(() => result.current.inc());
console.log(result.current.n);
rerender({ start: 9 });
console.log(result.current.n);
`,
      { output: '5\n6\n6' },
    ),
    explain(
      'within: query inside one region',
      'Real pages repeat controls: every row of a cart has a Remove button, and `getByRole("button", { name: "Remove" })` throws because several match. Find the region first, then query inside it with `within(region)`, which gives the same queries scoped to that element. This keeps the test close to what a user does (look at the Saved list, press its button) and avoids positional tricks such as `getAllByRole(...)[2]`.',
      J`
import { render, screen, within } from '@testing-library/react';

render(<>
  <section aria-label="Cart"><button>Remove</button><button>Remove</button></section>
  <section aria-label="Saved"><button>Remove</button></section>
</>);
console.log(screen.getAllByRole('button').length);
const saved = screen.getByRole('region', { name: 'Saved' });
console.log(within(saved).getAllByRole('button').length);
try { screen.getByRole('button', { name: 'Remove' }); } catch (e) { console.log('several'); }
`,
      { output: '3\n1\nseveral' },
    ),
    explain(
      'In a test file: runners, mocks and fakes',
      'Here the examples print what the queries find; in a project a runner such as Vitest or Jest wraps the same calls in `describe` and `it` and checks values with `expect(value).toBe(2)`. A component test should not reach a server: assign a stand-in to `globalThis.fetch` that records its calls, then wait with `findBy`. The runner adds `vi.fn()` / `jest.fn()` for functions, `vi.mock("./api")` / `jest.mock("./api")` for a whole module, and `useFakeTimers()` with `advanceTimersByTime(ms)` to skip a `setTimeout`. Restore what you replaced after each test.',
      J`
import { useEffect, useState } from 'react';
import { render, screen } from '@testing-library/react';

function User({ id }) {
  const [name, setName] = useState('...');
  useEffect(() => { fetch('/api/users/' + id).then((r) => r.json()).then((u) => setName(u.name)); }, [id]);
  return <p>{name}</p>;
}
const calls = [];
globalThis.fetch = async (url) => { calls.push(url); return { json: async () => ({ name: 'Ada' }) }; };
render(<User id={7} />);
console.log(screen.getByText('...').tagName);
console.log((await screen.findByText('Ada')).tagName, calls.join());
`,
      { output: 'P\nP /api/users/7' },
    ),
    watch('Render the snippet and read the console: the test script prints what the queries found. Change a query to one that does not match and see the error `getBy` produces.'),
    gotcha(
      'Two classic test mistakes: `getBy` on something that appears later (it throws immediately; use `findBy`), and querying by test id or class name instead of role and name (it passes while the control is unusable for a keyboard, and breaks on harmless renames). The second one hides the accessibility bugs of lesson 31.',
      J`
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

function App() {
  const [done, setDone] = useState(false);
  return <><button onClick={() => setTimeout(() => setDone(true), 50)}>Save</button>{done && <p>Saved</p>}</>;
}
render(<App />);
await userEvent.click(screen.getByRole('button'));
console.log(screen.queryByText('Saved'), (await screen.findByText('Saved')).textContent);
`,
      { output: 'null Saved' },
    ),
    recap(
      'Render a component and query it as a user would: by role and name, label, then text; test id last.',
      '`getBy` throws if absent, `queryBy` returns null, `findBy` and `waitFor` wait for it to appear.',
      '`userEvent` is async: `await userEvent.click(...)`; assert what the user sees after, not internal state.',
      'The library\'s helpers wrap updates in `act`; an act warning means a state update happened outside them.',
    ),
  ],

  'react-ssr-hydration': [
    guess('`renderToString` turns a component into HTML text. What does this print?', J`
import { renderToString } from 'react-dom/server';

function Hello({ name }) { return <p>Hello, <b>{name}</b></p>; }
console.log(renderToString(<Hello name="Ada" />));
`, ['`Hello, Ada`', '`<p>Hello, <b>Ada</b></p>`', 'A React element object'], 1, '`renderToString` renders the component once, on the server, and returns the HTML as a string. No effects run and no state changes: it is a snapshot.', { output: '<p>Hello, <b>Ada</b></p>' }),
    explain(
      'Server HTML, then hydration',
      'Server rendering sends finished HTML so the page shows content before any JavaScript has loaded. The page is then dead: no handlers, no state. `hydrateRoot(container, <App />)` makes it alive: React renders the app in the browser and, instead of creating new DOM, attaches itself to the HTML that is already there, adding event handlers. For that to work the first client render must produce the same output as the server did.',
      J`
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';

function App() { return <button onClick={() => console.log('clicked')}>Hi</button>; }
const root = document.getElementById('root');
root.innerHTML = renderToString(<App />);
const before = root.firstChild;
hydrateRoot(root, <App />);
console.log('same node kept:', before === root.firstChild);
`,
      { output: 'same node kept: true' },
    ),
    explain(
      'Hydration mismatches',
      'If the client\'s first render differs from the server HTML, React cannot reuse the DOM: it reports a hydration error and rebuilds on the client everything up to the nearest `Suspense` boundary (the whole root if there is none). The usual cause is a value that differs between server and browser: `Date.now()`, `Math.random()`, `localStorage`, `window` size, or `typeof window`. Below, the "server" renders `server` and the "client" renders `client`, so React reports "Hydration failed" and shows the client version anyway. The error is in the console, not on the page, which is why it is easy to miss.',
      J`
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';

let env = 'server';
function App() { return <p>{env}</p>; }
const root = document.getElementById('root');
root.innerHTML = renderToString(<App />);
env = 'client';
hydrateRoot(root, <App />);
`,
      { error: 'Hydration failed', text: 'client' },
    ),
    explain(
      'Avoiding mismatches; server components',
      'Render the same thing first, then change after hydration: keep the browser-only value in state that starts as the server value and update it in an effect (effects do not run on the server). `useId` gives ids that match on both sides. For one text that legitimately differs (a timestamp), `suppressHydrationWarning` on that element silences the warning (one level deep). React Server Components go further: components that run only on the server, marked by the framework, with `"use client"` marking the boundary where components run in the browser; they need a bundler and a server, so we read about them only. (Frameworks stream HTML with `renderToPipeableStream`.)',
      J`
import { useEffect, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';

function App() {
  const [env, setEnv] = useState('server');
  useEffect(() => { setEnv('client'); }, []);
  return <p>{env}</p>;
}
const root = document.getElementById('root');
root.innerHTML = renderToString(<App />);
hydrateRoot(root, <App />);
`,
      { text: 'client' },
    ),
    watch('Render the snippet: the first log is the HTML the server rendered, and `kept: true` shows that hydration reused the `<p>` already in the page instead of creating a new one. In the Experiment console pass a different name to `hydrateRoot` and watch React report the mismatch and replace the node.'),
    gotcha(
      'Browser-only values in the first render are the classic mismatch: `typeof window !== "undefined" ? "client" : "server"` gives different output on each side, and `new Date().toLocaleTimeString()` differs by the second. The page still works because React rebuilds the part, but you lose the speed benefit, and some browsers show a flash. Render a stable placeholder, then fill the real value in an effect.',
      J`
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';

let clock = 'server clock';
function App() { return <p>{clock}</p>; }
const root = document.getElementById('root');
root.innerHTML = renderToString(<App />);
clock = 'client clock';
hydrateRoot(root, <App />);
`,
      { error: 'Hydration failed', text: 'client clock' },
    ),
    recap(
      '`renderToString` renders once on the server to an HTML string; `hydrateRoot` attaches React to that HTML in the browser.',
      'The first client render must equal the server render; otherwise React reports a hydration error and rebuilds.',
      'Browser-only or changing values (`Date`, `Math.random`, `window`, `localStorage`) belong in state set by an effect after hydration.',
      'Server Components and `"use client"` boundaries need a framework and a server: read them on react.dev.',
    ),
  ],

  'react-project-structure': [
    guess('Which file starts the app in a Vite React project, and what does it do?', undefined, ['`index.html` runs the components directly', '`main.jsx` calls `createRoot(...).render(<App />)` and mounts the app into the page', '`package.json` renders the first component'], 1, '`index.html` has an empty `<div id="root">` and loads `main.jsx`, whose job is to create the React root on that element and render the top component, usually `App`. Everything else is imported from there.', 'react.dev Start a New React Project and the Vite template: index.html loads src/main.jsx, which calls createRoot(document.getElementById("root")).render(<App />).'),
    explain(
      'Reading a repo from the entry point',
      'To read an unfamiliar React codebase, start where it starts: `main.jsx` (the root, and the providers wrapped around the app: Strict Mode, router, store, theme), then `App.jsx` (the layout and routes), then follow the component you care about. Imports are the map: `import Cart from "./features/cart/Cart"` tells you where it lives. Feature folders (`features/cart/`) group components, hooks and helpers by topic; a `components/` folder holds shared pieces. Names tell you which is which: a `useX` file is a hook, `XProvider` supplies context.',
      J`
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`,
      {
        as: 'main.jsx',
        files: { 'App.jsx': "export default function App() { return <h1>Shop</h1>; }" },
        text: 'Shop',
      },
    ),
    explain(
      'Where does the state live?',
      'For any symptom ("the count is wrong"), find the component that owns the state. Search for `useState`, `useReducer` or `createContext` near the component that shows the wrong thing, then walk up the props: the value you see is passed down from the owner. The classic mistake is changing a copy: a component that kept its own `useState(props.x)` ignores the real source. Tracing means: symptom, the component that draws it, the props it receives, the parent that passes them, the state that owns them.',
      J`
import { useState } from 'react';

function Header({ count }) { return <h1>Cart ({count})</h1>; }
function Product({ onAdd }) { return <button onClick={onAdd}>add</button>; }
export default function App() {
  const [count, setCount] = useState(0);
  return <><Header count={count} /><Product onAdd={() => setCount(count + 1)} /></>;
}
`,
      { actions: clicks(2), texts: ['Cart (0)add', 'Cart (1)add', 'Cart (2)add'] },
    ),
    explain(
      'Routing and data libraries',
      'A router decides which component to show for the address. The idea fits in a few lines: read the location, subscribe to its changes (`useSyncExternalStore`), and render the matching component; real routers (React Router, TanStack Router, a framework\'s file-based routes) add nesting, loading and links. Data libraries (TanStack Query, SWR) keep a cache of server data keyed by the request, so components share results and refetch intelligently instead of each running its own fetch effect (lesson 20). Build tools (Vite, a framework) read environment variables and bundle the code; those are configuration to read, not to run here.',
      J`
import { useSyncExternalStore } from 'react';
const subscribe = (fn) => { window.addEventListener('hashchange', fn); return () => window.removeEventListener('hashchange', fn); };
const usePath = () => useSyncExternalStore(subscribe, () => location.hash.slice(1) || '/');

const routes = { '/': () => <p>Home</p>, '/about': () => <p>About us</p> };
export default function App() {
  const Page = routes[usePath()] ?? (() => <p>Not found</p>);
  return <><a href="#/about">about</a><Page /></>;
}
`,
      { actions: [{ click: 'a' }], texts: ['aboutHome', 'aboutAbout us'] },
    ),
    watch('Render the snippet and click the button: `items` lives in `App`, `Header` shows its length and `Product` reports the click through `onAdd`. Trace one click as a map: handler, setter, owner of the state, props, header.'),
    gotcha(
      'A route component that stays mounted keeps its state. If `/user/1` and `/user/2` both render the same `User` component at the same position, React reuses the instance and its state (lesson 12), so a form shows the previous user\'s draft. Key the route component by the id, or reset the state when the id changes. When you read a router, look for what identifies each route instance.',
      J`
import { useState } from 'react';

function User({ id }) {
  const [note, setNote] = useState('');
  return <><h2>User {id}</h2><input value={note} onChange={(e) => setNote(e.target.value)} /><p>[{note}]</p></>;
}
export default function App() {
  const [id, setId] = useState(1);
  return <><button onClick={() => setId(2)}>user 2</button><User id={id} /></>;
}
`,
      { actions: [{ input: 'input', value: 'draft' }, { click: 'button' }], texts: ['user 2User 1[]', 'user 2User 1[draft]', 'user 2User 2[draft]'] },
    ),
    recap(
      'Start reading at `main.jsx` (root and providers), then `App` (layout and routes), then follow imports into feature folders.',
      'Trace a symptom to the component that draws it, the props it gets, and the state that owns them.',
      'A router reads the location, subscribes to changes and renders the matching component; data libraries cache server data by key.',
      'A route component reused for different ids keeps its state unless it is keyed.',
    ),
  ],

  'react-bug-patterns': [
    guess('Which is the first thing to do with a bug you cannot yet explain?', undefined, ['Add `memo` and `useCallback` everywhere', 'Reproduce it, then log renders and values to see what actually happens', 'Rewrite the component'], 1, 'Reproduce it reliably, then observe: a `console.log` in the body shows how often and with what values a component renders; the DevTools Profiler shows why. Most React bugs fall into a few known patterns, which the next pages list.', 'react.dev Debugging and Render and Commit: React bugs are diagnosed by observing renders and state; no single source states a fixed first step, so this is the method used throughout the track.'),
    explain(
      'State and closures',
      'Three patterns. Stale closure: a timer or listener created with `[]` reports old values (lesson 18). Mutated state: `push`, `sort` or `obj.x = 1` on state and then `set` of the same object does nothing (lesson 10). Derived-state copy: `useState(props.x)` or a copy of an item goes stale when the source changes (lessons 11 and 19). The check for each: is the value read from the render it belongs to, and is a new object handed to the setter?',
      J`
import { useState } from 'react';

export default function App() {
  const [items, setItems] = useState(['a']);
  const [copy] = useState(items[0]);
  return <button onClick={() => setItems(['b'])}>{items[0]} / {copy}</button>;
}
`,
      { actions: clicks(1), texts: ['a / a', 'b / a'] },
    ),
    explain(
      'Identity and effects',
      'Missing or index keys, and a component defined inside another, show up as state in the wrong place or resets (lessons 12 and 13). Effect loops come from an object or function dependency that is new on every render, and races from a fetch with no cleanup (lessons 17 and 20). A missing cleanup leaves listeners and timers running (lesson 16). The check: what identifies this component, and what does this effect start that must be stopped?',
      J`
import { useEffect, useState } from 'react';

export default function App() {
  const [n, setN] = useState(0);
  const options = { n };
  useEffect(() => { console.log('effect'); }, [options]);
  return <button onClick={() => setN(n + 1)}>{n}</button>;
}
`,
      { actions: clicks(2), output: 'effect\neffect\neffect' },
    ),
    explain(
      'Context, hooks and structure',
      'A context value made inline re-renders every consumer (lesson 25). A hook called conditionally ends in "Rendered fewer hooks than expected" (lesson 27). A route reused across ids keeps stale state (lesson 42). An external store read in render misses updates (lesson 38). Learn to match a symptom to one of these: "slow typing" is state too high or an inline context value; "value frozen" is a stale closure; "state jumps to the wrong row" is keys; "works in dev, twice" is Strict Mode finding impurity.',
    ),
    watch('Render the snippet and click: the first value follows `items` and the second stays on `a`, because the copy was taken once. Name the pattern before reading the code.'),
    gotcha(
      'Do not fix the symptom with a bigger hammer. Wrapping everything in `memo`, adding `setTimeout`, copying state "to be safe" or silencing a lint rule hides the cause and leaves the bug for a later change. Find the pattern, change the one line that is wrong, and check the symptom is gone by the same reproduction.',
      J`
import { useState } from 'react';

export default function App() {
  const [items, setItems] = useState([1, 2]);
  function add() { items.push(3); setItems(items); }
  return <button onClick={add}>{items.length}</button>;
}
`,
      { actions: clicks(1), texts: ['2', '2'] },
    ),
    recap(
      'Method: reproduce, log renders and values, find which pattern the symptom matches, change one thing, check with the same reproduction.',
      'State patterns: stale closure, mutated state, derived-state copies. Identity patterns: missing or index keys, components defined inside components.',
      'Effect patterns: object or function dependencies (loops), missing cleanups, unguarded races.',
      'Other patterns: inline context values, conditional hooks, stale route state, external stores without `useSyncExternalStore`.',
    ),
  ],

  'react-frontier': [
    guess('Server Components run only on the server. Can the sandbox of this app run one?', undefined, ['Yes, like any component', 'No: they need a bundler and a server; they are read about here', 'Only inside Strict Mode'], 1, 'Server Components are rendered by a framework or bundler on a server and sent to the client in a special format. The sandbox runs only browser code, so this lesson is reading, with the react.dev page for each claim.', 'react.dev Server Components: "Server Components are a new type of Component that renders ahead of time, before bundling, in an environment separate from your client app or SSR server"; they need a supporting framework or bundler.'),
    explain(
      'Server Components and Server Functions',
      'In a framework that supports them, components are Server Components by default: they run on the server, can read a database or files directly, and send only their output to the browser, with no component code in the client bundle. A file starting with `"use client"` marks where browser-side components begin (state, effects, event handlers must live there). A `"use server"` function is a Server Function: the client calls it like a function (often as a form `action`) and it runs on the server. This is how frameworks such as Next.js and React Router in framework mode use React 19.',
    ),
    explain(
      'The React Compiler',
      'The React Compiler is a build-time tool that analyses components and inserts the memoisation you would write by hand (`memo`, `useMemo`, `useCallback`), following the Rules of React. Code that breaks those rules (mutating state, reading refs in render) is skipped or reported, which is another reason to write pure components. Where it is enabled, you mostly stop writing manual memoisation (lesson 33). It is a build step, so it cannot run in this app.',
    ),
    explain(
      'Newer APIs worth knowing',
      'React 19 added `use`, form actions, `useOptimistic` and `useActionState`, covered earlier. Since 19.2 there are `Activity` (hide a subtree and keep its state, lesson 38) and `useEffectEvent` (lesson 18). `<ViewTransition>` wraps elements to animate them with the browser\'s View Transition API when React changes them in a transition, and `addTransitionType` labels the kind of transition so animations can differ; browsers without the API show no animation. `cacheSignal` returns an `AbortSignal` that fires when a server `cache()` lifetime ends, and is for Server Components only. Check the react.dev reference for the status of each before relying on it.',
      J`
import { ViewTransition, useState } from 'react';

export default function App() {
  const [on, setOn] = useState(false);
  return <>
    <button onClick={() => setOn(!on)}>toggle</button>
    <ViewTransition><p>{on ? 'second' : 'first'}</p></ViewTransition>
  </>;
}
`,
      { actions: clicks(1), texts: ['togglefirst', 'togglesecond'] },
    ),
    watch('This lesson is optional reading. Render the snippet: `ViewTransition` changes nothing about what is drawn; it only adds an animation where the browser supports it. Everything else on this page names a react.dev page you can read.'),
    gotcha(
      'Frontier features arrive first in canary or in frameworks, and docs change faster than courses. Before adopting one, read its react.dev page for the status note, check that your framework or bundler supports it, and keep the fundamentals first: purity, state, effects and keys are what every one of these builds on.',
    ),
    recap(
      'Server Components, `"use client"` and Server Functions need a framework and a server; they are not run in this app.',
      'The React Compiler adds memoisation at build time and rewards pure components.',
      '`Activity`, `useEffectEvent`, `ViewTransition` and `cacheSignal` are newer APIs: check each page\'s status before relying on it.',
      'The fundamentals of Chapters 0 to 5 are what all of these build on.',
    ),
  ],
};
