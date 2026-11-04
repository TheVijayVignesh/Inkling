import { freeText, q } from '../stagelib.mjs';

const mark = (file) => `console.log('@@trace ${file}'); `;
const KIT = 'UI kitSaveDisabledNotificationsNotifications are on.OverviewActivityBillingEverything is fine.Open settingsClicks seen by this card: ';
const DIALOG = 'SettingsDark modeDone';
const OPEN = { click: '[aria-label="Dialog"] > button' };
const INSIDE = { click: '[role=dialog] button' };

const RUN =
  [
    'ok - Button > shows its children',
    'ok - Button > is disabled and busy while loading',
    'ok - Button > passes a ref to the button element',
    'ok - Toggle > starts off unless told otherwise',
    'ok - Toggle > keeps its own state when uncontrolled',
    'ok - Toggle > tells the parent and follows the parent when controlled',
    'ok - Dialog > renders nothing while closed',
    'ok - Dialog > is labelled by its title and drawn into the body',
    'ok - Dialog > closes on Escape',
    'ok - Dialog > closes when the backdrop is clicked',
    'not ok - Dialog > stays open when the click is inside the panel: expected 0 but got 1',
    'ok - Tabs > shows the panel of the default tab',
    'ok - Tabs > changes the panel when a tab is clicked',
    'ok - Tabs > moves with the arrow keys and skips disabled tabs',
    '13 passed, 1 failed',
  ].join('\n');

const PORTAL = {
  '__portal.jsx': `import { render } from '@testing-library/react';
import { Dialog } from './src';
const { container } = render(<Dialog open onClose={() => {}} title="Settings" />);
console.log(container.querySelector('[role=dialog]') === null, document.body.querySelector('[role=dialog]') !== null);
`,
};
const CONTROLLED = {
  '__controlled.jsx': `import { fireEvent, render, screen } from '@testing-library/react';
import { Toggle } from './src';
render(<Toggle label="Sound" checked={false} onChange={() => {}} />);
fireEvent.click(screen.getByRole('switch'));
console.log(screen.getByRole('switch').getAttribute('aria-checked'));
`,
};

export default {
  id: 'react-s3-ui',
  stage: 3,
  sizeTier: 'small',
  mount: { entry: 'src/main.jsx', text: `${KIT}0` },
  briefing: {
    about:
      'A slice of a small UI kit: a button, a toggle, tabs and a modal dialog, a demo page that shows them, and tests. The toggle and the tabs can be controlled by their parent or keep their own state, through one shared hook. The tabs are compound components that share the active tab through context. The dialog is drawn into document.body with a portal, moves focus in and out, and closes on Escape and on a click on its backdrop. The tests use a tiny harness over the Testing Library; running tests/run.jsx prints one line per test.',
    files: [
      { path: 'src/main.jsx', role: 'Mounts the demo page.' },
      { path: 'src/index.js', role: 'The kit\'s public exports.' },
      { path: 'src/Gallery.jsx', role: 'The demo page: every component, and a card that counts the clicks reaching it.' },
      { path: 'src/hooks/useControllable.js', role: 'Controlled or uncontrolled state in one hook.' },
      { path: 'src/components/Button.jsx', role: 'A button with a loading state; takes ref as a prop.' },
      { path: 'src/components/Toggle.jsx', role: 'An on/off switch built on useControllable.' },
      { path: 'src/components/Tabs.jsx', role: 'Tabs, TabList, Tab and TabPanel with context and arrow-key movement.' },
      { path: 'src/components/Dialog.jsx', role: 'The portal dialog with focus handling, Escape and backdrop close.' },
      { path: 'tests/harness.js', role: 'describe, it, expect and runAll over the Testing Library.' },
      { path: 'tests/Button.test.jsx', role: 'Tests for the button.' },
      { path: 'tests/Toggle.test.jsx', role: 'Tests for the toggle, controlled and not.' },
      { path: 'tests/Dialog.test.jsx', role: 'Tests for the dialog.' },
      { path: 'tests/Tabs.test.jsx', role: 'Tests for the tabs.' },
      { path: 'tests/run.jsx', role: 'Imports every test file and runs them; run it in the console.' },
    ],
    lessons: ['react-testing', 'react-composition', 'react-controlled-inputs', 'react-accessibility', 'react-custom-hooks', 'react-refs'],
    lookFor: [
      'Run `tests/run.jsx` and read the output. For each line, find the test and the component behind it.',
      'For the controlled and the uncontrolled toggle, say who owns the value and what a click does in each case.',
      'Think about how a click inside the dialog travels: through the DOM, through the React tree, and which handlers it meets.',
      'Check each test against what a user would do, and look for a behaviour the tests describe that the component does not have.',
    ],
  },
  summaryRubric: [
    { id: 'kit', point: 'Says the kit exports a button, a toggle, tabs and a dialog, and the toggle and tabs share useControllable so a parent can control them or leave them alone.', weight: 2 },
    { id: 'compound', point: 'Says the tab parts (Tabs, TabList, Tab, TabPanel) share the active tab and a base id through context, with arrow-key movement in the list.', weight: 2 },
    { id: 'dialog', point: 'Says the dialog renders into document.body with a portal, manages focus in an effect and closes on Escape and on a backdrop click.', weight: 2 },
    { id: 'tests', point: 'Says tests/ holds a tiny harness over the Testing Library, test files per component and run.jsx that prints a line per test, and one test currently fails.', weight: 1 },
  ],
  questions: [
    q('q1', 'ordered_trace', ['react-controlled-inputs', 'react-custom-hooks', 'react-lifting-state'],
      'The learner clicks the Notifications switch on the demo page. List the files whose code first runs because of that click, in order: where the click is handled, where the new value is passed on, and where the parent stores it.',
      'src/Gallery.jsx', 2,
      { steps: [{ file: 'src/components/Toggle.jsx' }, { file: 'src/hooks/useControllable.js' }, { file: 'src/Gallery.jsx' }] },
      {
        trace: {
          entry: 'src/main.jsx',
          actions: [{ click: '[aria-label="Toggle"] button' }],
          probes: [
            { file: 'src/components/Toggle.jsx', from: 'onClick={() => setOn(!on)}', to: `onClick={() => { ${mark('src/components/Toggle.jsx')}setOn(!on); }}` },
            { file: 'src/hooks/useControllable.js', from: 'if (!controlled) setInner(next);', to: `${mark('src/hooks/useControllable.js')}if (!controlled) setInner(next);` },
            { file: 'src/Gallery.jsx', from: 'function handleNotifications(next) {', to: `function handleNotifications(next) {\n    ${mark('src/Gallery.jsx')}` },
          ],
        },
      }),
    q('q2', 'click_line', ['react-composition', 'react-events', 'react-testing'],
      'The learner opens the settings panel on the demo page and clicks the Dark mode switch inside it. The panel closes, and one test of the repo fails for the same reason. Click the line that closes the panel on that click.',
      'tests/Dialog.test.jsx', 3, { file: 'src/components/Dialog.jsx', range: [30, 30] },
      {
        fix: { file: 'src/components/Dialog.jsx', line: 30, text: '    <div className="backdrop" onClick={(event) => event.target === event.currentTarget && onClose()}>' },
        check: { entry: 'src/main.jsx', actions: [OPEN, INSIDE], text: `${KIT}2${DIALOG}` },
      }),
    q('q3', 'multi_select', ['react-composition', 'react-testing', 'react-controlled-inputs', 'react-events'],
      'Which statements about the kit and its tests are true?',
      'src/Gallery.jsx', 4, { correct: [0, 1, 2] },
      {
        checks: [
          { entry: 'src/main.jsx', actions: [OPEN, INSIDE], texts: [`${KIT}0`, `${KIT}1${DIALOG}`, `${KIT}2`] },
          { files: PORTAL, entry: '__portal.jsx', output: 'true true' },
          { entry: 'tests/run.jsx', output: RUN },
          { entry: 'src/main.jsx', actions: [OPEN, { key: '[role=dialog]', value: 'Escape' }], texts: [`${KIT}0`, `${KIT}1${DIALOG}`, `${KIT}1`] },
        ],
      },
      {
        choices: [
          'A click on a button inside the open dialog is also counted by the card that holds the dialog\'s trigger.',
          'The dialog\'s markup is placed in document.body, outside the element the demo page is rendered into.',
          'Running tests/run.jsx reports thirteen passing tests and one failing test.',
          'Pressing Escape while focus is inside the dialog does nothing, because the key handler is on the backdrop.',
          'The Toggle ignores its checked prop and always keeps its own state.',
        ],
      }),
    q('q4', 'mcq', ['react-testing', 'react-composition'],
      'The learner runs tests/run.jsx in the console. Which test does the output report as failing?',
      'tests/run.jsx', 2, { correct: 3 },
      { checks: [{ entry: 'tests/run.jsx', output: RUN }] },
      {
        choices: [
          'Toggle > tells the parent and follows the parent when controlled',
          'Dialog > closes when the backdrop is clicked',
          'Tabs > moves with the arrow keys and skips disabled tabs',
          'Dialog > stays open when the click is inside the panel',
        ],
      }),
    q('q5', 'short_answer', ['react-controlled-inputs', 'react-custom-hooks', 'react-testing'],
      'A Toggle is rendered with checked set to false and an onChange that does nothing, and the learner clicks it. What does its aria-checked attribute say afterwards: true or false?',
      'src/hooks/useControllable.js', 3, { accept: ['false'], match: 'text' },
      { checks: [{ files: CONTROLLED, entry: '__controlled.jsx', output: 'false' }] }),
    freeText('q6', 'data-flow', ['react-composition', 'react-events', 'react-controlled-inputs'],
      'Trace a click on the Dark mode switch inside the open dialog, from the click to what the page shows afterwards. Say which handlers run, in which order, how the event travels although the dialog is drawn into document.body, and what happens to the card\'s counter and to the dialog.',
      'src/components/Dialog.jsx', 5,
      [
        { id: 'switch', point: 'Explains that the click first reaches the Toggle\'s own handler, which calls the setter from useControllable (its own state, since no checked is passed).', weight: 1 },
        { id: 'tree', point: 'Explains that React events bubble along the React component tree, not the DOM tree, so the click continues up through the dialog panel and the backdrop to the section in Gallery, although the DOM parent is document.body.', weight: 3 },
        { id: 'close', point: 'Explains that the backdrop\'s onClick runs onClose for any click that reaches it, which sets open to false and unmounts the dialog (and the Toggle\'s state with it).', weight: 2 },
        { id: 'counter', point: 'Explains that the section\'s onClick also runs, so the card counter goes up by one.', weight: 1 },
        { id: 'fix', point: 'Names the cause and the fix: the backdrop does not check where the click started; comparing event.target with event.currentTarget closes only on a click on the backdrop itself.', weight: 2 },
      ],
      {
        switch: 'src/components/Toggle.jsx:8 and src/hooks/useControllable.js:12-17 — onClick calls setOn(!on), which sets inner state.',
        tree: 'src/components/Dialog.jsx:29-38 — createPortal(<div onClick>…</div>, document.body); src/Gallery.jsx:53,56-59 — the Dialog is a child of the section.',
        close: 'src/components/Dialog.jsx:30 — onClick={onClose}; src/Gallery.jsx:9 — close sets open to false.',
        counter: 'src/Gallery.jsx:53 — onClick={() => setCardClicks(cardClicks + 1)} on the section.',
        fix: 'src/components/Dialog.jsx:30 — onClick={onClose} has no target check; tests/Dialog.test.jsx:32-41 expects no close.',
      },
      {
        graderContext: [
          { file: 'src/components/Toggle.jsx', name: 'Toggle' },
          { file: 'src/hooks/useControllable.js', name: 'useControllable' },
          { file: 'src/components/Dialog.jsx', name: 'Dialog' },
          { file: 'src/Gallery.jsx', name: 'Gallery' },
        ],
      }),
  ],
};
