import { freeText, q } from '../stagelib.mjs';

const mark = (file) => `console.log('@@trace ${file}'); `;
const HEAD = 'Create your accountStep ';
const NAV = 'AccountProfileReview';
const ACCOUNT_FORM = 'EmailPassword';
const field = (name, value) => ({ input: `[name=${name}]`, value });
const email = (value) => field('email', value);
const password = (value) => field('password', value);
const SUBMIT = { submit: 'form' };
const BACK = { click: 'button[type=button]' };
const ACCOUNT_OK = [email('ana@example.com'), password('correct-horse'), SUBMIT];
const PROFILE_OK = [field('displayName', 'Ana'), { check: '[value=Kenya]', checked: true }, { check: '[name=terms]', checked: true }, SUBMIT];

// Scripts: the Testing Library reads what an input holds, which the page text does not show.
const SCRIPT_HEAD = `import { render, screen, fireEvent } from '@testing-library/react';
import App from './src/App';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
render(<App />);
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = async () => {
  fireEvent.submit(document.querySelector('form'));
  await sleep(100);
};
`;
const ACCOUNT_DONE = `type('Email', 'ana@example.com');\ntype('Password', 'correct-horse');\nawait submit();\n`;
const PROFILE_FAIL = {
  '__profile.jsx': `${SCRIPT_HEAD}${ACCOUNT_DONE}type('Display name', 'Ana');\nfireEvent.click(screen.getByLabelText('Kenya'));\nawait submit();\nconsole.log(JSON.stringify([screen.getByLabelText('Display name').value, screen.getByLabelText('Kenya').checked]));\n`,
};
const BACK_KEEPS = {
  '__back.jsx': `${SCRIPT_HEAD}${ACCOUNT_DONE}fireEvent.click(screen.getByText('Back'));\nawait sleep(100);\nconsole.log(JSON.stringify([screen.getByLabelText('Email').value, screen.getByLabelText('Password').value]));\n`,
};
const FAILED_KEEPS = {
  '__failed.jsx': `${SCRIPT_HEAD}type('Email', 'ana@example.com');\ntype('Password', 'abc');\nawait submit();\nconsole.log(JSON.stringify(screen.getByLabelText('Email').value));\n`,
};

export default {
  id: 'react-s3-signup',
  stage: 3,
  sizeTier: 'small',
  mount: { entry: 'src/main.jsx', text: `${HEAD}1 of 3${NAV}${ACCOUNT_FORM}Next` },
  briefing: {
    about:
      'A three-step signup form built on React 19 form actions. Step 1 asks for an email and a password, step 2 for a display name, a country, an optional referral code and the terms, and step 3 reviews the entries and creates the account through a fake API that refuses one address. Each step is a form whose action validates its own fields, shows errors under them and, when all is well, hands the values to the wizard, which moves on. The wizard keeps the values so Back can bring them back.',
    files: [
      { path: 'src/main.jsx', role: 'Mounts the app.' },
      { path: 'src/App.jsx', role: 'The page title and the wizard.' },
      { path: 'src/signup/SignupWizard.jsx', role: 'Holds the current step, the values and the created account.' },
      { path: 'src/signup/StepIndicator.jsx', role: 'The "Step n of 3" text and the list of steps.' },
      { path: 'src/signup/steps/AccountStep.jsx', role: 'Step 1: email and password, with useActionState.' },
      { path: 'src/signup/steps/ProfileStep.jsx', role: 'Step 2: name, country, referral code and terms.' },
      { path: 'src/signup/steps/ReviewStep.jsx', role: 'Step 3: the entries read back and the Create account action.' },
      { path: 'src/signup/actions.js', role: 'The form actions: one builder for the validating steps and the account creation.' },
      { path: 'src/signup/validators.js', role: 'The validation rules and the list of countries.' },
      { path: 'src/signup/api.js', role: 'The fake API that creates an account after a short delay.' },
      { path: 'src/signup/Field.jsx', role: 'A label, a control and an error message wired together with useId.' },
      { path: 'src/signup/SubmitButton.jsx', role: 'The submit button that reads the form status.' },
      { path: 'src/signup/ReviewList.jsx', role: 'The list of entries on the review step.' },
      { path: 'src/signup/Welcome.jsx', role: 'The message after the account is created.' },
      { path: 'src/signup/TermsSummary.jsx', role: 'A folded plain-language summary of the terms.' },
      { path: 'src/signup/useDocumentTitle.js', role: 'Sets the tab title for the current step.' },
    ],
    lessons: ['react-form-actions', 'react-controlled-inputs', 'react-accessibility', 'react-lifting-state', 'react-state-structure', 'react-effects'],
    lookFor: [
      'Follow the values of one step: where they are read from the form, where they are validated, and where they are kept when the step is left.',
      'For each input of a step, check what it shows after a failed submit and what it shows when the step is shown again after Back.',
      'Find out where state is kept by the wizard and where by each step, and what happens to the step\'s state when the step is replaced.',
      'Read `SubmitButton` and find where the form it reads from is rendered.',
    ],
  },
  summaryRubric: [
    { id: 'steps', point: 'Says the wizard shows one step at a time and keeps the step number and the values, and each step is a form with its own action and validation.', weight: 2 },
    { id: 'actions', point: 'Says a step action reads its fields from the FormData, validates them, calls onValid to move on, and returns values and errors as the next state of useActionState.', weight: 2 },
    { id: 'restore', point: 'Says the inputs are uncontrolled and are filled from the state with default values, which is how they survive a failed submit and a Back.', weight: 2 },
    { id: 'submit', point: 'Says the last step calls the fake API through an action, shows its error or moves to the welcome message, and that the submit button gets its pending state from the form.', weight: 1 },
  ],
  questions: [
    q('q1', 'ordered_trace', ['react-form-actions', 'react-lifting-state', 'react-controlled-inputs'],
      'The learner fills in a valid email and password on step 1 and presses Next. List the files whose code first runs because of that press, in order: where the fields are read, where they are checked, where the wizard changes step and where the new step is drawn.',
      'src/signup/steps/AccountStep.jsx', 3,
      { steps: [{ file: 'src/signup/actions.js' }, { file: 'src/signup/validators.js' }, { file: 'src/signup/SignupWizard.jsx' }, { file: 'src/signup/steps/ProfileStep.jsx' }] },
      {
        trace: {
          entry: 'src/main.jsx',
          actions: ACCOUNT_OK,
          probes: [
            { file: 'src/signup/actions.js', from: 'return (previous, formData) => {', to: `return (previous, formData) => {\n    ${mark('src/signup/actions.js')}` },
            { file: 'src/signup/validators.js', from: 'export function validateAccount({ email = \'\', password = \'\' }) {', to: `export function validateAccount({ email = '', password = '' }) {\n  ${mark('src/signup/validators.js')}` },
            { file: 'src/signup/SignupWizard.jsx', from: 'export default function SignupWizard() {', to: `export default function SignupWizard() {\n  ${mark('src/signup/SignupWizard.jsx')}` },
            { file: 'src/signup/steps/ProfileStep.jsx', from: 'export default function ProfileStep({ values, onValid, onBack }) {', to: `export default function ProfileStep({ values, onValid, onBack }) {\n  ${mark('src/signup/steps/ProfileStep.jsx')}` },
          ],
        },
      }),
    q('q2', 'click_line', ['react-form-actions', 'react-controlled-inputs', 'react-state-structure'],
      'The learner fills in a name and a country on step 2 and forgets the terms. After Next the country is still chosen, but the name box is empty again. Click the line that makes the name behave differently from the country.',
      'src/signup/actions.js', 4, { file: 'src/signup/steps/ProfileStep.jsx', range: [15, 15] },
      {
        fix: { file: 'src/signup/steps/ProfileStep.jsx', line: 15, text: '        {(props) => <input {...props} name="displayName" defaultValue={state.values.displayName} />}' },
        check: { files: PROFILE_FAIL, entry: '__profile.jsx', output: '["Ana",true]' },
      }),
    q('q3', 'multi_select', ['react-form-actions', 'react-lifting-state', 'react-controlled-inputs'],
      'Which statements about the form as written are true?',
      'src/signup/SignupWizard.jsx', 4, { correct: [0, 1] },
      {
        checks: [
          { files: BACK_KEEPS, entry: '__back.jsx', output: '["ana@example.com","correct-horse"]' },
          { files: FAILED_KEEPS, entry: '__failed.jsx', output: '"ana@example.com"' },
          {
            entry: 'src/main.jsx',
            actions: [email('ana@example.com'), password('anaana12'), SUBMIT],
            text: `${HEAD}1 of 3${NAV}Email${'Password'}The password must not contain the first part of your email.Next`,
          },
        ],
      },
      {
        choices: [
          'After Back from step 2, step 1 shows the email and password the learner entered.',
          'After a failed submit on step 1, the email box still holds what was typed.',
          'Step 1 accepts the password "anaana12" for the email "ana@example.com".',
          'The wizard keeps the values of a step while the learner is still typing in it.',
        ],
      }),
    q('q4', 'mcq', ['react-form-actions', 'react-fetching', 'react-conditional'],
      'The learner enters taken@example.com and a valid password, completes step 2 and presses Create account. What happens?',
      'src/signup/steps/ReviewStep.jsx', 3, { correct: 2 },
      {
        checks: [
          {
            entry: 'src/main.jsx',
            actions: [email('taken@example.com'), password('correct-horse'), SUBMIT, ...PROFILE_OK, SUBMIT],
            text: `${HEAD}3 of 3${NAV}Emailtaken@example.comPassword•••••••••••••NameAnaCountryKenyaThat email is already registered.BackCreate account`,
          },
        ],
      },
      {
        choices: [
          'The welcome message appears, because the form itself is valid.',
          'The wizard goes back to step 1 and shows the error under the email box.',
          'Step 3 stays, with the entries and the message that the email is already registered.',
          'Nothing changes on screen, because a rejected action is ignored.',
        ],
      }),
    q('q5', 'short_answer', ['react-form-actions', 'react-state-snapshot', 'react-fetching'],
      'The learner uses taken@example.com and presses Create account, which fails. They press Back twice, change the email to ana@example.com, complete both steps again and press Create account. What account number does the welcome message show?',
      'src/signup/api.js', 4, { accept: ['101', '#101'], match: 'number' },
      {
        checks: [
          {
            entry: 'src/main.jsx',
            actions: [email('taken@example.com'), password('correct-horse'), SUBMIT, ...PROFILE_OK, SUBMIT, BACK, BACK, ...ACCOUNT_OK, ...PROFILE_OK, SUBMIT],
            text: 'Create your accountWelcome, Ana!Account #101 is ready. Check your email to confirm it.',
          },
        ],
      }),
    freeText('q6', 'data-flow', ['react-form-actions', 'react-lifting-state', 'react-state-structure'],
      'Trace the data of the email field from the first character typed to the review step and the API call. Say where it is read, where it is checked, where it is kept, and what happens to it when the learner uses Back.',
      'src/signup/SignupWizard.jsx', 5,
      [
        { id: 'read', point: 'Explains that the Email input is uncontrolled: nothing is stored while typing, and the step action reads it from the FormData on submit.', weight: 2 },
        { id: 'validate', point: 'Explains that the action builds the new values, runs validateAccount, and returns the values and errors as the next state of useActionState, so errors show and the box is refilled from state.', weight: 2 },
        { id: 'keep', point: 'Explains that when there is nothing to fix the action calls onValid, which sets the wizard values and the step, so the values live in the wizard and survive the step being replaced.', weight: 2 },
        { id: 'review', point: 'Explains that ReviewStep receives the values as a prop, ReviewList reads them back, and the create action sends them to createAccount, which logs the POST and resolves or rejects.', weight: 1 },
        { id: 'back', point: 'Explains that Back replaces the step, so AccountStep mounts again with useActionState starting from the wizard values and the input gets its default value from them.', weight: 2 },
      ],
      {
        read: 'src/signup/steps/AccountStep.jsx:13 (no onChange, name="email") and src/signup/actions.js:9-11 — formData.get(field) on submit.',
        validate: 'src/signup/actions.js:12-14 and src/signup/validators.js:8-17 — validateAccount; src/signup/actions.js:12 — validate(values), then return { values, errors }; src/signup/steps/AccountStep.jsx:7,13 — defaultValue={state.values.email}.',
        keep: 'src/signup/actions.js:13 and src/signup/SignupWizard.jsx:21-24 — onValid(values) calls goTo, which runs setValues and setStep.',
        review: 'src/signup/steps/ReviewStep.jsx:7,11, src/signup/ReviewList.jsx:3-8, src/signup/actions.js:23-30 and src/signup/api.js:5-16.',
        back: 'src/signup/SignupWizard.jsx:29-31 — the step is rendered by condition, so it remounts; src/signup/steps/AccountStep.jsx:7 — initial state { values, errors: {} } from the prop.',
      },
      {
        graderContext: [
          { file: 'src/signup/SignupWizard.jsx', name: 'SignupWizard' },
          { file: 'src/signup/steps/AccountStep.jsx', name: 'AccountStep' },
          { file: 'src/signup/actions.js', name: 'accountAction' },
          { file: 'src/signup/validators.js', name: 'validateAccount' },
          { file: 'src/signup/steps/ReviewStep.jsx', name: 'ReviewStep' },
          { file: 'src/signup/api.js', name: 'createAccount' },
        ],
      }),
  ],
};
