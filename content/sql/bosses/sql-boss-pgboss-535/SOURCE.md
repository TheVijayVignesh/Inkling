# Source and verification

Issue: [pg-boss #535](https://github.com/timgit/pg-boss/issues/535). Fix: [PR #640](https://github.com/timgit/pg-boss/pull/640), merge commit `be2e067abd8ac346eb14cee914dd2cced89122f1`; snapshot parent `60d83061934bd93ed3a0919047581406767ae2bd`. Licence: MIT; the upstream license is preserved.

The snapshot has 14 original-path files totaling 92,024 bytes. The verifier loads the captured `src/plans.js` and executes its actual schema creation, queue creation, and generated batch-fetch SQL against a temporary PostgreSQL database. With two eligible rows sharing singleton key `invoice:7`, the parent query hits the active-job uniqueness constraint. Applying only the grouping fix succeeds with one singleton row active while standard-policy work is still promoted.

The shared upstream checkout came from `https://github.com/timgit/pg-boss.git` in TMPDIR (10,480 KiB). PostgreSQL 16 is provided by the existing SQL runner; no npm runtime package was downloaded.

The full merged pull-request diff is stored unmodified in `upstream.diff`. `referenceDiff` contains only the source changes that carry policy/key into the candidate grouping and filter duplicate promotions.
