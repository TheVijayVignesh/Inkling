import { useEffect, useState } from 'react';
import SessionDots from './SessionDots';
import SessionLog from './SessionLog';
import { useInterval } from './useInterval';
import { DEFAULT_LENGTHS, PHASES, formatClock, nextPhase } from './phases';

export default function Pomodoro({ lengths = DEFAULT_LENGTHS, cyclesBeforeLong = 4, tickMs = 1000 }) {
  const [phase, setPhase] = useState('focus');
  const [secondsLeft, setSecondsLeft] = useState(lengths.focus);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [focusedSeconds, setFocusedSeconds] = useState(0);
  const [task, setTask] = useState('');
  const [log, setLog] = useState([]);

  useEffect(() => {
    document.title = `${formatClock(secondsLeft)} ${PHASES[phase].label}`;
  }, [secondsLeft, phase]);

  function enterPhase(next) {
    setPhase(next);
    setSecondsLeft(lengths[next]);
    setRunning(false);
  }

  function finishPhase() {
    const done = phase === 'focus' ? completed + 1 : completed;
    setCompleted(done);
    if (phase === 'focus') setLog([...log, { id: done, task: task.trim() || 'Untitled' }]);
    enterPhase(nextPhase(phase, done, cyclesBeforeLong));
  }

  function skip() {
    enterPhase(nextPhase(phase, completed, cyclesBeforeLong));
  }

  function reset() {
    setPhase('focus');
    setSecondsLeft(lengths.focus);
    setRunning(false);
    setCompleted(0);
    setFocusedSeconds(0);
    setLog([]);
  }

  useInterval(
    () => {
      if (phase === 'focus') setFocusedSeconds(focusedSeconds + 1);
      if (secondsLeft <= 1) {
        finishPhase();
      } else {
        setSecondsLeft(secondsLeft - 1);
      }
    },
    running ? tickMs : null,
  );

  return (
    <main className="pomodoro">
      <h1>Pomodoro</h1>
      <p className="phase">{PHASES[phase].label}</p>
      <p className="clock" role="timer">
        {formatClock(secondsLeft)}
      </p>
      <p className="hint">{PHASES[phase].hint}</p>
      <label>
        Working on{' '}
        <input value={task} onChange={(e) => setTask(e.target.value)} placeholder="Write the report" />
      </label>
      <div className="controls">
        <button onClick={() => setRunning(!running)}>{running ? 'Pause' : 'Start'}</button>
        <button onClick={skip}>Skip</button>
        <button onClick={reset}>Reset</button>
      </div>
      <SessionDots completed={completed} cycles={cyclesBeforeLong} />
      <p className="stats">Focused today: {formatClock(focusedSeconds)}</p>
      <SessionLog entries={log} />
    </main>
  );
}
