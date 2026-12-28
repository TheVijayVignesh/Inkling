# How Inkling works

A lesson has two lives. The content tools verify its examples and answer keys before publication. The browser then loads that same lesson from a static pack. The local Node service adds backups and optional grading. A static deployment needs neither a database server nor provider credentials.

```mermaid
flowchart LR
    A[Course sources] --> B[Verify examples]
    B --> C[Publish packs and indexed projects]
    C --> D[Svelte app]
    D --> E[Language runners]
    D --> F[(IndexedDB)]
    D -. Local mode .-> G[Node proxy]
    G --> H[(SQLite snapshots)]
    G -. Configured key .-> I[Grading provider]
```

## Trace a lesson

1. [Track metadata](../shared/tracks.ts) defines display order, file types, runner families and code limits. The browser and the [build tools](../content/tools/tracks.mjs) read it together.
2. The [publisher](../scripts/publish-content.mjs) builds a symbol index for each repository. It checks that an answer referring to a function can be selected in the editor. A missing symbol or an invalid span stops publication.
3. The [loader](../src/lib/content/loader.ts) reads the track pack and fetches repository bundles when requested. The hash router keeps deep links usable under the hosted base path.
4. [Lesson playback](../src/lib/lesson/StepLesson.svelte) groups parts into phases. The [dispatcher](../src/lib/runner/dispatch.ts) chooses the execution path. A recorded result is identified separately from a live run.
5. [Attempt storage](../src/lib/store/db.ts) notifies the progress system. The [engine](../src/lib/progress/engine.ts) derives mastery and rewards from recorded activity, so changing a display component cannot award XP.

## Where code runs

| Track | Execution path |
| --- | --- |
| JavaScript, Svelte and React | The sandbox receives the code and bundled modules. React compilation and console formatting share [helpers](../shared/runner) with the content tools. |
| SQL | A worker runs PostgreSQL through PGlite. The browser and verifier share the SQL statement splitter. |
| C and C++ | Workers compile with WebAssembly Clang, then execute under WASI. The compiler download starts on demand. |
| Python | A worker loads Pyodide. The publisher also uses Python’s AST to locate symbols. |
| Rust | The pinned native compiler runs during content preparation. The browser replays saved output and diagnostics. |

## Progress and recovery

The browser database is named `learning`. Its stores hold attempts, events, pins, boss runs, purchases and wardrobe state. Keep that name stable when renaming packages. A different origin, including a different port, has a separate database.

[Restore](../src/lib/store/backup.ts) checks the snapshot structure and key uniqueness before clearing any store. All database changes run in one transaction. Preferences are applied afterwards. A failed open during automatic restore must let the UI mount.

The [local backup service](../proxy/progress.ts) stores snapshots outside the checkout. The hosted build disables proxy calls through [the hosting flag](../src/lib/hosting.ts). Never use a personal progress database for automated tests.

## Build boundaries

- **Development** runs Vite with an optional loopback proxy. The map preview and component galleries are useful here.
- **Browser tests** build fixture and curriculum sites separately. Only these builds opt into the test harness with `VITE_INKLING_TEST=1`. The browser suite uses mock provider responses.
- **Hosted** builds set `VITE_INKLING_PROXY=off` and write to `dist/inkling/`. Hash navigation stays inside the base path. Pyodide is served locally and Clang loads from the configured CDN.

For a change that crosses these boundaries, run the [verification commands](../CONTRIBUTING.md#checks) and compare the generated artifacts before committing.
