# Source and verification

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

## Snapshot (`content/rust/repos/rust-boss-matchit-88/files/`, upstream paths)
Kept byte-for-byte (cloned 2026-11-10 at the parent): `src/{lib,router,tree,params,escape,error}.rs`, `tests/insert.rs`,
`tests/match.rs`, `tests/merge.rs`, `tests/remove.rs` (they use only `matchit`), `LICENSE`, `LICENSE.httprouter`,
`README.md` (`src/lib.rs` includes it as a doctest under `cfg(doctest)`, so it must stay). Edited: `Cargo.toml`: delete the
whole `[dev-dependencies]` table (criterion, actix-router, regex, route-recognizer, gonzales, path-tree, routefinder,
wayfind, tower, tokio, http-body-util, hyper, hyper-util) and the `[[bench]]` section; keep `[features]` and
`[profile.release]`. Removed: `benches/`, `examples/hyper.rs`, `fuzz/`, `.github/`, `.rustfmt.toml`, `.gitignore`. Added:
`examples/driver.rs`. 15 files, about 4,500 lines, 176 KB: inside the Rust limits (48 files, 384 KB).

## Driver (`files/examples/driver.rs`)
Inserts `/user-{id}/profile`, `/team-{id}/profile`, `/about` (value = the route string), printing `ok` or the error, then
routes `/user-7/profile`, `/team-42/profile`, `/about`, printing the value and `id`. Recorded 2026-11-10 with rustc 1.97.1
in the sandbox: the predictions held, except the message's capital letter. Before, the second insert prints
`error: Insertion failed due to conflict with previously registered route: /user-{id}/profile` and `/team-42/profile`
prints `error: Matching route not found`; after, every insert is ok and every URL matches (`id = 42` for the team).
This is the issue's case with readable names (`/x{foo}/z`, `/y{foo}/z`).

An extra run on the parent checked the boss text's two side claims and kept them, reworded: next to `/user-{id}/profile`,
`/team-{id}` inserts fine; `/team-{id}/profile` inserts fine in a router without `/user-{id}/profile`. It also showed the
issue's own routes conflict, the reverse order conflicts too (naming `/team-{id}/profile`), and a real prefix/suffix pair
(`/a-{x}/z`, `/{y}-b/z`) conflicts at the parent.

## Reference fix
`upstream.diff`: `src/tree.rs` (one line) and two new cases in `tests/insert.rs`. `reference.diff`: the `src/tree.rs` part:
`remaining.slice_off(wildcard.end)` becomes `remaining.slice_until(terminator).slice_off(wildcard.end)`.

## Gold (confirmed against the snapshot)
goldFiles `src/tree.rs`; goldFunctions `insert` (the `impl<T> Node<T>` method, from line 122); goldRanges 320 to 325 (the
second conflict check; the diff changes line 322). goldTrace: `insert` appears twice, once in `src/router.rs`
(`Router::insert`) and once in `src/tree.rs` (`Node::insert`); `conflict` is `InsertError::conflict` in `src/error.rs`.
The build confirms every trace name is in the Rust index. The learner-facing text avoids the word "insert" (the build
rejects text that names a gold function), so it says "registering" and "insertion".

## Runs
`[{ mode: 'run', example: 'driver' }]` only. `cargo test` at the parent does not compile without the `__test_helpers`
feature: `tests/match.rs:82` calls `router.check_priorities()` (E0599), and the recorded-run model has no way to pass
`--features`. Per the runbook the test run is dropped rather than patching upstream code.

## What could stop it reproducing in the sandbox
- None seen: the driver's routes reproduce the false conflict at the parent and the fix removes it.
