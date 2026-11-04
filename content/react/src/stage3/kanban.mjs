import { freeText, q } from '../stagelib.mjs';

const mark = (file) => `console.log('@@trace ${file}'); `;
const lbl = (verb, title) => `[aria-label="${verb} ${title}"]`;
const click = (sel) => ({ click: sel });
const HEAD = 'Release boardFilter ';
const ARROWS = '←↑↓→×';
const card = (title) => `${title}${ARROWS}`;
const INITIAL =
  `${HEAD}To do 3${card('Draft release notes')}${card('Update screenshots')}${card('Triage new issues')}Add` +
  `Doing 3/3${card('Fix login redirect')}${card('Review pull requests')}${card('Upgrade the build')}Add` +
  `Done 1${card('Set up CI')}Clear DoneAdd7 cards: To do 3, Doing 3, Done 1`;

export default {
  id: 'react-s3-kanban',
  stage: 3,
  sizeTier: 'small',
  mount: { entry: 'src/main.jsx', text: INITIAL },
  briefing: {
    about:
      'A release board with three columns: To do, Doing and Done. Doing has a work-in-progress limit of three. Cards can be added to a column, moved to the neighbouring column or up and down inside their column, and deleted; Done can be cleared; a filter box hides cards whose titles do not match. A summary line counts the cards. The board is one normalised object (cards by id, columns listing their card ids) held by a reducer, and it is shared through two contexts, one for the state and one for dispatch.',
    files: [
      { path: 'src/main.jsx', role: 'Mounts the app.' },
      { path: 'src/App.jsx', role: 'The page: provider, title, filter, board and summary.' },
      { path: 'src/state/initialBoard.js', role: 'The starting board: three columns and seven cards.' },
      { path: 'src/state/actions.js', role: 'Action creators: the shape of every action in one place.' },
      { path: 'src/state/boardReducer.js', role: 'The reducer: every change to the board.' },
      { path: 'src/state/selectors.js', role: 'Pure reads of the state: limits, visible cards and totals.' },
      { path: 'src/state/BoardContext.jsx', role: 'The provider (useReducer) and the two hooks for state and dispatch.' },
      { path: 'src/components/Board.jsx', role: 'Renders one Column per entry of columnOrder.' },
      { path: 'src/components/Column.jsx', role: 'A column: heading with its count, cards, Clear button and add form.' },
      { path: 'src/components/Card.jsx', role: 'A card with its move and delete buttons.' },
      { path: 'src/components/AddCardForm.jsx', role: 'The form that adds a card to one column.' },
      { path: 'src/components/FilterBar.jsx', role: 'The filter text box.' },
      { path: 'src/components/Summary.jsx', role: 'The line with the total and the count per column.' },
    ],
    lessons: ['react-reducers', 'react-context', 'react-state-structure', 'react-lifting-state', 'react-lists', 'react-events'],
    lookFor: [
      'Draw the state: which object holds a card, which holds the order, and where the filter lives. Then list which values on screen are derived from it.',
      'Follow one button press from a `Card` to the screen, naming each file the data passes through and what each one does with it.',
      'Find where the column limit is read, and what each caller does with the answer.',
      'Check which components read state, which only dispatch, and what changes for each when a card moves.',
      'For each rule in the reducer, read which actions it applies to.',
    ],
  },
  summaryRubric: [
    { id: 'shape', point: 'Says the board is one normalised object held by a reducer: cards by id, columns with ordered card ids, plus the filter text.', weight: 2 },
    { id: 'flow', point: 'Says components dispatch action objects built in actions.js, and the reducer in BoardProvider returns the next state, shared through separate state and dispatch contexts.', weight: 2 },
    { id: 'rules', point: 'Mentions the work-in-progress limit on Doing, decided by canAccept in selectors.js, used by the reducer and by the add form.', weight: 2 },
    { id: 'derive', point: 'Mentions that visible cards, counts and totals are derived from the state during render rather than stored.', weight: 1 },
  ],
  questions: [
    q('q1', 'ordered_trace', ['react-reducers', 'react-context', 'react-events'],
      'The learner presses the move-right button on a card of the Doing column. List the files whose code first runs because of that press, in order: where the press is handled, where the action object is made, where the provider renders again and hands the action to the reducer, where the new state is computed, where the limit rule is read and where a column is drawn again.',
      'src/components/Card.jsx', 3,
      { steps: [{ file: 'src/components/Card.jsx' }, { file: 'src/state/actions.js' }, { file: 'src/state/BoardContext.jsx' }, { file: 'src/state/boardReducer.js' }, { file: 'src/state/selectors.js' }, { file: 'src/components/Column.jsx' }] },
      {
        trace: {
          entry: 'src/main.jsx',
          actions: [click(lbl('Move', 'Fix login redirect right'))],
          probes: [
            { file: 'src/components/Card.jsx', from: 'function move(toColumnId, toIndex) {', to: `function move(toColumnId, toIndex) {\n    ${mark('src/components/Card.jsx')}` },
            { file: 'src/state/actions.js', from: "export const moveCard = (cardId, toColumnId, toIndex) => ({ type: 'card/moved', cardId, toColumnId, toIndex });", to: `export const moveCard = (cardId, toColumnId, toIndex) => {\n  ${mark('src/state/actions.js')}return { type: 'card/moved', cardId, toColumnId, toIndex };\n};` },
            { file: 'src/state/BoardContext.jsx', from: 'const [state, dispatch] = useReducer(boardReducer, initial);', to: `${mark('src/state/BoardContext.jsx')}const [state, dispatch] = useReducer(boardReducer, initial);` },
            { file: 'src/state/boardReducer.js', from: 'export function boardReducer(state, action) {', to: `export function boardReducer(state, action) {\n  ${mark('src/state/boardReducer.js')}` },
            { file: 'src/state/selectors.js', from: 'export function canAccept(state, columnId) {', to: `export function canAccept(state, columnId) {\n  ${mark('src/state/selectors.js')}` },
            { file: 'src/components/Column.jsx', from: 'export default function Column({ columnId }) {', to: `export default function Column({ columnId }) {\n  ${mark('src/components/Column.jsx')}` },
          ],
        },
      }),
    q('q2', 'click_line', ['react-reducers', 'react-state-structure'],
      'In the Doing column, which is at its limit, the up button on the second card does nothing, although the card only changes places inside the column. Click the line that refuses the move.',
      'src/state/selectors.js', 4, { file: 'src/state/boardReducer.js', range: [24, 24] },
      {
        fix: { file: 'src/state/boardReducer.js', line: 24, text: '      if (card.columnId !== toColumnId && !canAccept(state, toColumnId)) return state;' },
        check: {
          entry: 'src/main.jsx',
          actions: [click(lbl('Move', 'Review pull requests up'))],
          text: `${HEAD}To do 3${card('Draft release notes')}${card('Update screenshots')}${card('Triage new issues')}AddDoing 3/3${card('Review pull requests')}${card('Fix login redirect')}${card('Upgrade the build')}AddDone 1${card('Set up CI')}Clear DoneAdd7 cards: To do 3, Doing 3, Done 1`,
        },
      }),
    q('q3', 'multi_select', ['react-state-structure', 'react-lists', 'react-context'],
      'The learner types "re" into the filter box. Which statements are true afterwards?',
      'src/components/Column.jsx', 3, { correct: [0, 1, 3] },
      {
        checks: [
          {
            entry: 'src/main.jsx',
            actions: [{ input: '[aria-label="Filter cards"]', value: 're' }],
            text: `${HEAD}To do 3${card('Draft release notes')}${card('Update screenshots')}AddDoing 3/3${card('Fix login redirect')}${card('Review pull requests')}AddDone 1Clear DoneAdd7 cards: To do 3, Doing 3, Done 1`,
          },
        ],
        reasoning: 'The filter is a field of the one board object (initialBoard.js:4) and the reducer sets it in the filter/changed case (boardReducer.js:58-59), next to the cards.',
      },
      {
        choices: [
          'Each column heading still counts every card in its column.',
          'The summary line still says 7 cards.',
          'The cards that do not match are removed from the board state until the filter is cleared.',
          'The filter text is kept in the same reducer state as the cards.',
          'The cards that do not match are still in the page, only hidden.',
        ],
      }),
    q('q4', 'mcq', ['react-reducers', 'react-events', 'react-state-structure'],
      'The learner adds a card called "Fix typo" in the To do column and then presses its move-right button twice. Where is the card afterwards, and what does the summary say?',
      'src/components/AddCardForm.jsx', 3, { correct: 1 },
      {
        checks: [
          {
            entry: 'src/main.jsx',
            actions: [
              { input: '[aria-label="New card in To do"]', value: 'Fix typo' },
              { submit: 'form' },
              click(lbl('Move', 'Fix typo right')),
              click(lbl('Move', 'Fix typo right')),
            ],
            text: `${HEAD}To do 4${card('Draft release notes')}${card('Update screenshots')}${card('Triage new issues')}${card('Fix typo')}AddDoing 3/3${card('Fix login redirect')}${card('Review pull requests')}${card('Upgrade the build')}AddDone 1${card('Set up CI')}Clear DoneAdd8 cards: To do 4, Doing 3, Done 1`,
          },
        ],
      },
      {
        choices: [
          'In Doing, as its fourth card: 8 cards, To do 3, Doing 4, Done 1.',
          'Still in To do, at the end: 8 cards, To do 4, Doing 3, Done 1.',
          'In Done: 8 cards, To do 3, Doing 3, Done 2.',
          'Nowhere, because the second press deletes it: 7 cards.',
        ],
      }),
    q('q5', 'short_answer', ['react-reducers', 'react-state-structure', 'react-events'],
      'The learner deletes the first card of Doing, moves "Triage new issues" to the right, and presses the Clear button of the Done column. How many cards does the summary line report?',
      'src/state/boardReducer.js', 3, { accept: ['5'], match: 'number' },
      {
        checks: [
          {
            entry: 'src/main.jsx',
            actions: [click(lbl('Delete', 'Fix login redirect')), click(lbl('Move', 'Triage new issues right')), click('[aria-label="Done"] > button')],
            text: `${HEAD}To do 2${card('Draft release notes')}${card('Update screenshots')}AddDoing 3/3${card('Review pull requests')}${card('Upgrade the build')}${card('Triage new issues')}AddDone 0Clear DoneAdd5 cards: To do 2, Doing 3, Done 0`,
          },
        ],
      }),
    freeText('q6', 'data-flow', ['react-reducers', 'react-context', 'react-state-structure', 'react-lifting-state'],
      'Trace what happens when the learner presses the move-right button on a card, from the click to the new screen. Include what happens when the target column is full, and say which parts of the page read the state and which only send actions.',
      'src/components/Card.jsx', 5,
      [
        { id: 'click', point: 'Explains that Card calls move, which dispatches the action object made by moveCard in actions.js, using the dispatch from the provider.', weight: 1 },
        { id: 'reduce', point: 'Explains that the reducer in BoardProvider computes the next state from the old state and the action, and returns the same state when canAccept refuses.', weight: 2 },
        { id: 'update', point: 'Explains that otherwise the reducer builds new objects: it updates the card\'s columnId and the cardIds of both columns, leaving the old state untouched.', weight: 2 },
        { id: 'read', point: 'Explains that Board, Column and Summary read the state with useBoardState and render again, so the card shows in its new column and the counts change, while Card and the forms only use dispatch.', weight: 2 },
        { id: 'full', point: 'Explains that a full column (Doing, limit 3) makes the move return the unchanged state, so nothing changes on screen, and notes this check also applies to moves inside that column.', weight: 2 },
      ],
      {
        click: 'src/components/Card.jsx:7-9 — move dispatches moveCard(...); src/state/actions.js:4 — builds the action.',
        reduce: 'src/state/BoardContext.jsx:10 — useReducer(boardReducer, initial); src/state/boardReducer.js:21-24 — card/moved asks canAccept and returns state if refused.',
        update: 'src/state/boardReducer.js:25-37 — a new cards map and new columns for the source and target.',
        read: 'src/components/Board.jsx:5, src/components/Column.jsx:8 and src/components/Summary.jsx:5 call useBoardState; src/components/Card.jsx:5 uses useBoardDispatch only.',
        full: 'src/state/selectors.js:4-7 — canAccept is false at the limit; src/state/boardReducer.js:24 applies it to any target column, including the current one.',
      },
      {
        graderContext: [
          { file: 'src/components/Card.jsx', name: 'Card' },
          { file: 'src/state/actions.js', name: 'moveCard' },
          { file: 'src/state/BoardContext.jsx', name: 'BoardProvider' },
          { file: 'src/state/boardReducer.js', name: 'boardReducer' },
          { file: 'src/state/selectors.js', name: 'canAccept' },
          { file: 'src/components/Column.jsx', name: 'Column' },
        ],
      }),
  ],
};
