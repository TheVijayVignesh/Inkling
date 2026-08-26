<script lang="ts">
  // A small code sample inside a lesson step (M10), with its own Run: JS output, SQL results or a live Svelte render.
  import { InkButton } from '../ui';
  import SnippetView from './SnippetView.svelte';
  import RunOutput from './RunOutput.svelte';
  import SnippetRun from './SnippetRun.svelte';
  import { runSnippet } from './snippet';
  import type { RunResult } from '../runner/sandbox';
  import type { Language } from '../types';

  let { code, lang, label }: { code: string; lang: Language; label: string } = $props();
  let result = $state<RunResult | null>(null);
  let busy = $state(false);

  async function run() {
    busy = true;
    result = await runSnippet(code);
    busy = false;
  }
</script>

<div class="step-code">
  <SnippetView {code} {label} {lang} />
  {#if lang === 'js'}
    <div><InkButton variant="secondary" onclick={run} disabled={busy}>{busy ? 'Running…' : result ? 'Run again' : 'Run'}</InkButton></div>
    {#if result}<RunOutput {result} />{/if}
  {:else}
    <SnippetRun language={lang} snippet={code} onran={() => {}} />
  {/if}
</div>

<style>
  .step-code {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
</style>
