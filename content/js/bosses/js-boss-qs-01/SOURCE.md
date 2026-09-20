# Source and verification

Issue: [qs #327](https://github.com/ljharb/qs/issues/327). Fix: [PR #335](https://github.com/ljharb/qs/pull/335), merge commit `f884e2d6274c51ad8455e1339a0ad9b12bd63e06`; snapshot parent `698b683d7382721c1c32c1cdcb97ca0b16917cf9`. Licence: BSD-3-Clause; upstream LICENSE preserved in the repository snapshot.

Snapshot: `js/repos/js-boss-qs/files` at original paths. Upstream source was cloned from ljharb/qs into TMPDIR (clone footprint 24M). Removed the test file containing this issue and the new regression test introduced in the fixing PR. The library code is byte-for-byte from the parent commit.

Downloads: Git clone `https://github.com/ljharb/qs.git` under TMPDIR; no npm runtime dependencies.

The full merged pull-request diff is stored unmodified in `upstream.diff`. `referenceDiff` includes only the fixing source hunk(s). The verification script demonstrates the issue on the captured snapshot, applies those fixing hunks, and checks the corrected result.

`referenceDiff` differs from `upstream.diff` in one way (WP-BRIDGE): it inlines `Array.isArray(val)` and omits the upstream `var isArray = Array.isArray;` line near the top of `lib/parse.js`. That alias line is a pure insertion, so the build's gold-range rule would have forced line 5 (`var has = ...`, not buggy) to count as a full-credit pin. The behaviour is identical.
