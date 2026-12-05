<script lang="ts">
  // "Run it" for Svelte and SQL lessons (M9); C, C++ and Python lessons delegate to NativeRun / PyRun, Rust to RustRun (the recorded run). SQL: the snippet runs in a fresh PostgreSQL database and each statement's
  // result shows. Svelte: the snippet is mounted live (a child component the lesson doesn't show becomes a labelled
  // placeholder). SvelteKit snippets (route and server files) only run inside a SvelteKit app, so they say so and
  // count as run. React: the snippet is rendered live in the same kind of sandboxed frame (src/lib/runner/react.ts), a child
  // component the lesson doesn't show becomes a labelled placeholder. `onran` fires once the learner has seen the result.
  import { onDestroy } from 'svelte';
  import { InkButton } from '../ui';
  import { SqlSession, type SqlRun } from '../runner/sql';
  import SqlResults from '../ide/SqlResults.svelte';
  import { compileApp, mountApp, svelteRuntime, SvelteCompileError, type MountHandle } from '../runner/svelte';
  import type { RunLine } from '../runner/sandbox';
  import { compileReactApp, mountReactApp, reactRuntime, ReactCompileError, type ReactMountHandle } from '../runner/react';
  import { isNative, isPython, isReact, isRust, type BuildRun, type Language } from '../types';
  import NativeRun from './NativeRun.svelte';
  import PyRun from './PyRun.svelte';
  import RustRun from './RustRun.svelte';

  let {
    language,
    snippet,
    onran,
    files = {},
    stdin,
    build,
    online,
  }: {
    language: Language;
    snippet: string;
    onran: () => void;
    files?: Record<string, string>;
    /** C, C++ and Python: the input the step declares (an input box starts with it). */
    stdin?: string;
    /** C, C++ and Python: the run the content build recorded, shown when no toolchain or runtime is installed. */
    build?: BuildRun;
    /** C, C++ and Python: a clicked compiler message or traceback line asks the page to show this line. */
    online?: (line: number) => void;
  } = $props();

  /** C and C++ snippets run through NativeRun (the runner registry); js has its own components, svelte and sql run here. */
  const native = $derived(isNative(language));
  /** Python snippets run through PyRun (the same registry). */
  const python = $derived(isPython(language));

  /** SvelteKit route/server files: the snippet starts with a `// src/...` file header instead of markup. */
  const isKitSnippet = (s: string) => /^\s*\/\/\s*src\//.test(s);
  const kit = $derived(language === 'svelte' && isKitSnippet(snippet));
  $effect(() => {
    if (kit) onran();
  });

  let busy = $state(false);
  let sqlRun = $state<SqlRun | null>(null);
  let lines = $state<RunLine[]>([]);
  let note = $state<string | null>(null);
  let preview = $state<HTMLDivElement>();
  let handle: MountHandle | ReactMountHandle | null = null;
  /** React snippets render like Svelte ones: in a live preview frame. */
  const react = $derived(isReact(language));
  let session: SqlSession | null = null;
  onDestroy(() => {
    handle?.stop();
    session?.dispose();
  });

  async function run() {
    busy = true;
    try {
      if (language === 'sql') {
        lines = [];
        sqlRun = null;
        session?.dispose();
        session = new SqlSession();
        sqlRun = await session.run(snippet);
      } else if (react) {
        handle?.stop();
        lines = [];
        const [runtime, app] = await Promise.all([reactRuntime(), compileReactApp({ files, entry: { path: 'App.jsx', source: snippet }, placeholders: true })]);
        note = app.placeholders.length ? `${app.placeholders.join(', ')} is not part of the lesson, so a labelled placeholder stands in for it.` : null;
        handle = mountReactApp(preview!, app, runtime.modules, undefined, (l) => (lines = [...lines, l]), (why) => (note = why));
        await handle.ready;
      } else {
        handle?.stop();
        lines = [];
        const runtime = await svelteRuntime();
        const app = await compileApp({ files, entry: { path: 'App.svelte', source: snippet }, placeholders: true });
        note = app.placeholders.length ? `${app.placeholders.join(', ')} is not part of the lesson, so a labelled placeholder stands in for it.` : null;
        handle = mountApp(preview!, app, runtime.modules, undefined, (l) => (lines = [...lines, l]), (why) => (note = why));
        const r = await handle.ready;
        // A consumer of context mounted on its own has no ancestor providing it: say so, it's the lesson's point.
        if ((r === 'error' || lines.some((l) => l.level === 'error')) && /getContext\(/.test(snippet))
          note = 'Mounted on its own, this component has no ancestor that called setContext, so getContext returns undefined: context only reaches components inside the provider’s tree.';
      }
    } catch (e) {
      if (language === 'sql') {
        // A SQL mistake comes back as a result; getting here means the database in the browser failed.
        console.error('SQL snippet failed:', e);
        lines = [{ level: 'error', text: "The database in your browser couldn't run this snippet. Try again, or reload the page if it keeps happening." }];
      } else {
        const where = (e instanceof SvelteCompileError || e instanceof ReactCompileError) && e.line ? ` (line ${e.line})` : '';
        lines = [{ level: 'error', text: `${e instanceof Error ? e.message : String(e)}${where}` }];
      }
    } finally {
      busy = false;
      onran();
    }
  }
</script>

{#if kit}
  <p class="prose" data-testid="kit-note">
    This snippet is part of a SvelteKit 3 app (route and server files), so it runs inside SvelteKit, not on its own: the
    framework calls these functions for a request. Every check in this lesson was verified in a real SvelteKit 3 app. Read
    the code with the mental model above, then try the checks; the Experiment console below runs plain Svelte components.
  </p>
{:else if native}
  <NativeRun {language} {snippet} {onran} {stdin} {build} {online} />
{:else if python}
  <PyRun {snippet} {onran} {stdin} {build} {online} />
{:else if isRust(language)}
  <RustRun {onran} {build} {online} />
{:else}
  <div><InkButton onclick={run} disabled={busy}>{busy ? 'Running…' : language === 'svelte' || react ? 'Render the snippet' : 'Run the snippet'}</InkButton></div>
  {#if language === 'sql' && sqlRun}
    <SqlResults run={sqlRun} label="Snippet results" />
  {:else if language === 'svelte' || react}
    <div class="preview" bind:this={preview} data-testid="snippet-preview"></div>
    {#if note}<p class="note" role="status">{note}</p>{/if}
  {/if}
  {#if lines.length}
    <pre class="out" role={lines.some((l) => l.level === 'error') ? 'alert' : undefined} data-testid="run-output">{#each lines as l, i (i)}{l.level === 'error' ? 'error ' : l.level === 'warn' ? 'warning ' : ''}{l.text}{i < lines.length - 1 ? '\n' : ''}{/each}</pre>
  {/if}
{/if}

<style>
  .preview:not(:empty) {
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    background: #fff;
    margin-top: 8px;
  }
  .note {
    margin: 6px 0 0;
    font-size: 14px;
    border-left: 4px solid var(--info);
    padding: 2px 8px;
  }
  .out {
    margin: 6px 0 0;
    padding: 6px 10px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    background: var(--code-background);
    color: var(--code-text);
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 13px;
    white-space: pre-wrap;
  }
</style>
