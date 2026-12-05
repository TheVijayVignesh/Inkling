<script lang="ts">
  // "Run it" for Rust lesson code. Rust does not run in the browser (docs/DECISIONS.md, 2026-11-09): the content build compiled and
  // ran this exact code with the pinned rustc and recorded the result (`build`). The button reveals that record, so the learner can
  // still guess first; the part counts as read once it is shown (`onran`). `online` is called with the line a compiler message or
  // a panic points to, so the page can mark it.
  import { InkButton } from '../ui';
  import type { BuildRun } from '../types';
  import { rustView } from './rustOutput';
  import RustRunOutput from './RustRunOutput.svelte';

  let { onran, build, online }: { onran: () => void; build?: BuildRun; online?: (line: number) => void } = $props();

  let shown = $state(false);
  const view = $derived(build ? rustView(build) : null);
  // Nothing was recorded (code that is only read): there is nothing to reveal, so the part counts as read.
  $effect(() => {
    if (!build) onran();
  });

  function show() {
    shown = true;
    onran();
  }
</script>

<div class="rust-run" data-testid="rust-run">
  {#if !view}
    <p class="prose note" data-testid="rust-note">This code is for reading: it was not compiled for the lesson.</p>
  {:else if !shown}
    <div class="row">
      <InkButton onclick={show} data-testid="rust-show">{view.state === 'compile-error' ? 'Show what the compiler said' : 'Show the run'}</InkButton>
      <span class="hint">Compiled and run with {build?.std} when this lesson was built.</span>
    </div>
  {:else}
    <RustRunOutput {view} online={online ? (file, l) => file === 'main.rs' && online(l) : undefined} label="Output recorded at build time" />
  {/if}
</div>

<style>
  .rust-run {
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
  .hint {
    font-size: 13px;
    color: var(--muted);
  }
</style>
