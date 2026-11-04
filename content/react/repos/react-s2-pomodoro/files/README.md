# pomodoro

A small Pomodoro timer: focus sessions, short breaks, and a long break after every fourth session.

- `src/main.jsx` mounts the app.
- `src/Pomodoro.jsx` holds the timer state and the controls.
- `src/phases.js` has the phase table and the pure helpers.
- `src/SessionDots.jsx` shows how far through the round you are.
- `src/useInterval.js` is the interval hook.

Pass `lengths` (seconds per phase), `cyclesBeforeLong` and `tickMs` to `Pomodoro` to change the defaults.
