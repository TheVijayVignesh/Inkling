<script lang="ts">
  // Console (spec §8.1): runs what you type in the sandbox. Each run starts fresh (no state carries over).
  // With "Import repo files" on, the code runs as an ES module at the repo root, so it can import './src/…' (or
  // require it, for CommonJS repos). Svelte and SQL repos and lessons get their own consoles (M9): SqlConsole
  // (PostgreSQL in the browser) and SvelteConsole (components compiled and mounted in the sandbox); React repos and lessons get
  // ReactConsole (JSX/TSX rendered on React's development build in the sandbox).
  import { runCode, type RunResult } from '../runner/sandbox';
  import type { Repo } from '../types';
  import SqlConsole from './SqlConsole.svelte';
  import SvelteConsole from './SvelteConsole.svelte';
  import ReactConsole from './ReactConsole.svelte';
  import RunOutput from '../lesson/RunOutput.svelte';
  import { consoleSupport } from './consoleSupport';
  import { loadVendor } from '../runner/vendor';
  import { InkButton } from '../ui';
  import { modEnter } from './keys';
  import { nativeLanguage, pythonLanguage } from '../runner/registry';
  import CConsole from './CConsole.svelte';
  import PyConsole from './PyConsole.svelte';
  import RustConsole from './RustConsole.svelte';

  let {
    files,
    language = 'js',
    example,
    repo,
    snippet,
    onopen,
  }: {
    files?: Record<string, string>;
    language?: string;
    example?: string;
    /** The Study's repo: SQL setup files, npm packages, transpiled TypeScript. */
    repo?: Repo;
    /** A lesson's snippet, offered as a starting point (Svelte, SQL). */
    snippet?: string;
    /** The Study: show a file and line in the editor (C and C++ compiler messages jump there). */
    onopen?: (file: string, line: number) => void;
  } = $props();
  // C and C++ repos and lessons get CConsole (E6): they never fall through to the JavaScript console.
  const native = $derived(nativeLanguage(language));
  const support = $derived(files ? consoleSupport(files) : null);
  // npm packages and Node stand-ins bundled for this repo (M9), and the ones it uses that still can't load here.
  const bundled = $derived(repo?.packages ?? []);
  const missing = $derived((support?.packages ?? []).filter((p) => !bundled.includes(p)));
  let useRepo = $state(true);
  let code = $state('');
  let running = $state(false);
  let history = $state<{ code: string; result: RunResult }[]>([]);
  const sample = $derived(example ?? (support?.example || 'console.log([1, 2, 3].map((n) => n * 2))'));

  async function run() {
    if (!code.trim() || running) return;
    running = true;
    const src = code;
    let result: RunResult;
    try {
      const vendor = useRepo && files && bundled.length && repo ? await loadVendor(repo.language, repo.id) : undefined;
      result = await runCode(src, useRepo && files ? { modules: files, vendor } : {});
    } catch (e) {
      result = { lines: [{ level: 'error', text: e instanceof Error ? e.message : String(e) }], output: '', status: 'error', ms: 0 };
    }
    history = [...history, { code: src, result }].slice(-20);
    running = false;
  }

  // Show the newest output from its top (not the code echoed above it), and an error with where it was thrown even when the
  // run is taller than the output area.
  let runsEl = $state<HTMLDivElement>();
  $effect(() => {
    if (!history.length || !runsEl) return;
    const last = runsEl.lastElementChild;
    (last?.querySelector('[data-testid="run-output"]') ?? last)?.scrollIntoView({ block: 'start' });
    [...(last?.querySelectorAll('[data-testid="run-where"], .line.error') ?? [])].pop()?.scrollIntoView({ block: 'nearest' });
  });

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      run();
    }
  }
</script>

{#if language === 'sql'}
  <SqlConsole {files} setup={repo?.setup ?? []} {snippet} />
{:else if language === 'svelte'}
  <SvelteConsole {files} {repo} {snippet} {onopen} />
{:else if language === 'react'}
  <ReactConsole {files} {repo} {snippet} {onopen} />
{:else if native}
  <CConsole language={native} {files} {repo} {snippet} {onopen} />
{:else if pythonLanguage(language)}
  <PyConsole {files} {repo} {snippet} {onopen} />
{:else if language === 'rust'}
  <RustConsole {repo} {snippet} {onopen} />
{:else}
  <div class="console">
    <div class="top">
      <details class="help" data-testid="console-help">
        <summary>How to use the console</summary>
        <ul>
          <li>Type JavaScript and press <strong>Run</strong> (or <kbd>{modEnter}</kbd>). Use <code>console.log(…)</code> to see values; objects and arrays print in full.</li>
          <li>Each run starts fresh: nothing carries over from the previous run, so put setup and the check in one run.</li>
          {#if files}
            <li>
              With <strong>Import repo files</strong> on, your code runs at the repo root: import a file by its path, for example
              <code>{support?.example || "import { fn } from './src/index.js';"}</code>{#if support?.commonJs}, or <code>require</code> it (this repo uses CommonJS){/if}.
              Change nothing in the repo: your run uses the files as they are.
            </li>
          {/if}
          <li>Output shows each console call on its own line. Warnings and errors are labelled; an uncaught error ends the run, and its message is the last line; below it, the file and line where it was thrown.</li>
          <li>Runs are sandboxed: no network or storage, and a 3-second limit. Use the console to test a hypothesis before you answer.</li>
        </ul>
      </details>
      {#if files}
        <label class="repo-toggle"><input type="checkbox" bind:checked={useRepo} /> Import repo files (runs as an ES module)</label>
      {/if}
    </div>
    {#if bundled.length}
      <p class="limits" data-testid="console-packages">
        Bundled for this console: {bundled.join(', ')} (Node built-ins are browser stand-ins: no file system, so use in-memory options;
        <code>Buffer</code> and <code>process</code> are global). {#if missing.length}Not available here: {missing.join(', ')}, so files that need them won’t run.{/if}
      </p>
    {:else if support?.packages.length}
      <p class="limits" data-testid="console-limits">
        This repo also uses npm packages or Node built-ins ({support.packages.slice(0, 6).join(', ')}{support.packages.length > 6 ? ', …' : ''}) that the
        console cannot load, so files that need them won’t run here. Plain JavaScript and the repo’s other files work.
      </p>
    {/if}
    <div class="runs" aria-live="polite" bind:this={runsEl}>
      {#each history as h, i (i)}
        <div class="run">
          <pre class="src" aria-label="Code run {i + 1}">{h.code}</pre>
          <RunOutput result={h.result} label="Output of run {i + 1}" {onopen} />
        </div>
      {:else}
        <p class="empty">
          Type JavaScript and press Run ({modEnter}). Runs are sandboxed: no network, no access to your progress, 3 s limit. Each run
          starts fresh.{#if files} With “Import repo files” on{#if support?.example}, try <code>{support.example}</code>{/if}.{/if}
        </p>
      {/each}
    </div>
    <div class="input-row">
      <label class="visually-hidden" for="console-input">JavaScript to run</label>
      <textarea id="console-input" rows="2" bind:value={code} {onkeydown} spellcheck="false" placeholder={sample}></textarea>
      <div class="buttons">
        <InkButton size="sm" variant="primary" onclick={run} disabled={running || !code.trim()}>{running ? 'Running…' : 'Run'}</InkButton>
        <InkButton size="sm" onclick={() => (history = [])} disabled={!history.length}>Clear</InkButton>
      </div>
    </div>
  </div>
{/if}

<style>
  .console {
    display: flex;
    flex-direction: column;
    gap: 6px;
    height: 100%;
    min-height: 0;
    /* A panel too short for everything scrolls as a whole instead of squeezing the output to nothing. */
    overflow: auto;
  }
  .top {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 12px;
    align-items: flex-start;
  }
  .top .help {
    flex: 1 1 260px;
    min-width: 0;
  }
  /* The output is the flexible part: it takes what the panel has left, never less than a few lines, and scrolls. */
  .runs {
    flex: 1 0 96px;
    overflow: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .src {
    margin: 0 0 2px;
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 13px;
    color: var(--muted);
    white-space: pre-wrap;
  }
  .src::before {
    content: '› ';
  }
  .help {
    font-size: 14px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    padding: 4px 10px;
    background: var(--panel);
  }
  .help summary {
    cursor: pointer;
    font-weight: 700;
  }
  .help ul {
    margin: 6px 0 4px;
    padding-left: 18px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .help code {
    font-family: var(--font-code);
    font-weight: 400;
  }
  .limits {
    margin: 0;
    font-size: 14px;
    border-left: 4px solid var(--info);
    padding: 4px 10px;
  }
  .empty {
    margin: 0;
    font-size: 14px;
    color: var(--muted);
  }
  .repo-toggle {
    flex: none;
    font-size: 13px;
    display: flex;
    gap: 6px;
    align-items: center;
    padding: 5px 0;
  }
  .empty code {
    font-family: var(--font-code);
    font-weight: 400;
  }
  .input-row {
    display: flex;
    gap: 8px;
    align-items: stretch;
  }
  textarea {
    flex: 1;
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 14px;
    padding: 6px 8px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    resize: vertical;
    color: var(--code-text);
    background: var(--code-background);
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    align-content: flex-start;
    gap: 6px;
  }
</style>
