<script lang="ts">
  // "Watch it run" for SQL (M10): one statement at a time in a fresh PostgreSQL database in the browser (PGlite, the
  // console's runner). The statement about to run is marked; each result appears as it runs, newest first.
  import { onDestroy, tick } from 'svelte';
  import { InkButton } from '../ui';
  import SnippetView from './SnippetView.svelte';
  import SqlResults from '../ide/SqlResults.svelte';
  import { SqlSession, type SqlRun } from '../runner/sql';
  import { sqlStatements } from '../../../shared/runner/sqlSplit.js';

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
  /** The last statement couldn't run because the database failed (a SQL error is a normal result, shown below). */
  let failure = $state(false);
  let runs = $state<{ n: number; run: SqlRun }[]>([]);
  let session: SqlSession | null = null;
  onDestroy(() => session?.dispose());

  const done = $derived(next >= statements.length);
  const failed = $derived(runs.some((r) => r.run.timeout || r.run.results.some((x) => x.error)));

  let controls = $state<HTMLElement>();
  async function step() {
    if (done || busy) return;
    // The button is disabled while the statement runs, which drops keyboard focus: give it back afterwards.
    const hadFocus = !!controls?.contains(document.activeElement);
    busy = true;
    failure = false;
    const n = next;
    try {
      session ??= new SqlSession();
      const run = await session.run(statements[n].sql);
      runs = [{ n, run }, ...runs];
      next = n + 1;
    } catch (e) {
      console.error('Watch it run (SQL) failed:', e);
      failure = true;
    } finally {
      busy = false;
    }
    if (hadFocus) {
      await tick();
      controls?.querySelector<HTMLElement>(done ? 'button:not(:disabled)' : '[data-testid=watch-step]')?.focus();
    }
  }
  function reset() {
    session?.dispose();
    session = null;
    runs = [];
    next = 0;
    failure = false;
  }
</script>

<div class="watch" data-testid="watch-sql">
  <SnippetView {code} label="Lesson SQL, with the statement about to run marked" lang="sql" runLines={done ? [] : (statements[next]?.lines ?? [])} />
  <div class="controls" bind:this={controls}>
    <InkButton variant="secondary" size="sm" onclick={reset} disabled={next === 0 || busy}>⏮ Start over</InkButton>
    <InkButton size="sm" onclick={step} disabled={done || busy} data-testid="watch-step">
      {busy ? 'Running…' : next === 0 ? 'Run the first statement ▶' : 'Run the next statement ▶'}
    </InkButton>
    <span class="count">Statement {Math.min(next + 1, statements.length)} of {statements.length}</span>
  </div>
  <p class="status" aria-live="polite" data-testid="watch-status">
    {#if failure}
      <strong>That statement couldn't run.</strong> The database in your browser hit a problem, not your SQL. Try it again, or press Start over.
    {:else if done}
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
