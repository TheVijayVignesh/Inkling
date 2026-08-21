# Source and verification

Issue: [Graphile Worker #611](https://github.com/graphile/worker/issues/611). Fix: [PR #612](https://github.com/graphile/worker/pull/612), merge commit `7de3c85e004c5c6aafc0908c56c4db139e013758`; snapshot parent `89ae18dc0d2688bafb9d505daadd0a5a0c783a40`. Licence: MIT; the upstream license is preserved.

The focused snapshot has 15 original-path files totaling 158,879 bytes. Fourteen files come from the original-path selection; `src/generated/sql.ts` is also copied byte-for-byte from the same first-parent commit so verification can execute the package’s own generated migration set. The verifier applies every migration in order to a temporary PostgreSQL schema, inserts a locked job with id `3000000000`, and executes the SQL extracted from the captured `failJobs` source. The original 32-bit array cast errors; applying the one-line upstream fix releases the lock.

The upstream Git checkout came from `https://github.com/graphile/worker.git` in TMPDIR (13,212 KiB). PostgreSQL 16 is provided by the existing SQL runner; no npm runtime package was downloaded.

The full merged pull-request diff is stored unmodified in `upstream.diff`. `referenceDiff` contains only the source cast fix. The verifier reproduces the same database case before and after applying that patch.
