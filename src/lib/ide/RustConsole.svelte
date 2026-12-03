<script lang="ts">
  // Rust console. Rust does not run in the browser (docs/DECISIONS.md, 2026-11-09), so this console shows what the content build
  // saw when it ran the repo with cargo (natively, offline, the pinned toolchain): one tab per recorded command (`cargo run`,
  // `cargo test`, …) with the compiler's messages, stdout, stderr and the exit code. A compiler message or a panic location jumps to
  // that file and line in the editor. In a lesson there is no repo: the console says how to run the snippet yourself.
  import type { Repo } from '../types';
  import { recordedRunView } from '../lesson/rustOutput';
  import RustRunOutput from '../lesson/RustRunOutput.svelte';
  import { InkButton } from '../ui';

  let {
    repo,
    snippet,
    onopen,
  }: {
    repo?: Repo;
    snippet?: string;
    /** The Study: show this file and line in the editor. */
    onopen?: (file: string, line: number) => void;
  } = $props();

  const runs = $derived(repo?.recorded ?? []);
  let pick = $state(0);
  const run = $derived(runs[Math.min(pick, runs.length - 1)]);
  const view = $derived(run ? recordedRunView(run) : null);
  let copied = $state(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet ?? '');
      copied = true;
    } catch {
      copied = false;
    }
  }
</script>

<div class="console rust-console" data-testid="rust-console">
  <details class="help">
    <summary>How to use the console</summary>
    <ul>
      <li>Rust does not run in your browser. When this {repo ? 'repo' : 'lesson'} was built, the real Rust compiler compiled and ran it, and this console shows exactly what it printed.</li>
      {#if repo}
        <li>Each tab is one command run in the crate's folder. Click a <code>--&gt; src/…:line</code> line or a panic's location to jump there{onopen ? ' in the editor' : ''}.</li>
        <li>To try a change, copy the crate to your machine and run the same command with Rust installed (<code>rustup</code>, then <code>cargo run</code>).</li>
      {:else}
        <li>To experiment, save the snippet as <code>src/main.rs</code> in a new crate (<code>cargo new try-it</code>) and run <code>cargo run</code>, or paste it into the Rust Playground.</li>
      {/if}
    </ul>
  </details>
  {#if repo}
    {#if runs.length > 1}
      <div class="tabs" role="tablist" aria-label="Recorded commands">
        {#each runs as r, i (r.command)}
          <button type="button" role="tab" aria-selected={i === pick} class:on={i === pick} onclick={() => (pick = i)} data-testid="rustc-tab"><code>{r.command}</code></button>
        {/each}
      </div>
    {/if}
    <div class="result" aria-live="polite">
      {#if view}
        <RustRunOutput {view} online={onopen ? (file, l) => onopen(file, l) : undefined} />
      {:else}
        <p class="limits" data-testid="rustc-none">No run of this repo was recorded.</p>
      {/if}
    </div>
  {:else}
    <div class="row">
      <InkButton size="sm" onclick={copy} disabled={!snippet} data-testid="rustc-copy">{copied ? 'Copied' : 'Copy the snippet'}</InkButton>
    </div>
  {/if}
</div>

<style>
  .console {
    height: 100%;
    min-height: 0;
    overflow: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .help {
    font-size: 14px;
  }
  .help ul {
    margin: 4px 0 0;
    padding-left: 20px;
  }
  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .tabs button {
    font: inherit;
    font-size: 13px;
    padding: 3px 10px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    background: var(--panel);
    color: var(--ink);
    cursor: pointer;
  }
  .tabs button.on {
    background: var(--ink);
    color: var(--panel);
  }
  .tabs button:focus-visible {
    outline: 2px solid var(--ink);
    outline-offset: 2px;
  }
  .result {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .limits {
    margin: 0;
    font-size: 14px;
  }
  .row {
    display: flex;
    gap: 8px;
  }
</style>
