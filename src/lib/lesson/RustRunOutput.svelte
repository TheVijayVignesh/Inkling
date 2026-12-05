<script lang="ts">
  // A recorded Rust run: a one-line state, what the compiler printed (its ` --> file:line` lines jump to that line when the page can
  // show it), stdout, stderr (a panic's location likewise), the exit code, links to the error codes' pages, and where the record
  // comes from. The data comes from `rustOutput.ts`; nothing here decides anything.
  import { errorCodeUrl, type RustLine, type RustView } from './rustOutput';

  let { view, online, label = 'Output panel' }: { view: RustView; online?: (file: string, line: number) => void; label?: string } = $props();
  const failed = $derived(view.state === 'compile-error' || view.state === 'panic');
</script>

{#snippet lines(ls: RustLine[])}{#each ls as t, i (i)}{#if online && t.file && t.line}<button type="button" onclick={() => online(t.file!, t.line!)} aria-label="Go to line {t.line} of {t.file}">{t.text}</button>{:else}{t.text}{/if}{i < ls.length - 1 ? '\n' : ''}{/each}{/snippet}

<div class="rust-output" data-testid="rust-output" data-state={view.state}>
  {#if view.command}<p class="cmd" data-testid="rust-command"><code>$ {view.command}</code>{#if view.stdin}<span class="meta"> (with input)</span>{/if}</p>{/if}
  <p class="headline" role={failed ? 'alert' : 'status'} data-testid="rust-headline">{view.headline}</p>
  {#if view.compiler.length}
    <pre class="out compiler" class:err={view.state === 'compile-error'} aria-label="Compiler messages" data-testid="rust-compiler">{@render lines(view.compiler)}</pre>
  {/if}
  {#if view.stdout}<pre class="out" aria-label={label} data-testid="rust-stdout">{view.stdout.replace(/\n$/, '')}</pre>{/if}
  {#if view.stderr.length}<pre class="out" class:err={view.state === 'panic'} aria-label="Error panel" data-testid="rust-stderr">{@render lines(view.stderr)}</pre>{/if}
  {#if view.exitText}<p class="meta" data-testid="rust-exit">{view.exitText}</p>{/if}
  {#if view.codes.length}
    <p class="meta" data-testid="rust-codes">
      What the error codes mean:
      {#each view.codes as c, i (c)}<a href={errorCodeUrl(c)} target="_blank" rel="noreferrer">{c}</a>{i < view.codes.length - 1 ? ', ' : ''}{/each}
      (the Rust error index).
    </p>
  {/if}
  {#each view.notes as n (n)}<p class="meta" data-testid="rust-note-line">{n}</p>{/each}
</div>

<style>
  .rust-output {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .headline,
  .meta,
  .cmd {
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
  .meta a {
    color: inherit;
  }
  [data-state='compile-error'] .headline,
  [data-state='panic'] .headline {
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
    max-height: 360px;
    overflow: auto;
  }
  .err {
    border-left: 6px solid var(--boss);
  }
  /* rustc lines its carets up under the code: keep its columns (scroll sideways on a narrow screen instead of wrapping). */
  .compiler {
    white-space: pre;
    overflow-wrap: normal;
  }
  .out.compiler button {
    white-space: pre;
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
