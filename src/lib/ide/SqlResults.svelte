<script lang="ts">
  // Results of one SQL console run: a table per statement that returns rows, a one-line summary for the others, notices,
  // and the error (with its line) where the run stopped. NULL is shown as a labelled NULL, never as an empty cell.
  import type { SqlRun } from '../runner/sql';
  let { run, label = 'Results' }: { run: SqlRun; label?: string } = $props();

  const summary = (r: SqlRun['results'][number]) =>
    r.columns.length
      ? `${r.rowCount} row${r.rowCount === 1 ? '' : 's'}${r.rowCount > r.rows.length ? ` (first ${r.rows.length} shown)` : ''}`
      : r.command
        ? `${r.command}${['INSERT', 'UPDATE', 'DELETE', 'MERGE'].includes(r.command) ? ` ${r.affected}` : ''}`
        : 'OK';
  const firstLine = (s: string) => {
    const l = s.trim().split('\n')[0];
    return l.length > 70 ? l.slice(0, 70) + '…' : l;
  };
</script>

<div class="sql-results" aria-label={label} data-testid="sql-results">
  {#if run.timeout}
    <p class="err" role="status">Stopped after 5 seconds (time limit). The database was discarded; the next run rebuilds it from the setup files.</p>
  {/if}
  {#each run.results as r, i (i)}
    <div class="stmt">
      <p class="head">
        <span class="where">line {r.line}</span>
        <code>{firstLine(r.statement)}</code>
        {#if !r.error}<span class="sum" data-testid="sql-summary">{summary(r)}</span>{/if}
      </p>
      {#each r.notices as n, j (j)}<p class="notice">{n}</p>{/each}
      {#if r.error}
        <p class="err" role="alert" data-testid="sql-error">
          <strong>ERROR</strong>{r.error.line ? ` (line ${r.error.line})` : ''}: {r.error.message}
          {#if r.error.detail}<br />Detail: {r.error.detail}{/if}
          {#if r.error.hint}<br />Hint: {r.error.hint}{/if}
        </p>
        <p class="stopped">The run stopped here; statements after it did not run.</p>
      {:else if r.columns.length}
        <div class="table-wrap">
          <table>
            <thead><tr>{#each r.columns as c, k (k)}<th scope="col">{c}</th>{/each}</tr></thead>
            <tbody>
              {#each r.rows as row, k (k)}
                <tr>{#each row as v, m (m)}<td>{#if v === null}<span class="null">NULL</span>{:else}{v}{/if}</td>{/each}</tr>
              {:else}
                <tr><td colspan={r.columns.length} class="none">(no rows)</td></tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </div>
  {:else}
    {#if !run.timeout}<p class="none">(nothing to run)</p>{/if}
  {/each}
</div>

<style>
  .sql-results {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .stmt {
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    background: var(--code-background);
    color: var(--code-text);
    padding: 4px 8px 6px;
  }
  .head {
    margin: 0 0 4px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: baseline;
    font-size: 13px;
  }
  .head code {
    font-family: var(--font-code);
    font-weight: 400;
    color: var(--code-comment);
    overflow-wrap: anywhere;
  }
  .where,
  .sum {
    font-weight: 700;
  }
  .table-wrap {
    overflow: auto;
    max-height: 280px;
  }
  table {
    border-collapse: collapse;
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 13px;
  }
  th,
  td {
    border: 1px solid var(--code-comment);
    padding: 2px 8px;
    text-align: left;
    white-space: pre;
    vertical-align: top;
  }
  th {
    font-weight: 700;
    position: sticky;
    top: 0;
    background: var(--code-background);
  }
  .null {
    font-style: italic;
    color: var(--code-comment);
    font-size: 12px;
  }
  .none,
  .stopped {
    color: var(--code-comment);
    font-size: 13px;
    margin: 0;
  }
  .notice {
    margin: 0 0 4px;
    font-size: 13px;
    border-left: 3px solid var(--info);
    padding-left: 6px;
  }
  .err {
    margin: 0 0 2px;
    font-size: 14px;
    background: var(--error-fill);
    color: var(--code-text);
    padding: 3px 8px;
    border-radius: 4px;
  }
</style>
