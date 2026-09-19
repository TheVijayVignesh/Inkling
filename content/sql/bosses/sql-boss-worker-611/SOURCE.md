# Source and verification

Issue: [Graphile Worker #611](https://github.com/graphile/worker/issues/611). Fix: [PR #612](https://github.com/graphile/worker/pull/612), merge commit `7de3c85e004c5c6aafc0908c56c4db139e013758`; snapshot parent `89ae18dc0d2688bafb9d505daadd0a5a0c783a40`. Licence: MIT; the upstream license is preserved.

The focused snapshot has 16 original-path files totaling 208,357 bytes (`src/main.ts`, 49,478 bytes, was restored from the same parent commit on 2026-10-21 so the trace can start at its `failJobs` callers, `_runTaskList` > `gracefulShutdown`/`forcefulShutdown`; it is byte-for-byte upstream, untrimmed). Fifteen files come from the original-path selection; `src/generated/sql.ts` is also copied byte-for-byte from the same first-parent commit so verification can execute the package’s own generated migration set. The verifier applies every migration in order to a temporary PostgreSQL schema, inserts a locked job with id `3000000000`, and executes the SQL extracted from the captured `failJobs` source. The original 32-bit array cast errors; applying the one-line upstream fix releases the lock.

The upstream Git checkout came from `https://github.com/graphile/worker.git` in TMPDIR (13,212 KiB). PostgreSQL 16 is provided by the existing SQL runner; no npm runtime package was downloaded.

The full merged pull-request diff is stored unmodified in `upstream.diff`. `referenceDiff` contains only the source cast fix. The verifier reproduces the same database case before and after applying that patch.

Second download (2026-10-21, user-approved): `git clone --no-checkout https://github.com/graphile/worker`, then `src/main.ts` at `89ae18d` only; nothing from the clone was run or installed, and the clone was deleted afterwards.
