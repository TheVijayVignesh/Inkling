import { freeText, q } from '../stagelib.mjs';

const OPEN = '[role=group] button:nth-child(2)';
const edit = (title) => ({ click: `[aria-label="Edit ${title}"]` });
const del = (title) => ({ click: `[aria-label="Delete ${title}"]` });
const NEW = '[aria-label="New item"]';

export default {
  id: 'react-s2-checklist',
  stage: 2,
  sizeTier: 'file',
  mount: { entry: 'src/main.jsx', text: 'Release checklist1 of 4 done (25%)AddallopendoneClear doneUpdate the changelog↑↓EditDeleteRun the test suite↑↓EditDeleteTag the release↑↓EditDeletePublish the notes↑↓EditDelete' },
  briefing: {
    about:
      'A release checklist. The list starts with four items. You can add an item, tick it, rename it in place, move it up or down, delete it, filter the list to open or done items and clear everything that is done. A progress line counts the done items. The list lives in `Checklist`; each row is a `ChecklistItem` that also keeps a small piece of state of its own, the edit mode and the text being typed.',
    files: [
      { path: 'src/main.jsx', role: 'Mounts the app in StrictMode.' },
      { path: 'src/Checklist.jsx', role: 'Owns the items, the filter and the new-item text; renders the rows.' },
      { path: 'src/ChecklistItem.jsx', role: 'One row: the checkbox and buttons, and an edit mode with its own draft.' },
      { path: 'src/ProgressBar.jsx', role: 'The progress bar and the "x of y done" line.' },
      { path: 'src/checklist.js', role: 'Starting items and the pure functions that return new lists.' },
    ],
    lessons: ['react-lists', 'react-state-objects', 'react-state-structure', 'react-lifting-state', 'react-reconciliation', 'react-keys-deep'],
    lookFor: [
      'Split the state by owner: what `Checklist` keeps, and what each `ChecklistItem` keeps for itself.',
      'Read the helpers in `checklist.js`. Do any of them change a list in place, or does each return a new one?',
      'In `Checklist`, find what identifies one rendered row to React, and compare it with what identifies one item in the data.',
      'Try to change the list (delete, move, filter) while one row is in edit mode, and work out where that row\'s local state ends up.',
    ],
  },
  questions: [
    q('q1', 'mcq', ['react-lists', 'react-state-objects', 'react-state-structure'],
      'The learner chooses the Open filter and then ticks the first item that is shown. Which rows are listed, and what does the progress line say?',
      'src/Checklist.jsx', 2, { correct: 1 },
      {
        checks: [
          {
            entry: 'src/main.jsx',
            actions: [{ click: OPEN }, { check: 'input[type=checkbox]', checked: true }],
            texts: [
              'Release checklist1 of 4 done (25%)AddallopendoneClear doneUpdate the changelog↑↓EditDeleteRun the test suite↑↓EditDeleteTag the release↑↓EditDeletePublish the notes↑↓EditDelete',
              'Release checklist1 of 4 done (25%)AddallopendoneClear doneRun the test suite↑↓EditDeleteTag the release↑↓EditDeletePublish the notes↑↓EditDelete',
              'Release checklist2 of 4 done (50%)AddallopendoneClear doneTag the release↑↓EditDeletePublish the notes↑↓EditDelete',
            ],
          },
        ],
      },
      {
        choices: [
          'Three rows, and the line reads 1 of 4 done (25%).',
          'Two rows, Tag the release and Publish the notes, and the line reads 2 of 4 done (50%).',
          'Two rows, Tag the release and Publish the notes, and the line reads 2 of 3 done (67%).',
          'Four rows with the ticked one crossed out, and the line reads 2 of 4 done (50%).',
        ],
      }),
    q('q2', 'multi_select', ['react-state-objects', 'react-controlled-inputs', 'react-events'],
      'The learner types "  tag THE release " into the new-item box and presses Add, then adds a blank title, then adds "  Announce  ". Which statements are true afterwards?',
      'src/checklist.js', 3, { correct: [0, 1, 3] },
      {
        checks: [
          {
            entry: 'src/main.jsx',
            actions: [
              { input: NEW, value: '  tag THE release ' },
              { submit: 'form' },
              { input: NEW, value: '   ' },
              { submit: 'form' },
              { input: NEW, value: '  Announce  ' },
              { submit: 'form' },
            ],
            texts: [
              'Release checklist1 of 4 done (25%)AddallopendoneClear doneUpdate the changelog↑↓EditDeleteRun the test suite↑↓EditDeleteTag the release↑↓EditDeletePublish the notes↑↓EditDelete',
              'Release checklist1 of 4 done (25%)AddallopendoneClear doneUpdate the changelog↑↓EditDeleteRun the test suite↑↓EditDeleteTag the release↑↓EditDeletePublish the notes↑↓EditDelete',
              'Release checklist1 of 4 done (25%)AddallopendoneClear doneUpdate the changelog↑↓EditDeleteRun the test suite↑↓EditDeleteTag the release↑↓EditDeletePublish the notes↑↓EditDelete',
              'Release checklist1 of 4 done (25%)AddallopendoneClear doneUpdate the changelog↑↓EditDeleteRun the test suite↑↓EditDeleteTag the release↑↓EditDeletePublish the notes↑↓EditDelete',
              'Release checklist1 of 4 done (25%)AddallopendoneClear doneUpdate the changelog↑↓EditDeleteRun the test suite↑↓EditDeleteTag the release↑↓EditDeletePublish the notes↑↓EditDelete',
              'Release checklist1 of 4 done (25%)AddallopendoneClear doneUpdate the changelog↑↓EditDeleteRun the test suite↑↓EditDeleteTag the release↑↓EditDeletePublish the notes↑↓EditDelete',
              'Release checklist1 of 5 done (20%)AddallopendoneClear doneUpdate the changelog↑↓EditDeleteRun the test suite↑↓EditDeleteTag the release↑↓EditDeletePublish the notes↑↓EditDeleteAnnounce↑↓EditDelete',
            ],
          },
        ],
      },
      {
        choices: [
          'The first title is not added, because its trimmed, lower-cased text matches an existing item.',
          'The blank title is not added.',
          'The list ends with six items.',
          'Announce is added without its surrounding spaces, as an open item, and the line reads 1 of 5 done (20%).',
        ],
      }),
    q('q3', 'click_line', ['react-keys-deep', 'react-reconciliation', 'react-lists'],
      'The learner opens the editor on the second item and then deletes the first one. The editor now sits on the third item, and saving would rename that one. Click the line in the list component that makes React treat the rows this way.',
      'src/ChecklistItem.jsx', 3, { file: 'src/Checklist.jsx', range: [63, 63] },
      {
        fix: { file: 'src/Checklist.jsx', line: 63, text: '            key={item.id}' },
        check: {
          entry: 'src/main.jsx',
          actions: [edit('Run the test suite'), del('Update the changelog')],
          text: 'Release checklist0 of 3 done (0%)AddallopendoneClear done18/60SaveCancelTag the release↑↓EditDeletePublish the notes↑↓EditDelete',
        },
      }),
    q('q4', 'short_answer', ['react-keys-deep', 'react-reconciliation', 'react-state-snapshot'],
      'The learner opens the editor on the second item, "Run the test suite", and then presses its neighbour\'s move-up button, the one on the third item. As the code is written, which of the four titles is no longer shown as plain text, because its row is now the one in edit mode?',
      'src/ChecklistItem.jsx', 4, { accept: ['Tag the release'], match: 'text' },
      {
        checks: [
          {
            entry: 'src/main.jsx',
            actions: [edit('Run the test suite'), { click: '[aria-label="Move Tag the release up"]' }],
            text: 'Release checklist1 of 4 done (25%)AddallopendoneClear doneUpdate the changelog↑↓EditDelete18/60SaveCancelRun the test suite↑↓EditDeletePublish the notes↑↓EditDelete',
          },
        ],
      },
      { hints: ['Rows are matched to their local state by what the key says, not by what they show.'] }),
    freeText('q5', 'explain-file', ['react-lifting-state', 'react-keys-deep', 'react-reconciliation'],
      'Explain which state lives in Checklist and which lives in each ChecklistItem, and what decides which row keeps which local state when an item is deleted or moved. Describe what a user would see while a row is being edited.',
      'src/Checklist.jsx', 5,
      [
        { id: 'owners', point: 'Names the split: Checklist keeps items, filter and the new-item text; each ChecklistItem keeps whether it is being edited and its draft.', weight: 2 },
        { id: 'pure', point: 'Notes that the list changes go through handlers that set a new list built by the pure helpers, with the ids passed up as arguments.', weight: 1 },
        { id: 'identity', point: 'Explains that the key is the index within the shown list, so React ties a row\'s local state to a position rather than to an item.', weight: 3 },
        { id: 'effect', point: 'Explains the symptom: after a delete or a move above the edited row, the edit mode and draft stay at the same position and show on a different item.', weight: 2 },
        { id: 'fix', point: 'Says that keying by item.id makes the state follow the item, and why the id is a better identity than the index.', weight: 2 },
      ],
      {
        owners: 'src/Checklist.jsx:19-21 — items, filter, newTitle; src/ChecklistItem.jsx:6-7 — editing and draft.',
        pure: 'src/Checklist.jsx:68-71 and src/checklist.js:23-47 — each handler calls a helper that returns a new array.',
        identity: 'src/Checklist.jsx:61-63 — shown.map((item, index) with key={index}.',
        effect: 'src/ChecklistItem.jsx:10-13,26-40 — editing and draft are per component instance; the instance at a position is reused for whichever item now sits there.',
        fix: 'src/Checklist.jsx:63 — key={item.id}; ids are assigned once in src/checklist.js:18-28 and never reused.',
      }),
  ],
};
