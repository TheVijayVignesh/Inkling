# Source and verification

Issue: [Marked #2217](https://github.com/markedjs/marked/issues/2217). Fix: [PR #2471](https://github.com/markedjs/marked/pull/2471), merge commit `81daa2ae47924f7da04289f7c43cbb2a1f58cfa7`; snapshot parent `107f42fdf8b1dabd20710be8c9044b102386a583`. Licence: MIT; upstream LICENSE preserved in the repository snapshot.

Snapshot: `js/repos/js-boss-marked/files` at original paths. Upstream source was cloned from markedjs/marked into TMPDIR (clone footprint 11M). Dropped the two regression fixtures added by the fixing PR and kept the upstream JavaScript source unchanged.

Downloads: Git clone `https://github.com/markedjs/marked.git` under TMPDIR; no npm runtime dependencies.

The full merged pull-request diff is stored unmodified in `upstream.diff`. `referenceDiff` includes only the fixing source hunk(s). The verification script demonstrates the issue on the captured snapshot, applies those fixing hunks, and checks the corrected result.

Snapshot edit (WP-BRIDGE): `package.json` `main`, `module`, `exports` and `files` now point at `src/marked.js` and `src/`; the upstream `browser`, `bin` and `man` entries were removed. Upstream pointed at the built `lib/` files, `bin/` and `man/`, none of which are in the snapshot. No source file was changed.
