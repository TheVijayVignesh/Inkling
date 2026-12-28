# Source and verification

Issue: [python-dotenv #600](https://github.com/theskumar/python-dotenv/issues/600) "Inline comment is included as value when key has empty value (`KEY= # comment`)" (opened 2025-12-23, closed as completed). Fix: commit `f5485a61eefa5e686d6d5bdc7aa9ad6b104b1e92` "fix: parse empty unquoted value with inline comment as empty string" ("Closes #600"; listed in upstream's CHANGELOG as PR #663), on `main`; snapshot parent `49515afee2d50c33cad9419b3800b3a0dc93fc59` (2026-08-16, "Bump version: 1.2.2 → 1.2.3"). Licence: BSD-3-Clause, Copyright (c) 2014 Saurabh Kumar (python-dotenv), 2013 Ted Tieken (django-dotenv-rw), 2013 Jacob Kaplan-Moss (django-dotenv) (`LICENSE` kept in the snapshot).

Snapshot: `py/repos/py-boss-dotenv/files` at the original paths. Kept byte-for-byte from the parent commit: `src/dotenv/__init__.py` (51 lines), `src/dotenv/main.py` (487), `src/dotenv/parser.py` (184), `src/dotenv/variables.py` (86), `src/dotenv/version.py` (1), `LICENSE` (27), `README.md` (259). Added: `driver.py` (49 lines, Inkling's own; parses a ten-line .env text from an in-memory `io.StringIO` with `dotenv_values(stream=...)` and prints each value beside the one worked out by hand; it puts `src` first on `sys.path` because upstream keeps the package under `src/`). Removed: `src/dotenv/cli.py` and `src/dotenv/__main__.py` (need `click`), `src/dotenv/ipython.py` (needs IPython; only imported lazily), `src/dotenv/py.typed`, `tests/`, `docs/`, `.github/`, packaging and tooling files. 8 files, 1,144 lines, 35 KB. No source patches.

`upstream.diff` is the whole fix commit (parser plus the new tests in `tests/test_parser.py` and `tests/test_main.py`). `referenceDiff` is the `src/dotenv/parser.py` part only (1 hunk, +9/-2 in `parse_binding`), byte-identical to upstream. `boss.json` holds the exact driver output before and after, observed on Pyodide 314.0.7 (CPython 3.14.2) in Node.

Run `node content/tools/build-bosses.mjs py` to refresh `verification/log.txt`.

Downloads: `git clone https://github.com/theskumar/python-dotenv` into a scratchpad directory; only the files listed above were copied (with `git show <parent>:<path>`).
