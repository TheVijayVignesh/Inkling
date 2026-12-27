<script lang="ts">
  // "Run it" for C and C++ lesson snippets (E5). The code is compiled and run by the runner behind `registry.ts`. With no
  // toolchain in the build, the run the content build recorded is shown instead, with a note, and the part counts as read
  // (`onran`). With a toolchain that is not downloaded yet, the first Run downloads it once (progress shown).
  // A snippet that lists several files (`// name.c`, `// name.h`) runs as those files. `stdin` (declared by the step) gives
  // an input box that starts with that text. `online` is called with the line a clicked diagnostic points to.
  import { runtimeStored } from '../runner/runtimeStored.svelte';
  import { onDestroy, onMount } from 'svelte';
  import { InkButton } from '../ui';
  import { runnerFor } from '../runner/registry';
  import { runSnippetFlow } from './nativeRunFlow';
  import { TRACK_META, type BuildRun, type Language } from '../types';
  import { buildView, toolsNote, type NativeView } from './cOutput';
  import { nativeListing } from './snippet';
  import CRunOutput from './CRunOutput.svelte';

  let {
    language,
    snippet,
    onran,
    stdin,
    build,
    online,
  }: { language: Language; snippet: string; onran: () => void; stdin?: string; build?: BuildRun; online?: (line: number) => void } = $props();

  const listing = $derived(nativeListing(snippet));
  const runner = $derived(runnerFor(language));
  /** Bumped after the toolchain changes state (the runner's status is not reactive). */
  let epoch = $state(0);
  const status = $derived.by(() => {
    void epoch;
    return runner?.status() ?? 'unavailable';
  });
  const available = $derived(status !== 'unavailable');
  const entry = $derived(listing ? (listing.mains[0] ?? Object.keys(listing.files)[0]) : TRACK_META[language].entry);

  let busy = $state(false);
  let progress = $state<{ done: number; total: number } | null>(null);
  let view = $state<NativeView | null>(null);
  // svelte-ignore state_referenced_locally
  let input = $state(stdin ?? '');

  // Nothing to run: the recorded run (if any) is what the learner sees, and the part counts as read.
  const recorded = $derived(buildView(build, { offsets: listing?.offsets, entry }));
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
      const v = await runSnippetFlow({
        language,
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

  const stored = $derived(runtimeStored.has('clang'));
  const note = $derived(toolsNote(status, stored));
  const pct = $derived(progress && progress.total ? Math.round((100 * progress.done) / progress.total) : null);
</script>

<div class="native-run" data-testid="native-run" data-runner={status}>
  {#if !available}
    <p class="prose note" data-testid="native-note">{note}</p>
    {#if recorded}
      <CRunOutput view={recorded} {online} label="Output recorded at build time" />
    {/if}
  {:else}
    {#if stdin !== undefined}
      <label class="field" for="native-stdin">Input (stdin)</label>
      <textarea id="native-stdin" rows="2" bind:value={input} spellcheck="false" data-testid="native-stdin"></textarea>
    {/if}
    <div class="row">
      <InkButton onclick={run} disabled={busy} data-testid="native-run-button">
        {busy ? (status === 'downloading' ? (stored ? 'Starting…' : 'Downloading…') : 'Running…') : status === 'cold' && !stored ? 'Download the C tools and run' : view ? 'Run again' : 'Run the snippet'}
      </InkButton>
    </div>
    {#if note && !view}<p class="prose note" data-testid="native-note">{note}</p>{/if}
    {#if progress}
      <p class="prose note" role="status" data-testid="native-progress">Downloading the C tools{pct !== null ? `: ${pct}%` : '…'}</p>
    {:else if busy && status !== 'cold'}
      <p class="prose note" role="status" data-testid="native-running">Compiling and running…</p>
    {/if}
    {#if view}<CRunOutput {view} {online} />{/if}
  {/if}
</div>

<style>
  .native-run {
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
