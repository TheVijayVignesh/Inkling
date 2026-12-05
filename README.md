# Learning

Personal, local-first app ("Inkling") for learning languages through code comprehension: JavaScript, Svelte, React, SQL, C, C++, Rust and Python.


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

Port 5173 belongs to another local app; keep this one on 5180 with `--strictPort` so it never moves to another origin.
`pnpm e2e -- <spec>` ignores the filter: run one spec with `pnpm exec playwright test <spec> --project=<project>`, and

## Your progress

Answers, XP, boss runs, pins, purchases and the wardrobe live in this browser's IndexedDB (database `learning`), with a few preferences in localStorage. That is lost when the dev server lands on another port (without `--strictPort` Vite takes 5181 if 5180 is busy), when site data is cleared, or in another browser, so the proxy keeps a backup:

- **Where:** `~/.inkling/progress.sqlite`, outside the repo, so rebuilds, `git clean` and worktrees do not touch it. Set `INKLING_PROGRESS_DB` to use another file.
- **Backup:** a few seconds after every change the app sends a snapshot to the proxy (`/api/progress`). The newest 50 are kept, plus the newest of each day for 60 days. This only works while `pnpm dev` (or `pnpm proxy`) is running; Settings → Backups says when it is not.
- **Restore:** a browser with no progress restores the latest backup by itself when it starts, and says so in a toast. To go back to an older point, use Settings → Backups → Restore… (your current progress is backed up first). **Download a copy** saves `inkling-progress-YYYY-MM-DD.json`, and **Restore from a file…** loads one.
- **Automated browsers** (Playwright) neither back up nor restore unless localStorage `inkling.backup.e2e` is `1`.
