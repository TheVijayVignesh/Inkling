<script lang="ts">
  // The result of running C or C++ (E5): a one-line state, compile diagnostics (each one jumps to its line when the page
  // can show it), stdout, stderr and the exit code. The data comes from `cOutput.ts`; nothing here decides anything.
  import type { DiagView, NativeView } from './cOutput';

  let { view, online, label = 'Output' }: { view: NativeView; online?: (line: number, diag: DiagView) => void; label?: string } = $props();
  const failed = $derived(view.state === 'compile-error' || view.state === 'trap' || view.state === 'timeout');
</script>

<div class="c-output" data-testid="c-output" data-state={view.state}>
  <p class="headline" role={failed ? 'alert' : 'status'} data-testid="c-headline">{view.headline}</p>
  {#if view.trapText}<p class="meta trap" data-testid="c-trap">{view.trapText}</p>{/if}
  {#if view.diagnostics.length}
    <ul class="diags" aria-label="Compiler messages" data-testid="c-diagnostics">
      {#each view.diagnostics as d, i (i)}
        <li class="diag {d.severity}">
          {#if online && d.line !== null}
            <button type="button" onclick={() => online(d.line!, d)} aria-label="Go to line {d.line}: {d.text}">{d.text}</button>
          {:else}
            <span>{d.text}</span>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
  {#if view.stdout}<pre class="out" aria-label="{label}" data-testid="c-stdout">{view.stdout.replace(/\n$/, '')}</pre>{/if}
  {#if view.stderr}<pre class="out err" aria-label="Error output" data-testid="c-stderr">{view.stderr.replace(/\n$/, '')}</pre>{/if}
  {#if view.exitText}<p class="meta" data-testid="c-exit">{view.exitText}</p>{/if}
  {#each view.notes as n (n)}<p class="meta" data-testid="c-note">{n}</p>{/each}
</div>

<style>
  .c-output {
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
  [data-state='compile-error'] .headline,
  [data-state='trap'] .headline,
  [data-state='timeout'] .headline {
    border-left: 4px solid var(--boss);
    padding-left: 8px;
  }
  .trap {
    font-family: var(--font-code);
    font-size: 12px;
    color: var(--muted);
  }
  .diags {
    list-style: none;
    margin: 0;
    padding: 6px 10px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    background: var(--code-background);
    color: var(--code-text);
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 13px;
    max-height: 220px;
    overflow: auto;
  }
  .diag {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .diag.note {
    padding-left: 16px;
    color: var(--code-comment);
  }
  .diag button {
    all: unset;
    cursor: pointer;
    text-decoration: underline;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .diag button:focus-visible {
    outline: 2px solid var(--code-text);
    outline-offset: 2px;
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
</style>
