<script lang="ts">
  // SQL console (M9): PostgreSQL 18 (PGlite) in the browser. In The Study the database starts with the repo's setup
  // files (schema, seed, routines) already run; in a lesson, or a repo without setup files, it starts empty. State
  // persists between runs, like psql; "Reset database" rebuilds it. Meta-commands: \i <file> runs a repo file, \dt lists
  // tables (every schema), \d <name> describes one.
  import { onDestroy } from 'svelte';
  import { SqlSession, SQL_TIMEOUT_MS, type SqlRun, type SqlSetupResult } from '../runner/sql';
  import SqlResults from './SqlResults.svelte';
  import { InkButton } from '../ui';
  import { modEnter } from './keys';

  let {
    files,
    setup = [],
    snippet,
  }: { files?: Record<string, string>; setup?: string[]; snippet?: string } = $props();

  // svelte-ignore state_referenced_locally
  const session = new SqlSession(
    setup.filter((f) => files?.[f] !== undefined).map((f) => ({ file: f, sql: files![f] })),
    { pgcrypto: Object.values(files ?? {}).some((t) => /pgcrypto/i.test(t)) },
  );
  onDestroy(() => session.dispose());

  const sqlFiles = $derived(Object.keys(files ?? {}).filter((f) => f.endsWith('.sql')).sort());
  let code = $state('');
  let running = $state(false);
  let built = $state<SqlSetupResult[] | null>(null);
  let history = $state<{ code: string; run: SqlRun }[]>([]);
  let pick = $state('');

  // One line each, so the line numbers in results still match what was typed. \dt covers every schema a repo builds
  // (graphile_worker, pgboss): the current schema's tables by bare name, the others as schema.table.
  const tables = (pattern = '') => {
    const like = lit(pattern.replace(/\*/g, '%').replace(/\?/g, '_')); // \dt pg*, \dt pgboss.*
    return `SELECT CASE WHEN table_schema = current_schema() THEN table_name ELSE table_schema || '.' || table_name END AS name, table_type AS type FROM information_schema.tables WHERE table_schema NOT IN ('pg_catalog', 'information_schema')${pattern ? ` AND (table_name LIKE ${like} OR table_schema || '.' || table_name LIKE ${like})` : ''} ORDER BY table_schema IS DISTINCT FROM current_schema(), table_schema, table_name;`;
  };
  const lit = (v: string) => `'${v.replace(/^"|"$/g, '').replace(/'/g, "''")}'`;
  const describe = (name: string) => {
    const dot = name.indexOf('.'); // schema.table, else the current schema
    const [schema, table] = dot < 0 ? ['current_schema()', lit(name)] : [lit(name.slice(0, dot)), lit(name.slice(dot + 1))];
    return `SELECT column_name AS column, data_type AS type, is_nullable AS nullable, column_default AS "default" FROM information_schema.columns WHERE table_schema = ${schema} AND table_name = ${table} ORDER BY ordinal_position;`;
  };

  /** Expands meta-commands (\i file, \dt, \d name) on their own lines into SQL. */
  function expand(src: string): { sql: string; problem?: string } {
    let problem: string | undefined;
    const sql = src
      .split('\n')
      .map((line) => {
        const m = /^\s*\\(\w+)\s*(.*?)\s*;?\s*$/.exec(line);
        if (!m) return line;
        const [, cmd, arg] = m;
        if (cmd === 'i') {
          const f = arg.replace(/^['"]|['"]$/g, '');
          if (files?.[f] === undefined) problem = `No file ${f} in this repo.`;
          return files?.[f] ?? '';
        }
        if (cmd === 'dt') return tables(arg);
        if (cmd === 'd' && arg) return describe(arg);
        problem = `Unknown command \\${cmd}. Supported: \\i <file>, \\dt, \\d <table>.`;
        return '';
      })
      .join('\n');
    return { sql, problem };
  }

  async function exec(src: string, shown = src) {
    if (running || !src.trim()) return;
    running = true;
    try {
      const { sql, problem } = expand(src);
      if (problem) {
        history = [...history, { code: shown, run: { results: [{ statement: shown, line: 1, command: '', columns: [], rows: [], rowCount: 0, affected: 0, notices: [], ms: 0, error: { message: problem } }] } }];
        return;
      }
      const run = await session.run(sql);
      built = session.setup;
      history = [...history, { code: shown, run }].slice(-20);
    } catch (e) {
      history = [...history, { code: shown, run: { results: [{ statement: shown, line: 1, command: '', columns: [], rows: [], rowCount: 0, affected: 0, notices: [], ms: 0, error: { message: e instanceof Error ? e.message : String(e) } }] } }];
    } finally {
      running = false;
    }
  }

  let resetting = $state(false);
  let resetNote = $state<{ ok: boolean; text: string } | null>(null);
  let noteTimer: ReturnType<typeof setTimeout> | undefined;
  onDestroy(() => clearTimeout(noteTimer));

  async function reset() {
    if (running) return;
    running = true;
    resetting = true;
    clearTimeout(noteTimer);
    resetNote = null;
    try {
      built = await session.reset();
      history = [];
      resetNote = { ok: true, text: 'Database rebuilt.' };
      noteTimer = setTimeout(() => (resetNote = null), 4000);
    } catch (e) {
      console.error('SQL reset failed', e);
      resetNote = { ok: false, text: 'Could not rebuild the database. Try Reset database again, or reload the page.' };
    } finally {
      running = false;
      resetting = false;
    }
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      exec(code);
    }
  }
  const setupError = $derived(built?.find((s) => s.error));
  // Show the newest results from their top (not the code echoed above them), and an error even when the run is taller than the
  // results area.
  let runsEl = $state<HTMLDivElement>();
  $effect(() => {
    if (!history.length || !runsEl) return;
    const last = runsEl.lastElementChild;
    (last?.querySelector('[data-testid="sql-results"]') ?? last)?.scrollIntoView({ block: 'start' });
    [...(last?.querySelectorAll('[data-testid="sql-error"]') ?? [])].pop()?.scrollIntoView({ block: 'nearest' });
  });
</script>

<div class="console" data-testid="sql-console">
  <div class="top">
    <details class="help" data-testid="console-help">
      <summary>How to use the SQL console</summary>
      <ul>
        <li>Type SQL and press <strong>Run</strong> (or <kbd>{modEnter}</kbd>). Several statements run in order; each one that returns rows shows a table.</li>
        {#if setup.length}
          <li>The database is PostgreSQL 18 running in your browser, already built from this repo’s setup files ({setup.join(', ')}). Query its tables and views, call its functions, or change rows to test a hypothesis.</li>
        {:else if files}
          <li>The database is PostgreSQL 18 running in your browser and starts empty: this repo has no setup files, so nothing is built from its code. Create what you need{#if sqlFiles.length}, or run one of its .sql files (<code>\i path/file.sql</code>){/if}.</li>
        {:else}
          <li>The database is PostgreSQL 18 running in your browser and starts empty: create the tables you need{snippet ? ' (copy the snippet in, then change it)' : ''}.</li>
        {/if}
        <li>State carries over between runs, like a psql session. <strong>Reset database</strong> throws your changes away{setup.length ? ' and rebuilds the repo’s data' : ''}. Wrap an experiment in <code>BEGIN; … ROLLBACK;</code> to undo it yourself.</li>
        <li>Shortcuts on their own line: <code>\dt</code> lists tables and views (other schemas as <code>schema.table</code>), <code>\d name</code> or <code>\d schema.name</code> shows a table’s columns{#if sqlFiles.length}, <code>\i path/file.sql</code> runs a repo file{/if}.</li>
        <li>Reading results: <span class="null">NULL</span> marks a null value (not an empty string); values are shown as PostgreSQL prints them (dates in ISO form, time zone UTC). An error stops the run and names the line; the statements before it have already run.</li>
        <li>Nothing leaves your browser. A run that takes more than {SQL_TIMEOUT_MS / 1000} seconds is stopped and the database is rebuilt.</li>
      </ul>
    </details>
    <div class="tools">
      {#if snippet}<InkButton size="sm" onclick={() => (code = snippet)}>Copy the snippet in</InkButton>{/if}
      {#if sqlFiles.length}
        <label>
          <span class="visually-hidden">Run a repo file</span>
          <select bind:value={pick}>
            <option value="">Run a repo file…</option>
            {#each sqlFiles as f (f)}<option value={f}>{f}</option>{/each}
          </select>
        </label>
        <InkButton size="sm" disabled={!pick || running} onclick={() => exec(`\\i ${pick}`)}>Run file</InkButton>
      {/if}
      <InkButton size="sm" onclick={reset} disabled={running} data-testid="sql-reset">{resetting ? 'Resetting…' : 'Reset database'}</InkButton>
      {#if resetNote}
        <span class="note" class:bad={!resetNote.ok} role={resetNote.ok ? 'status' : 'alert'}>{resetNote.text}</span>
      {/if}
    </div>
  </div>
  {#if setupError}
    <p class="warn" role="alert">Building the database stopped at {setupError.file}: {setupError.error}</p>
  {/if}
  <div class="runs" aria-live="polite" bind:this={runsEl}>
    {#each history as h, i (i)}
      <div class="run">
        <pre class="src" aria-label="SQL run {i + 1}">{h.code}</pre>
        <SqlResults run={h.run} label="Results of run {i + 1}" />
      </div>
    {:else}
      <p class="empty">
        {#if setup.length}Try <code>\dt</code> to see the tables, then query one.{:else}Type SQL and press Run ({modEnter}).{/if}
        The first run starts the database (a few seconds).
      </p>
    {/each}
  </div>
  <div class="input-row">
    <label class="visually-hidden" for="sql-input">SQL to run</label>
    <textarea id="sql-input" rows="2" bind:value={code} {onkeydown} spellcheck="false" placeholder={setup.length ? 'SELECT * FROM …;' : 'CREATE TABLE …; SELECT …;'}></textarea>
    <div class="buttons">
      <InkButton size="sm" variant="primary" onclick={() => exec(code)} disabled={running || !code.trim()}>{running && !resetting ? 'Running…' : 'Run'}</InkButton>
      <InkButton size="sm" onclick={() => (history = [])} disabled={!history.length}>Clear</InkButton>
    </div>
  </div>
</div>

<style>
  .console {
    display: flex;
    flex-direction: column;
    gap: 6px;
    height: 100%;
    min-height: 0;
    /* A panel too short for everything scrolls as a whole instead of squeezing the results to nothing. */
    overflow: auto;
  }
  /* The results are the flexible part: they take what the panel has left, never less than a few lines, and scroll. */
  .runs {
    flex: 1 0 96px;
    overflow: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .src {
    margin: 0 0 2px;
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 13px;
    color: var(--muted);
    white-space: pre-wrap;
  }
  .src::before {
    content: '› ';
  }
  .help {
    font-size: 14px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    padding: 4px 10px;
    background: var(--panel);
  }
  .help summary {
    cursor: pointer;
    font-weight: 700;
  }
  .help ul {
    margin: 6px 0 4px;
    padding-left: 18px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .help code,
  .empty code {
    font-family: var(--font-code);
    font-weight: 400;
  }
  .null {
    font-style: italic;
    font-family: var(--font-code);
  }
  .warn {
    margin: 0;
    font-size: 14px;
    border-left: 4px solid var(--boss);
    padding: 4px 10px;
  }
  .empty {
    margin: 0;
    font-size: 14px;
    color: var(--muted);
  }
  .input-row {
    display: flex;
    gap: 8px;
    align-items: stretch;
  }
  textarea {
    flex: 1;
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 14px;
    padding: 6px 8px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    resize: vertical;
    color: var(--code-text);
    background: var(--code-background);
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    align-content: flex-start;
    gap: 6px;
  }
  .top {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 12px;
    align-items: flex-start;
  }
  .top .help {
    flex: 1 1 220px;
    min-width: 0;
  }
  .tools {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    font-size: 13px;
  }
  .tools label {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  select {
    font: inherit;
    max-width: 150px;
    color: var(--ink);
    background: var(--field);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
  }
  .note {
    border-left: 4px solid var(--info);
    padding: 2px 8px;
  }
  .note.bad {
    border-color: var(--boss);
  }
</style>
