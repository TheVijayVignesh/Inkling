import { freeText, harness, q } from '../stagelib.mjs';

const mark = (file) => `console.log('@@trace ${file}'); `;
const FAST = harness('import App from "./src/App";', '<App debounceMs={20} />');
const type = (value) => ({ input: 'input', value });
const SORT = 'Sort by Catalogue orderNewest firstOldest firstTitle A–Z';
const NEXT = { click: 'nav button:nth-child(2)' };
const PREV = { click: 'nav button:nth-child(1)' };

// Scripts that drive the app with the Testing Library, so that two changes can overlap (an action always waits for the page to go quiet).
// The app's own timers (the 30 ms debounce, the fake API's 60 ms answer) run on a virtual clock that only the script advances, so
// the order of debounce, request, abort and answer is the same on every run, however busy the machine (real sleeps flipped under
// load: expert review 2026-11-10). React's scheduler keeps the real timers it found at import; `settle` gives it event-loop turns.
const SCRIPT_HEAD = `import { render, screen, fireEvent } from '@testing-library/react';
import App from './src/App';
let now = 0, seq = 0;
const timers = new Map();
globalThis.setTimeout = (fn, ms = 0) => (timers.set(++seq, { fn, at: now + Number(ms || 0) }), seq);
globalThis.clearTimeout = (id) => void timers.delete(id);
const settle = async () => { for (let i = 0; i < 50; i++) await new Promise((r) => setImmediate(r)); };
const due = (end) => [...timers].filter(([, t]) => t.at <= end).sort(([a, x], [b, y]) => x.at - y.at || a - b)[0];
const advance = async (ms) => {
  const end = now + ms;
  for (let next = due(end); next; next = due(end)) (timers.delete(next[0]), (now = next[1].at), next[1].fn(), await settle());
  now = end;
};
render(<App debounceMs={30} />);
await settle();
const box = screen.getByLabelText('Search books');
const change = async (value) => { fireEvent.change(box, { target: { value } }); await settle(); };
`;
const FAST_TYPING = { '__fast.jsx': `${SCRIPT_HEAD}for (const v of ['a', 'at', 'atw']) {\n  await change(v);\n  await advance(10);\n}\nawait advance(300);\nconsole.log(screen.getByRole('status').textContent);\n` };
// At 30 ms the debounce sends "at" (answer due at 90); "atw" is typed then, so its debounce fires at 60, while "at" is in flight.
const OVERLAP = { '__overlap.jsx': `${SCRIPT_HEAD}await change('at');\nawait advance(30);\nawait change('atw');\nawait advance(300);\nconsole.log(screen.getByRole('status').textContent);\n` };
const CLEAR = { '__clear.jsx': `${SCRIPT_HEAD}await change('atw');\nawait advance(300);\nfireEvent.click(screen.getByText('Clear'));\nawait settle();\nawait advance(300);\nconsole.log(screen.getByRole('status').textContent);\n` };

export default {
  id: 'react-s3-search',
  stage: 3,
  sizeTier: 'small',
  mount: { entry: 'src/main.jsx', text: `Book searchClear${SORT}Type to search the catalogue.` },
  briefing: {
    about:
      'A book search page over a small catalogue. The text box is debounced, so a search starts only when the typing pauses; the result list shows three books per page with the matching part of each title highlighted, and Previous and Next change the page. A row of recent searches repeats an earlier search. Each result has a Details button, and a select changes the sort order. A search hook sends the request, cancels it when a newer search replaces it, and reports idle, loading, ready or error. The API is a fake: it answers after a short delay, rejects with an abort error when cancelled, and prints every request it receives.',
    files: [
      { path: 'src/main.jsx', role: 'Mounts the app.' },
      { path: 'src/App.jsx', role: 'Owns the query and the page; connects the hooks to the components.' },
      { path: 'src/hooks/useDebouncedValue.js', role: 'Returns a value only after it has stopped changing for a delay.' },
      { path: 'src/hooks/useSearch.js', role: 'Runs a search in an effect and cancels it on cleanup; returns the status and the results.' },
      { path: 'src/api/searchApi.js', role: 'The fake API: matching, paging, delay, abort support and request logging.' },
      { path: 'src/api/catalog.js', role: 'The fourteen books.' },
      { path: 'src/lib/highlight.js', role: 'Splits a title around the first match of the query.' },
      { path: 'src/components/SearchBox.jsx', role: 'The search input and the Clear button.' },
      { path: 'src/components/StatusLine.jsx', role: 'One line that says idle, searching, failed, no match or which page.' },
      { path: 'src/components/ResultList.jsx', role: 'The list of results.' },
      { path: 'src/components/ResultItem.jsx', role: 'One result with the match highlighted.' },
      { path: 'src/components/Pagination.jsx', role: 'Previous and Next buttons.' },
      { path: 'src/hooks/useRecentSearches.js', role: 'Keeps the last four distinct searches, newest first.' },
      { path: 'src/components/RecentSearches.jsx', role: 'Buttons that repeat a recent search.' },
      { path: 'src/components/SortSelect.jsx', role: 'The sort order select.' },
      { path: 'src/components/BookDetail.jsx', role: 'The author and age shown when a result is expanded.' },
    ],
    lessons: ['react-effects', 'react-effect-cleanup', 'react-fetching', 'react-custom-hooks', 'react-state-structure', 'react-lifting-state'],
    lookFor: [
      'List the pieces of state in `App`, then say which of them each hook reads and what it does when one changes.',
      'Follow one keystroke: which value changes immediately, which one changes later, and which effect depends on each.',
      'In `useSearch`, find where an old search is stopped and what happens to its promise.',
      'Read the dependencies of each effect, and what each piece of state is reset by.',
    ],
  },
  summaryRubric: [
    { id: 'state', point: 'Says App owns the query and the page, and the hooks derive the debounced query and the search status from them.', weight: 2 },
    { id: 'debounce', point: 'Says the debounce hook delays the query with a timer that is reset by the effect cleanup, so only a pause in typing triggers a search.', weight: 2 },
    { id: 'fetch', point: 'Says useSearch sends the request in an effect keyed on the query and page and aborts the previous request in the cleanup.', weight: 2 },
    { id: 'render', point: 'Says the status line, the result list with highlighting and the pagination are rendered from the hook result.', weight: 1 },
  ],
  questions: [
    q('q1', 'ordered_trace', ['react-effects', 'react-custom-hooks', 'react-fetching'],
      'The learner types a word into the search box and waits for the results. List the files whose code first runs because of that typing, in order: where the change is handled, where the query state lives, where the delayed value is made, where the search is prepared, where the request is sent and where a result is drawn.',
      'src/components/SearchBox.jsx', 3,
      { steps: [{ file: 'src/components/SearchBox.jsx' }, { file: 'src/App.jsx' }, { file: 'src/hooks/useDebouncedValue.js' }, { file: 'src/hooks/useSearch.js' }, { file: 'src/api/searchApi.js' }, { file: 'src/components/ResultItem.jsx' }] },
      {
        trace: {
          entry: 'src/main.jsx',
          actions: [type('atw')],
          probes: [
            { file: 'src/components/SearchBox.jsx', from: 'onChange={(event) => onChange(event.target.value)}', to: `onChange={(event) => { ${mark('src/components/SearchBox.jsx')}onChange(event.target.value); }}` },
            { file: 'src/App.jsx', from: 'export default function App({ debounceMs = 250 }) {', to: `export default function App({ debounceMs = 250 }) {\n  ${mark('src/App.jsx')}` },
            { file: 'src/hooks/useDebouncedValue.js', from: 'export function useDebouncedValue(value, delay) {', to: `export function useDebouncedValue(value, delay) {\n  ${mark('src/hooks/useDebouncedValue.js')}` },
            { file: 'src/hooks/useSearch.js', from: 'export function useSearch(query, page, sort) {', to: `export function useSearch(query, page, sort) {\n  ${mark('src/hooks/useSearch.js')}` },
            { file: 'src/api/searchApi.js', from: "export function searchBooks(query, page, { signal, sort = 'catalog' } = {}) {", to: `export function searchBooks(query, page, { signal, sort = 'catalog' } = {}) {\n  ${mark('src/api/searchApi.js')}` },
            { file: 'src/components/ResultItem.jsx', from: 'export default function ResultItem({ book, query }) {', to: `export default function ResultItem({ book, query }) {\n  ${mark('src/components/ResultItem.jsx')}` },
          ],
        },
      }),
    q('q2', 'click_line', ['react-state-structure', 'react-lifting-state', 'react-events'],
      'The learner searches for "the", goes to page 2, and then types "binti", which matches a single book. The page says that no book matches, although one does. Click the line that is responsible.',
      'src/hooks/useSearch.js', 4, { file: 'src/App.jsx', range: [27, 27] },
      {
        fix: { file: 'src/App.jsx', line: 27, text: '      <SearchBox value={query} onChange={(value) => { setQuery(value); setPage(1); }} />' },
        check: {
          files: FAST,
          entry: '__check__.jsx',
          actions: [type('the'), NEXT, type('binti')],
          text: `Book searchClear${SORT}Recent:bintithePage 1 of 1 for "binti"Binti Nnedi Okorafor, 2015 Details`,
        },
      }),
    q('q3', 'multi_select', ['react-effect-cleanup', 'react-fetching', 'react-custom-hooks'],
      'The debounce delay is 30 milliseconds and the fake API answers after 60. Which statements about the page as written are true?',
      'src/hooks/useSearch.js', 4, { correct: [0, 1] },
      {
        checks: [
          { files: FAST_TYPING, entry: '__fast.jsx', output: 'GET /books?q=atw&page=1\nPage 1 of 1 for "atw"' },
          { files: OVERLAP, entry: '__overlap.jsx', output: 'GET /books?q=at&page=1\nabort at\nGET /books?q=atw&page=1\nPage 1 of 1 for "atw"' },
          { files: CLEAR, entry: '__clear.jsx', output: 'GET /books?q=atw&page=1\nType to search the catalogue.' },
        ],
      },
      {
        choices: [
          'Typing "a", "at" and "atw" with 10 milliseconds between the keys sends one request, for "atw".',
          'When the query changes while a request is still waiting, that request is aborted before the new one is sent.',
          'An aborted request puts the status line into its failed state.',
          'Pressing Clear sends a request for the empty query.',
        ],
      }),
    q('q4', 'mcq', ['react-lists', 'react-fetching', 'react-conditional'],
      'The learner types "butler" and waits. Which books are listed, and what does the status line say?',
      'src/components/StatusLine.jsx', 2, { correct: 3 },
      {
        checks: [
          {
            files: FAST,
            entry: '__check__.jsx',
            actions: [type('butler')],
            text: `Book searchClear${SORT}Recent:butlerPage 1 of 1 for "butler"Parable of the Sower Octavia E. Butler, 1993 DetailsKindred Octavia E. Butler, 1979 DetailsDawn Octavia E. Butler, 1987 Details`,
          },
        ],
      },
      {
        choices: [
          'None, because the search box only matches titles.',
          'Three books, and the line says "Page 1 of 3".',
          'Three books, and a Next button leads to a second page of results.',
          'Three books, and the line says "Page 1 of 1".',
        ],
      }),
    q('q5', 'short_answer', ['react-effect-deps', 'react-effects', 'react-fetching'],
      'The learner types "the", presses Next and then presses Previous. How many GET lines has the fake API printed in all?',
      'src/hooks/useSearch.js', 3, { accept: ['3'], match: 'number' },
      {
        checks: [
          { files: FAST, entry: '__check__.jsx', actions: [type('the'), NEXT, PREV], output: 'GET /books?q=the&page=1\nGET /books?q=the&page=2\nGET /books?q=the&page=1' },
        ],
      }),
    freeText('q6', 'data-flow', ['react-effects', 'react-effect-cleanup', 'react-fetching', 'react-custom-hooks'],
      'Trace what happens from a keystroke in the search box to the highlighted results on screen. Include what each hook does, what the effect cleanup does when typing continues, and which state is read where.',
      'src/App.jsx', 5,
      [
        { id: 'state', point: 'Explains that the keystroke calls onChange, which sets query in App, and the box shows the new text immediately.', weight: 1 },
        { id: 'debounce', point: 'Explains that useDebouncedValue starts a timer in an effect and its cleanup clears it on the next change, so debouncedQuery changes only after a pause in typing.', weight: 2 },
        { id: 'search', point: 'Explains that useSearch runs an effect keyed on the debounced query and the page: it sets the loading status, calls searchBooks with an AbortSignal and stores the result.', weight: 2 },
        { id: 'abort', point: 'Explains that the effect cleanup aborts a request still in flight, the API rejects with an AbortError, and the hook ignores that error so only the newest request updates the state.', weight: 2 },
        { id: 'render', point: 'Explains that App passes the status, items and pages to StatusLine, ResultList (with ResultItem calling highlight) and Pagination to draw the result.', weight: 1 },
      ],
      {
        state: 'src/components/SearchBox.jsx:7 and src/App.jsx:11,27 — onChange(event.target.value) reaches setQuery.',
        debounce: 'src/hooks/useDebouncedValue.js:7-10 — the effect starts the timer and the cleanup clears it.',
        search: 'src/hooks/useSearch.js:10-21,27 — the effect depends on [query, page], sets loading and calls searchBooks with controller.signal.',
        abort: 'src/hooks/useSearch.js:26 and 22-24; src/api/searchApi.js:19-23 — abort rejects with AbortError, which the hook skips.',
        render: 'src/App.jsx:30-32 — StatusLine, ResultList and Pagination get the hook result; src/components/ResultItem.jsx:11 uses highlight.',
      },
      {
        graderContext: [
          { file: 'src/App.jsx', name: 'App' },
          { file: 'src/hooks/useDebouncedValue.js', name: 'useDebouncedValue' },
          { file: 'src/hooks/useSearch.js', name: 'useSearch' },
          { file: 'src/api/searchApi.js', name: 'searchBooks' },
          { file: 'src/components/ResultItem.jsx', name: 'ResultItem' },
        ],
      }),
  ],
};
