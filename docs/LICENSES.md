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
