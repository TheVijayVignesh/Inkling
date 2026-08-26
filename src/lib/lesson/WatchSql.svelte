<script lang="ts">
  // "Watch it run" for SQL (M10): one statement at a time in a fresh PostgreSQL database in the browser (PGlite, the
  // console's runner). The statement about to run is marked; each result appears as it runs, newest first.
  import { onDestroy } from 'svelte';
  import SnippetView from './SnippetView.svelte';
  import SqlResults from '../ide/SqlResults.svelte';
  import { SqlSession, type SqlRun } from '../runner/sql';
  import { sqlStatements } from '../runner/sqlSplit.js';

  let { code }: { code: string } = $props();

  const statements = $derived(
    sqlStatements(code).map(([a, b]) => {
      const lineAt = (pos: number) => code.slice(0, pos).split('\n').length;
      const from = lineAt(a);
      const to = lineAt(b);
      return { sql: code.slice(a, b + 1), lines: Array.from({ length: to - from + 1 }, (_, k) => from + k) };
    }),
  );
  let next = $state(0);
  let busy = $state(false);
  let runs = $state<{ n: number; run: SqlRun }[]>([]);
  let session: SqlSession | null = null;
  onDestroy(() => session?.dispose());

  const done = $derived(next >= statements.length);
  const failed = $derived(runs.some((r) => r.run.timeout || r.run.results.some((x) => x.error)));

  async function step() {
    if (done || busy) return;
    busy = true;
    session ??= new SqlSession();
    const n = next;
    const run = await session.run(statements[n].sql);
    runs = [{ n, run }, ...runs];
    next = n + 1;
    busy = false;
  }
  function reset() {
    session?.dispose();
    session = null;
    runs = [];
    next = 0;
  }
</script>

<div class="watch" data-testid="watch-sql">
  <SnippetView {code} label="Lesson SQL, with the statement about to run marked" lang="sql" runLines={done ? [] : (statements[next]?.lines ?? [])} />
  <div class="controls">
    <button type="button" onclick={reset} disabled={next === 0 || busy}>⏮ Start over</button>
    <button type="button" class="primary" onclick={step} disabled={done || busy} data-testid="watch-step">
      {busy ? 'Running…' : next === 0 ? 'Run the first statement ▶' : 'Run the next statement ▶'}
    </button>
    <span class="count">Statement {Math.min(next + 1, statements.length)} of {statements.length}</span>
  </div>
  <p class="status" aria-live="polite" data-testid="watch-status">
    {#if done}
      <strong>Finished.</strong> Every statement has run{failed ? ', and one of them stopped with an error (shown below)' : ''}.
    {:else if next === 0}
      A fresh, empty database. Run the statements one at a time and watch what each one does.
    {:else}
      <strong>Statement {next + 1} is next</strong> (line {statements[next].lines[0]}).
    {/if}
  </p>
  {#each runs as r (r.n)}
    <div class="result">
      <p class="label">After statement {r.n + 1}</p>
      <SqlResults run={r.run} label="Result of statement {r.n + 1}" />
    </div>
  {/each}
</div>

<style>
  .watch {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .controls button {
    font: inherit;
    font-size: 15px;
    color: var(--on-fill);
    background: var(--info);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
    box-shadow: 3px 3px 0 var(--line);
    padding: 4px 12px;
    cursor: pointer;
  }
  .controls button.primary {
    background: var(--reward);
  }
  .controls button:disabled {
    background: var(--locked);
    color: var(--ink);
    border-style: dashed;
    box-shadow: none;
    cursor: default;
  }
  .count {
    margin-left: auto;
    font-size: 14px;
  }
  .status {
    margin: 0;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 6px 10px;
    font-size: 15px;
  }
  .result {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .label {
    margin: 0;
    font-size: 13px;
    color: var(--ink);
    align-self: flex-start;
    background: var(--panel);
    border: 1px solid var(--ink);
    border-radius: 3px;
    padding: 0 6px;
  }
</style>
