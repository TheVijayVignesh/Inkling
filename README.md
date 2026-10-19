# Learning


## Run

```sh
pnpm install
pnpm dev          # http://localhost:5173
pnpm test         # unit tests
pnpm exec playwright install chromium   # once, for e2e
pnpm e2e          # builds, serves, runs browser tests
pnpm check        # type-check
```

## Your progress

Answers, XP, boss runs, pins, purchases and the wardrobe live in this browser's IndexedDB (database `learning`), with a few preferences in localStorage. That is lost when the dev server lands on another port (Vite takes 5181 if 5180 is busy), when site data is cleared, or in another browser, so the proxy keeps a backup:

- **Where:** `~/.inkling/progress.sqlite`, outside the repo, so rebuilds, `git clean` and worktrees do not touch it. Set `INKLING_PROGRESS_DB` to use another file.
- **Backup:** a few seconds after every change the app sends a snapshot to the proxy (`/api/progress`). The newest 50 are kept, plus the newest of each day for 60 days. This only works while `pnpm dev` (or `pnpm proxy`) is running; Settings → Backups says when it is not.
- **Restore:** a browser with no progress restores the latest backup by itself when it starts, and says so in a toast. To go back to an older point, use Settings → Backups → Restore… (your current progress is backed up first). **Download a copy** saves `inkling-progress-YYYY-MM-DD.json`, and **Restore from a file…** loads one.
- **Automated browsers** (Playwright) neither back up nor restore unless localStorage `inkling.backup.e2e` is `1`.
