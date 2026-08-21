# Source and verification

Issue: [Svelte Sonner #194](https://github.com/wobsoriano/svelte-sonner/issues/194). Fix: [PR #202](https://github.com/wobsoriano/svelte-sonner/pull/202), merge commit `12d922aa035e54c8999dcd65a1cc9d39a09db62c`; snapshot parent `eddc0c1e6b03c22435cc6c949e41316b18dbca72`. Licence: MIT; upstream LICENSE preserved in the repository snapshot.

Snapshot: `svelte/repos/svelte-boss-sonner-194/files` at original paths. Upstream source was cloned from wobsoriano/svelte-sonner into TMPDIR (clone footprint 1.0M). The standalone mount harness may require stripping TypeScript-only type annotations and rewriting the package-internal `.svelte` state import to `.svelte.js`; only mechanical runner compatibility adaptations, recorded if used. No bug-path edits.

Downloads: Git clone `https://github.com/wobsoriano/svelte-sonner.git` under TMPDIR; Svelte/jsdom runtime dependencies are provided by the workspace runner and were not installed.

The full merged pull-request diff is stored unmodified in `upstream.diff`. `referenceDiff` includes only the fixing source hunk(s). The verification script demonstrates the issue on the captured snapshot, applies those fixing hunks, and checks the corrected result.

## Reproduction method (reviewer's note, 2026-10-13)

A mounted Toaster in jsdom does not reach the crash: right after `deleteToast()` calls `removeHeight`, each exiting
Toast's measurement effect writes its height entry again, so `heights` never ends up shorter than `toasts`. The verifier
therefore drives `toast-state.svelte.ts` with the calls the components make in the reported sequence: `addToast` plus a
`setHeight` from every mounted toast's measurement effect after each add; `removeHeight` for the two dismissed toasts
(still in `toasts` for `TIME_BEFORE_UNMOUNT`); a `setHeight` from the remaining toast after its update; then the
`heights.findIndex(...)` lookup that every mounted Toast's `heightIndex` derived performs. On the snapshot this leaves
`heights` as `[a, <hole>, a]` and the lookup throws the reported `TypeError: Cannot read properties of undefined
(reading 'toastId')`; with `referenceDiff` applied `heights` stays `[a]` and the lookup succeeds. The mounted stack
(add three, dismiss two, update) is still run against the patched code. The issue text was rewritten as the
user-visible crash.
