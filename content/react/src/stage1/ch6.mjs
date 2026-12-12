// React Chapter 6 · React in real codebases: the checks. TypeScript claims are `types` checks (the repo's TypeScript with @types/react
// 19.3, strict); tests use the Testing Library in script entries; server rendering uses renderToString and hydrateRoot (a hydration
// mismatch is an uncaught "Hydration failed" error in the sandbox). react-frontier is optional reading settled by verify.reasoning.
import { J, F, app, clicks, po, mcq, multi, fb, spot } from '../lib.mjs';

const ts = (code) => ({ 'App.tsx': code });
const TL = "import { render, screen } from '@testing-library/react';\n";
const SSR = "import { renderToString } from 'react-dom/server';\nimport { hydrateRoot } from 'react-dom/client';\n";

const FETCH_STUB = J`
import { useEffect, useState } from 'react';
import { render, screen } from '@testing-library/react';

function User({ id }) {
  const [name, setName] = useState('...');
  useEffect(() => { fetch('/api/users/' + id).then((r) => r.json()).then((u) => setName(u.name)); }, [id]);
  return <p>{name}</p>;
}
const calls = [];
globalThis.fetch = async (url) => { calls.push(url); return { json: async () => ({ name: 'User ' + url.slice(-1) }) }; };
const { rerender } = render(<User id={7} />);
await screen.findByText('User 7');
rerender(<User id={8} />);
await screen.findByText('User 8');
console.log(screen.getByText('User 8').tagName, calls.join());
`;

export default [
  {
    concept: 'react-typescript',
    lesson: {
      mentalModel:
        'Types exist only for the compiler: the browser runs the code either way, and TypeScript is the safety net that reports mistakes before they ship. Describe props with a `type` (optional with `?`, `ReactNode` for `children`), events with `ChangeEvent<HTMLInputElement>`, state that starts empty as a union with `null`, and a DOM ref as `useRef<HTMLInputElement>(null)`, which must be checked before use. Reducer actions are a discriminated union that narrows inside `switch`, and `ComponentProps<"button">` reuses the props of a native element.',
      snippet: J`
import type { ReactNode } from 'react';

type Props = { title: string; children: ReactNode };

function Box({ title, children }: Props) {
  return <section><h2>{title}</h2>{children}</section>;
}
export default function App() {
  return <Box title="Tea"><p>green</p></Box>;
}
`,
      gotcha: '`ref.current.focus()` does not type-check, because a DOM ref is `null` until the element is attached. Check it (`ref.current?.focus()`) rather than silencing it with `!` or `as`: the error would come back at runtime.',
      verify: { as: 'App.tsx', text: 'Teagreen', types: true },
    },
    questions: [
      mcq(
        'a',
        1,
        'What happens to the type annotations of a React component when the app runs in the browser?',
        ['They are removed: only the compiler uses them', 'They are checked again on every render', 'They make the component slower', 'They are turned into prop validation'],
        0,
        ['Does JavaScript have types?'],
        { entry: 'App.tsx', files: ts("function Badge({ label }: { label: string }) { return <b>{label}</b>; }\nexport default function App() { return <Badge label={5 as unknown as string} />; }"), checks: [{ entry: 'App.tsx', files: ts("function Badge({ label }: { label: string }) { return <b>{label}</b>; }\nexport default function App() { return <Badge label={5 as unknown as string} />; }"), text: '5', types: true }] },
      ),
      fb(
        'b',
        2,
        'The user starts as nobody. Fill the blank with the type that makes this compile.',
        J`
import { useState } from 'react';

export default function App() {
  const [user, setUser] = useState<string | ___>(null);
  return <button onClick={() => setUser('Ada')}>{user ?? 'nobody'}</button>;
}
`,
        [['null']],
        { as: 'App.tsx', types: true, actions: clicks(1), texts: ['nobody', 'Ada'] },
        ['What value does the state start with?'],
      ),
      spot(
        'c',
        2,
        'The compiler reports `\'user\' is possibly \'null\'`. Which line is wrong?',
        J`
import { useState } from 'react';
type User = { name: string };

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  return <button onClick={() => setUser({ name: 'Ada' })}>{user.name}</button>;
}
`,
        [6],
        { line: 6, text: "  return <button onClick={() => setUser({ name: 'Ada' })}>{user?.name ?? 'nobody'}</button>;" },
        { as: 'App.tsx', types: true },
        ['What is the value of `user` before the first click?'],
      ),
      spot(
        'd',
        3,
        'The compiler rejects one `case` of the reducer. Which line is wrong?',
        J`
type Action = { type: 'added'; text: string } | { type: 'cleared' };

function reducer(state: string[], action: Action): string[] {
  switch (action.type) {
    case 'added': return [...state, action.text];
    case 'clear': return [];
    default: return state;
  }
}
export default function App() { return <p>{reducer(['a'], { type: 'cleared' }).length}</p>; }
`,
        [6],
        { line: 6, text: "    case 'cleared': return [];" },
        { as: 'App.tsx', types: true, text: '0' },
        ['Compare the case with the names in the union.'],
      ),
      mcq(
        'e',
        3,
        'A `Tone` wrapper should accept every prop of a native button (such as `disabled`) plus its own `tone`. Which type does that?',
        ['`type Props = { tone: string }`', '`type Props = Button & { tone: string }`', '`type Props = any`', '`type Props = ComponentProps<"button"> & { tone: string }`'],
        3,
        ['Which utility type gives the props of a built-in element?'],
        { checks: [{ entry: 'App.tsx', files: ts("import type { ComponentProps } from 'react';\ntype Props = ComponentProps<'button'> & { tone: string };\nfunction Tone({ tone, ...rest }: Props) { return <button data-tone={tone} {...rest} />; }\nexport default function App() { return <Tone tone=\"warm\" disabled>go</Tone>; }"), types: true }, { entry: 'App.tsx', files: ts("type Props = { tone: string };\nfunction Tone({ tone }: Props) { return <button data-tone={tone} />; }\nexport default function App() { return <Tone tone=\"warm\" disabled />; }"), types: 'TS2322' }] },
      ),
      multi(
        'f',
        3,
        'Which of these produce a compile error with strict TypeScript? Pick every one.',
        ['Passing `label={5}` to a prop typed `string`', 'Calling `ref.current.focus()` on `useRef<HTMLInputElement>(null)`', 'Reading `user.name` when `user` is `{ name: string } | null`', 'Passing `label="5"` to a prop typed `string`', 'Writing `useState<string | null>(null)`'],
        [0, 1, 2],
        ['Which of these can the compiler show to be wrong without running anything?'],
        { checks: [{ entry: 'App.tsx', files: ts("import { useRef, useState } from 'react';\nfunction B({ label }: { label: string }) { return <b>{label}</b>; }\nexport default function App() {\n  const ref = useRef<HTMLInputElement>(null);\n  const [user] = useState<{ name: string } | null>(null);\n  ref.current.focus();\n  console.log(user.name);\n  return <B label={5} />;\n}"), types: 'TS18047', allowWarnings: true, error: 'Cannot read properties' }] },
      ),
      mcq(
        'g',
        3,
        'A `Row` takes the prop `onPick: (id: number) => void`. Which use is a compile error with strict TypeScript?',
        ['`<Row onPick={(id: number) => console.log(id)} />`', '`<Row onPick={(id: string) => console.log(id)} />`', '`<Row onPick={() => console.log("picked")} />`', '`<Row onPick={console.log} />`'],
        1,
        ['A callback must accept what the caller will give it. What does `Row` pass?'],
        {
          checks: [
            ['(id: number) => console.log(id)', true],
            ['(id: string) => console.log(id)', 'TS2322'],
            ['() => console.log("picked")', true],
            ['console.log', true],
          ].map(([fn, types]) => ({ entry: 'App.tsx', files: ts(`function Row({ onPick }: { onPick: (id: number) => void }) { return <button onClick={() => onPick(7)}>pick</button>; }\nexport default function App() { return <Row onPick={${fn}} />; }`), types })),
        },
      ),
      mcq(
        'h',
        4,
        'A parent passes the setter of `useState(0)` to a child as `onChange`. Which prop type lets the child call both `onChange(5)` and `onChange((c) => c + 1)`?',
        ['`(n: number) => void`', '`Dispatch<SetStateAction<number>>`', '`() => number`', '`number`'],
        1,
        ['The setter accepts a value or an updater function. Which type describes both?'],
        {
          checks: [
            { entry: 'App.tsx', files: ts("import { useState } from 'react';\nfunction Child({ onChange }: { onChange: (n: number) => void }) { return <button onClick={() => onChange((c) => c + 1)}>+</button>; }\nexport default function App() { const [n, setN] = useState(0); return <Child onChange={setN} />; }"), types: 'TS2345' },
            { entry: 'App.tsx', files: ts("import { useState } from 'react';\nimport type { Dispatch, SetStateAction } from 'react';\nfunction Child({ onChange }: { onChange: Dispatch<SetStateAction<number>> }) { return <button onClick={() => { onChange(5); onChange((c) => c + 1); }}>+</button>; }\nexport default function App() { const [n, setN] = useState(0); return <Child onChange={setN} />; }"), types: true },
          ],
        },
      ),
    ],
  },

  {
    concept: 'react-testing',
    lesson: {
      mentalModel:
        'The Testing Library renders a component into a real DOM and queries it the way a user does: by role and accessible name, then label, then text; a test id is the last resort. `getBy` throws when nothing matches, `queryBy` returns `null`, `findBy` and `waitFor` wait for something that appears later. `userEvent` simulates a person (`await userEvent.click(...)`). Test behaviour, what the user sees after an action, not internal state, so refactors do not break tests. Its helpers wrap updates in `act`; an act warning means an update happened outside them.',
      snippet: J`
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

function Greeter() {
  const [name, setName] = useState('');
  return <><label>Name <input value={name} onChange={(e) => setName(e.target.value)} /></label><p>Hello {name}</p></>;
}
render(<Greeter />);
await userEvent.type(screen.getByLabelText('Name'), 'Ada');
console.log(screen.getByText(/Hello/).textContent);
`,
      gotcha: '`getBy` on something that appears later throws at once: use `findBy`. And a query by test id or class passes while the control is unusable for a keyboard: query by role and name.',
      verify: { output: 'Hello Ada' },
    },
    questions: [
      mcq(
        'a',
        1,
        'Which query should a test use to find a Save button?',
        ['`getByTestId("save")`', '`container.querySelector(".btn-save")`', '`getByText("Sav")`', '`getByRole("button", { name: "Save" })`'],
        3,
        ['Which query matches how a screen reader user finds it?'],
        { checks: [{ files: app(`${TL}render(<button>Save</button>);\nconsole.log(screen.getByRole('button', { name: 'Save' }).textContent);`), output: 'Save' }], reasoning: 'Testing Library "About queries", priority: getByRole (with name) first, then label, placeholder, text; test ids last.' },
      ),
      fb(
        'b',
        2,
        'Fill the blank so that the test waits for the text that appears 50 ms later.',
        J`
import { useEffect, useState } from 'react';
import { render, screen } from '@testing-library/react';

function Later() {
  const [show, setShow] = useState(false);
  useEffect(() => { setTimeout(() => setShow(true), 50); }, []);
  return show ? <p>Loaded</p> : null;
}
render(<Later />);
console.log((await screen.___('Loaded')).tagName);
`,
        [['findByText']],
        { output: 'P' },
        ['The query that waits instead of failing at once.'],
      ),
      spot(
        'c',
        3,
        'The test fails with "Unable to find an element": the text shows up 50 ms after the click. Which line is wrong?',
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
console.log(screen.getByText('Saved').textContent);
`,
        [11],
        { line: 11, text: "console.log((await screen.findByText('Saved')).textContent);" },
        { output: 'Saved' },
        ['Is the text on the page at the moment the query runs?'],
      ),
      mcq(
        'd',
        3,
        'Which test survives a refactor that renames the component\'s state and handler, as long as the screen behaves the same?',
        ['One that calls the handler function directly', 'One that reads the component\'s state', 'One that clicks the button and checks the text the user sees', 'One that counts how many times the component rendered'],
        2,
        ['Which one describes only what a user can observe?'],
        { reasoning: 'Testing Library guiding principles: tests should resemble how the software is used; avoid testing implementation details (state, handlers, render counts) because they break on refactors.' },
      ),
      multi(
        'e',
        3,
        'Which statements about the Testing Library queries are true? Pick every one.',
        ['`queryBy` returns `null` when nothing matches', '`getBy` throws when nothing matches', '`findBy` waits for the element to appear', '`getBy` waits up to one second like `findBy`', '`queryBy` throws when nothing matches'],
        [0, 1, 2],
        ['Which prefixes are synchronous and which are asynchronous?'],
        { checks: [{ files: app(`${TL}render(<p>x</p>);\nconsole.log(screen.queryByText('y'));\ntry { screen.getByText('y'); } catch (e) { console.log('threw'); }\nconsole.log((await screen.findByText('x')).tagName);`), output: 'null\nthrew\nP' }] },
      ),
      po(
        'f',
        3,
        'A hook is tested with `renderHook`. What is printed?',
        J`
import { useState } from 'react';
import { renderHook, act } from '@testing-library/react';

function useToggle(initial) {
  const [on, setOn] = useState(initial);
  return [on, () => setOn(!on)];
}
const { result, rerender } = renderHook(({ initial }) => useToggle(initial), { initialProps: { initial: false } });
console.log(result.current[0]);
act(() => result.current[1]());
rerender({ initial: false });
console.log(result.current[0]);
act(() => result.current[1]());
rerender({ initial: true });
console.log(result.current[0]);
`,
        'false\ntrue\nfalse',
        ['Does the argument matter after the first render?'],
      ),
      po(
        'g',
        3,
        'Two sections each have Remove buttons. What is printed?',
        J`
import { render, screen, within } from '@testing-library/react';

render(<>
  <section aria-label="Cart"><button>Remove</button><button>Remove</button></section>
  <section aria-label="Saved"><button>Remove</button></section>
</>);
console.log(screen.getAllByRole('button').length);
const cart = screen.getByRole('region', { name: 'Cart' });
console.log(within(cart).getAllByRole('button').length);
try { screen.getByRole('button', { name: 'Remove' }); } catch (e) { console.log('several'); }
`,
        '3\n2\nseveral',
        ['`getBy` also throws when more than one element matches.'],
      ),
      mcq(
        'h',
        4,
        'The test replaces `fetch` with a function that records its URL, renders `User` for id 7, waits for the name, then renders it again with id 8 and waits. What does `calls` hold at the end?\n' + F(FETCH_STUB),
        ['`/api/users/7` only: the effect runs once', '`/api/users/7,/api/users/8`', '`/api/users/8` only: the second call replaces the first', 'Nothing: `fetch` is blocked in tests'],
        1,
        ['What is in the effect\'s dependency list, and what changed?'],
        { checks: [{ files: app(FETCH_STUB), output: 'P /api/users/7,/api/users/8' }] },
      ),
    ],
  },

  {
    concept: 'react-ssr-hydration',
    lesson: {
      mentalModel:
        '`renderToString` renders a component once on the server and returns HTML, so the page shows content before any JavaScript loads. `hydrateRoot(container, <App />)` then attaches React to that existing HTML in the browser instead of creating new DOM. The first client render must produce exactly what the server did: a value that differs (`Date`, `Math.random()`, `localStorage`, `typeof window`) causes a hydration error and a rebuild of that part. Render a stable value first and change it in an effect, use `useId` for ids, and `suppressHydrationWarning` for a text that must differ. Server Components and `"use client"` need a framework and a server.',
      snippet: J`
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';

function Greeting({ name }) { return <p>Hello, <b>{name}</b></p>; }
const root = document.getElementById('root');
root.innerHTML = renderToString(<Greeting name="Ada" />);
console.log(root.innerHTML);
const before = root.firstChild;
hydrateRoot(root, <Greeting name="Ada" />);
console.log('kept:', before === root.firstChild);
`,
      gotcha: 'Browser-only values in the first render (`typeof window`, a clock, `localStorage`) make the server and client output differ: React reports a hydration error and rebuilds. Render a stable placeholder, then fill the real value in an effect.',
      verify: { output: '<p>Hello, <b>Ada</b></p>\nkept: true' },
    },
    questions: [
      mcq(
        'a',
        1,
        'What does `hydrateRoot` do?',
        ['It attaches React to HTML that is already in the page, adding handlers and state', 'It renders the app to an HTML string on the server', 'It downloads the JavaScript bundle', 'It caches the server response'],
        0,
        ['What state is the page in after the server HTML arrives and before hydration?'],
        { reasoning: 'react.dev hydrateRoot reference: "hydrateRoot lets you display React components inside a browser DOM node whose HTML content was previously generated by react-dom/server."' },
      ),
      po(
        'b',
        2,
        'What does `renderToString` return?',
        J`
import { renderToString } from 'react-dom/server';

function List({ items }) { return <ul>{items.map((t) => <li key={t}>{t}</li>)}</ul>; }
console.log(renderToString(<List items={['tea', 'milk']} />));
`,
        '<ul><li>tea</li><li>milk</li></ul>',
        ['It is plain HTML; keys do not appear in it.'],
      ),
      spot(
        'c',
        2,
        'React reports a hydration failure: the first client render differs from the server HTML. Which line is wrong?',
        J`
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';

let n = 1;
function App() { return <p>{n}</p>; }
const root = document.getElementById('root');
root.innerHTML = renderToString(<App />);
n = 2;
hydrateRoot(root, <App />);
`,
        [8],
        { line: 8, text: 'n = 1;' },
        { text: '1' },
        ['What must be true of the data between the server render and the first client render?'],
      ),
      fb(
        'd',
        3,
        'Fill the blank so that the first client render matches the server, and the browser-only value appears after hydration.',
        J`
import { useEffect, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';

function App() {
  const [env, setEnv] = useState('server');
  useEffect(() => { setEnv(___); }, []);
  return <p>{env}</p>;
}
const root = document.getElementById('root');
root.innerHTML = renderToString(<App />);
hydrateRoot(root, <App />);
`,
        [["'client'", '"client"']],
        { text: 'client' },
        ['Effects run only in the browser.'],
      ),
      mcq(
        'e',
        3,
        'Which of these in a component\'s first render can cause a hydration mismatch?',
        ['A prop passed by the parent', '`useState(0)`', '`new Date().getSeconds()`', 'A static string'],
        2,
        ['Which value can be different on the server and in the browser?'],
        { checks: [{ files: app(`${SSR}let sec = 10;\nfunction App() { return <p>{sec}</p>; }\nconst root = document.getElementById('root');\nroot.innerHTML = renderToString(<App />);\nsec = 11;\nhydrateRoot(root, <App />);`), error: 'Hydration failed', text: '11' }] },
      ),
      multi(
        'f',
        3,
        'Which statements about server rendering are true? Pick every one.',
        ['`renderToString` does not run effects', 'The first client render must match the server HTML', '`typeof window` is a safe way to render different output on the server and the client', 'React Server Components can run in this sandbox'],
        [0, 1],
        ['What does hydration compare, and which side runs effects?'],
        { reasoning: 'react.dev renderToString reference (no effects, a snapshot), hydrateRoot reference (the rendered output must match the server HTML; mismatches are errors), and Server Components reference (need a bundler and server, so they cannot run in the sandbox).' },
      ),
    ],
  },

  {
    concept: 'react-project-structure',
    lesson: {
      mentalModel:
        'To read an unfamiliar React codebase, start at the entry: `main.jsx` creates the root and wraps the app in providers (Strict Mode, router, store, theme), `App` holds the layout and routes, and imports are the map into feature folders. For a symptom, trace it: the component that draws it, the props it gets, the parent that passes them, the state that owns them. A router reads the location, subscribes to changes (`useSyncExternalStore`) and renders the matching component; data libraries cache server data by key. A route component reused for different ids keeps its state unless it is keyed.',
      snippet: J`
import { useState } from 'react';

function Header({ count }) { return <h1>Cart ({count})</h1>; }
function Product({ name, onAdd }) { return <button onClick={() => onAdd(name)}>add {name}</button>; }
export default function App() {
  const [items, setItems] = useState([]);
  return <>
    <Header count={items.length} />
    <Product name="tea" onAdd={(n) => setItems([...items, n])} />
  </>;
}
`,
      gotcha: 'A route component that stays mounted for `/user/1` and `/user/2` keeps its state, so a form shows the previous user\'s draft. Key it by the id.',
      verify: { actions: clicks(2), texts: ['Cart (0)add tea', 'Cart (1)add tea', 'Cart (2)add tea'] },
    },
    questions: [
      mcq(
        'a',
        1,
        'In a Vite React project, which file creates the React root and renders the first component?',
        ['`package.json`', '`vite.config.js`', '`main.jsx`', '`README.md`'],
        2,
        ['`index.html` loads one script. Which?'],
        { checks: [{ files: { 'main.jsx': "import { createRoot } from 'react-dom/client';\nimport App from './App';\ncreateRoot(document.getElementById('root')).render(<App />);", 'App.jsx': 'export default function App() { return <h1>Shop</h1>; }' }, entry: 'main.jsx', text: 'Shop' }], reasoning: 'react.dev Start a New React Project and the Vite template: index.html loads src/main.jsx, which calls createRoot(...).render(<App />).' },
      ),
      spot(
        'b',
        2,
        'The header shows a count that never changes. Which line is wrong?',
        J`
import { useState } from 'react';

function Header({ count }) { return <h1>Cart ({count})</h1>; }
function Product({ onAdd }) { return <button onClick={onAdd}>add</button>; }
export default function App() {
  const [items, setItems] = useState([]);
  return <>
    <Header count={0} />
    <Product onAdd={() => setItems([...items, 'tea'])} />
  </>;
}
`,
        [8],
        { line: 8, text: '    <Header count={items.length} />' },
        { actions: clicks(1), texts: ['Cart (0)add', 'Cart (1)add'] },
        ['Follow the value the header shows back to where it comes from.'],
      ),
      mcq(
        'c',
        2,
        'A page shows a wrong total. What is the best first step to find the bug?',
        ['Rewrite the component', 'Wrap every component in `memo`', 'Add `setTimeout` to the handler', 'Find the component that draws the total, then the props it receives and the state that owns them'],
        3,
        ['Where does the number come from?'],
        { reasoning: 'react.dev Thinking in React: identify the minimal state and who owns it; data flows down as props, so a wrong value is traced up to the owning component.' },
      ),
      spot(
        'd',
        3,
        'Moving from user 1 to user 2 keeps the note typed for user 1. Which line is wrong?',
        J`
import { useState } from 'react';

function User({ id }) {
  const [note, setNote] = useState('');
  return <><h2>User {id}</h2><input value={note} onChange={(e) => setNote(e.target.value)} /><p>[{note}]</p></>;
}
export default function App() {
  const [id, setId] = useState(1);
  return <><button onClick={() => setId(2)}>next</button><User id={id} /></>;
}
`,
        [9],
        { line: 9, text: '  return <><button onClick={() => setId(2)}>next</button><User key={id} id={id} /></>;' },
        { actions: [{ input: 'input', value: 'draft' }, { click: 'button' }], texts: ['nextUser 1[]', 'nextUser 1[draft]', 'nextUser 2[]'] },
        ['What makes React treat `User` for id 2 as a different component from `User` for id 1?'],
      ),
      multi(
        'e',
        3,
        'Which statements about reading a React codebase are true? Pick every one.',
        ['`main.jsx` usually creates the root and wraps the app in providers', 'A file named `useX.js` is probably a custom hook', 'State shown by a component always lives in that same component', 'Reading a repo is best done by opening files alphabetically', 'A router decides which component to render for the current address'],
        [0, 1, 4],
        ['Where can the state of a displayed value live?'],
        { reasoning: 'react.dev Start a New React Project (main.jsx as the entry), Reusing Logic with Custom Hooks (use-prefixed functions are hooks), Sharing State Between Components (state may live in an ancestor and arrive as props); routers map the location to components.' },
      ),
    ],
  },

  {
    concept: 'react-bug-patterns',
    lesson: {
      mentalModel:
        'Most React bugs match a few patterns. State and closures: a stale closure (a timer or listener with `[]`), mutated state, a derived-state copy. Identity: missing or index keys, a component defined inside another. Effects: an object or function dependency that loops, a missing cleanup, an unguarded race. Elsewhere: an inline context value, a conditional hook, stale route state, an external store read without `useSyncExternalStore`. Method: reproduce, log renders and values, match the symptom to a pattern, change one thing, and check with the same reproduction.',
      snippet: J`
import { useState } from 'react';

export default function App() {
  const [items, setItems] = useState(['a']);
  const [copy] = useState(items[0]);
  return <button onClick={() => setItems(['b'])}>{items[0]} / {copy}</button>;
}
`,
      gotcha: 'Do not fix a symptom with a bigger hammer (`memo` everywhere, a `setTimeout`, a copy of the state "to be safe"): find the pattern, change the one wrong line, and confirm with the same reproduction.',
      verify: { actions: clicks(1), texts: ['a / a', 'b / a'] },
    },
    questions: [
      spot(
        'a',
        2,
        'The log always prints `n is 0`, although the page shows the right count. Which line is wrong?',
        J`
import { useState, useEffect } from 'react';

export default function App() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const onKey = () => console.log('n is', n);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return <button onClick={() => setN(n + 1)}>{n}</button>;
}
`,
        [9],
        { line: 9, text: '  }, [n]);' },
        { actions: [{ click: 'button' }, { key: 'button', value: 'a' }], output: 'n is 1' },
        ['Which render created the function that the listener calls?'],
      ),
      spot(
        'b',
        2,
        'Adding an item does nothing on screen. Which line is wrong?',
        J`
import { useState } from 'react';

export default function App() {
  const [items, setItems] = useState(['a']);
  function add() { items.push('b'); setItems(items); }
  return <button onClick={add}>{items.join()}</button>;
}
`,
        [5],
        { line: 5, text: "  function add() { setItems([...items, 'b']); }" },
        { actions: clicks(1), texts: ['a', 'a,b'] },
        ['Does React see a new array?'],
      ),
      spot(
        'c',
        2,
        'Checked rows jump to the wrong item after the first row is deleted. Which line is wrong?',
        J`
import { useState } from 'react';

function Row({ name }) {
  const [n, setN] = useState(0);
  return <li><button onClick={() => setN(n + 1)}>{name} {n}</button></li>;
}
export default function App() {
  const [names, setNames] = useState(['A', 'B']);
  return <><button id="d" onClick={() => setNames(names.slice(1))}>del</button><ul>{names.map((t, i) => <Row key={i} name={t} />)}</ul></>;
}
`,
        [9],
        { line: 9, text: '  return <><button id="d" onClick={() => setNames(names.slice(1))}>del</button><ul>{names.map((t) => <Row key={t} name={t} />)}</ul></>;' },
        { actions: [{ click: 'li:nth-child(2) button' }, { click: '#d' }], texts: ['delA 0B 0', 'delA 0B 1', 'delB 1'] },
        ['What does the key identify when it is the index?'],
      ),
      spot(
        'd',
        3,
        'The effect runs after every render, not only when the query changes. Which line is wrong?',
        J`
import { useState, useEffect } from 'react';

export default function App() {
  const [n, setN] = useState(0);
  const params = { q: 'tea' };
  useEffect(() => { console.log('fetch', params.q); }, [params]);
  return <button onClick={() => setN(n + 1)}>{n}</button>;
}
`,
        [6],
        { line: 6, text: "  useEffect(() => { console.log('fetch', params.q); }, [params.q]);" },
        { actions: clicks(2), output: 'fetch tea' },
        ['Is `params` the same object on every render?'],
      ),
      mcq(
        'e',
        3,
        'Typing in a field makes a large, unrelated part of the page re-render and feel slow. Which two patterns should you check first?',
        ['State that lives too high, and an inline object in a context value', 'A missing key and a stale closure', 'A missing cleanup and a race', 'A conditional hook and a mutated reducer'],
        0,
        ['What makes a lot of components render when one input changes?'],
        { reasoning: 'react.dev Render and Commit (a state change re-renders the component and everything below it) and useContext reference (an inline value object re-renders every consumer): these are the usual causes of re-render slowness, see lessons 25 and 34.' },
      ),
      multi(
        'f',
        3,
        'Match symptoms to causes. Which pairs are right? Pick every one.',
        ['A value frozen at its first state inside a timer: a stale closure', 'State that jumps to the wrong row after a delete: keys', 'A request that shows the previous query\'s results: a missing check or cleanup (a race)', 'A page that is slow because of a typo in a variable name', 'A listener that is called twice: always a bug in React itself'],
        [0, 1, 2],
        ['Which pairs would you actually see in a real codebase?'],
        { reasoning: 'Lessons 18 (stale closures), 13 (keys), 20 (races) of this track, each verified by a run; the last pair is not a React-specific pattern.' },
      ),
      spot(
        'g',
        3,
        'Opening the panel crashes the page. Which line is wrong?',
        J`
import { useState } from 'react';

function Counter({ open }) {
  const [label] = useState('n');
  const [n, setN] = open ? useState(0) : [0, null];
  return open ? <button onClick={() => setN(n + 1)}>{label} {n}</button> : null;
}
export default function App() {
  const [open, setOpen] = useState(false);
  return <><button onClick={() => setOpen(true)}>open</button><Counter open={open} /></>;
}
`,
        [5],
        { line: 5, text: '  const [n, setN] = useState(0);' },
        { actions: [{ click: 'button' }], texts: ['open', 'openn 0'] },
        ['Does the number of hooks that run stay the same on every render?'],
      ),
    ],
  },

  {
    concept: 'react-frontier',
    lesson: {
      mentalModel:
        'Optional reading. Server Components run only on the server, in a framework or bundler; `"use client"` marks where browser-side components begin and `"use server"` marks Server Functions that the client can call. The React Compiler adds memoisation at build time. Newer APIs worth knowing are `Activity`, `useEffectEvent`, `<ViewTransition>` with `addTransitionType`, and `cacheSignal` (Server Components only); check each reference page\'s status before relying on it. None of this changes the fundamentals: purity, state, effects and keys.',
      snippet: J`
import { ViewTransition, useState } from 'react';

export default function App() {
  const [on, setOn] = useState(false);
  return <>
    <button onClick={() => setOn(!on)}>toggle</button>
    <ViewTransition><p>{on ? 'second' : 'first'}</p></ViewTransition>
  </>;
}
`,
      gotcha: 'Frontier features arrive first in canary or in frameworks and docs change faster than courses: read the status note on the react.dev page and check your framework supports it before adopting one.',
      verify: { actions: clicks(1), texts: ['togglefirst', 'togglesecond'] },
    },
    questions: [
      mcq(
        'a',
        1,
        'Where do React Server Components run?',
        ['In the browser, like every component', 'In a web worker', 'Inside Strict Mode', 'Only on the server (at build time or per request), in a framework or bundler that supports them'],
        3,
        ['What does "server" in the name say?'],
        { reasoning: 'react.dev Server Components: "Server Components are a new type of Component that renders ahead of time, before bundling, in an environment separate from your client app or SSR server."' },
      ),
      mcq(
        'b',
        1,
        'What does the `"use client"` directive at the top of a file mark?',
        ['That the file runs only in the browser console', 'That the file is a test', 'The boundary where components that run in the browser (with state, effects and handlers) begin', 'That the file may not be imported'],
        2,
        ['In a Server Components app, which components need state and event handlers?'],
        { reasoning: 'react.dev "use client" directive reference: marks source files whose components are Client Components, which can use state, effects and event handlers.' },
      ),
      multi(
        'c',
        3,
        'Which statements about newer React features are true? Pick every one.',
        ['The React Compiler adds memoisation like `useMemo` and `memo` at build time', '`cacheSignal` is for use in Server Components', '`Activity` keeps the state of a hidden subtree', 'Server Functions marked `"use server"` run in the browser', 'Server Components can use `useState`'],
        [0, 1, 2],
        ['Which of these needs a server, and which a build step?'],
        { checks: [{ files: app("import { Activity, useState } from 'react';\nfunction D() { const [t, setT] = useState(''); return <input value={t} onChange={(e) => setT(e.target.value)} />; }\nexport default function App() { const [s, setS] = useState(true); return <><button onClick={() => setS(!s)}>t</button><Activity mode={s ? 'visible' : 'hidden'}><D /></Activity></>; }"), actions: clicks(2), texts: ['t', 't', 't'] }], reasoning: 'react.dev React Compiler (automatic memoization at build time), cacheSignal reference ("currently for use in React Server Components only"), Activity reference (keeps state of hidden children), and "use server" directive reference (Server Functions run on the server).' },
      ),
      mcq(
        'd',
        3,
        'Before adopting a frontier React API, what should you check first?',
        ['The status note on its react.dev page, and whether your framework or bundler supports it', 'Whether it has a longer name than the old API', 'Whether it is used in a blog post', 'Nothing: all APIs are stable'],
        0,
        ['Docs mark what is stable and what is canary.'],
        { reasoning: 'react.dev API reference pages carry status notes (for example the cacheSignal page says it is currently only used with Server Components); frameworks decide which features they enable.' },
      ),
    ],
  },
];
