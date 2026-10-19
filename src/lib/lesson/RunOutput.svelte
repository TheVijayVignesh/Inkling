<script lang="ts">
  // Output of a sandboxed run. Level is stated in text (not color only).
  import type { RunResult } from '../runner/sandbox';
  import ErrorFrames from './ErrorFrames.svelte';
  let {
    result,
    label = 'Output',
    onopen,
  }: {
    result: RunResult;
    label?: string;
    /** The Study: show a repo file and line in the editor (the frames of an uncaught error become links). */
    onopen?: (file: string, line: number) => void;
  } = $props();
  // Where the uncaught error was thrown, innermost first; the run ends there, so there is at most one.
  const frames = $derived(result.lines.find((l) => l.frames?.length)?.frames ?? []);
  const note = $derived(
    result.status === 'timeout'
      ? 'Stopped after 3 seconds (time limit).'
      : result.status === 'truncated'
        ? 'Output cut at 1,000 lines.'
        : result.status === 'error'
          ? 'The code threw an error.'
          : '',
  );
</script>

<div class="run-output">
  <pre aria-label={label} data-testid="run-output">{#each result.lines as l, i}<span class="line {l.level}"
        >{#if l.level === 'warn' || l.level === 'error'}<span class="lvl">{l.level === 'warn' ? 'warning' : 'error'}</span> {/if}{l.text}</span
      >{i < result.lines.length - 1 ? '\n' : ''}{:else}<span class="empty">(no output)</span>{/each}</pre>
  <ErrorFrames {frames} {onopen} />
  {#if note}<p class="note" role="status">{note}</p>{/if}
</div>

<style>
  pre {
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
  .lvl {
    font-weight: 700;
    text-transform: uppercase;
    font-size: 11px;
    border: 1px solid var(--code-text);
    border-radius: 3px;
    padding: 0 3px;
  }
  .error {
    background: var(--error-fill);
  }
  .empty {
    color: var(--code-comment);
  }
  .note {
    margin: 4px 0 0;
    font-size: 14px;
  }
</style>
