# Source and verification

Issue: [pg-boss #672](https://github.com/timgit/pg-boss/issues/672). Fix: [PR #677](https://github.com/timgit/pg-boss/pull/677), merge commit `ca114afd95fcaef15980a4b53cfa6fe591c5f2ca`; snapshot parent `515c8c75007ccaf8abaa6fa6062389c4becab456`. Licence: MIT; the upstream license is preserved.

The snapshot has 15 original-path files totaling 137,196 bytes. The verifier transpiles the captured `src/plans.ts`, applies its real schema and queue-creation SQL, and executes its generated `failJobsById` retry plan against a job with a 10-second base delay. The original plan produces an 11–12 second first retry; the exact multiplication hunk produces a jittered 10–20 second retry.

The shared upstream checkout came from `https://github.com/timgit/pg-boss.git` in TMPDIR (10,480 KiB). PostgreSQL 16 and TypeScript are provided by the existing workspace runtime; no npm runtime package was downloaded.

The full merged pull-request diff is stored unmodified in `upstream.diff`. `referenceDiff` contains only the retry-delay expression fix.
