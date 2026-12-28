# Contributing to Inkling

A good first change is a small one you can play through. If you find a confusing question, start with its track, the exact input and the answer you expected. For a bug in the editor, include the project, file and line.

[Architecture](docs/architecture.md) · [Writing lessons](docs/authoring-content.md) · [Grading](docs/grading.md) · [Design system](docs/design-system.md)

## Setup

Use **Node.js 24 or newer** and **pnpm 10.28.0**. Run commands from the repository root. One workspace install includes the course tooling.

```sh
pnpm install --frozen-lockfile
pnpm dev --port 5180 --strictPort
```

Open [localhost:5180](http://localhost:5180). Vite serves the app and the local proxy listens on port 8797. You can use the app without provider keys. The port matters because progress belongs to the browser origin.

For a frontend-only session, run `VITE_INKLING_PROXY=off pnpm dev:web --port 5180 --strictPort`. To test written grading, copy [the example environment file](proxy/.env.example) to `proxy/.env` if you do not already have one, then configure a provider locally. Keep credentials and personal progress out of commits.

The full content suite checks recorded Rust diagnostics. Install the pinned compiler with Clippy and select it for the current shell. Ordinary app development uses the checked-in recordings.

```sh
rustup toolchain install 1.97.1 --profile minimal --component clippy
export RUSTUP_TOOLCHAIN=1.97.1
```

## Find the right place

| If you’re changing | Start here | A useful check |
| --- | --- | --- |
| A lesson or answer key | [Course sources](content) | `pnpm content:inspect js js-values-copy` |
| The editor | [The Study](src/lib/ide) | `pnpm exec playwright test tests/e2e/study.spec.ts` |
| XP or review scheduling | [Progress](src/lib/progress) | `pnpm test` |
| Backup and restore | [Storage](src/lib/store) | `pnpm exec vitest run tests/unit/backup.test.ts` |
| A provider or rubric | [Proxy](proxy) | `pnpm exec vitest run tests/unit/proxy.test.ts` |
| A language runtime | [Browser runners](src/lib/runner) and [shared helpers](shared/runner) | `pnpm test:content` |

The shipped exercises contain intentional bugs. Before correcting a snippet, check whether the exercise asks the learner to find that exact line.

## Checks

```sh
pnpm check           # Svelte and TypeScript
pnpm test            # application and proxy tests
pnpm test:content    # curriculum builders and verification
pnpm build:subpath   # static site under /inkling/
```

Run all four with `pnpm verify`. The first content run can take longer while it prepares language runtimes.

For browser changes, install the engines once, then run Playwright. The suite starts separate fixture and curriculum apps, backed by mock providers. It uses ports 4173, 4174 and 8788–8790.

```sh
pnpm exec playwright install chromium webkit
pnpm e2e --workers=4
```

For a faster iteration, run a single spec with its project.

```sh
pnpm exec playwright test tests/e2e/curriculum.spec.ts --project=curriculum-chromium
```

## Generated assets

Edit the curriculum sources first. Follow the [authoring guide](docs/authoring-content.md) to rebuild an affected pack, then publish it. A normal checkout includes the published files so a frontend build does not need to compile every exercise.

- Run `pnpm content:publish` to regenerate the public bundles from all built packs.
- Run `pnpm runtimes:build` after changing bundled Svelte or React dependencies.
- Check `git diff --stat` for unexpected generated changes. Leave deliberate fixture failures and upstream license notices intact.

## Before opening a pull request

Keep unrelated formatting out of the diff. Use `pnpm exec prettier --write <file>` on the files you edit. Include a regression test for a bug fix. For a visual change, attach a dark-mode screenshot to the pull request and check keyboard access and reduced motion.

Explain the behavior that changed, how to reproduce it and which checks you ran. If a change affects saved data, describe the migration and how an older backup behaves.
