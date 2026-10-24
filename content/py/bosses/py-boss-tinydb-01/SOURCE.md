# Source and verification

Issue: [TinyDB #637](https://github.com/msiemens/tinydb/issues/637) "Query.matches/search: flags omitted from cache hash causes wrong results" (opened 2026-09-15, closed as completed 2026-10-05). Fix: PR #640, commit `e83efcdf7df0a57db52c650f4bdf4fd9ae084f87` "fix: include regex flags in matches/search query hash (#640)" ("Fixes #637"), on `master`; snapshot parent `18d73a15066a04c77f19ae9a8c03d582bd344c0d` (2026-09-19). Licence: MIT, Copyright (C) 2013 Markus Siemens (`LICENSE` kept in the snapshot).

Snapshot: `py/repos/py-boss-tinydb/files` at the original paths. Kept byte-for-byte from the parent commit: `tinydb/__init__.py` (32 lines), `database.py` (274), `middlewares.py` (142), `operations.py` (73), `queries.py` (528), `storages.py` (181), `table.py` (849), `utils.py` (169), `version.py` (1), `LICENSE` (7), `README.rst` (148). Added: `driver.py` (52 lines, Inkling's own; builds three `TinyDB(storage=MemoryStorage)` databases from five names, runs regular-expression queries with and without `re.IGNORECASE` in a fixed order and prints the returned names beside the ones worked out by hand; no files). Removed: `tinydb/mypy_plugin.py` (imports mypy; only used as a mypy plugin), `tinydb/py.typed`, `tests/`, `docs/`, `artwork/`, `.github/`, packaging and tooling files. 12 files, 2,456 lines, 80 KB. No source patches.

`upstream.diff` is the whole fix commit (queries plus the new tests in `tests/test_queries.py`). `referenceDiff` is the `tinydb/queries.py` part (3 hunks: `flags` added to the hash tuples of `matches` and `search`, plus upstream's docstring correction in `search`), byte-identical to upstream. `boss.json` holds the exact driver output before and after, observed on Pyodide 314.0.7 (CPython 3.14.2) in Node.

Re-verify: `node content/tools/build-bosses.mjs py` once the engine supports `py` (it rewrites `verification/log.txt`). Until then `verification/log.txt` is the BOSSES-PY scratch verifier's output (see `docs/audit/fixes/BOSSES-PY.md`).

Downloads: `git clone https://github.com/msiemens/tinydb` into a scratchpad directory; only the files listed above were copied (with `git show <parent>:<path>`).
