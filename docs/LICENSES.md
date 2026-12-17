# Third-party licenses

Verified from each installed package's `package.json` on 2026-10-12 (CodeMirror family added in M3, cross-checked with `pnpm licenses list --prod`). Update when adding dependencies, fonts, or assets.

| Package | Version | License | Use |
|---|---|---|---|
| idb | 8.0.4 | ISC | runtime: IndexedDB wrapper |
| @codemirror/state | 6.7.6 | MIT | runtime: editor (M3) |
| @codemirror/view | 6.43.14 | MIT | runtime: editor |
| @codemirror/language | 6.13.1 | MIT | runtime: editor |
| @codemirror/lang-javascript | 6.2.5 | MIT | runtime: JS syntax |
| @codemirror/commands | 6.11.1 | MIT | runtime: cursor/selection keymap |
| @codemirror/search | 6.7.2 | MIT | runtime: find in file |
| @lezer/highlight | 1.2.5 | MIT | runtime: highlight tags |
| transitive: @codemirror/autocomplete, lint, streamparser; @lezer/common, lr, javascript; @marijn/find-cluster-break; crelt; style-mod; w3c-keyname | — | MIT | runtime (via `pnpm licenses list --prod`) |
| ts-fsrs | 5.4.2 | MIT | runtime: spaced-repetition scheduling (M5); LICENSE file checked 2026-10-13 |
| @codemirror/lang-cpp | 6.0.3 | MIT | runtime: C/C++ syntax highlighting; LICENSE file checked 2026-10-23 (transitive @lezer/cpp 1.1.6, MIT) |
| @yowasp/clang | 22.0.0-git20542-10 | Apache-2.0 (README); `package.json` says ISC; the npm tarball ships no LICENSE file | runtime: in-browser clang 22 + wasm-ld + wasi-libc/libc++ sysroot for the C and C++ tracks (wasm32-wasip1, C++ without exceptions); checked 2026-10-23, see note below |
| @bjorn3/browser_wasi_shim | 0.4.2 | MIT OR Apache-2.0 | runtime: runs the compiled WASI module (stdin, stdout, exit code); LICENSE-MIT and LICENSE-APACHE both shipped, checked 2026-10-23 |
| @codemirror/lang-python | 6.2.1 | MIT | runtime: Python syntax highlighting; LICENSE file checked 2026-10-27 (transitive @lezer/python 1.1.19, MIT, LICENSE file checked) |
| pyodide | 314.0.7 | MPL-2.0 (`package.json`; the npm tarball ships no LICENSE file and the README names none) | runtime: CPython 3.14.2 compiled to WebAssembly for the Python track (`pyodide.asm.wasm`, `pyodide.asm.mjs`, `python_stdlib.zip`, `pyodide-lock.json`), and the engine of the content tools' Python runner and indexer (Node); checked 2026-10-27, see the note below |
| svelte | 5.57.2 | MIT | runtime/build |
| vite | 8.3.4 | MIT | build |
| @sveltejs/vite-plugin-svelte | 7.3.1 | MIT | build |
| typescript | 6.0.3 | Apache-2.0 | dev |
| svelte-check | 4.7.6 | MIT | dev |
| @tsconfig/svelte | 5.0.8 | MIT | dev |
| vitest | 5.0.4 | MIT | dev |
| fake-indexeddb | 6.2.5 | Apache-2.0 | dev (tests) |
| @playwright/test | 1.64.0 | Apache-2.0 | dev (e2e) |
| @types/node | 22.x | MIT | dev |

## Fonts (bundled, latin subsets)

Checked against each package's `LICENSE` file on 2026-10-12.

| Package | Version | License | Copyright |
|---|---|---|---|
| @fontsource/bangers | 5.3.0 | SIL OFL 1.1 | 2010 The Bangers Project Authors |
| @fontsource/comic-neue | 5.3.0 | SIL OFL 1.1 | 2014 The Comic Neue Project Authors |
| @fontsource/atkinson-hyperlegible-next | 5.3.0 | SIL OFL 1.1 | 2020-2024 The Atkinson Hyperlegible Next Project Authors |
| @fontsource/ibm-plex-mono | 5.3.0 | SIL OFL 1.1 | 2017 IBM Corp. |

OFL permits bundling with the app; the fonts are not sold on their own and keep their names.

Other assets: the settings gear icon is an inline SVG path drawn for this project. The mascot v3, its wardrobe items, Shadow, its gear, weapons, aura and props (`src/lib/avatar/`) are original inline SVG drawn for this project (2026-10-14); the avatar systems reviewed in `docs/AVATAR_RESEARCH.md` were used as references only, nothing copied or downloaded. No third-party images or icons yet.

## Sounds

| Source | License | Files used (converted OGG → mono 64 kbps MP3 with ffmpeg) |
|---|---|---|
| Kenney "Interface Sounds" 1.0 (kenney.nl, downloaded 2026-10-13) | CC0 1.0 (License.txt checked) | confirmation_002 → `public/sounds/correct.mp3`, error_004 → `wrong.mp3`, maximize_008 → `levelup.mp3` |
| Kenney "Impact Sounds" (kenney.nl, downloaded 2026-10-13) | CC0 1.0 (License.txt checked) | impactPunch_heavy_001 → `hit.mp3`, impactGlass_light_002 → `stamina.mp3`, impactBell_heavy_001 → `fight-end.mp3` |

Credit is not required by CC0; Settings credits Kenney anyway.

## M7 grading proxy

No new dependencies: `proxy/` uses only Node built-ins (http, crypto, fs, fetch) and Node's built-in TypeScript type stripping. Provider APIs (Groq, NVIDIA NIM / build.nvidia.com trial, Google Gemini API, OpenRouter) are used under each provider's own terms with the user's keys; nothing from them is bundled. Models used: gpt-oss-120b (Apache-2.0), NVIDIA Nemotron 3 Super (NVIDIA open model license), Gemini 2.5 Flash (Google API terms).

Dev tool: Playwright WebKit build 2370 (Apache-2.0 / WebKit's BSD/LGPL components), installed in the Playwright cache, not shipped.

## Notes on the in-browser toolchain

`@yowasp/clang` bundles LLVM/Clang/LLD (Apache-2.0 with LLVM exception), wasi-libc (Apache-2.0 with LLVM exception, with MIT parts from musl and CC0 parts) and LLVM's libc++, libc++abi and compiler-rt (Apache-2.0 with LLVM exception) as `llvm.core.wasm` and `llvm-resources.tar`. The README says "Apache 2 license (LICENSE.txt)" but the published tarball contains no LICENSE file, and `package.json` says ISC; this project treats it as Apache-2.0 and ships the upstream LLVM license text with the toolchain when it is vendored. Checked 2026-10-23; spike notes in `docs/audit/c/spike/REPORT.md`.

Pyodide (`pyodide` 314.0.7): the package declares MPL-2.0 in `package.json` (the project's own licence); the tarball ships no LICENSE file, so the text is not bundled here. MPL-2.0 is a file-level licence: the Pyodide files are served unmodified from `node_modules` (Vite plugin, nothing copied or committed), which needs no source offer; if a Pyodide file is ever patched, that modified file's source must be published under MPL-2.0. `pyodide.asm.wasm` contains CPython 3.14.2 (PSF License 2.0) and the C libraries Pyodide links into the module (each under its own licence), and `python_stdlib.zip` is the CPython standard library (PSF License 2.0). Those component licences are the upstream projects' published ones; none of their text is shipped in the npm package, so they were not verified from files on disk. Checked 2026-10-27; decisions in `docs/DECISIONS.md` "Python track (2026-10-27)".

## Boss repositories (C and C++)

Each boss ships a snapshot of an upstream repository at the parent of a bug-fix commit, as content in `content/<track>/repos/<id>/files/` (not as a dependency). The upstream licence file travels with the snapshot, and `boss.json` records it. Checked against the files of each snapshot on 2026-10-24; details and local patches are in each boss's `SOURCE.md`.

| Boss repo | Upstream | Commit (parent of fix) | License | Holder | Licence file(s) in the snapshot |
|---|---|---|---|---|---|
| `c-boss-inih` | benhoyt/inih | `57188e8` | BSD-3-Clause | Ben Hoyt | `LICENSE.txt` |
| `c-boss-tinyexpr` | codeplea/tinyexpr | `40fad97` | Zlib | Lewis Van Winkle | `LICENSE` |
| `c-boss-parson` | kgabis/parson | `60b2c69` | MIT | Krzysztof Gabis | `LICENSE` |
| `cpp-boss-json11` | dropbox/json11 | `8ccf1f0` | MIT | Dropbox, Inc. | `LICENSE.txt` |
| `cpp-boss-variant` | mapbox/variant | `cb02ad4` | BSD-3-Clause; BSL-1.0 for `recursive_wrapper.hpp` | MapBox; Eric Friedman and Itay Maman (Boost) | `LICENSE`, `LICENSE_1_0.txt` |
| `cpp-boss-inipp` | mcmtroffaes/inipp | `91577b5` | MIT | Matthias C. M. Troffaes | `LICENSE.txt` |

The only upstream files changed in a snapshot are two include lines in mapbox/variant's `variant.hpp` and the two trim helpers in inipp's `inipp.h` (so they build in the in-app runner); each is recorded in the boss's `SOURCE.md`. Snapshots add an Inkling-written `driver.c` / `driver.cpp` (the app's own code, not upstream's).

## Boss repositories (Python)

Each boss ships a snapshot of an upstream pure-Python repository at the parent of a bug-fix commit, as content in `content/py/repos/<id>/files/` (not as a dependency). The upstream licence file travels with the snapshot, and `boss.json` and `repo.json` record it. Checked against the files of each snapshot on 2026-10-27; details are in each boss's `SOURCE.md`.

| Boss repo | Upstream | Commit (parent of fix) | License | Holder | Licence file in the snapshot | Upstream files shipped |
|---|---|---|---|---|---|---|
| `py-boss-dotenv` | theskumar/python-dotenv | `49515af` | BSD-3-Clause | Saurabh Kumar (python-dotenv), Ted Tieken (django-dotenv-rw), Jacob Kaplan-Moss (django-dotenv) | `LICENSE` | `src/dotenv/{__init__,main,parser,variables,version}.py`, `README.md` |
| `py-boss-tinydb` | msiemens/tinydb | `18d73a1` | MIT | Markus Siemens | `LICENSE` | `tinydb/{__init__,database,middlewares,operations,queries,storages,table,utils,version}.py`, `README.rst` |
| `py-boss-cachetools` | tkem/cachetools | `952e3bb` | MIT | Thomas Kemmer | `LICENSE` | `src/cachetools/{__init__,_cached,_cachedmethod,_descriptor,func,keys}.py`, `README.rst` |

No upstream file is changed in any Python snapshot. Each adds an Inkling-written `driver.py` (the app's own code, not upstream's).

## Boss repositories (Rust)

Each boss ships a snapshot of an upstream Rust crate at the parent of a bug-fix commit, as content in `content/rust/repos/<id>/files/` (not as a dependency; nothing is fetched at build time). The upstream licence files travel with the snapshot, and `boss.json` and `repo.json` record them. Checked against the files of each snapshot on 2026-11-10; details are in each boss's `SOURCE.md`.

| Boss repo | Upstream | Commit (parent of fix) | License | Holder | Licence file in the snapshot | Upstream files shipped |
|---|---|---|---|---|---|---|
| `rust-boss-strsim-49` | rapidfuzz/strsim-rs | `cd2e7b3` | MIT | Danny Guo, Titus Wormer, Akash Kurdekar | `LICENSE` | `Cargo.toml`, `src/lib.rs`, `tests/lib.rs`, `README.md` |
| `rust-boss-humantime-66` | chronotope/humantime | `fc09281` | MIT OR Apache-2.0 | The humantime Developers (the MIT file also credits Pyfisch for http date code and Rich Felker for musl libc portions) | `LICENSE-MIT`, `LICENSE-APACHE` | `Cargo.toml` (dev-dependencies and benches removed), `src/{lib,duration,date,wrapper}.rs`, `README.md` |
| `rust-boss-matchit-88` | ibraheemdev/matchit | `33faebd` | MIT AND BSD-3-Clause | Ibraheem Ahmed; Julien Schmidt (httprouter) | `LICENSE`, `LICENSE.httprouter` | `Cargo.toml` (dev-dependencies and bench removed), `src/{lib,router,tree,params,escape,error}.rs`, `tests/{insert,match,merge,remove}.rs`, `README.md` |

Each Rust snapshot adds an Inkling-written `examples/driver.rs` (the app's own code, not upstream's). The only upstream file edited is `Cargo.toml` in the humantime and matchit snapshots (the `[dev-dependencies]` tables and `[[bench]]` sections removed, so the offline build needs no registry crate).

## Boss repositories (React)

Each boss ships a snapshot of an upstream React library at the parent of a bug-fix commit, as content in `content/react/repos/<id>/files/` (not as a dependency; none of the three has runtime dependencies, React is a peer). The upstream licence file travels with the snapshot, and `boss.json` and `repo.json` record it. Checked against the files of each snapshot on 2026-11-10; details are in each boss's `SOURCE.md`.

| Boss repo | Upstream | Commit (parent of fix) | License | Holder | Licence file in the snapshot | Upstream files shipped |
|---|---|---|---|---|---|---|
| `react-boss-sonner-712` | emilkowalski/sonner | `c2d6990` | MIT | Emil Kowalski | `LICENSE.md` | `src/{index.tsx,state.ts,types.ts,hooks.tsx,assets.tsx,styles.css}`, `README.md` |
| `react-boss-use-debounce-199` | xnimorz/use-debounce | `f1c7511` | MIT | Nikita Mostovoy | `LICENSE` | `src/{index,useDebounce,useDebouncedCallback,useThrottledCallback}.ts`, `README.md` |
| `react-boss-jotai-3371` | pmndrs/jotai | `0c23f15` | MIT | Poimandres | `LICENSE` | `src/{react,vanilla}.ts`, `src/react/{Provider,useAtom,useAtomValue,useAtomValueRaw,useAtomValueRawSync,useSetAtom,continuablePromise}.ts`, `src/vanilla/{atom,internals,store,typeUtils}.ts`, `README.md` |

No upstream file is changed in any React snapshot. Each adds an Inkling-written `inkling-driver.jsx` (the app's own code, not upstream's).
