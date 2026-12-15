# Source and verification (DRAFT: nothing here has been run)

Issue: [matchit #88](https://github.com/ibraheemdev/matchit/issues/88) "Unexpected insertion conflict" (2025-12-30): the
reporter's test inserts `/x{foo}/z` and then `/y{foo}/z` and expects both to succeed; the second fails. Fix:
[PR #89](https://github.com/ibraheemdev/matchit/pull/89) "fix false conflict", merged 2025-12-30 as
`500698f409141aae63ca89ab69c921e03951119a`. Snapshot parent (the only parent): `33faebd10e6e525ccb0262ce1d806ad83a9cd6d3`
(crate version 0.9.1, edition 2021). Licence: `MIT AND BSD-3-Clause`: `LICENSE` (MIT, Copyright (c) 2025 Ibraheem Ahmed)
and `LICENSE.httprouter` (BSD 3-Clause, Copyright (c) 2013 Julien Schmidt; the tree design comes from Go's httprouter).
Both files must be kept and both appear in `boss.json` (`license.also`).

## The report, in our words
Two routes that differ only in the static text before a parameter, with more path after the parameter's segment, cannot
both be inserted: the second insert returns a conflict error although no URL matches both.

## Planned snapshot (`content/rust/repos/rust-boss-matchit-88/files/`, upstream paths)
Kept byte-for-byte: `src/{lib,router,tree,params,escape,error}.rs` (tree.rs is about 1,230 lines, 46.6 KB), `tests/insert.rs`,
`tests/match.rs`, `tests/merge.rs`, `tests/remove.rs` (they use only `matchit`), `LICENSE`, `LICENSE.httprouter`,
`README.md` (`src/lib.rs` includes it as a doctest under `cfg(doctest)`, so it must stay). Edited: `Cargo.toml`: delete the
whole `[dev-dependencies]` table (criterion, actix-router, regex, route-recognizer, gonzales, path-tree, routefinder,
wayfind, tower, tokio, http-body-util, hyper, hyper-util) and the `[[bench]]` section; keep `[features]` and
`[profile.release]`. Removed: `benches/`, `examples/hyper.rs`, `fuzz/`, `.github/`, `.rustfmt.toml`, `.gitignore`. Added:
`examples/driver.rs`. About 15 files, 3,400 lines, 150 KB: inside the Rust limits (48 files, 384 KB).

## Driver (`files/examples/driver.rs`, untested)
Inserts `/user-{id}/profile`, `/team-{id}/profile`, `/about` (value = the route string), printing `ok` or the error, then
routes `/user-7/profile`, `/team-42/profile`, `/about`, printing the value and `id`. Expected from reading: before, the
second insert prints `error: ` and the conflict message naming `/user-{id}/profile`, and `/team-42/profile` prints
`error: Matching route not found`; after, every insert is ok and every URL matches. This is the issue's case with readable
names (`/x{foo}/z`, `/y{foo}/z`). The boss text also says `/team-{id}` alone inserts fine: read from the code (the suffix is
then empty); confirm with one extra run or drop that sentence.

## Reference fix
`upstream.diff`: `src/tree.rs` (one line) and two new cases in `tests/insert.rs`. `reference.diff`: the `src/tree.rs` part:
`remaining.slice_off(wildcard.end)` becomes `remaining.slice_until(terminator).slice_off(wildcard.end)`.

## Gold (from the diff at the parent commit, confirm against the snapshot)
goldFiles `src/tree.rs`; goldFunctions `insert` (the `impl<T> Node<T>` method, lines 122 to about 410); goldRanges 320 to
325 (the second conflict check; the diff changes line 322). goldTrace: `insert` appears twice, once in `src/router.rs`
(`Router::insert`) and once in `src/tree.rs` (`Node::insert`); `conflict` is `InsertError::conflict` in `src/error.rs`.
Confirm the Rust indexer's names for impl methods.

## Runs
`[{ mode: 'run', example: 'driver' }, { mode: 'test' }]`. `cargo test` needs no dependency once the dev-dependencies are
gone (the integration tests use only `matchit`); the README doctest runs too (it uses only `matchit`, check). If a test
needs the `__test_helpers` feature (`check_priorities`), confirm whether it is gated; drop the test run rather than patch.

## What could stop it reproducing in the sandbox
- The conflict message wording (`InsertError::Conflict`'s `Display`) is whatever the parent prints; copy it from the run.
- If the router splits nodes differently than read here, the false conflict may need the issue's exact routes
  (`/x{foo}/z`, `/y{foo}/z`): swap them in if the driver's names do not reproduce it.
