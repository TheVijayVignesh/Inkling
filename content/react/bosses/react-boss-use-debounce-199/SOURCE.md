# Source and verification

Report and fix: [use-debounce PR #199](https://github.com/xnimorz/use-debounce/pull/199) "Fix/cancel isPending UI update"
by elrion018, merged 2025-09-01 as merge commit `d2481ea9fa7f5b8bbacb2509e6e33f8ed1f1c85e`. There is no separate issue:
the PR description states the problem, a reproduction and the expected behaviour, so it is the report (as for the Svelte
and C bosses whose report is a PR; confirm this is acceptable, see the runbook). Snapshot parent: the merge commit's first
parent `f1c751196dd82904a11ea4fc93081ba956465136` (package version 10.0.5; the PR branch's own commits are not used).
Licence: MIT, Copyright (c) 2018 Nikita Mostovoy (`LICENSE`, kept). Dependencies at the parent: none (peer `react`).

## The report, in our words
With `useDebounce`, calling `cancel()` while a value is pending clears the timer, and `isPending()` then returns false,
but the component does not re-render, because only a ref changed. A "Searching…" label that depends on `isPending()`
therefore stays on screen after the user cancels. Expected: the label disappears immediately.

## Planned snapshot (`content/react/repos/react-boss-use-debounce-199/files/`, upstream paths, byte-for-byte)
`src/index.ts` (13 lines), `src/useDebounce.ts` (42), `src/useDebouncedCallback.ts` (324), `src/useThrottledCallback.ts`
(about 80), `LICENSE`, `README.md` (12 KB); plus Inkling's own `inkling-driver.jsx`. About 7 files, 900 lines, 30 KB.
Tests, `jest.config.js`, `logo.png`, lock file and tooling are left out.

## Driver (`files/inkling-driver.jsx`, untested)
A search box: `useDebounce(text, 8000)`, a Stop button calling `cancel()`, a results line and a line showing
`isPending() ? 'Searching…' : 'Idle'`. Actions: type `rust` into `#q`, click `#stop`. Expected from reading: after typing,
both runs show "Searching…" (the hook calls the debounced function during render, which starts the timer before the
component reads `isPending()`); after Stop, before still shows "Searching…", after shows "Idle". The results line stays
"(nothing yet)" in both. The driver imports `./src/useDebounce` directly, not `./src/index`, because `index.ts` re-exports
type-only names with a plain `export { … }`.

## Reference fix
`upstream.diff` is the whole PR (the source change plus a new test in `test/useDebounce.test.tsx`). `reference.diff` is the
`src/useDebouncedCallback.ts` part: `cancel()` remembers whether a timer was pending and then calls `forceUpdate({})`.

## Gold (from the diff at the parent commit, confirm against the snapshot)
- goldFiles `src/useDebouncedCallback.ts`; goldFunctions `useDebouncedCallback` (the changed code is the `func.cancel`
  arrow inside its `useMemo`; if the TSX indexer lists `cancel` or `func` as a symbol, add it). goldRanges: 288 to 300
  (`func.cancel`, covering the diff's lines 289 and 299) and 302 to 304 (`func.isPending`).
- goldTrace stops at `useDebouncedCallback`; if the indexer lists the inner arrows (`func`, `shouldInvoke`, `startTimer`),
  extend it with `func`, `shouldInvoke`, `startTimer` in that order.

## What could stop it reproducing in the sandbox
- Timing: the runner settles when no timer is due within 400 ms (at most 3 s), so an 8 s debounce timer neither fires nor
  holds the run open. If the run waits on it anyway, raise the delay; if `before` and `after` agree, check that the Stop
  click happened before the timer fired.
- `typeof window !== 'undefined'` must be true in the runner (jsdom globals), otherwise the debounced call is skipped
  (`debounceOnServer` is false). It is in the React runner.

## Verified 2026-11-10 (the sections above are the draft's reading; this is what the runs showed)
- Cloned at `f1c7511`; snapshot copied byte-for-byte: 7 files with the driver, 883 lines, 48 KB. No dependencies.
- `node content/tools/build-bosses.mjs react` (react 19.3.1 dev build on jsdom), stable over four builds:
  before `["StopResults for: (nothing yet)Idle", "StopResults for: (nothing yet)Searching…", "StopResults for: (nothing yet)Searching…"]`,
  after the same with `Idle` as the last text. The 8 s timer neither fires nor holds the run open. The draft's prediction held.
- Gold: goldTrace had 3 steps (the build needs 4 to 9). The indexer does not list the arrows inside the hook's
  `useMemo`, so `startTimer`, `shouldInvoke`, `timerExpired`, `func`, `cancel` and `isPending` are hand-listed in
  `content/react/src/bosses/react-boss-use-debounce-199.symbols.json`, and the trace continues `func`, `shouldInvoke`,
  `startTimer` (6 steps). goldRanges 288-300 and 302-304 confirmed against the snapshot.
