<script lang="ts">
  // "Run it" for Python lesson snippets (ENGINE-PY-2). The code runs as `main.py` in Pyodide (CPython on WebAssembly), behind
  // `registry.ts`. With no runtime in the build, the run the content build recorded is shown instead, with a note, and the part
  // counts as read (`onran`). With a runtime that is not downloaded yet, the first Run downloads it once (progress shown).
  // `stdin` (declared by the step) gives an input box that starts with that text. `online` is called with the line a clicked
  // traceback frame in `main.py` points to.
  import { runtimeStored } from '../runner/runtimeStored.svelte';
  import { onDestroy, onMount } from 'svelte';
  import { InkButton } from '../ui';
  import { runnerFor } from '../runner/registry';
  import { runPySnippetFlow } from './pyRunFlow';
  import type { BuildRun } from '../types';
  import { recordedView, runtimeNote, type PyView } from './pyOutput';
  import PyRunOutput from './PyRunOutput.svelte';

  let {
    snippet,
    onran,
    stdin,
    build,
    online,
  }: { snippet: string; onran: () => void; stdin?: string; build?: BuildRun; online?: (line: number) => void } = $props();

  const runner = $derived(runnerFor('py'));
  /** Bumped after the runtime changes state (the runner's status is not reactive). */
  let epoch = $state(0);
  const status = $derived.by(() => {
    void epoch;
    return runner?.status() ?? 'unavailable';
  });
  const available = $derived(status !== 'unavailable');

  let busy = $state(false);
  let progress = $state<{ done: number; total: number } | null>(null);
  let view = $state<PyView | null>(null);
  // svelte-ignore state_referenced_locally
  let input = $state(stdin ?? '');

  // Nothing to run: the recorded run (if any) is what the learner sees, and the part counts as read.
  const recorded = $derived(recordedView(build));
  $effect(() => {
    if (!available) onran();
  });

  let mounted = true;
  onDestroy(() => (mounted = false));
  onMount(() => {
    epoch++;
  });

  async function run() {
    if (busy || !runner) return;
    busy = true;
    try {
      const v = await runPySnippetFlow({
        snippet,
        stdin: stdin !== undefined ? input : undefined,
        onProgress: (done, total) => (progress = { done, total }),
        onState: () => {
          progress = runner.status() === 'ready' ? null : (progress ?? { done: 0, total: 0 });
          epoch++;
        },
      });
      if (mounted) view = v;
    } finally {
      progress = null;
      busy = false;
      onran();
    }
  }

  const stored = $derived(runtimeStored.has('python'));
  const note = $derived(runtimeNote(status, stored));
  const pct = $derived(progress && progress.total ? Math.min(100, Math.round((100 * progress.done) / progress.total)) : null);
</script>

<div class="py-run" data-testid="py-run" data-runner={status}>
  {#if !available}
    <p class="prose note" data-testid="py-note">{note}</p>
    {#if recorded}
      <PyRunOutput view={recorded} online={online ? (_f, l) => online(l) : undefined} label="Output recorded at build time" />
    {/if}
  {:else}
    {#if stdin !== undefined}
      <label class="field" for="py-stdin">Input (stdin)</label>
      <textarea id="py-stdin" rows="2" bind:value={input} spellcheck="false" data-testid="py-stdin"></textarea>
    {/if}
    <div class="row">
      <InkButton onclick={run} disabled={busy} data-testid="py-run-button">
        {busy ? (status === 'downloading' ? (stored ? 'Starting…' : 'Downloading…') : 'Running…') : status === 'cold' && !stored ? 'Download Python and run' : view ? 'Run again' : 'Run the snippet'}
      </InkButton>
    </div>
    {#if note && !view}<p class="prose note" data-testid="py-note">{note}</p>{/if}
    {#if progress}
      <p class="prose note" role="status" data-testid="py-progress">Downloading Python{pct !== null ? `: ${pct}%` : '…'}</p>
    {:else if busy && status !== 'cold'}
      <p class="prose note" role="status" data-testid="py-running">Running…</p>
    {/if}
    {#if view}<PyRunOutput {view} online={online ? (file, l) => file === 'main.py' && online(l) : undefined} />{/if}
  {/if}
</div>

<style>
  .py-run {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .note {
    margin: 0;
    font-size: 14px;
    border-left: 4px solid var(--info);
    padding: 2px 8px;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  .field {
    font-size: 14px;
    font-weight: 700;
  }
  textarea {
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
</style>
