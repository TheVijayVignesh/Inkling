# ui

A slice of a small UI kit: a button, a toggle, tabs and a dialog, with a demo page and tests.

- `src/components/` has the components and `src/hooks/useControllable.js` the hook two of them share.
- `src/Gallery.jsx` is the demo page; `src/main.jsx` mounts it.
- `tests/` has a tiny test harness (`describe`, `it`, `expect`) built on the Testing Library, the test files and `run.jsx`, which runs them all and prints one line per test.
