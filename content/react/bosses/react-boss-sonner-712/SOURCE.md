# Source and verification

Issue: [sonner #712](https://github.com/emilkowalski/sonner/issues/712) "cancel custom button not working properly". Fix:
[PR #717](https://github.com/emilkowalski/sonner/pull/717) "Fix dismiss for custom toast", squash-merged 2025-12-05 as
`fe51da129d1520a5e8d2a5709af88b81e3cee9cc` ("Fixes #712" in the PR body). Snapshot parent (the fix commit's only parent):
`c2d6990a3eee53823ec890d9146d60055428bf22` (package version 2.0.7). Licence: MIT, Copyright (c) 2023 Emil Kowalski
(`LICENSE.md`, kept in the snapshot). Dependencies at the parent: none (peer `react`, `react-dom` only).

## The report, in our words
A user built the cancel button of a custom toast from their own design-system button and called the library's dismiss
function from it; the toast would not go away, while the built-in cancel button worked. The PR author found the cause:
when a custom toast is created with an empty id, the id is computed twice (the counter is advanced twice), so the id
the custom JSX receives is not the id the toast is stored under, and dismissing by it does nothing.

## Planned snapshot (`content/react/repos/react-boss-sonner-712/files/`, upstream paths, byte-for-byte from the parent)
`src/index.tsx` (887 lines), `src/state.ts` (299), `src/types.ts`, `src/hooks.tsx`, `src/assets.tsx`, `src/styles.css`,
`LICENSE.md`, `README.md`; plus Inkling's own `inkling-driver.jsx`. Line counts of index.tsx and state.ts were read on
GitHub; the others are small (types 5 KB, assets 3 KB, hooks 0.4 KB, styles 17.5 KB). Expected: 9 files, about 1,700
lines, about 67 KB, inside the React limits (3,500 lines / 32 files / 256 KB). Everything else (the Next.js test app,
`website/`, configs) is left out.

## Driver (`files/inkling-driver.jsx`, untested)
Renders a Save draft button and `<Toaster />`. `showDraftToast()` forwards `{ id: options.id, duration: Infinity }`, so
`id` is present but undefined, exactly the PR's reproduction (`toast.custom(..., { id: undefined })`). Actions: click
`#save`, click `#cancel`. Expected from reading: the toast's text is present after the first click in both runs; after
the second click it is still present before the fix and gone after it. `duration: Infinity` keeps the 4 s auto-close
timer from deciding the outcome.

## Reference fix
`upstream.diff` is the whole PR (`src/state.ts` plus the upstream Playwright test app and spec). `reference.diff` (the
boss's `referenceDiff`) is the `src/state.ts` part only: one line, `{ jsx: jsx(id), id, ...data }` becomes
`{ jsx: jsx(id), ...data, id }`.

## Gold (from the diff at the parent commit, confirm against the snapshot)
- goldFiles: `src/state.ts`. goldFunctions: `custom` (the changed method, line 243 to 247) and `create` (line 47 to 86,
  where the second id is taken). goldRanges: `src/state.ts` 244 to 245 (the diff's changed line 245 and the id line above
  it) and 56 (the counter in `create`).
- goldTrace names class members `custom`, `create`, `addToast`, `publish` (arrow-function class properties of `Observer`).
  Confirm that the TSX indexer lists them under these names; if it names them differently, use its names.

## What could stop it reproducing in the sandbox
- `dismiss` and the Toaster's listener both defer through `requestAnimationFrame`, and the exit runs after a 200 ms
  `setTimeout`. The runner uses jsdom with `pretendToBeVisual` (rAF exists) and settles on timers due within 400 ms, so
  this should settle; if `after` still shows the toast, add `{ "wait": 400 }` to the second action.
- `src/index.tsx` imports `./styles.css`; the runner stubs style imports (`isStyleImport`). Confirm.
- The Toaster renders a `<section aria-label=...>` and an empty `<ol>`; the hotkey label is an attribute, not text, so
  the page text should be only the button and the toast. If extra text appears, it is the same before and after.

## Verified 2026-11-10 (the sections above are the draft's reading; this is what the runs showed)
- Cloned at `c2d6990`; snapshot copied byte-for-byte: 9 files with the driver, 2,306 lines, 92 KB. No dependencies.
- `node content/tools/build-bosses.mjs react` (react 19.3.1 dev build on jsdom), stable over four builds:
  before `["Save draft", "Save draftDraft saved.Cancel", "Save draftDraft saved.Cancel"]`,
  after `["Save draft", "Save draftDraft saved.Cancel", "Save draft"]`. No warnings, no console lines.
- Wrong in the draft: without a wait the after run equals the before run. Dismiss goes through two `requestAnimationFrame`
  calls (state.ts and the Toaster's listener), which the runner's settle rule does not track, before the 200 ms exit timer
  exists; `{ "wait": 400 }` on the Cancel click fixes it (the draft's fallback).
- Gold: the TSX indexer does not list `Observer`'s arrow-function members, so `custom`, `create`, `addToast`, `publish`,
  `subscribe` and `dismiss` are hand-listed in `content/react/src/bosses/react-boss-sonner-712.symbols.json`.
  `create` was dropped from goldFunctions (it holds no changed line; the build requires one) and stays in the trace;
  goldRanges 244-245 and 56 confirmed against the snapshot. Learner text reworded so it no longer says "custom" or
  "create" as words (the build rejects learner text that names a gold function).
- Art brief trimmed to 148 words (limit 150).
