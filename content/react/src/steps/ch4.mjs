// React Chapter 4 · Forms and accessibility: lesson steps. Assumes JavaScript Chapters 0-4 and React Chapters 0-3. Every sample is
// rendered by build-stage1.mjs on React 19.3's development build in jsdom (form actions work there since the FormData fix in
// react-client.mjs). Facts checked against react.dev: <input>, <select>, <textarea>, <form>, useActionState, useFormStatus,
// useOptimistic, useId, and the WAI-ARIA Authoring Practices / MDN for the accessibility claims.
import { J, clicks, guess, explain, watch, gotcha, recap, learn, api } from '../lib.mjs';

export const sources = {
  'react-controlled-inputs': [api('react-dom/components/input', '<input>'), api('react-dom/components/select', '<select>'), api('react-dom/components/textarea', '<textarea>'), learn('reacting-to-input-with-state', 'Reacting to Input with State')],
  'react-form-actions': [api('react-dom/components/form', '<form>'), api('react/useActionState', 'useActionState'), api('react-dom/hooks/useFormStatus', 'useFormStatus'), api('react/useOptimistic', 'useOptimistic')],
  'react-form-validation': [api('react/useActionState', 'useActionState'), { title: 'MDN: aria-describedby', url: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-describedby' }, { title: 'MDN: <fieldset>', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/fieldset' }, { title: 'MDN: <input type="file">', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/file' }],
  'react-accessibility': [{ title: 'MDN: Accessibility', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility' }, api('react/useId', 'useId'), { title: 'Testing Library: ByRole queries', url: 'https://testing-library.com/docs/queries/byrole' }, { title: 'WAI-ARIA Authoring Practices: Button pattern', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/button/' }],
};

export default {
  'react-controlled-inputs': [
    guess('The number `5` is typed into the field. What does the page show?', J`
import { useState } from 'react';

export default function App() {
  const [n, setN] = useState(1);
  return <>
    <input type="number" value={n} onChange={(e) => setN(e.target.value)} />
    <p>{n + 1}</p>
  </>;
}
`, ['6', '51', 'NaN'], 1, 'The value of an input is always a string, even for `type="number"`. After typing 5 the state is the string "5", and `"5" + 1` joins strings: "51". Convert with `Number(e.target.value)` when you need a number.', { actions: [{ input: 'input', value: '5' }], texts: ['2', '51'] }),
    explain(
      'value and onChange',
      'A controlled input shows what state says. You give it `value={state}` and an `onChange` that stores what the user typed: `onChange={(e) => setText(e.target.value)}`. Each keystroke calls `onChange`, state changes, and the component renders again with the new `value`. React never lets the input show anything but its `value`, so the state is always the truth, and the page can show it, validate it or clear it. Without `onChange`, a field with `value` cannot be edited at all.',
      J`
import { useState } from 'react';

export default function App() {
  const [text, setText] = useState('');
  return <>
    <input value={text} onChange={(e) => setText(e.target.value)} />
    <p>{text.length} characters: {text.toUpperCase()}</p>
    <button onClick={() => setText('')}>clear</button>
  </>;
}
`,
      { actions: [{ input: 'input', value: 'tea' }, { click: 'button' }], texts: ['0 characters: clear', '3 characters: TEAclear', '0 characters: clear'] },
    ),
    explain(
      'Checkboxes, selects and text areas',
      'The same idea fits every control, with a different property. A checkbox is controlled by `checked` and read with `e.target.checked` (a boolean). A `<select>` takes `value` on the `<select>` itself, not `selected` on each option, and gives the chosen option\'s value. A `<textarea>` takes `value` like an input, not children. In each case the handler stores the control\'s new value in state. One state value per control, or one object and one handler that sets `[e.target.name]: e.target.value`, with a `name` on every field.',
      J`
import { useState } from 'react';

export default function App() {
  const [agree, setAgree] = useState(false);
  const [size, setSize] = useState('s');
  const [note, setNote] = useState('');
  return <>
    <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
    <select value={size} onChange={(e) => setSize(e.target.value)}><option value="s">small</option><option value="l">large</option></select>
    <textarea value={note} onChange={(e) => setNote(e.target.value)} />
    <p>{String(agree)} {size} [{note}]</p>
  </>;
}
`,
      { actions: [{ check: 'input', checked: true }, { select: 'select', value: 'l' }, { input: 'textarea', value: 'hi' }], texts: ['smalllargefalse s []', 'smalllargetrue s []', 'smalllargetrue l []', 'smalllargehitrue l [hi]'] },
    ),
    explain(
      'Uncontrolled inputs and defaultValue',
      'You do not have to control every field. An uncontrolled input keeps its own value in the DOM; `defaultValue` (or `defaultChecked`) sets the starting text, and you read the result when you need it, for example from the form\'s `FormData` on submit. Give each field a `name` so `FormData` finds it. This is less code for a form that is only read on submit. Choose controlled when the page must react to each change (live validation, clearing, mirroring a value).',
      J`
export default function App() {
  function handleSubmit(e) {
    e.preventDefault();
    const data = new FormData(e.target);
    console.log(data.get('name'), data.get('agree'));
  }
  return <form onSubmit={handleSubmit}>
    <input name="name" defaultValue="Ada" />
    <input name="agree" type="checkbox" defaultChecked />
    <button>Send</button>
  </form>;
}
`,
      { actions: [{ submit: 'form' }], output: 'Ada on' },
    ),
    watch('Render the snippet and type: the paragraph shows the state, and the state is what the input shows. Pick "pro": the `<select>` is controlled the same way, through `value` on the `<select>` itself. Try a number input with `Number(e.target.value)` in the Experiment console.'),
    gotcha(
      'Two warnings come from the same mistake: an input whose `value` is sometimes missing. `useState()` with no argument starts at `undefined`, so the input begins uncontrolled and switches to controlled on the first keystroke, and React warns about it. Start with `useState("")`. And `value` without `onChange` makes a read-only field (React warns too). A controlled input always has a defined `value` and an `onChange`.',
      J`
import { useState } from 'react';

export default function App() {
  const [name, setName] = useState();
  return <>
    <input value={name} onChange={(e) => setName(e.target.value)} />
    <p>[{name}]</p>
  </>;
}
`,
      { actions: [{ input: 'input', value: 'x' }], warns: 'uncontrolled input to be controlled', texts: ['[]', '[x]'] },
    ),
    recap(
      'Controlled: `value={state}` plus `onChange` that stores `e.target.value`; React shows only what state says.',
      '`e.target.value` is always a string: convert with `Number(...)`. Checkboxes use `checked`/`e.target.checked`; a `<select>` and a `<textarea>` take `value`.',
      'Uncontrolled: `defaultValue` and `name`, read with `FormData` on submit.',
      'Never switch between `undefined` and a value, and never give `value` without `onChange`.',
    ),
  ],

  'react-form-actions': [
    guess('The name is changed to Bo and the form is submitted. What does the console show?', J`
export default function App() {
  return <form action={(formData) => console.log('got', formData.get('name'))}>
    <input name="name" defaultValue="Ada" />
    <button>Go</button>
  </form>;
}
`, ['`got Bo`', '`got Ada`', 'Nothing: the page reloads instead'], 0, 'In React 19 a function passed as a form\'s `action` is called on submit with the form\'s `FormData`, and the page does not reload. The input needs a `name` so that `FormData` can find it, and the field holds what the user typed: Bo.', { actions: [{ input: 'input', value: 'Bo' }, { submit: 'form' }], output: 'got Bo' }),
    explain(
      'The action prop and FormData',
      'Pass a function to `<form action={fn}>` instead of a string. On submit React calls it with the `FormData` of the form (read a field with `formData.get(\'name\')`), prevents the page reload, and then, when the action finishes, resets uncontrolled fields to their default values. You need no state for fields you only read on submit. The function may be `async`: React tracks it as a pending transition until it settles.',
      J`
export default function App() {
  async function save(formData) {
    await new Promise((r) => setTimeout(r, 50));
    console.log('saved', formData.get('title'));
  }
  return <form action={save}>
    <input name="title" defaultValue="Tea" />
    <button>Save</button>
  </form>;
}
`,
      { actions: [{ submit: 'form' }], output: 'saved Tea' },
    ),
    explain(
      'useActionState: the result of the action',
      '`useActionState(action, initialState)` returns `[state, formAction, isPending]`. Pass `formAction` to `<form action>`. When the form is submitted React calls `action(previousState, formData)`, and what it returns becomes the new `state`, so a message, a validation error or a result can be shown without writing your own `useState` plus loading flag. `isPending` is true while the action runs. Here the fake server answers after 50 ms.',
      J`
import { useActionState } from 'react';
const save = (name) => new Promise((r) => setTimeout(() => r('Saved ' + name), 50));

export default function App() {
  const [msg, formAction, isPending] = useActionState(async (prev, formData) => save(formData.get('name')), 'nothing yet');
  return <form action={formAction}>
    <input name="name" defaultValue="Ada" />
    <button disabled={isPending}>Save</button>
    <p>{msg}</p>
  </form>;
}
`,
      { actions: [{ submit: 'form' }], texts: ['Savenothing yet', 'SaveSaved Ada'] },
    ),
    explain(
      'useFormStatus and useOptimistic',
      '`useFormStatus()` returns `{ pending }` for the nearest parent `<form>`; it must be called by a component rendered inside the form (a reusable submit button), not by the component that renders the form itself. `useOptimistic(state, update)` shows the result of an action before the server has confirmed it: you call the setter inside the action, the screen shows the guess at once, and when the action ends React returns to the real state. `requestFormReset(form)` resets a form by hand. Keep ordinary controlled fields when the page must react to every keystroke.',
      J`
import { useFormStatus } from 'react-dom';

function SubmitButton() {
  const { pending } = useFormStatus();
  console.log('pending', pending);
  return <button disabled={pending}>{pending ? 'Saving...' : 'Save'}</button>;
}
export default function App() {
  const send = () => new Promise((r) => setTimeout(r, 50));
  return <form action={send}><SubmitButton /></form>;
}
`,
      { actions: [{ submit: 'form' }], output: 'pending false\npending true\npending false' },
    ),
    watch('Render the snippet and press Go: `isPending` from `useActionState` disables the button while the action waits, and the paragraph then shows what the action returned, `Hello, Ada`. Change the name and press Go again: the new answer replaces the state.'),
    gotcha(
      'Mixing the two styles: reading a field from state that the form never updates. The input below has a `name` and no `onChange`, so the state `name` stays empty and the action logs an empty string, although the user typed. Read the value from `formData` (`formData.get("name")`), or make the field controlled. The matching trap is a form with no pending state: nothing stops a second click from submitting twice.',
      J`
import { useState } from 'react';

export default function App() {
  const [name, setName] = useState('');
  function save(formData) {
    console.log('saving', JSON.stringify(name));
  }
  return <form action={save}><input name="name" defaultValue="Ada" /><button>Save</button></form>;
}
`,
      { actions: [{ input: 'input', value: 'Bo' }, { submit: 'form' }], output: 'saving ""' },
    ),
    recap(
      '`<form action={fn}>` calls `fn(formData)` on submit, prevents the reload and resets uncontrolled fields afterwards; fields need a `name`.',
      '`useActionState(action, initial)` gives `[state, formAction, isPending]`: the action\'s result becomes the state.',
      '`useFormStatus()` (inside the form) reads `pending`; `useOptimistic` shows the expected result while the action runs.',
      'Keep controlled inputs for live validation and mirroring; read `formData`, not unrelated state, in an action.',
    ),
  ],

  'react-accessibility': [
    guess('How many elements does the Testing Library find with the role `button`?', J`
import { render, screen } from '@testing-library/react';

function App() {
  return <><div onClick={() => {}}>Save</div><button>Cancel</button></>;
}
render(<App />);
console.log(screen.queryAllByRole('button').length);
`, ['2', '1', '0'], 1, 'Only the real `<button>` has the role button. A `div` with a click handler has no role, so screen readers, keyboard users and test queries by role cannot find it. (This lesson uses the Testing Library to ask what the page looks like to assistive technology.)', { output: '1' }),
    explain(
      'Use the element that means it',
      'HTML already has elements that carry meaning, a role, keyboard behaviour and focus: `<button>` (focus, Enter and Space), `<a href>` (links), `<input>` with `<label>`, headings `<h1>`-`<h6>`, `<ul>`/`<li>`, `<nav>`, `<main>`, `<form>`. Use them and you get accessibility for free; replace them with `div`s and you must rebuild everything by hand. Assistive technology builds its own tree from these roles, and the Testing Library finds elements by the same roles, which makes `getByRole` a good test of real accessibility. (`getBy` returns the element or throws, `queryBy` returns `null`, `getAllBy` an array; Chapter 6 covers them.)',
      J`
import { render, screen } from '@testing-library/react';

render(<>
  <h1>Shop</h1>
  <nav><ul><li><a href="/tea">Tea</a></li></ul></nav>
  <button>Buy</button>
</>);
console.log(screen.getByRole('heading').textContent, screen.getByRole('link', { name: 'Tea' }).getAttribute('href'));
console.log(screen.getAllByRole('listitem').length, screen.getByRole('navigation').tagName);
`,
      { output: 'Shop /tea\n1 NAV' },
    ),
    explain(
      'Labels and useId',
      'Every form control needs a name a screen reader can say. A `<label>` linked to the control provides it: `<label htmlFor="email">` pointing at `<input id="email">`, or the input placed inside the label. A click on the label then focuses the input. Hard-coded ids collide when a component appears twice on a page, so generate them with `useId()`, which gives each use of the component its own stable id. The Testing Library finds the field with `getByLabelText`.',
      J`
import { useId } from 'react';
import { render, screen } from '@testing-library/react';

function Field({ label }) {
  const id = useId();
  return <><label htmlFor={id}>{label}</label><input id={id} /></>;
}
render(<><Field label="Name" /><Field label="Email" /></>);
console.log(screen.getByLabelText('Name').tagName, screen.getByLabelText('Email').id !== screen.getByLabelText('Name').id);
`,
      { output: 'INPUT true' },
    ),
    explain(
      'ARIA, focus and the keyboard',
      'ARIA attributes add meaning that HTML alone lacks: `aria-label` gives a name, `aria-expanded` says whether a menu is open, `role` overrides the meaning. They keep their hyphenated names in JSX, and a boolean state is fine as a value (`aria-expanded={open}` renders "true" or "false"). ARIA changes what is announced, not what works: a custom control still needs `tabIndex={0}`, a key handler for Enter and Space, and focus moved on purpose (a ref and `focus()`) when a dialog opens. A dialog closes on Escape and keeps Tab inside: one `onKeyDown` on its root sees every key pressed in its buttons. Start from the real element and you rarely need ARIA.',
      J`
import { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';

function Menu() {
  const [open, setOpen] = useState(false);
  return <button aria-expanded={open} onClick={() => setOpen(!open)}>Menu</button>;
}
render(<Menu />);
const button = screen.getByRole('button', { name: 'Menu' });
console.log(button.getAttribute('aria-expanded'));
fireEvent.click(button);
console.log(button.getAttribute('aria-expanded'));
`,
      { output: 'false\ntrue' },
    ),
    watch('Render the snippet and look at the page, then at the console: it prints what assistive technology would find (the role, the name). Replace the `button` with a `div onClick` in the Experiment console and watch `getByRole` fail to find it.'),
    gotcha(
      'The two classic failures: a clickable `div` (no role, not focusable, no Enter or Space) and an input whose label is not linked (no `htmlFor`/`id` pair, so there is no accessible name and clicking the text does nothing). Both look right on the screen and are broken for keyboards and screen readers, which is why a query by role or label name is a better test than one by class or test id.',
      J`
import { render, screen } from '@testing-library/react';

render(<>
  <div onClick={() => {}}>Save</div>
  <label>Email</label><input id="email" />
</>);
console.log(screen.queryByRole('button'), screen.queryByLabelText('Email'));
`,
      { output: 'null null' },
    ),
    recap(
      'Use the element that means it: `button`, `a`, `label`, headings, lists, `nav`, `main`; roles and keyboard support come with them.',
      'Link every control to a label (`htmlFor` and `id`, or nest it); make ids with `useId`.',
      'ARIA adds meaning (`aria-label`, `aria-expanded`) but does not add behaviour: custom controls need `tabIndex`, key handlers and managed focus.',
      'Test by role and name (`getByRole`, `getByLabelText`): it checks what assistive technology sees.',
    ),
  ],

  'react-form-validation': [
    guess('The visitor types `ada`, presses Send, then fixes the field to `ada@x.io` without pressing Send again. What is under the field?', J`
import { useState } from 'react';

export default function App() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  function submit(e) {
    e.preventDefault();
    setError(email.includes('@') ? '' : 'Enter an email');
  }
  return <form onSubmit={submit}>
    <input value={email} onChange={(e) => setEmail(e.target.value)} />
    <p>{error}</p>
    <button>Send</button>
  </form>;
}
`, ['`Enter an email`: the message was stored in state and only a new submit changes it', 'Nothing: React re-validates on every keystroke', '`Send`'], 0, 'The message is state that only `submit` sets. Typing changes `email` but nothing recomputes `error`, so the old message stays until the next submit. That is the cost of storing a value that could be worked out from other state; the next parts show the alternative.', { actions: [{ input: 'input', value: 'ada' }, { submit: 'form' }, { input: 'input', value: 'ada@x.io' }], texts: ['Send', 'Send', 'Enter an emailSend', 'Enter an emailSend'] }),
    explain(
      'An errors object, one message per field',
      'Keep the rules in one pure function that takes the values and returns an `errors` object with a key for each field that is wrong: `{}` means valid. On submit, call `preventDefault()`, run it, store the result with `setErrors(next)` and stop when it has any keys; otherwise save. Each field shows `errors[name]` under itself, so a visitor sees every problem at once instead of one at a time. Because `setErrors` replaces the whole object, a field that is now valid loses its message.',
      J`
import { useState } from 'react';
function validate(v) {
  const errors = {};
  if (!v.name) errors.name = 'Name is required';
  if (!v.email.includes('@')) errors.email = 'Enter an email';
  return errors;
}
export default function App() {
  const [v, setV] = useState({ name: '', email: '' });
  const [errors, setErrors] = useState({});
  const set = (e) => setV({ ...v, [e.target.name]: e.target.value });
  return <form onSubmit={(e) => { e.preventDefault(); setErrors(validate(v)); }}>
    <input name="name" value={v.name} onChange={set} /><p>{errors.name}</p>
    <input name="email" value={v.email} onChange={set} /><p>{errors.email}</p>
    <button>Send</button></form>;
}
`,
      { actions: [{ submit: 'form' }, { input: 'input', value: 'Ada' }, { submit: 'form' }], texts: ['Send', 'Name is requiredEnter an emailSend', 'Name is requiredEnter an emailSend', 'Enter an emailSend'] },
    ),
    explain(
      'Derive the errors, track what was touched',
      'An error is a fact about the current values, so do not store it: compute `const error = validate(values)` during the render and it can never be out of date. What needs state is only whether to show it yet. Scolding a visitor who has not finished typing is rude, so keep a `touched` flag, set it in `onBlur` (the visitor left the field) and in the submit handler (every field counts then), and show the message when `touched && error`. This is the "you might not need an effect" rule applied to forms: no effect and no copy of the errors in state.',
      J`
import { useState } from 'react';

export default function App() {
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const error = email.includes('@') ? '' : 'Enter an email';
  return <form onSubmit={(e) => { e.preventDefault(); setTouched(true); }}>
    <input value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => setTouched(true)} />
    <p>{touched ? error : ''}</p>
    <button>Send</button>
  </form>;
}
`,
      { actions: [{ input: 'input', value: 'ada' }, { focus: 'input' }, { blur: 'input' }, { input: 'input', value: 'ada@x.io' }], texts: ['Send', 'Send', 'Send', 'Enter an emailSend', 'Send'] },
    ),
    explain(
      'Tie the message to its field',
      'A red message next to a field is invisible to a screen reader unless the field points at it. Set `aria-invalid="true"` on the field that is wrong, and `aria-describedby` to the id of the message, so the message is read out as the field\'s description when it gets focus. Give the message `role="alert"` so it is announced when it appears. Build the ids with `useId` (as in the accessibility lesson) so two copies of the form do not collide. The Testing Library can ask for exactly this: a textbox whose description is the message.',
      J`
import { useId } from 'react';
import { render, screen } from '@testing-library/react';

function Field({ label, error }) {
  const id = useId();
  return <>
    <label htmlFor={id}>{label}</label>
    <input id={id} aria-invalid={error ? 'true' : undefined} aria-describedby={error ? id + '-error' : undefined} />
    {error && <p id={id + '-error'} role="alert">{error}</p>}
  </>;
}
render(<Field label="Email" error="Enter an email" />);
console.log(screen.getByLabelText('Email').getAttribute('aria-invalid'));
console.log(screen.getByRole('textbox', { description: 'Enter an email' }).tagName);
`,
      { output: 'true\nINPUT' },
    ),
    explain(
      'Radio groups and fieldsets',
      'Radio buttons that belong together share one `name`, and each one is controlled by `checked={value === option}` with an `onChange` that stores its own option. Wrap the group in a `<fieldset>` with a `<legend>`: the legend is read out as the name of the group, and the browser exposes the pair as a `group` role. An error for the whole group (nothing chosen) hangs off the fieldset with `aria-describedby`, not off one radio.',
      J`
import { useState } from 'react';
import { render, screen } from '@testing-library/react';

function Size() {
  const [size, setSize] = useState('s');
  return <fieldset>
    <legend>Size</legend>
    {['s', 'm', 'l'].map((v) => <label key={v}><input type="radio" name="size" value={v} checked={size === v} onChange={() => setSize(v)} />{v}</label>)}
  </fieldset>;
}
render(<Size />);
console.log(screen.getByRole('group', { name: 'Size' }).tagName);
console.log(screen.getAllByRole('radio').map((r) => r.checked).join());
`,
      { output: 'FIELDSET\ntrue,false,false' },
    ),
    explain(
      'File inputs are uncontrolled',
      'A file input cannot be controlled: for security a page may only set its `value` to an empty string, so giving it `value={...}` throws. Leave it uncontrolled, put a `ref` on it (or read the `FormData`) and look at `ref.current.files` when something changes. Validate what you can know on the client, such as the size and type of the file, before uploading; the server must check again.',
      J`
import { useRef } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';

function Upload() {
  const ref = useRef(null);
  function check() {
    const file = ref.current.files[0];
    console.log(file.name, file.size > 10 ? 'too big' : 'ok');
  }
  return <input type="file" ref={ref} aria-label="Photo" onChange={check} />;
}
render(<Upload />);
fireEvent.change(screen.getByLabelText('Photo'), { target: { files: [new File(['x'.repeat(20)], 'cat.png')] } });
`,
      { output: 'cat.png too big' },
    ),
    explain(
      'Errors from an action, and pending',
      'With `useActionState` the action itself can validate: return `{ error }` instead of saving, and the component shows `state.error`. While the action runs `isPending` is true, so `disabled={isPending}` stops a second submit. Disable for pending, not for "the form is invalid": a button that is greyed out gives no reason, and a visitor who cannot press it cannot read the messages that explain what to fix. Keep it enabled and show the messages on submit.',
      J`
import { useActionState } from 'react';

function signUp(prev, formData) {
  const email = formData.get('email');
  return email.includes('@') ? { error: null } : { error: 'Enter an email' };
}

export default function App() {
  const [state, formAction, isPending] = useActionState(signUp, { error: null });
  return <form action={formAction}>
    <input name="email" aria-label="Email" />
    <p>{state.error}</p>
    <button disabled={isPending}>Join</button>
  </form>;
}
`,
      { actions: [{ input: 'input', value: 'ada' }, { submit: 'form' }], texts: ['Join', 'Join', 'Enter an emailJoin'] },
    ),
    watch('Render the snippet. Press Send on the empty field: the message appears because the form counts as touched. Type an `@` and it goes at once, since it is worked out from the current value. Use the Experiment console to read `aria-invalid` and `aria-describedby` on the input while the message shows.'),
    gotcha(
      'React 19 resets the form after an action finishes, whether or not the action accepted the data. A visitor whose email fails validation sees the message and an empty field: everything they typed has gone. Fix it by returning the submitted values from the action and using them as `defaultValue` (reset restores the default, and the default has just changed). Controlled fields keep their text and need no such step.',
      J`
import { useActionState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

function App() {
  const [state, formAction] = useActionState((prev, data) => ({ error: data.get('email').includes('@') ? '' : 'Enter an email' }), { error: '' });
  return <form action={formAction}>
    <input name="email" aria-label="Email" />
    <p role="alert">{state.error}</p>
    <button>Join</button>
  </form>;
}
render(<App />);
await userEvent.type(screen.getByLabelText('Email'), 'ada');
await userEvent.click(screen.getByRole('button'));
console.log(screen.getByRole('alert').textContent, '[' + screen.getByLabelText('Email').value + ']');
`,
      { output: 'Enter an email []' },
    ),
    recap(
      'Put the rules in a pure `validate(values)` that returns an `errors` object; derive the errors in render instead of storing them, and keep only a `touched` flag (set on blur and on submit).',
      'Link the message to the field: `aria-invalid`, `aria-describedby` pointing at the message id, `role="alert"` on the message.',
      'Radio groups share a `name`, use `checked={value === option}` and sit in a `<fieldset>` with a `<legend>`. A file input is uncontrolled; read `files`.',
      'An action can return `{ error }`; disable the button for `isPending` only. React resets the form after an action, so return the typed values and use them as `defaultValue`.',
    ),
  ],
};
