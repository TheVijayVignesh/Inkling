// React Chapter 4 · Forms and accessibility: the checks. Same contract as the earlier chapters. Form actions run in the build since the
// FormData fix in content/tools/react-client.mjs; the accessibility checks use the Testing Library in script entries (no default
// export), which print what assistive technology would find.
import { J, F, app, clicks, po, mcq, multi, fb, spot } from '../lib.mjs';

const HS = "import { useState } from 'react';\n";
const TL = "import { render, screen } from '@testing-library/react';\n";
const EFFECT_NOTE = '(`useEffect(fn, [])` runs `fn` once, after the first render.)';

export default [
  {
    concept: 'react-controlled-inputs',
    lesson: {
      mentalModel:
        'A controlled input shows what state says: `value={state}` plus an `onChange` that stores `e.target.value`, so state is always the truth and the page can show, validate or clear it. A checkbox uses `checked` and `e.target.checked`; `<select>` and `<textarea>` take `value`. The value of an input is always a string (convert with `Number`). An uncontrolled input keeps its own value, starts from `defaultValue` and is read on submit with `FormData`. Never switch between `undefined` and a value, and never give `value` without `onChange`.',
      snippet: J`
import { useState } from 'react';

export default function App() {
  const [name, setName] = useState('');
  const [plan, setPlan] = useState('free');
  return <>
    <input value={name} onChange={(e) => setName(e.target.value)} />
    <select value={plan} onChange={(e) => setPlan(e.target.value)}><option value="free">free</option><option value="pro">pro</option></select>
    <p>{name || '(no name)'} on {plan}</p>
  </>;
}
`,
      gotcha: '`useState()` with no argument starts the input as uncontrolled and switches it to controlled on the first keystroke, and React warns. A field with `value` and no `onChange` cannot be edited. Always start from a defined value and give an `onChange`.',
      verify: { actions: [{ input: 'input', value: 'Ada' }, { select: 'select', value: 'pro' }], texts: ['freepro(no name) on free', 'freeproAda on free', 'freeproAda on pro'] },
    },
    questions: [
      mcq(
        'a',
        1,
        'What is the type of `e.target.value` in the `onChange` of `<input type="number">`?',
        ['A number', 'A boolean', 'A string', 'It depends on the browser'],
        2,
        ['Think about what the DOM stores in an input.'],
        { checks: [{ files: app("export default function App() {\n  return <input type=\"number\" onChange={(e) => console.log(typeof e.target.value)} />;\n}"), actions: [{ input: 'input', value: '5' }], output: 'string' }] },
      ),
      fb(
        'b',
        2,
        'Fill the blank so that the checkbox reports whether it is ticked.',
        J`
import { useState } from 'react';

export default function App() {
  const [done, setDone] = useState(false);
  return <>
    <input type="checkbox" checked={done} onChange={(e) => setDone(e.target.___)} />
    <p>{done ? 'done' : 'open'}</p>
  </>;
}
`,
        [['checked']],
        { actions: [{ check: 'input', checked: true }], texts: ['open', 'done'] },
        ['A checkbox\'s value is a boolean property, not text.'],
      ),
      spot(
        'c',
        2,
        'Typing in the field changes nothing on screen, and React warns about the field. Which line is wrong?',
        J`
import { useState } from 'react';

export default function App() {
  const [name, setName] = useState('Ada');
  return <>
    <input value={name} />
    <p>[{name}]</p>
  </>;
}
`,
        [6],
        { line: 6, text: '    <input value={name} onChange={(e) => setName(e.target.value)} />' },
        { actions: [{ input: 'input', value: 'x' }], texts: ['[Ada]', '[x]'] },
        ['Who stores the new text when the user types?'],
      ),
      po(
        'd',
        2,
        `An uncontrolled number input is read by a ref after it appears. What is printed? ${EFFECT_NOTE}`,
        J`
import { useEffect, useRef } from 'react';

export default function App() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    console.log(el.value, typeof el.value, typeof el.valueAsNumber);
  }, []);
  return <input ref={ref} type="number" defaultValue="5" />;
}
`,
        '5 string number',
        ['The text of an input is a string. What other property does a number input have?'],
      ),
      spot(
        'e',
        3,
        'React warns that an input changed from uncontrolled to controlled when the first character is typed. Which line is wrong?',
        J`
import { useState } from 'react';

export default function App() {
  const [user, setUser] = useState({});
  return <>
    <input value={user.name} onChange={(e) => setUser({ ...user, name: e.target.value })} />
    <p>[{user.name}]</p>
  </>;
}
`,
        [4],
        { line: 4, text: "  const [user, setUser] = useState({ name: '' });" },
        { actions: [{ input: 'input', value: 'x' }], texts: ['[]', '[x]'] },
        ['What is `user.name` before anything is typed?'],
      ),
      multi(
        'f',
        3,
        'Which statements about inputs in React are true? Pick every one.',
        ['A `<select>` takes `value` on the `<select>` element', 'A `<textarea>` takes its text as `value`', 'An uncontrolled input starts from `defaultValue`', 'A controlled input can show text that is not in its state', 'The value of `<input type="number">` arrives as a number'],
        [0, 1, 2],
        ['Which of these describe what the component hands to React, and which what React reports back?'],
        { checks: [{ files: app(`${HS}export default function App() {\n  const [s, setS] = useState('l');\n  const [t, setT] = useState('hi');\n  return <><select value={s} onChange={(e) => setS(e.target.value)}><option value="s">s</option><option value="l">l</option></select><textarea value={t} onChange={(e) => setT(e.target.value)} /><p>{s} {t}</p></>;\n}`), text: 'slhil hi' }], reasoning: 'react.dev <select>, <textarea> and <input> references: select and textarea are controlled with value on the element; defaultValue sets an uncontrolled starting value; a controlled input shows exactly its value prop; input values are strings.' },
      ),
      fb(
        'g',
        3,
        'Two fields share one handler and one state object. Fill the blank so that each field updates its own property.',
        J`
import { useState } from 'react';

export default function App() {
  const [form, setForm] = useState({ first: '', last: '' });
  function handleChange(e) {
    setForm({ ...form, [e.target.___]: e.target.value });
  }
  return <>
    <input name="first" value={form.first} onChange={handleChange} />
    <input name="last" value={form.last} onChange={handleChange} />
    <p>{form.first}-{form.last}</p>
  </>;
}
`,
        [['name']],
        { actions: [{ input: 'input', value: 'a' }, { input: 'input ~ input', value: 'b' }], texts: ['-', 'a-', 'a-b'] },
        ['Which attribute of each input tells the handler which property to set?'],
      ),
    ],
  },

  {
    concept: 'react-form-actions',
    lesson: {
      mentalModel:
        'A function passed as `<form action={fn}>` is called on submit with the form\'s `FormData` (fields need a `name`); React prevents the reload and, when the action finishes, resets uncontrolled fields. `useActionState(action, initial)` returns `[state, formAction, isPending]`, where the value the action returns becomes the state; `useFormStatus()` inside a child of the form reads `pending`; `useOptimistic` shows the expected result while the action runs. Keep controlled inputs for live validation, and read `formData` rather than unrelated state in an action.',
      snippet: J`
import { useActionState } from 'react';

export default function App() {
  const [msg, formAction, isPending] = useActionState(async (prev, formData) => {
    await new Promise((r) => setTimeout(r, 50));
    return 'Hello, ' + formData.get('name');
  }, 'Say hello');
  return <form action={formAction}><input name="name" defaultValue="Ada" /><button disabled={isPending}>Go</button><p>{msg}</p></form>;
}
`,
      gotcha: 'An action that reads a field from state the form never updates sees the old value. Read `formData.get("name")`, or make the field controlled; and give the form a pending state so a second click cannot submit twice.',
      verify: { actions: [{ submit: 'form' }], texts: ['GoSay hello', 'GoHello, Ada'] },
    },
    questions: [
      mcq(
        'a',
        1,
        'What does React pass to a function used as a form\'s `action`?',
        ['The `FormData` of the form', 'The click event', 'The component\'s props', 'Nothing'],
        0,
        ['The function needs to know what the user typed.'],
        { checks: [{ files: app("export default function App() {\n  return <form action={(x) => console.log(x instanceof FormData)}><button>Go</button></form>;\n}"), actions: [{ submit: 'form' }], output: 'true' }] },
      ),
      fb(
        'b',
        2,
        'Fill the blank so that the action reads the field called `name`.',
        J`
export default function App() {
  function greet(formData) {
    console.log('hello', formData.get(___));
  }
  return <form action={greet}><input name="name" defaultValue="Ada" /><button>Go</button></form>;
}
`,
        [["'name'", '"name"']],
        { actions: [{ submit: 'form' }], output: 'hello Ada' },
        ['`get` takes the `name` attribute of the field.'],
      ),
      spot(
        'c',
        2,
        'The user typed a new address, but the action logs an empty email. Which line is wrong?',
        J`
import { useState } from 'react';

export default function App() {
  const [email, setEmail] = useState('');
  function subscribe(formData) {
    console.log('subscribing', JSON.stringify(email));
  }
  return <form action={subscribe}><input name="email" defaultValue="ada@example.com" /><button>Join</button></form>;
}
`,
        [6],
        { line: 6, text: "    console.log('subscribing', JSON.stringify(formData.get('email')));" },
        { actions: [{ input: 'input', value: 'bo@example.com' }, { submit: 'form' }], output: 'subscribing "bo@example.com"' },
        ['Where does the text typed by the user actually live in this form?'],
      ),
      mcq(
        'd',
        3,
        'A component renders the `<form>` and calls `useFormStatus()` itself, in the same function. What is `pending` while the action runs?',
        ['`true`', 'It throws an error', '`false`: the hook reads the nearest parent form, and there is none above', '`undefined`'],
        2,
        ['Which form does the hook look at: one inside the component, or one above it?'],
        { checks: [{ files: app("import { useFormStatus } from 'react-dom';\nexport default function App() {\n  const { pending } = useFormStatus();\n  console.log('pending', pending);\n  const send = () => new Promise((r) => setTimeout(r, 50));\n  return <form action={send}><button>Go</button></form>;\n}"), actions: [{ submit: 'form' }], output: 'pending false' }] },
      ),
      fb(
        'e',
        3,
        'Fill the blank with what must be passed to the form so that the action result becomes the state.',
        J`
import { useActionState } from 'react';

export default function App() {
  const [msg, formAction, isPending] = useActionState(async (prev, fd) => 'Hi ' + fd.get('n'), 'none');
  return <form action={___}><input name="n" defaultValue="Ada" /><button disabled={isPending}>Go</button><p>{msg}</p></form>;
}
`,
        [['formAction']],
        { actions: [{ submit: 'form' }], texts: ['Gonone', 'GoHi Ada'] },
        ['The second element of the array `useActionState` returns.'],
      ),
      multi(
        'f',
        3,
        'Which statements about form actions are true? Pick every one.',
        ['The action receives the form\'s `FormData`', 'React resets uncontrolled fields after the action finishes', 'The action must call `e.preventDefault()` to stop the page reload', '`useFormStatus` must be called in the same component that renders `<form>`'],
        [0, 1],
        ['What does React do for you when a function is the `action`?'],
        { reasoning: 'react.dev <form> reference: the action prop receives FormData; "after the action succeeds, React resets the form" (uncontrolled fields); no preventDefault is needed; useFormStatus reads the status of a parent form and must be called from a component rendered inside it.' },
      ),
      mcq(
        'g',
        3,
        'This form has no `defaultValue`. The user types `hi` into the field and submits; the action finishes. What does the field show afterwards?',
        ['`hi`: React never touches what the user typed', 'An empty field: React resets uncontrolled fields after the action finishes', '`undefined`', 'The field is removed'],
        1,
        ['What does React do with the form once the action has finished?'],
        {
          checks: [{
            files: app(`${TL}import userEvent from '@testing-library/user-event';\nfunction App() { return <form action={() => console.log('saved')}><input name="note" aria-label="note" /><button>Save</button></form>; }\nrender(<App />);\nawait userEvent.type(screen.getByLabelText('note'), 'hi');\nconsole.log('[' + screen.getByLabelText('note').value + ']');\nawait userEvent.click(screen.getByRole('button'));\nconsole.log('[' + screen.getByLabelText('note').value + ']');`),
            output: '[hi]\nsaved\n[]',
          }],
        },
      ),
      mcq(
        'h',
        4,
        'The action adds a name to the list and then waits 600 ms for the server. `useOptimistic` shows the new name at once. What does the list show while the 600 ms run, and after they have passed?',
        ['`a` while waiting, then `a,b`', '`a,b` while waiting, then `a,b`', '`a,b` while waiting, then `a`', 'Nothing while waiting, then `a,b`'],
        1,
        ['The optimistic value is shown until the action ends and the real state takes over.'],
        {
          checks: [{
            files: app(J`
import { useOptimistic, useState } from 'react';

export default function App() {
  const [names, setNames] = useState(['a']);
  const [shown, addOptimistic] = useOptimistic(names, (list, name) => [...list, name]);
  async function add(formData) {
    const name = formData.get('name');
    addOptimistic(name);
    await new Promise((r) => setTimeout(r, 600));
    setNames((list) => [...list, name]);
  }
  return <form action={add}><input name="name" defaultValue="b" /><button>Add</button><p>{shown.join()}</p></form>;
}
`),
            actions: [{ submit: 'form' }, { wait: 800 }],
            texts: ['Adda', 'Adda,b', 'Adda,b'],
          }],
        },
      ),
    ],
  },

  {
    concept: 'react-accessibility',
    lesson: {
      mentalModel:
        'Use the element that means what you want: `button`, `a`, `label`, headings, lists, `nav`, `main`. They come with a role, keyboard behaviour and focus; a `div` with a click handler has none of them. Link every control to a label (`htmlFor` and `id`, or nest it) and make ids with `useId` so repeated components do not collide. ARIA (`aria-label`, `aria-expanded`) adds meaning but not behaviour: a custom control still needs `tabIndex`, key handlers and managed focus. Test by role and name with the Testing Library: it asks what assistive technology sees.',
      snippet: J`
import { useId } from 'react';
import { render, screen } from '@testing-library/react';

function Field({ label }) {
  const id = useId();
  return <><label htmlFor={id}>{label}</label><input id={id} /></>;
}
render(<form><Field label="Email" /><button>Subscribe</button></form>);
console.log(screen.getByLabelText('Email').tagName);
console.log(screen.getByRole('button', { name: 'Subscribe' }).textContent);
`,
      gotcha: 'A clickable `div` and an input with an unlinked label both look right and are broken for keyboards and screen readers: there is no role, no focus, no accessible name. Query by role and label name to catch them.',
      verify: { output: 'INPUT\nSubscribe' },
    },
    questions: [
      mcq(
        'a',
        1,
        'You need something the user can activate with the mouse and the keyboard. Which is the best choice?',
        ['`<div onClick={save}>Save</div>`', '`<button onClick={save}>Save</button>`', '`<span onClick={save}>Save</span>`', '`<p onClick={save}>Save</p>`'],
        1,
        ['Which element already comes with focus and Enter and Space handling?'],
        { checks: [{ files: app(`${TL}render(<><div onClick={() => {}}>Save</div><button>Save</button></>);\nconsole.log(screen.getAllByRole('button').length);`), output: '1' }], reasoning: 'MDN Accessibility: native HTML elements such as button come with a role, keyboard interaction and focus; div and span do not.' },
      ),
      fb(
        'b',
        2,
        'Fill the blank so that the menu button announces whether the menu is open.',
        J`
import { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';

function Menu() {
  const [open, setOpen] = useState(false);
  return <button aria-___={open} onClick={() => setOpen(!open)}>Menu</button>;
}
render(<Menu />);
const button = screen.getByRole('button');
fireEvent.click(button);
console.log(button.getAttribute('aria-expanded'));
`,
        [['expanded']],
        { output: 'true' },
        ['The attribute says whether a collapsible thing is open.'],
      ),
      spot(
        'c',
        2,
        'The query by label fails: the input has no accessible name. Which line is wrong?',
        J`
import { render, screen } from '@testing-library/react';

render(<>
  <label>Name</label>
  <input id="n" />
</>);
console.log(screen.getByLabelText('Name').tagName);
`,
        [4],
        { line: 4, text: '  <label htmlFor="n">Name</label>' },
        { output: 'INPUT' },
        ['How does the label point at its input?'],
      ),
      spot(
        'd',
        2,
        'The Save control cannot be found by role and cannot be reached with the Tab key. Which line is wrong?',
        J`
import { render, screen } from '@testing-library/react';

render(<>
  <div onClick={() => console.log('saved')}>Save</div>
</>);
console.log(screen.getByRole('button', { name: 'Save' }).tagName);
`,
        [4],
        { line: 4, text: "  <button onClick={() => console.log('saved')}>Save</button>" },
        { output: 'BUTTON' },
        ['Which element has the role and the keyboard behaviour built in?'],
      ),
      po(
        'e',
        2,
        'The Testing Library queries by role. What is printed?',
        J`
import { render, screen } from '@testing-library/react';

render(<>
  <h1>Shop</h1>
  <nav><ul><li>Tea</li><li>Cake</li></ul></nav>
  <button>Buy</button>
</>);
console.log(screen.getAllByRole('listitem').length, screen.getByRole('heading').textContent, screen.queryByRole('link'));
`,
        '2 Shop null',
        ['`queryByRole` returns `null` when nothing matches.'],
      ),
      multi(
        'f',
        3,
        'Which statements about accessibility in React are true? Pick every one.',
        ['A `<label>` linked with `htmlFor` gives an input its accessible name', '`useId` gives each use of a component its own id', 'Adding `role="button"` to a `div` makes it focusable and gives it Enter and Space handling', '`aria-expanded` renders as the text "true" or "false"', '`getByRole` can only find elements that carry an `aria-` attribute'],
        [0, 1, 3],
        ['Does ARIA change what is announced, or what works?'],
        {
          checks: [{ files: app(`${TL}import { useState } from 'react';\nfunction M() { const [o] = useState(true); return <button aria-expanded={o}>m</button>; }\nrender(<><div role="button">x</div><M /></>);\nconsole.log(screen.getAllByRole('button')[0].getAttribute('tabindex'), screen.getByRole('button', { name: 'm' }).getAttribute('aria-expanded'));`), output: 'null true' }],
          reasoning: 'MDN ARIA: aria attributes change what is announced, not behaviour; role="button" alone adds no focus or key handling (the first check shows no tabindex); react.dev useId: unique ids per component instance; label for/htmlFor names an input.',
        },
      ),
      po(
        'g',
        3,
        'A custom control gets a role, a tab stop and a key handler. What is printed?',
        J`
import { render, screen, fireEvent } from '@testing-library/react';

function Chip({ onPick }) {
  const keys = (e) => { if (e.key === 'Enter' || e.key === ' ') onPick(); };
  return <div role="button" tabIndex={0} onClick={onPick} onKeyDown={keys}>Pick</div>;
}
render(<Chip onPick={() => console.log('picked')} />);
const chip = screen.getByRole('button', { name: 'Pick' });
fireEvent.click(chip);
fireEvent.keyDown(chip, { key: ' ' });
fireEvent.keyDown(chip, { key: 'a' });
console.log(chip.tabIndex);
`,
        'picked\npicked\n0',
        ['Click and the Space key both call `onPick`; the letter `a` does not.'],
      ),
      po(
        'h',
        3,
        'A dialog moves focus to its first button when it opens. What is printed?',
        J`
import { useEffect, useRef } from 'react';
import { render } from '@testing-library/react';

function Dialog() {
  const first = useRef(null);
  useEffect(() => { first.current.focus(); }, []);
  return <div role="dialog" aria-label="Settings"><button ref={first}>Close</button><button>Save</button></div>;
}
render(<Dialog />);
console.log(document.activeElement.textContent);
`,
        'Close',
        ['`focus()` on a ref moves the keyboard focus; the effect runs after the dialog is on the page.'],
      ),
    ],
  },
];
