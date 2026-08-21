# Source and verification

Upstream: [Svelte issue #17750](https://github.com/sveltejs/svelte/issues/17750), fixed by [PR #17753](https://github.com/sveltejs/svelte/pull/17753), merged commit `0c7f815143c878d4c2819e45e5f2992da1209f63`. Snapshot commit (the PR parent): `c98ce6945df1ac92c845cfb323c809211e275b40`. Svelte is MIT licensed; `files/LICENSE.md` is preserved from the snapshot.

The snapshot keeps the compiler entry, analysis entry, scope implementation, package metadata, and the upstream regression fixture/config. The fixture was added by the fixing PR, so it is retained as the regression test evidence; the buggy compiler source is from the parent commit. No bug-changing adaptation was made to the compiler. The issue symptom is paraphrased and omits source locations and implementation details.

Reproduction: with the parent compiler, the fixture's shadowed `$derived(42)` helper emits malformed server JavaScript (`function foo()()`); importing it raises a syntax error. Applying the reference diff assigns the function identifier to the enclosing scope. The installed Svelte 5.57.2 compiler renders the same fixture as `<!--[--><!---->42<!--]-->`. The change is localized to `scope.js`; the trace follows `compile` → `analyze_component` → `js` → `create_scopes`.

The reference diff contains the two upstream hunks. Gold ranges point to the pre-fix `scope.js` lines 1104 and 1111. No app integration or dependency change was made.

Rubric line review (all paths are relative to `files/`): root-cause points rc1–rc3 and fix points fx1–fx2 are grounded in `packages/svelte/src/compiler/phases/scope.js` lines 1101–1114, where the pre-fix function identifier is recorded only in the child scope; the reference diff shows the enclosing-scope mapping added at the two named-function branches. Regression points rt1–rt2 are grounded in the retained upstream fixture `packages/svelte/tests/runtime-runes/samples/derived-name-shadowed/main.svelte` lines 1–9; rt3's control comparison is in the neighboring ordinary named-function test in the same suite.
