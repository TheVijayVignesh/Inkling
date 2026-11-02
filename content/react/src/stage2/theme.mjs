import { freeText, harness, q } from '../stagelib.mjs';

const lines = (...names) => names.map((n) => `render ${n}`).join('\n');
const MOUNT = lines('Header', 'Sidebar', 'Article 1', 'Article 2', 'Article 3', 'Footer');
const ROUND = lines('Header', 'Sidebar', 'Article 1', 'Article 2', 'Article 3');
const FAST = harness('import App from "./src/App";', '<App savedMs={40} />');
const THEME = { click: 'header button' };
const COMPACT = { click: '[role=group] button:nth-child(2)' };

export default {
  id: 'react-s2-theme',
  stage: 2,
  sizeTier: 'file',
  mount: { entry: 'src/main.jsx' },
  briefing: {
    about:
      'A small reading-list page with two settings, a theme (light or dark) and a density (comfortable or compact). The settings live in a context provider, and the header, the sidebar and each article read them. The provider also shows a short "Preferences saved." notice after each change. The footer reads nothing. While someone looks for needless re-renders, every component prints "render <name>" to the console each time it renders.',
    files: [
      { path: 'src/main.jsx', role: 'Mounts the app.' },
      { path: 'src/App.jsx', role: 'Composes the page inside the provider; it has no state of its own.' },
      { path: 'src/PreferencesContext.jsx', role: 'The context, the provider with the settings and the notice, and the usePreferences hook.' },
      { path: 'src/Header.jsx', role: 'Title and the theme button; reads the settings.' },
      { path: 'src/Sidebar.jsx', role: 'The density buttons; reads the settings.' },
      { path: 'src/Article.jsx', role: 'One article card; reads the density.' },
      { path: 'src/Footer.jsx', role: 'A static footer that does not read the context.' },
      { path: 'src/articles.js', role: 'The article data and the read-time text.' },
      { path: 'src/palettes.js', role: 'Colours per theme and padding per density.' },
      { path: 'src/debug.js', role: 'The helper that prints one line per render.' },
    ],
    lessons: ['react-context', 'react-context-performance', 'react-render-commit', 'react-composition', 'react-effect-cleanup'],
    lookFor: [
      'List what makes `PreferencesProvider` render, and note which of those causes change `prefs`.',
      'Decide which components render again when the provider renders and why a component that reads no context may not.',
      'Look at how `value` is built and compare when its identity changes with when its contents change.',
      'Read the log lines in the console while you press each button, and match every batch of lines to one cause.',
    ],
  },
  questions: [
    q('q1', 'mcq', ['react-context', 'react-render-commit', 'react-composition'],
      'The learner presses the Compact density button once. Which components print a render line because of that press, before the saved notice goes away?',
      'src/Sidebar.jsx', 2, { correct: 2 },
      {
        checks: [{ files: FAST, entry: '__check__.jsx', actions: [], output: MOUNT }, { entry: 'src/main.jsx', actions: [COMPACT], output: `${MOUNT}\n${ROUND}` }],
      },
      {
        choices: [
          'Only the sidebar, because the button is there.',
          'The sidebar and the three articles, the components that show the density.',
          'The header, the sidebar and the three articles, but not the footer.',
          'Every component, the footer included.',
        ],
      }),
    q('q2', 'short_answer', ['react-context-performance', 'react-effects', 'react-render-commit'],
      'The learner presses the theme button once and waits until the saved notice has gone. How many render lines are in the console in all, counting the lines of the first render of the page?',
      'src/PreferencesContext.jsx', 3, { accept: ['16'], match: 'number' },
      { checks: [{ files: FAST, entry: '__check__.jsx', actions: [THEME], output: `${MOUNT}\n${ROUND}\n${ROUND}` }] }),
    q('q3', 'click_line', ['react-context-performance', 'react-context'],
      'When the saved notice disappears, the header, the sidebar and the articles render again although no setting changed. Click the line that gives every consumer a new context value in that case.',
      'src/Sidebar.jsx', 3, { file: 'src/PreferencesContext.jsx', range: [29, 29] },
      {
        fix: { file: 'src/PreferencesContext.jsx', line: 29, text: '  const value = useMemo(() => ({ prefs, update }), [prefs, update]);' },
        check: { files: FAST, entry: '__check__.jsx', actions: [THEME, { wait: 120 }], output: `${MOUNT}\n${ROUND}` },
      }),
    q('q4', 'multi_select', ['react-context-performance', 'react-composition', 'react-effect-cleanup'],
      'The saved notice is set to disappear 40 milliseconds after a change. Which statements about the page as written are true?',
      'src/PreferencesContext.jsx', 4, { correct: [0, 1, 3] },
      {
        checks: [
          { files: FAST, entry: '__check__.jsx', actions: [THEME], output: `${MOUNT}\n${ROUND}\n${ROUND}` },
          { entry: 'src/main.jsx', actions: [COMPACT], output: `${MOUNT}\n${ROUND}` },
        ],
        reasoning: 'update is created with useCallback and an empty dependency array (PreferencesContext.jsx:23-26), so it keeps one identity; only the value object is rebuilt on each provider render.',
      },
      {
        choices: [
          'The footer prints a render line only when the page opens.',
          'When the notice disappears, the header renders again although the settings are the same.',
          'The lines printed when the notice disappears are caused by a change in prefs.',
          'Pressing Compact makes the header render, although the header reads only the theme.',
          'The update function is a new function on every render of the provider.',
        ],
      }),
    freeText('q5', 'explain-file', ['react-context-performance', 'react-composition', 'react-effect-cleanup'],
      'Explain everything that happens, from a press of the theme button to the moment the saved notice is gone. Say what the provider renders and when, what each consumer does, why the footer is left alone, and which of the renders could have been avoided.',
      'src/PreferencesContext.jsx', 5,
      [
        { id: 'update', point: 'Explains that the press calls update, which sets new prefs and turns saved on, so the provider renders once and the consumers render with the new value.', weight: 2 },
        { id: 'timer', point: 'Explains that saved starts the timeout in the effect, and when it fires, setSaved(false) renders the provider a second time with the same prefs.', weight: 2 },
        { id: 'value', point: 'Explains that the value object is built in the provider body on every render, so each render gives consumers a new identity even if prefs is the same.', weight: 3 },
        { id: 'children', point: 'Explains that the footer is not a consumer and arrives as children from App, which does not render again, so React skips it.', weight: 2 },
        { id: 'fix', point: 'Names the avoidable renders (the second batch) and a fix: memoise the value on prefs and update.', weight: 1 },
      ],
      {
        update: 'src/PreferencesContext.jsx:23-26 — update sets prefs and saved; src/Header.jsx:12 — the button calls it.',
        timer: 'src/PreferencesContext.jsx:17-21 — the effect sets a timeout that calls setSaved(false).',
        value: 'src/PreferencesContext.jsx:29 — const value = { prefs, update } is a new object per render; consumers re-render when the context value changes identity.',
        children: 'src/App.jsx:8-21 — App has no state and passes the elements as children; src/Footer.jsx never calls useContext.',
        fix: 'src/PreferencesContext.jsx:29 — useMemo(() => ({ prefs, update }), [prefs, update]).',
      }),
  ],
};
