# Inkling

A gamified app for learning programming languages by reading, predicting and running real code: JavaScript, Svelte, React, SQL, C, C++, Rust and Python. Each language is an island on a hand-drawn map, with short lessons, predict-then-run checks, spaced review, a daily challenge, small real codebases to explore in "The Study", and boss fights where you track down a bug in an open-source project.

**Live:** https://vijayvignesh.me/inkling

Everything runs in the browser, with no account and no server:

- **JavaScript, Svelte and React** run in a sandboxed iframe (the Svelte compiler and React ship with the app).
- **Python** runs on Pyodide (CPython 3.14 compiled to WebAssembly), downloaded on the first Python run.
- **C and C++** compile with clang 22 compiled to WebAssembly (`@yowasp/clang`, about 105 MB, downloaded once on the first C or C++ run and kept in the browser cache) and run under a WASI shim.
- **SQL** runs on PGlite (Postgres in WebAssembly).
- **Rust** does not run in the browser: the content build compiled and ran every snippet with rustc and the lesson shows that recorded output.

Progress (answers, XP, mastery, review schedule, wardrobe) is stored in the browser's IndexedDB. Locally, an optional Node proxy (`proxy/`) adds AI grading of written answers, an AI tutor and automatic progress backups; the hosted version has no proxy, so those features are hidden there and written answers are saved without a grade.


## Run

```sh
pnpm install
pnpm dev --port 5180 --strictPort   # proxy (127.0.0.1:8797) + app at http://localhost:5180
pnpm test         # unit tests
pnpm exec vitest run --config content/tools/vitest.config.ts   # content pipeline tests
pnpm exec playwright install chromium webkit   # once, for e2e
pnpm e2e          # builds, serves, runs browser tests (Chromium and WebKit)
pnpm check        # type-check
```

## Hosted build

`pnpm build:subpath` builds the static site that is deployed on Vercel (`vercel.json`) and served at `vijayvignesh.me/inkling` through the portfolio's rewrite:

- `VITE_BASE=/inkling/`: the app lives under `/inkling/` (output in `dist/inkling/`; routing is hash-based, so `/inkling/index.html` is the only page).
- `INKLING_RUNTIMES=cdn`: Pyodide comes from the official CDN (`cdn.jsdelivr.net/pyodide/v<version>/full/`) and clang from jsDelivr's copy of the same npm package version, instead of from `node_modules` (`scripts/vite-*-assets.mjs`). Both send CORS and `Cross-Origin-Resource-Policy: cross-origin`; nothing needs cross-origin isolation.
- `VITE_INKLING_PROXY=off`: no `/api` calls at all (`src/lib/hosting.ts`).

Port 5173 belongs to another local app; keep this one on 5180 with `--strictPort` so it never moves to another origin.
`pnpm e2e -- <spec>` ignores the filter: run one spec with `pnpm exec playwright test <spec> --project=<project>`, and

## Your progress

Answers, XP, boss runs, pins, purchases and the wardrobe live in this browser's IndexedDB (database `learning`), with a few preferences in localStorage. That is lost when the dev server lands on another port (without `--strictPort` Vite takes 5181 if 5180 is busy), when site data is cleared, or in another browser, so the proxy keeps a backup:

- **Where:** `~/.inkling/progress.sqlite`, outside the repo, so rebuilds, `git clean` and worktrees do not touch it. Set `INKLING_PROGRESS_DB` to use another file.
- **Backup:** a few seconds after every change the app sends a snapshot to the proxy (`/api/progress`). The newest 50 are kept, plus the newest of each day for 60 days. This only works while `pnpm dev` (or `pnpm proxy`) is running; Settings → Backups says when it is not.
- **Restore:** a browser with no progress restores the latest backup by itself when it starts, and says so in a toast. To go back to an older point, use Settings → Backups → Restore… (your current progress is backed up first). **Download a copy** saves `inkling-progress-YYYY-MM-DD.json`, and **Restore from a file…** loads one.
- **Automated browsers** (Playwright) neither back up nor restore unless localStorage `inkling.backup.e2e` is `1`.
