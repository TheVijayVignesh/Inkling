<script lang="ts">
  // Console (spec §8.1): runs what you type in the sandbox. Each run starts fresh (no state carries over).
  // With "Import repo files" on, the code runs as an ES module at the repo root, so it can import './src/…' (or
  // require it, for CommonJS repos). JavaScript only in M8: Svelte and SQL consoles arrive with their tracks (M9),
  // and this panel says so rather than failing silently.
  import { runCode, type RunResult } from '../runner/sandbox';
  import RunOutput from '../lesson/RunOutput.svelte';
  import { consoleSupport } from './consoleSupport';

  let {
    files,
    language = 'js',
    example,
  }: { files?: Record<string, string>; language?: string; example?: string } = $props();
  const support = $derived(files ? consoleSupport(files) : null);
  let useRepo = $state(true);
  let code = $state('');
  let running = $state(false);
  let history = $state<{ code: string; result: RunResult }[]>([]);
  const sample = $derived(example ?? (support?.example || 'console.log([1, 2, 3].map((n) => n * 2))'));

  async function run() {
    if (!code.trim() || running) return;
    running = true;
    const src = code;
    const result = await runCode(src, useRepo && files ? { modules: files } : {});
    history = [...history, { code: src, result }].slice(-20);
    running = false;
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      run();
    }
  }
</script>

{#if language !== 'js'}
  <div class="console" data-testid="console-unavailable">
    <p class="soon" role="status">
      The {language === 'sql' ? 'SQL' : 'Svelte'} console arrives with the {language === 'sql' ? 'SQL' : 'Svelte'} track in M9:
      {language === 'sql' ? 'a PostgreSQL engine in the page to run queries against the repo’s schema.' : 'components compiled and rendered in the sandbox.'}
      Until then you can read and search the code here; nothing runs.
    </p>
  </div>
{:else}
  <div class="console">
    <details class="help" data-testid="console-help">
      <summary>How to use the console</summary>
      <ul>
        <li>Type JavaScript and press <strong>Run</strong> (or <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Enter</kbd>). Use <code>console.log(…)</code> to see values; objects and arrays print in full.</li>
        <li>Each run starts fresh: nothing carries over from the previous run, so put setup and the check in one run.</li>
        {#if files}
          <li>
            With <strong>Import repo files</strong> on, your code runs at the repo root: import a file by its path, for example
            <code>{support?.example || "import { fn } from './src/index.js';"}</code>{#if support?.commonJs}, or <code>require</code> it (this repo uses CommonJS){/if}.
            Change nothing in the repo: your run uses the files as they are.
          </li>
        {/if}
        <li>Output shows each console call on its own line. Warnings and errors are labelled; an uncaught error ends the run, and its message is the last line.</li>
        <li>Runs are sandboxed: no network or storage, and a 3-second limit. Use the console to test a hypothesis before you answer.</li>
      </ul>
    </details>
    {#if support?.packages.length}
      <p class="limits" data-testid="console-limits">
        This repo also uses npm packages or Node built-ins ({support.packages.slice(0, 6).join(', ')}{support.packages.length > 6 ? ', …' : ''}) that the
        console cannot load, so files that need them won’t run here; loading packages arrives in M9. Plain JavaScript and the
        repo’s other files work.
      </p>
    {/if}
    <div class="runs" aria-live="polite">
      {#each history as h, i (i)}
        <div class="run">
          <pre class="src" aria-label="Code run {i + 1}">{h.code}</pre>
          <RunOutput result={h.result} label="Output of run {i + 1}" />
        </div>
      {:else}
        <p class="empty">
          Type JavaScript and press Run (Mod+Enter). Runs are sandboxed: no network, no access to your progress, 3 s limit. Each run
          starts fresh.{#if files} With “Import repo files” on, try <code>{support?.example}</code>{/if}
        </p>
      {/each}
    </div>
    <div class="input-row">
      <label class="visually-hidden" for="console-input">JavaScript to run</label>
      <textarea id="console-input" rows="3" bind:value={code} {onkeydown} spellcheck="false" placeholder={sample}></textarea>
      <div class="buttons">
        <button type="button" class="run-btn" onclick={run} disabled={running || !code.trim()}>{running ? 'Running…' : 'Run'}</button>
        <button type="button" onclick={() => (history = [])} disabled={!history.length}>Clear</button>
      </div>
    </div>
    {#if files}
      <label class="repo-toggle"><input type="checkbox" bind:checked={useRepo} /> Import repo files (runs as an ES module)</label>
    {/if}
  </div>
{/if}

<style>
  .console {
    display: flex;
    flex-direction: column;
    gap: 6px;
    height: 100%;
    min-height: 0;
  }
  .runs {
    flex: 1;
    min-height: 0;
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
  .limits,
  .soon {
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
    font-size: 13px;
    display: flex;
    gap: 6px;
    align-items: center;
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
    flex-direction: column;
    gap: 6px;
  }
  button {
    font: inherit;
    font-size: 14px;
    color: var(--on-fill);
    background: var(--info);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 3px 12px;
    cursor: pointer;
  }
  .run-btn {
    color: var(--on-fill);
    background: var(--reward);
  }
  button:disabled {
    color: var(--ink);
    background: var(--panel);
    border-style: dashed;
    cursor: not-allowed;
  }
</style>
