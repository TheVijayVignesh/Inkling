# Source and verification

Issue: [Svelte Sonner #178](https://github.com/wobsoriano/svelte-sonner/issues/178). Fix: [PR #199](https://github.com/wobsoriano/svelte-sonner/pull/199), merge commit `ebc35cfea85c90385e2b9dc17810ce00e7c99f06`; snapshot parent `385a4256f12792def081ef4972b8f26ce7745368`. Licence: MIT; upstream LICENSE preserved in the repository snapshot.

Snapshot: `svelte/repos/svelte-boss-sonner-178/files` at original paths. Upstream source was cloned from wobsoriano/svelte-sonner into TMPDIR (clone footprint 1.0M). The standalone mount harness may require stripping TypeScript-only type annotations and rewriting the package-internal `.svelte` state import to `.svelte.js`; only mechanical runner compatibility adaptations, recorded if used. No bug-path edits.

Downloads: Git clone `https://github.com/wobsoriano/svelte-sonner.git` under TMPDIR; Svelte/jsdom runtime dependencies are provided by the workspace runner and were not installed.

The full merged pull-request diff is stored unmodified in `upstream.diff`. `referenceDiff` includes only the fixing source hunk(s). The verification script demonstrates the issue on the captured snapshot, applies those fixing hunks, and checks the corrected result.
