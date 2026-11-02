import { freeText, harness, q } from '../stagelib.mjs';

const IMPORT = 'import Pomodoro from "./src/Pomodoro";';
const FAST = (props) => harness(IMPORT, `<Pomodoro tickMs={5} ${props} />`);
const SHORT = FAST('lengths={{ focus: 3, break: 2, longBreak: 2 }}');
const ROUND = FAST('cyclesBeforeLong={2} lengths={{ focus: 1, break: 1, longBreak: 1 }}');
const TAIL = 'Working on StartSkipReset';

export default {
  id: 'react-s2-pomodoro',
  stage: 2,
  sizeTier: 'file',
  mount: { entry: 'src/main.jsx', text: `PomodoroFocus25:00Work on one thing.${TAIL}0 / 4Focused today: 0:00No sessions finished yet.` },
  briefing: {
    about:
      'A Pomodoro timer. A session of focus is followed by a short break; after every fourth session comes a long break. The page shows the phase, the clock, a text box for what you are working on, Start/Pause, Skip and Reset buttons, dots for the round, the total focused time and a log of finished sessions. Phase lengths, the number of sessions per round and the tick length are props, so the app can be run at a fast speed.',
    files: [
      { path: 'src/main.jsx', role: 'Mounts the app in StrictMode.' },
      { path: 'src/Pomodoro.jsx', role: 'The timer: all state, the tick callback and the controls.' },
      { path: 'src/useInterval.js', role: 'A custom hook that runs a callback on an interval.' },
      { path: 'src/phases.js', role: 'The phase table, the next-phase rule and the clock formatter.' },
      { path: 'src/SessionDots.jsx', role: 'Dots for the sessions done in the current round.' },
      { path: 'src/SessionLog.jsx', role: 'The list of finished focus sessions.' },
    ],
    lessons: ['react-state-snapshot', 'react-effects', 'react-effect-cleanup', 'react-stale-closures', 'react-custom-hooks'],
    lookFor: [
      'Which pieces of state `Pomodoro` keeps, and which of them the tick callback reads.',
      'When the effect inside `useInterval` runs, what its dependency array says, and which render each tick calls the callback from.',
      'Follow Skip, Pause and a finished phase through `enterPhase`. Note what each leaves in `running`.',
      'Work out what `nextPhase` and `SessionDots` do when zero sessions are done.',
    ],
  },
  questions: [
    q('q1', 'mcq', ['react-state-intro', 'react-events'], 'The app opens with its default props and the learner presses Skip once. What do the phase label and the clock show?', 'src/Pomodoro.jsx', 2, { correct: 2 },
      {
        checks: [
          {
            entry: 'src/main.jsx',
            actions: [{ click: 'button ~ button' }],
            texts: [
              `PomodoroFocus25:00Work on one thing.${TAIL}0 / 4Focused today: 0:00No sessions finished yet.`,
              `PomodoroShort break5:00Stand up and look away from the screen.${TAIL}0 / 4Focused today: 0:00No sessions finished yet.`,
            ],
          },
        ],
      },
      { choices: ['Focus and 24:59', 'Long break and 15:00', 'Short break and 5:00', 'Focus and 25:00'] }),
    q('q2', 'short_answer', ['react-stale-closures', 'react-effects', 'react-state-snapshot'],
      'The learner presses Start and lets the clock run for several ticks, presses Pause, presses Start and lets it run again, presses Pause, then presses Start and lets it run a third time. What does the clock show? Give it as m:ss.',
      'src/useInterval.js', 4, { accept: ['24:57'], match: 'text' },
      {
        checks: [
          {
            files: FAST(''),
            entry: '__check__.jsx',
            actions: [{ click: 'button' }, { click: 'button' }, { click: 'button' }, { click: 'button' }, { click: 'button' }],
            text: `PomodoroFocus24:57Work on one thing.${TAIL.replace('StartSkip', 'PauseSkip')}0 / 4Focused today: 0:03No sessions finished yet.`,
          },
        ],
      },
      { hints: ['Each press of Start begins a new interval. Ask which render its callback comes from.'] }),
    q('q3', 'click_line', ['react-effects', 'react-stale-closures', 'react-custom-hooks'],
      'The clock starts, drops by one second, and then stays there while the Pause button stays on screen. Click the line that makes the tick keep calling an outdated callback.',
      'src/Pomodoro.jsx', 3, { file: 'src/useInterval.js', range: [10, 12] },
      {
        fix: { file: 'src/useInterval.js', line: 12, text: '  }, [callback, delay]);' },
        check: {
          files: SHORT,
          entry: '__check__.jsx',
          actions: [{ click: 'button' }, { wait: 100 }],
          text: `PomodoroShort break0:02Stand up and look away from the screen.${TAIL}1 / 4Focused today: 0:03#1 Untitled`,
        },
      }),
    q('q4', 'multi_select', ['react-state-snapshot', 'react-lists', 'react-events'],
      'The app runs with two focus sessions per round and one-second phases. The learner starts a phase, waits for it to end, and does this three times (focus, break, focus). Which statements are true afterwards?',
      'src/Pomodoro.jsx', 4, { correct: [0, 1, 2] },
      {
        checks: [
          {
            files: ROUND,
            entry: '__check__.jsx',
            actions: [{ click: 'button' }, { wait: 60 }, { click: 'button' }, { wait: 60 }, { click: 'button' }, { wait: 60 }],
            texts: [
              `PomodoroFocus0:01Work on one thing.${TAIL}0 / 2Focused today: 0:00No sessions finished yet.`,
              `PomodoroShort break0:01Stand up and look away from the screen.${TAIL}1 / 2Focused today: 0:01#1 Untitled`,
              `PomodoroShort break0:01Stand up and look away from the screen.${TAIL}1 / 2Focused today: 0:01#1 Untitled`,
              `PomodoroFocus0:01Work on one thing.${TAIL}1 / 2Focused today: 0:01#1 Untitled`,
              `PomodoroFocus0:01Work on one thing.${TAIL}1 / 2Focused today: 0:01#1 Untitled`,
              `PomodoroLong break0:01Step away for a proper rest.${TAIL}2 / 2Focused today: 0:02#1 Untitled#2 Untitled`,
              `PomodoroLong break0:01Step away for a proper rest.${TAIL}2 / 2Focused today: 0:02#1 Untitled#2 Untitled`,
            ],
          },
        ],
      },
      {
        choices: [
          'The phase label reads Long break.',
          'The dots show 2 / 2, not 0 / 2.',
          'Focused today reads 0:02 and the log has two entries.',
          'The first button reads Pause because the long break has started on its own.',
          'The short break added a second to Focused today.',
        ],
      }),
    freeText('q5', 'explain-file', ['react-stale-closures', 'react-effects', 'react-custom-hooks'],
      'Explain how one second passes in this app, from the learner pressing Start to the new clock on screen. Say which render the callback passed to useInterval comes from and what that means for the second tick and every tick after it.',
      'src/Pomodoro.jsx', 5,
      [
        { id: 'start', point: 'Explains that Start sets running, so the delay changes from null to tickMs and the hook sets up one interval.', weight: 1 },
        { id: 'deps', point: 'Explains that the effect depends only on delay, so later renders with new callbacks do not replace the interval.', weight: 3 },
        { id: 'stale', point: 'Explains that the interval keeps calling the callback from the render in which Start was pressed, which reads that render\'s secondsLeft and focusedSeconds.', weight: 3 },
        { id: 'effect', point: 'Explains the visible result: the clock drops once and then keeps being set to the same value, and Focused today stays one ahead of its starting value.', weight: 2 },
        { id: 'restart', point: 'Explains that pausing or ending a phase sets the delay to null, which cleans the interval up, and that the next Start picks up a fresh callback.', weight: 1 },
      ],
      {
        start: 'src/Pomodoro.jsx:55,66 — running ? tickMs : null is the delay; the Start button flips running.',
        deps: 'src/useInterval.js:7-12 — the effect lists only [delay].',
        stale: 'src/Pomodoro.jsx:46-56 — the inline callback reads secondsLeft and focusedSeconds; src/useInterval.js:10 — setInterval(callback, delay) captures the callback of the render that ran the effect.',
        effect: 'src/Pomodoro.jsx:48,52 — setFocusedSeconds(focusedSeconds + 1) and setSecondsLeft(secondsLeft - 1) always use the captured values.',
        restart: 'src/useInterval.js:8,11 — a null delay returns early and the cleanup clears the interval; src/Pomodoro.jsx:23 — enterPhase stops the timer.',
      }),
  ],
};
