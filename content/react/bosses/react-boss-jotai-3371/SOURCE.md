# Source and verification

Report: [jotai discussion #3371](https://github.com/pmndrs/jotai/discussions/3371) "useAtomValue can miss a synchronous
onMount update" (a GitHub discussion, which the maintainers use as their bug tracker; the fix's title is "fix #3371").
Fix: [PR #3373](https://github.com/pmndrs/jotai/pull/3373), squash-merged 2026-09-29 as
`85aa951942dc57493297d67108203662ca799b22`. Snapshot parent (the only parent): `0c23f15ab895be1d2b1df985a104fbb77cb9a845`
(package version 3.0.0). Licence: MIT, Copyright (c) 2020 Poimandres (`LICENSE`, kept). Dependencies at the parent: none
(peer `react`, optional `@types/react`).

## The report, in our words
When an atom's `onMount` sets its value synchronously and two components read an atom that depends on it, only the first
component to subscribe sees the new value. The first subscription triggers the mount and the update, and its listener
fires; the second component subscribes after the update and is never told, so it renders the stale value until some
later change. The PR's test renders two subscribers of a derived atom and expects both to show the mounted value.

## Planned snapshot (`content/react/repos/react-boss-jotai-3371/files/`, upstream paths, byte-for-byte)
`src/react.ts` (8 lines), `src/vanilla.ts` (19), `src/react/{Provider,useAtom,useAtomValue,useAtomValueRaw,
useAtomValueRawSync,useSetAtom,continuablePromise}.ts`, `src/vanilla/{atom,internals,store,typeUtils}.ts`
(internals.ts is 1,322 lines), `LICENSE`, `README.md` (5.5 KB); plus Inkling's own `inkling-driver.jsx`. About 16 files,
about 2,000 lines, about 70 KB: inside the limits. Left out: `src/index.ts` and `src/utils*` (utility atoms the driver does
not use; `src/react/utils/*` and `src/vanilla/utils/*`), `src/babel`, `src/experimental` if present, tests, docs, website.
Before trimming, check that nothing kept imports a left-out file (`grep -rn "from '" src`).

## Driver (`files/inkling-driver.jsx`, untested)
`connectionAtom` starts at `'checking'` with `onMount = (set) => set('online')`; `labelAtom` derives
`` `${user} is ${connection}` ``; a `createStore()` store in a `<Provider>`; two `StatusLine` siblings read the label with
`useAtomValue`. No actions. Expected from reading: before, "Header: Ada is online" and "Footer: Ada is checking"; after,
both "online". The driver sets `globalThis.process ??= { env: { NODE_ENV: 'development' } }` before any store is built:
jotai's internals read `process.env.NODE_ENV` at call time, and the learner's browser frame has no `process` (Node has
one, so the build run does not need it). This is Inkling's driver code, not a patch to upstream files.

## Reference fix
`upstream.diff` is the whole PR (`src/react/useAtomValueRaw.ts` and two test files). `reference.diff` is the source part:
the reducer state gains a fourth element, a `subscribe` function built by `createState`, which subscribes and then compares
the rendered value with `store.get(atom)`, calling the listener at once when they differ; the effect calls
`subscribe(rerender)` and depends on `[subscribe]`.

## Gold (from the diff at the parent commit, confirm against the snapshot)
- goldFiles `src/react/useAtomValueRaw.ts`; goldFunctions `useAtomValueRaw`; goldRanges 27 to 42 (the reducer, replaced)
  and 48 (the effect that subscribes). The insertion after line 14 (`createState`) is new code with no buggy line.
- goldTrace names `sub` (a method of the store object literal in `buildStore`, line 1217) and the `BUILDING_BLOCK_*`
  constants (top-level arrow functions). Confirm the indexer's names for them.

## What could stop it reproducing in the sandbox
- The runner renders with `createRoot` and no `act()`; both siblings' passive effects run in one flush, in order, so the
  second subscribes after the first's synchronous update. If React instead re-renders both before the second effect
  (it should not: the update only schedules the first component), `before` would equal `after`; then try three siblings.
- `process.env` (see above). Also check the React runner resolves `./src/react` to `src/react.ts` while a `src/react/`
  directory exists (`findFile` tries the path with extensions before `/index`, so it should).
- `'use client'` directives and `import type`/`export type` lines must pass the TypeScript transform (they should).

## Verified 2026-11-10 (the sections above are the draft's reading; this is what the runs showed)
- Cloned at `0c23f15`; snapshot copied byte-for-byte: 16 files with the driver, 2,159 lines, 108 KB. No dependencies.
  Every relative import (written with `.js`) resolves to a kept `.ts` file. All `process.env` reads are inside functions.
- `node content/tools/build-bosses.mjs react` (react 19.3.1 dev build on jsdom), stable over four builds:
  before `["Header: Ada is onlineFooter: Ada is checking"]`, after `["Header: Ada is onlineFooter: Ada is online"]`.
  The draft's prediction held.
- Gold: `useAtomValueRaw` has two overload signatures before its body, and the generated index lists all three under
  that name; the first (lines 15-18) holds no changed line. A hand symbol (`react-boss-jotai-3371.symbols.json`,
  lines 15-54) replaces it. goldRanges gains line 14, the anchor of the inserted `createState` (the build requires every
  insertion anchor). The trace dropped `sub` (a method defined inside `buildStore`, which the trace prompt itself told the
  learner to leave out; it is not indexed either) and the prompt now also leaves out `is…`/`has…` predicates and the
  store's read and recompute building blocks, which the real path enters (`storeSub` calls `recomputeInvalidatedAtoms`
  before `flushCallbacks`). Trace: StatusLine, useAtomValue, useAtomValueRaw, useStore, storeSub, mountAtom,
  flushCallbacks, atomOnMount (the last four with their `BUILDING_BLOCK_` prefix).
- Art brief trimmed to 148 words (limit 150).
