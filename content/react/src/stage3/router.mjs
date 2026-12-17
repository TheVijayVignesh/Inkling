import { readFileSync } from 'node:fs';
import { freeText, harness, q } from '../stagelib.mjs';

const mark = (file) => `console.log('@@trace ${file}'); `;
const link = (href) => ({ click: `a[href="${href}"]` });
const BACK = { click: 'header button' };
const NAV = 'Home Projects SettingsBackForwardRecentOpen Website redesignOpen Mobile appOpen Data pipeline';
const at = (url) => harness('import App from "./src/App";', `<App initialUrl="${url}" />`);
const HOME = `${NAV}Welcome backPick up where you left off in your projects.`;
const LIST3 = `${NAV}Projects3 shown. Show archivedGo to project number GoWebsite redesignMobile appData pipeline`;
const LIST5 = `${NAV}Projects5 shown. Hide archivedGo to project number GoWebsite redesignMobile appData pipelineOld intranet (archived)Launch party (archived)`;
const CRASH = `${NAV}Something went wrong: Project 99 not foundTry again`;
const ROUTES = 'src/router/Routes.jsx';
const ROUTES_SRC = readFileSync(new URL('../../repos/react-s3-router/files/src/router/Routes.jsx', import.meta.url), 'utf8');
// Routes.jsx with the boundary keyed by the path itself (line 22 changed), for the claims about that variant.
const KEYED_BY_PATH = { [ROUTES]: ROUTES_SRC.replace('key={route.path}', 'key={location.pathname}') };
const TASKS_TAB = { click: '[aria-label="Sections"] button:nth-child(2)' };
const GO_99 = [link('/projects'), { input: '[aria-label="Project number"]', value: '99' }, { submit: 'form' }];

export default {
  id: 'react-s3-router',
  stage: 3,
  sizeTier: 'small',
  mount: { entry: 'src/main.jsx', text: HOME },
  briefing: {
    about:
      'A small app with a router written by hand. The router keeps a history (a list of visited URLs and a pointer) in a reducer, turns the current URL into a path and a query, matches the path against a table of routes with parameters such as :id, and renders the matching page. Links change the router\'s location instead of loading a page, and Back and Forward move the pointer. The project and settings pages load lazily, and every page is wrapped in an error boundary and a Suspense boundary. The app has a home page, a projects list with a filter in the URL, a project page, settings and a not-found page.',
    files: [
      { path: 'src/main.jsx', role: 'Mounts the app.' },
      { path: 'src/App.jsx', role: 'The route table, the lazy pages and the provider.' },
      { path: 'src/Layout.jsx', role: 'The header with links and Back and Forward, the quick links and the main area.' },
      { path: 'src/router/match.js', role: 'Matches a path against a pattern with parameters and parses a URL.' },
      { path: 'src/router/RouterContext.jsx', role: 'The history reducer, the provider and the useRouter hook.' },
      { path: 'src/router/Routes.jsx', role: 'Finds the matching route and renders its page inside the boundaries.' },
      { path: 'src/router/Link.jsx', role: 'A link that navigates inside the app.' },
      { path: 'src/router/ErrorBoundary.jsx', role: 'A class error boundary with a Try again button.' },
      { path: 'src/pages/Home.jsx', role: 'The home page.' },
      { path: 'src/pages/Projects.jsx', role: 'The project list, the archived filter in the URL and a jump-to-number form.' },
      { path: 'src/pages/ProjectPage.jsx', role: 'One project: reads the id from the route and has a tab with local state.' },
      { path: 'src/pages/Settings.jsx', role: 'A small form with local state.' },
      { path: 'src/pages/NotFound.jsx', role: 'Shown when no route matches.' },
      { path: 'src/data/projects.js', role: 'The five projects and a lookup by id.' },
    ],
    lessons: ['react-error-boundaries', 'react-suspense', 'react-reducers', 'react-context', 'react-reconciliation', 'react-project-structure'],
    lookFor: [
      'Follow a click on a link: which handler runs, what the reducer stores, and which components render again because of it.',
      'Read `Routes` and list what it renders for one route and how.',
      'List what an error boundary catches and what it keeps between renders, and what can reset it.',
      'Trace one path (`/projects/2`, `/projects?archived=1`, `/nope`) through `parseUrl`, `matchPath` and the route table.',
    ],
  },
  summaryRubric: [
    { id: 'history', point: 'Says the router keeps a stack of URLs and a pointer in a reducer, so navigation pushes, replaces or moves the pointer, and Back and Forward use the same stack.', weight: 2 },
    { id: 'match', point: 'Says the location is parsed into a path and a query, and Routes renders the first route whose pattern matches the path, passing its parameters through a context, or the not-found page.', weight: 2 },
    { id: 'boundaries', point: 'Says each page is wrapped in an error boundary and a Suspense boundary, and the project and settings pages are lazy, so a fallback shows while they load.', weight: 2 },
    { id: 'links', point: 'Says Link prevents the browser navigation and calls navigate, and the layout and pages read the location from the router context.', weight: 1 },
  ],
  questions: [
    q('q1', 'ordered_trace', ['react-reducers', 'react-context', 'react-suspense', 'react-events'],
      'The learner clicks the Settings link in the header. List the files whose code first runs because of that click, in order: where the click is handled, where the new location is stored, where the routes are searched, where one route is tested against the path and where the page is drawn.',
      'src/router/Link.jsx', 3,
      { steps: [{ file: 'src/router/Link.jsx' }, { file: 'src/router/RouterContext.jsx' }, { file: 'src/router/Routes.jsx' }, { file: 'src/router/match.js' }, { file: 'src/pages/Settings.jsx' }] },
      {
        trace: {
          entry: 'src/main.jsx',
          actions: [link('/settings')],
          probes: [
            { file: 'src/router/Link.jsx', from: 'function handleClick(event) {', to: `function handleClick(event) {\n    ${mark('src/router/Link.jsx')}` },
            { file: 'src/router/RouterContext.jsx', from: "export function RouterProvider({ initialUrl = '/', children }) {", to: `export function RouterProvider({ initialUrl = '/', children }) {\n  ${mark('src/router/RouterContext.jsx')}` },
            { file: 'src/router/Routes.jsx', from: 'export default function Routes({ routes }) {', to: `export default function Routes({ routes }) {\n  ${mark('src/router/Routes.jsx')}` },
            { file: 'src/router/match.js', from: 'export function matchPath(pattern, pathname) {', to: `export function matchPath(pattern, pathname) {\n  ${mark('src/router/match.js')}` },
            { file: 'src/pages/Settings.jsx', from: 'export default function Settings() {', to: `export default function Settings() {\n  ${mark('src/pages/Settings.jsx')}` },
          ],
        },
      }),
    q('q2', 'click_line', ['react-reconciliation', 'react-error-boundaries', 'react-keys-deep'],
      'The learner goes to a project number that does not exist and sees the error message. They then click the quick link to the first project, but the error message stays on screen. Click the line responsible for that.',
      'src/router/ErrorBoundary.jsx', 4, { file: 'src/router/Routes.jsx', range: [22, 22] },
      {
        fix: { file: 'src/router/Routes.jsx', line: 22, text: '        <ErrorBoundary key={location.pathname}>' },
        check: {
          entry: 'src/main.jsx',
          actions: [...GO_99, link('/projects/1')],
          allowWarnings: true,
          text: `${NAV}Website redesignoverviewtasks3 open tasks.`,
        },
      }),
    q('q3', 'multi_select', ['react-project-structure', 'react-reducers', 'react-error-boundaries'],
      'Which statements about the app as written are true?',
      'src/router/RouterContext.jsx', 3, { correct: [0, 1, 2] },
      {
        checks: [
          { entry: 'src/main.jsx', actions: [link('/projects'), link('/projects?archived=1')], text: LIST5 },
          { files: at('/nope'), entry: '__check__.jsx', text: `${NAV}Page not foundThere is no page at /nope.Go home` },
          { entry: 'src/main.jsx', actions: [link('/settings'), BACK], text: HOME },
          { files: at('/projects/99'), entry: '__check__.jsx', allowWarnings: true, text: CRASH },
        ],
        reasoning: 'The router never calls the browser history API: navigate and go only dispatch to the reducer in RouterContext.jsx:9-41, so the address bar is not touched.',
      },
      {
        choices: [
          'Show archived lists all five projects, the archived ones marked.',
          'A URL that fits no route shows the not-found page with the path in it.',
          'Back after visiting Settings from the home page returns to the home page.',
          'A project number that does not exist shows the not-found page.',
          'Each navigation adds an entry to the browser\'s own history.',
        ],
      }),
    q('q4', 'mcq', ['react-reducers', 'react-project-structure', 'react-events'],
      'The learner clicks Projects in the header, then Settings, then the Back button, then Home, and finally the Back button again. Which page is shown?',
      'src/router/RouterContext.jsx', 3, { correct: 0 },
      {
        checks: [
          { entry: 'src/main.jsx', actions: [link('/projects'), link('/settings'), BACK, link('/'), BACK], text: LIST3 },
        ],
      },
      {
        choices: [
          'The projects list.',
          'The settings page.',
          'The home page.',
          'The same page as before, because Back is disabled at that point.',
        ],
      }),
    q('q5', 'short_answer', ['react-project-structure', 'react-state-structure', 'react-lists'],
      'The learner clicks Projects, then Show archived, then opens the first project of the list, and then presses the Back button. How many projects does the list say it shows?',
      'src/pages/Projects.jsx', 3, { accept: ['5'], match: 'number' },
      { checks: [{ entry: 'src/main.jsx', actions: [link('/projects'), link('/projects?archived=1'), link('/projects/1'), BACK], text: LIST5 }] }),
    freeText('q6', 'data-flow', ['react-reducers', 'react-context', 'react-suspense', 'react-error-boundaries'],
      'Trace what happens from a click on the Settings link to the Settings page on screen. Include how the location is stored and parsed, how the route is chosen, what the lazy page and the two boundaries do, and which components render again.',
      'src/router/Routes.jsx', 5,
      [
        { id: 'click', point: 'Explains that Link prevents the default navigation and calls navigate, which dispatches a push action.', weight: 1 },
        { id: 'history', point: 'Explains that the reducer adds the URL after the pointer and moves the pointer, and the provider derives the location (path and query) from the current URL and shares it through context.', weight: 2 },
        { id: 'match', point: 'Explains that Routes, reading the location from context, tries each route pattern with matchPath in order and renders the first that fits, with its parameters in a context.', weight: 2 },
        { id: 'lazy', point: 'Explains that the Settings page is a lazy import, so the Suspense boundary shows its fallback until the module has loaded, then renders the page.', weight: 2 },
        { id: 'boundary', point: 'Explains that the page is also inside an error boundary that would show a message for an error thrown while rendering it, and that the components reading the router context (Routes, Layout, the links) render again.', weight: 1 },
      ],
      {
        click: 'src/router/Link.jsx:9-13 — handleClick calls event.preventDefault() and navigate(to).',
        history: 'src/router/RouterContext.jsx:9-23,30-41 — the reducer pushes the URL and moves the pointer; parseUrl(url) gives the location.',
        match: 'src/router/Routes.jsx:16-28 — the loop over routes calls matchPath and renders the first match; src/router/match.js:19-24.',
        lazy: 'src/App.jsx:9-10 and src/router/Routes.jsx:23-25 — lazy(() => import(...)) inside <Suspense fallback>.',
        boundary: 'src/router/Routes.jsx:22 and src/router/ErrorBoundary.jsx:4-25 — the boundary; src/Layout.jsx:6 and src/router/Link.jsx:6 call useRouter.',
      },
      {
        graderContext: [
          { file: 'src/router/Link.jsx', name: 'Link' },
          { file: 'src/router/RouterContext.jsx', name: 'RouterProvider' },
          { file: 'src/router/RouterContext.jsx', name: 'historyReducer' },
          { file: 'src/router/Routes.jsx', name: 'Routes' },
          { file: 'src/router/match.js', name: 'matchPath' },
          { file: 'src/router/ErrorBoundary.jsx', name: 'ErrorBoundary' },
        ],
      }),
    q('q7', 'multi_select', ['react-error-boundaries', 'react-reconciliation', 'react-keys-deep'],
      'Line 22 keys the error boundary by the route pattern. Which statements are true? (The statements about a changed key describe the file with line 22 reading `<ErrorBoundary key={location.pathname}>`.)',
      'src/router/Routes.jsx', 4, { correct: [0, 1, 3] },
      {
        checks: [
          { files: KEYED_BY_PATH, entry: 'src/main.jsx', actions: [...GO_99, link('/projects/1')], allowWarnings: true, text: `${NAV}Website redesignoverviewtasks3 open tasks.` },
          { files: KEYED_BY_PATH, entry: 'src/main.jsx', actions: [link('/projects/1'), TASKS_TAB, link('/projects/2')], text: `${NAV}Mobile appoverviewtasks2 open tasks.` },
          { entry: 'src/main.jsx', actions: [...GO_99, { click: '[role="alert"] button' }], allowWarnings: true, text: CRASH },
          { entry: 'src/main.jsx', actions: [link('/projects/1'), TASKS_TAB, link('/projects/2')], text: `${NAV}Mobile appoverviewtasksSet up push notificationsFix the login crash` },
        ],
      },
      {
        choices: [
          'Keyed by the path, a quick link from the failing project page to an existing project shows that project.',
          'Keyed by the path, a learner on the tasks tab of one project who follows a quick link to another project sees the other project on its overview tab.',
          'As written, pressing Try again on the failing project page makes the project appear.',
          'As written, a learner on the tasks tab of one project who follows a quick link to another project still sees the tasks tab.',
        ],
      }),
  ],
};
