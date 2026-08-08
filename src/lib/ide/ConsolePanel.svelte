<script lang="ts">
  // JS console (spec §8.1): runs what you type in the sandbox. Each run starts fresh (no state carries over).
  // With "Import repo files" on, the code runs as an ES module at the repo root, so it can import './src/…'.
  import { runCode, type RunResult } from '../runner/sandbox';
  import RunOutput from '../lesson/RunOutput.svelte';

  let { files }: { files?: Record<string, string> } = $props();
  let useRepo = $state(true);
  let code = $state('');
  let running = $state(false);
  let history = $state<{ code: string; result: RunResult }[]>([]);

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

<div class="console">
  <div class="runs" aria-live="polite">
    {#each history as h, i (i)}
      <div class="run">
        <pre class="src" aria-label="Code run {i + 1}">{h.code}</pre>
        <RunOutput result={h.result} label="Output of run {i + 1}" />
      </div>
    {:else}
      <p class="empty">
        Type JavaScript and press Run (Mod+Enter). Runs are sandboxed: no network, no access to your progress, 3 s limit. Each run
        starts fresh. With “Import repo files” on, try <code>import {'{'} formatPrice {'}'} from './src/format.js';</code>
      </p>
    {/each}
  </div>
  <div class="input-row">
    <label class="visually-hidden" for="console-input">JavaScript to run</label>
    <textarea id="console-input" rows="3" bind:value={code} {onkeydown} spellcheck="false" placeholder="console.log([1, 2, 3].map((n) => n * 2))"></textarea>
    <div class="buttons">
      <button type="button" class="run-btn" onclick={run} disabled={running || !code.trim()}>{running ? 'Running…' : 'Run'}</button>
      <button type="button" onclick={() => (history = [])} disabled={!history.length}>Clear</button>
    </div>
  </div>
  {#if files}
    <label class="repo-toggle"><input type="checkbox" bind:checked={useRepo} /> Import repo files (runs as an ES module)</label>
  {/if}
</div>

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
