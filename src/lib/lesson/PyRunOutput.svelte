<script lang="ts">
  // The result of running Python: a one-line state, stdout, stderr (a traceback whose learner frames jump to their line when the
  // page can show it), the exit code and the timing. The data comes from `pyOutput.ts`; nothing here decides anything.
  import type { PyView } from './pyOutput';

  let { view, online, label = 'Output panel' }: { view: PyView; online?: (file: string, line: number) => void; label?: string } = $props();
  const failed = $derived(['exception', 'crash', 'timeout', 'truncated'].includes(view.state));
</script>

<div class="py-output" data-testid="py-output" data-state={view.state}>
  <p class="headline" role={failed ? 'alert' : 'status'} data-testid="py-headline">{view.headline}</p>
  {#if view.stdout}<pre class="out" aria-label={label} data-testid="py-stdout">{view.stdout.replace(/\n$/, '')}</pre>{/if}
  {#if view.trace.length}
    <pre class="out err" aria-label="Error panel" data-testid="py-stderr">{#each view.trace as t, i (i)}{#if online && t.file && t.line}<button type="button" onclick={() => online(t.file!, t.line!)} aria-label="Go to line {t.line} of {t.file}">{t.text}</button>{:else}{t.text}{/if}{i < view.trace.length - 1 ? '\n' : ''}{/each}</pre>
  {/if}
  {#if view.exitText}<p class="meta" data-testid="py-exit">{view.exitText}</p>{/if}
  {#if view.timing}<p class="meta" data-testid="py-timing">{view.timing}</p>{/if}
  {#each view.notes as n (n)}<p class="meta" data-testid="py-note-line">{n}</p>{/each}
</div>

<style>
  .py-output {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .headline,
  .meta {
    margin: 0;
    font-size: 14px;
  }
  .headline {
    font-weight: 700;
  }
  .meta {
    color: var(--muted);
    font-size: 13px;
  }
  [data-state='exception'] .headline,
  [data-state='crash'] .headline,
  [data-state='timeout'] .headline,
  [data-state='truncated'] .headline {
    border-left: 4px solid var(--boss);
    padding-left: 8px;
  }
  .out {
    margin: 0;
    padding: 8px 10px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    background: var(--code-background);
    color: var(--code-text);
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 14px;
    line-height: 1.45;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    max-height: 320px;
    overflow: auto;
  }
  .err {
    border-left: 6px solid var(--boss);
  }
  .out button {
    all: unset;
    cursor: pointer;
    text-decoration: underline;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .out button:focus-visible {
    outline: 2px solid var(--code-text);
    outline-offset: 2px;
  }
</style>
