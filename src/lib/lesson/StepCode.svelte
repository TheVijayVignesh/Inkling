<script lang="ts">
  // A small code sample inside a lesson step (M10), with its own Run: JS output, SQL results or a live Svelte render.
  import { InkButton } from '../ui';
  import SnippetView from './SnippetView.svelte';
  import RunOutput from './RunOutput.svelte';
  import SnippetRun from './SnippetRun.svelte';
  import { runSnippet } from './snippet';
  import type { RunResult } from '../runner/sandbox';
  import { hasRuntime, type BuildRun, type Language } from '../types';

  let {
    code,
    lang,
    label,
    files,
    run: build,
    stdin,
  }: { code: string; lang: Language; label: string; files?: Record<string, string>; run?: BuildRun; stdin?: string } = $props();
  /** C, C++ and Python: the line a clicked compiler message or traceback line points to, marked in the code above the output. */
  let mark = $state<number[]>([]);
  let result = $state<RunResult | null>(null);
  let busy = $state(false);
  // Several ES module files shown together can't run as one snippet; their output is verified by the content build.
  const modules = $derived(lang === 'js' && /^\s*(import|export)\s/m.test(code));

  async function run() {
    busy = true;
    result = await runSnippet(code);
    busy = false;
  }
</script>

<div class="step-code">
  <SnippetView {code} {label} {lang} runLines={mark} />
  {#if modules}
    <p class="prose note" data-testid="modules-note">These files are ES modules, so they only run together inside an app, not here. The output described above was checked by running them as modules.</p>
  {:else if lang === 'js'}
    <div><InkButton variant="secondary" onclick={run} disabled={busy}>{busy ? 'Running…' : result ? 'Run again' : 'Run'}</InkButton></div>
    {#if result}<RunOutput {result} />{/if}
  {:else if hasRuntime(lang)}
    <SnippetRun language={lang} snippet={code} {stdin} {build} online={(l) => (mark = [l])} onran={() => {}} />
  {:else}
    <SnippetRun language={lang} snippet={code} {files} onran={() => {}} />
  {/if}
</div>

<style>
  .note {
    margin: 0;
    font-size: 14px;
  }
  .step-code {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
</style>
