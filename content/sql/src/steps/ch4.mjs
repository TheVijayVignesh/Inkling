// SQL Chapter 4 · PostgreSQL in production (scope B rework, 2026-10-14; audit fixes WP-SQL-4, 2026-10-22). Assumes SQL
// Chapters 0–3. Each lesson teaches everything its checks use; every guess and example runs on PostgreSQL (and PGlite)
// through build-stage1.mjs, and every result (or error) the text quotes is the example's verified outcome. Behaviour that
// needs two sessions at once (isolation, row locks, deadlocks, SKIP LOCKED) can't run in one script: it is taught as a
// labelled two-session transcript in the text (from the PostgreSQL documentation: Transaction Isolation, Explicit Locking,
// SELECT) and the single-session parts are shown running.
const L = (...lines) => lines.join('\n');
const guess = (prompt, code, choices, correct, output, reveal) => ({
  kind: 'guess',
  prompt,
  code,
  choices,
  correct,
  reveal,
  // No output given: the code must fail (the guess is about the error).
  verify: { checks: [output === undefined ? { sql: code, error: true } : { sql: code, output }] },
});
const reasoned = (prompt, choices, correct, reveal, reasoning) => ({ kind: 'guess', prompt, choices, correct, reveal, verify: { reasoning } });
/** An explanation whose example runs and gives `output` (rows as a|b, NULL as ∅), or a verify spec ({ output, error, setup }). */
const explain = (title, text, code, output) => ({ kind: 'explain', title, text, code, verify: typeof output === 'string' ? { output } : output });
/** An explanation with no example: a labelled two-session transcript (it needs two sessions, so it cannot run in one script). */
const transcript = (title, text) => ({ kind: 'explain', title, text });
const watch = (text) => ({ kind: 'watch', text });
const gotcha = (text) => ({ kind: 'gotcha', ...(text ? { text } : {}) });
const recap = (...points) => ({ kind: 'recap', points });
const pg = (page, title) => ({ title: `PostgreSQL docs: ${title}`, url: `https://www.postgresql.org/docs/current/${page}.html` });
// Roles are shared by the whole server, so the build drops an example's role before the example creates it again (the
// app runs each example in a fresh database, where the CREATE ROLE in the code is enough).
const roleSetup = (r) => `DROP ROLE IF EXISTS ${r};\nDO $$ BEGIN EXECUTE format('GRANT USAGE ON SCHEMA %I TO PUBLIC', current_schema()); END $$;`;

export const sources = {
  'sql-transactions': [pg('tutorial-transactions', 'Tutorial: Transactions'), pg('transaction-iso', 'Transaction Isolation'), pg('sql-savepoint', 'SAVEPOINT'), pg('functions-datetime', 'Date/Time Functions (now, clock_timestamp)')],
  'sql-locks': [pg('explicit-locking', 'Explicit Locking (row locks, deadlocks, advisory locks)'), pg('sql-select', 'SELECT: the locking clause'), pg('functions-admin', 'Admin functions (advisory locks, pg_terminate_backend)'), pg('sql-notify', 'NOTIFY')],
  'sql-indexes': [pg('using-explain', 'Using EXPLAIN'), pg('indexes-partial', 'Partial Indexes'), pg('indexes-index-only-scans', 'Index-Only Scans and Covering Indexes'), pg('indexes-multicolumn', 'Multicolumn Indexes')],
  'sql-routines': [pg('xfunc-sql', 'SQL Functions'), pg('plpgsql-statements', 'PL/pgSQL: Basic Statements'), pg('plpgsql-trigger', 'PL/pgSQL Trigger Functions'), pg('sql-createtrigger', 'CREATE TRIGGER')],
  'sql-rls': [pg('ddl-rowsecurity', 'Row Security Policies'), pg('sql-createpolicy', 'CREATE POLICY'), pg('sql-set', 'SET (SET LOCAL)'), pg('sql-createview', 'CREATE VIEW (security_invoker)')],
  'sql-app': [pg('sql-prepare', 'PREPARE'), pg('protocol-flow', 'Frontend/Backend Protocol: extended query'), pg('datatype-numeric', 'Numeric Types (integer ranges)'), pg('functions-comparisons', 'Row and Array Comparisons (ANY)')],
  'sql-internals': [pg('planner-stats', 'Planner Statistics (ANALYZE, CREATE STATISTICS)'), pg('routine-vacuuming', 'Routine Vacuuming (dead rows, visibility map, wraparound)'), pg('wal-intro', 'Write-Ahead Logging'), pg('explicit-locking', 'Explicit Locking (table lock modes)')],
  'sql-internals-2': [pg('indexes-types', 'Index Types'), pg('sql-prepare', 'PREPARE (generic and custom plans)'), pg('ddl-partitioning', 'Table Partitioning'), pg('sql-createfunction', 'CREATE FUNCTION (writing SECURITY DEFINER functions safely)')],
};

export default {
  'sql-transactions': [
    guess('What does the last query return?', L('CREATE TABLE t (n int);', 'BEGIN;', 'INSERT INTO t VALUES (1);', 'ROLLBACK;', 'SELECT count(*) FROM t;'), ['1', '0', 'An error'], 1, '0', 'ROLLBACK discards everything since BEGIN.'),
    explain(
      'All or nothing',
      'A transfer is two changes: take 40 from one account, add 40 to the other. If only the first happened, money would vanish. A transaction groups statements so they take effect together or not at all. `BEGIN` starts one; `COMMIT` makes all its changes permanent at once. Until then, other connections don\'t see them. Without BEGIN, each statement commits as soon as it finishes (JDBC does the same by default; psycopg instead opens a transaction for you and waits for `commit()`). In the example both updates commit together: 60 and 40.',
      L('CREATE TABLE account (id int, balance int);', 'INSERT INTO account VALUES (1, 100), (2, 0);', 'BEGIN;', 'UPDATE account SET balance = balance - 40 WHERE id = 1;', 'UPDATE account SET balance = balance + 40 WHERE id = 2;', 'COMMIT;', 'SELECT id, balance FROM account ORDER BY id;'),
      '1|60\n2|40',
    ),
    explain(
      'ROLLBACK undoes it all',
      '`ROLLBACK` ends a transaction and throws away every change made since BEGIN. Inside the transaction your own changes are visible to you: after the DELETE, the cart counts 0. After ROLLBACK both rows are back, and the count is 2. An error inside a transaction has the same effect: once a statement fails, PostgreSQL ignores the rest (current transaction is aborted, commands ignored until end of transaction block), and the COMMIT at the end then rolls back instead. Nothing half-done is kept.',
      L('CREATE TABLE cart (id int, sku text);', "INSERT INTO cart VALUES (1, 'pen'), (2, 'ink');", 'BEGIN;', 'DELETE FROM cart;', 'SELECT count(*) FROM cart;', 'ROLLBACK;', 'SELECT count(*) FROM cart;'),
      '0\n2',
    ),
    explain(
      'Savepoints: undo part of it',
      '`SAVEPOINT name` marks a point inside a transaction. `ROLLBACK TO name` undoes only what came after that mark, schema changes such as a CREATE TABLE included; the transaction stays open, the earlier work stays, and you can carry on and COMMIT. Here a is kept, b is undone, and c is added after, so the table ends with a and c. A plain `ROLLBACK` (without TO) still ends the whole transaction and discards everything, a included; a COMMIT after it has no transaction left to commit.',
      L('CREATE TABLE log (msg text);', 'BEGIN;', "INSERT INTO log VALUES ('a');", 'SAVEPOINT s1;', "INSERT INTO log VALUES ('b');", 'ROLLBACK TO s1;', "INSERT INTO log VALUES ('c');", 'COMMIT;', 'SELECT msg FROM log ORDER BY msg;'),
      'a\nc',
    ),
    explain(
      'Time and schema inside a transaction',
      'Two more facts. `now()` returns the time the transaction started, so every call inside it gives the same value; `clock_timestamp()` reads the real clock each time. In the example the first is frozen and the second has moved on, so they differ (f). And schema changes are transactional too: a CREATE TABLE inside BEGIN is undone by ROLLBACK as if it never ran (MySQL and Oracle commit DDL on their own). `to_regclass(\'draft\')` gives the table\'s name if it exists and NULL, shown as ∅, if not.',
      L('BEGIN;', 'CREATE TABLE draft (n int);', 'SELECT now() = clock_timestamp();', 'ROLLBACK;', "SELECT to_regclass('draft');"),
      'f\n∅',
    ),
    explain(
      'Isolation: what a transaction sees of the others',
      'Connections work at the same time; isolation decides what a transaction sees of the others. READ COMMITTED (the default): each statement sees what was committed before that statement began. REPEATABLE READ: every statement sees the snapshot taken at the transaction\'s first statement. SERIALIZABLE: results as if transactions ran one after another. At the last two a conflicting write can fail with SQLSTATE 40001 (a five-character error code; could not serialize access): retry the whole transaction. A single `UPDATE counter SET n = n + 1` never loses an increment: a second writer waits, then at READ COMMITTED adds 1 to the new value (the example prints 2); at the others it gets 40001.',
      L('CREATE TABLE counter (id int, n int);', 'INSERT INTO counter VALUES (1, 0);', 'UPDATE counter SET n = n + 1 WHERE id = 1;', 'UPDATE counter SET n = n + 1 WHERE id = 1;', 'SELECT n FROM counter;'),
      '2',
    ),
    transcript(
      'Two sessions side by side (a transcript)',
      'The failure needs two sessions, so this is a labelled transcript, not a run. Counter n = 0; each session reads n, then writes n + 1 computed in the app. READ COMMITTED: A reads 0. B reads 0. A writes 1 and commits. B writes 1 and commits. Final n = 1: one increment is lost, silently. REPEATABLE READ: A reads 0. B reads 0. A writes 1 and commits. B\'s write fails: ERROR could not serialize access due to concurrent update. B rolls back, retries the whole transaction, reads 1, writes 2. Final n = 2. It works like a version column in JPA or Django, but the database does it for you.',
    ),
    watch('Run the statements one at a time. The two transfer UPDATEs run inside BEGIN; the bonus +5 comes after SAVEPOINT bonus and is undone by ROLLBACK TO bonus; COMMIT keeps the rest. The SELECT shows 1|70 and 2|30.'),
    gotcha('A transaction makes changes all-or-nothing, but at READ COMMITTED it does not stop two sessions from reading the same value and both writing from it. For read-then-write, compute in one UPDATE, lock the row (next lesson: SELECT ... FOR UPDATE), or use REPEATABLE READ or SERIALIZABLE and retry when it fails.'),
    recap('BEGIN ... COMMIT applies changes together; ROLLBACK discards them all; ROLLBACK TO a savepoint undoes only the later work.', 'now() is fixed at the start of the transaction, and DDL such as CREATE TABLE is rolled back too.', 'READ COMMITTED: each statement sees what was committed before it began.', 'REPEATABLE READ and SERIALIZABLE can fail with 40001: retry the whole transaction.'),
  ],
  'sql-locks': [
    reasoned(
      'Two sessions both run `SELECT balance` (100), each subtracts 10 in application code and writes back 90. What is the final balance?',
      ['80', '90', '100'],
      1,
      'Both wrote 90 based on the same read: one update is lost. `SELECT … FOR UPDATE` would make the second session wait and read 90.',
      'Lost update under READ COMMITTED without row locks (PostgreSQL docs, Explicit Locking).',
    ),
    explain(
      'The lost update',
      'A plain SELECT locks nothing. Suppose three withdrawals each read the balance (all see 100), work out the new balance in the app, and write it as a fixed number: 95, 80, 90. Each UPDATE simply sets the number it was given, so the last one wins: 90, and two withdrawals are lost. That is a lost update, the same read-modify-write race as two threads sharing a counter. The cure is not to write a value computed from an old read: either compute in the UPDATE itself, or lock the row while you read it.',
      L('CREATE TABLE account (id int, balance int);', 'INSERT INTO account VALUES (1, 100);', 'UPDATE account SET balance = 95 WHERE id = 1;  -- withdraw 5', 'UPDATE account SET balance = 80 WHERE id = 1;  -- withdraw 20', 'UPDATE account SET balance = 90 WHERE id = 1;  -- withdraw 10', 'SELECT balance FROM account;'),
      '90',
    ),
    explain(
      'SELECT ... FOR UPDATE',
      '`SELECT ... FOR UPDATE` locks the rows it returns until the transaction ends with COMMIT or ROLLBACK. A plain UPDATE or DELETE locks the rows it changes the same way. Another session that tries to change or lock a locked row waits, then works with the newest committed version: a waiting FOR UPDATE reads the updated balance. Plain SELECTs never wait. The lock is on table rows, so each result row must be one table row: FOR UPDATE is refused with an aggregate, GROUP BY or DISTINCT. Lock only what you will change: here job 1, and the UPDATE names exactly that row.',
      L('CREATE TABLE job (id int, status text);', "INSERT INTO job VALUES (1, 'queued'), (2, 'queued'), (3, 'done');", 'BEGIN;', "SELECT id FROM job WHERE status = 'queued' ORDER BY id LIMIT 1 FOR UPDATE;", "UPDATE job SET status = 'running' WHERE id = 1;", 'COMMIT;', 'SELECT id, status FROM job ORDER BY id;'),
      '1\n1|running\n2|queued\n3|done',
    ),
    explain(
      'Not waiting: SKIP LOCKED and NOWAIT',
      'Workers taking jobs from one table would all wait for the same first row. Transcript, not a run: session A has locked job 1 and not committed. B runs `FOR UPDATE`: B waits until A ends. B runs `FOR UPDATE NOWAIT`: B fails at once with could not obtain lock on row. B runs `FOR UPDATE SKIP LOCKED`: B skips job 1 and returns the next unlocked job, 2. Two sessions inserting the same primary key: A inserts id 5, B inserts id 5 and waits for A; if A commits, B fails with a duplicate key error, and if A rolls back, B succeeds. In the example nobody else holds a lock: the LIMIT 1 query gives 1, the SKIP LOCKED query all three (your own locks are not skipped).',
      L('CREATE TABLE task (id int PRIMARY KEY);', 'INSERT INTO task VALUES (1), (2), (3);', 'BEGIN;', 'SELECT id FROM task ORDER BY id LIMIT 1 FOR UPDATE;', 'SELECT id FROM task ORDER BY id FOR UPDATE SKIP LOCKED;', 'COMMIT;'),
      '1\n1\n2\n3',
    ),
    explain(
      'The job-queue claim',
      'A queue worker picks a job and marks it in one statement. The CTE (`WITH next AS (...)`) selects and locks the rows; `UPDATE ... FROM next` changes exactly those rows; `RETURNING` hands back what was claimed. With `SKIP LOCKED`, two workers running it together never get the same job. `LIMIT 2` counts rows actually locked and returned, so a worker that skips a locked job takes the next one instead of coming back short. A row lock stops only the same row being claimed twice: two jobs for the same customer can still land in one batch, so a rule across jobs needs more (a constraint or an advisory lock).',
      L('CREATE TABLE job (id int PRIMARY KEY, status text);', "INSERT INTO job VALUES (1, 'queued'), (2, 'queued'), (3, 'queued'), (4, 'done');", 'WITH next AS (', "  SELECT id FROM job WHERE status = 'queued'", '  ORDER BY id LIMIT 2 FOR UPDATE SKIP LOCKED)', "UPDATE job SET status = 'running' FROM next", 'WHERE job.id = next.id RETURNING job.id;', 'SELECT id, status FROM job ORDER BY id;'),
      '1\n2\n1|running\n2|running\n3|queued\n4|done',
    ),
    explain(
      'Deadlocks: lock in one order',
      'Transfer A locks account 1 and then wants 2; transfer B, at the same moment, locks 2 and then wants 1. Each waits for the other forever: a deadlock. PostgreSQL detects it (after `deadlock_timeout`, one second by default) and aborts one of them with deadlock detected; which one is not predictable. The fix is to lock rows in the same order everywhere, for example both rows in one statement sorted by id, `WHERE id IN (2, 1) ORDER BY id FOR UPDATE`. Then whoever locks row 1 first also gets row 2, and the other simply waits. A stricter isolation level such as SERIALIZABLE does not change lock order, so it is no cure for deadlocks.',
      L('CREATE TABLE account (id int, balance int);', 'INSERT INTO account VALUES (1, 100), (2, 100);', 'BEGIN;', 'SELECT id, balance FROM account WHERE id IN (2, 1) ORDER BY id FOR UPDATE;', 'UPDATE account SET balance = balance - 10 WHERE id = 2;', 'UPDATE account SET balance = balance + 10 WHERE id = 1;', 'COMMIT;', 'SELECT id, balance FROM account ORDER BY id;'),
      '1|100\n2|100\n1|110\n2|90',
    ),
    explain(
      'Locks the app invents',
      'A row lock lives only while a transaction is open. A worker that holds a job for minutes can\'t keep one open that long, so apps invent locks. A lease is plain columns, `locked_by` and `locked_at`, set by a guarded UPDATE; the second worker gets no row, and a timeout on `locked_at` frees a crashed worker\'s job. An advisory lock is a lock on a number you choose, attached to no row: `pg_try_advisory_xact_lock(42)` returns true or false at once and is released at COMMIT. `pg_notify(\'jobs\', \'7\')` wakes sessions that LISTEN, but only at COMMIT, and it stores nothing: an offline listener misses it.',
      L('CREATE TABLE job (id int PRIMARY KEY, locked_by text, locked_at timestamptz);', 'INSERT INTO job VALUES (1, NULL, NULL);', "UPDATE job SET locked_by = 'w1', locked_at = now()", '  WHERE id = 1 AND locked_by IS NULL RETURNING id;', "UPDATE job SET locked_by = 'w2', locked_at = now()", '  WHERE id = 1 AND locked_by IS NULL RETURNING id;', 'BEGIN;', 'SELECT pg_try_advisory_xact_lock(42);', 'COMMIT;'),
      '1\nt',
    ),
    watch('Run the statements one at a time. The FOR UPDATE read returns 100 and holds row 1 until COMMIT; the UPDATE subtracts 5 from the current balance. The last SELECT shows 1|95 and 2|40.'),
    gotcha('A transaction left open holds its row locks, and everything that wants those rows waits behind it. `SET lock_timeout = \'2s\'` makes a waiting statement fail instead. To find the blocker, read `pg_stat_activity` (one row per session: `pid`, `state`, `query`; look for `idle in transaction`) and `pg_blocking_pids(pid)`; `pg_locks` lists the locks themselves. `pg_terminate_backend(pid)` ends a session and rolls its transaction back. Deadlocks are the other kind of stuck: lock rows in one order and retry an aborted transaction.'),
    recap('A plain SELECT takes no lock: read, compute, write can lose updates.', 'FOR UPDATE locks the returned table rows until COMMIT or ROLLBACK; SKIP LOCKED skips locked rows, NOWAIT fails instead of waiting.', 'A queue claim is a CTE with LIMIT ... FOR UPDATE SKIP LOCKED, then UPDATE ... FROM it with RETURNING.', 'Lock rows in one order and retry after a deadlock; leases and advisory locks cover what a transaction cannot.'),
  ],
  'sql-indexes': [
    reasoned(
      'There is an index on `email`. Can `WHERE lower(email) = \'ada@x.io\'` use it?',
      ['Yes, always', 'No: the predicate is on lower(email), not email', 'Only with LIMIT'],
      1,
      'An index stores the indexed expression. A query on a different expression needs an index on that expression, such as `(lower(email))`.',
      'PostgreSQL docs (Indexes on Expressions).',
    ),
    explain(
      'What an index is, and EXPLAIN',
      'Without help, a filter reads every row of the table: a Seq Scan (sequential scan). An index is a separate structure, sorted by the indexed column, that leads straight to the matching rows, like a book\'s index. The default type, a B-tree, also serves <, > and ORDER BY, which a Python dict or Java HashMap cannot. `CREATE INDEX name ON table (column)` builds one. `EXPLAIN` shows the plan without running the query. A small table is read faster in full, so the examples `SET enable_seqscan = off` (it discourages Seq Scans; `Disabled: true` marks one used anyway). `generate_series(1, 300)` makes the numbers 1 to 300, one invoice each, and `date + g` adds g days.',
      L('CREATE TABLE invoice (id int PRIMARY KEY, due date);', "INSERT INTO invoice SELECT g, date '2024-01-01' + g FROM generate_series(1, 300) AS g;", 'CREATE INDEX invoice_due_idx ON invoice (due);', 'SET enable_seqscan = off;', "EXPLAIN (COSTS OFF) SELECT id FROM invoice WHERE due = '2024-03-10';"),
      "Bitmap Heap Scan on invoice\n  Recheck Cond: (due = '2024-03-10'::date)\n  ->  Bitmap Index Scan on invoice_due_idx\n        Index Cond: (due = '2024-03-10'::date)",
    ),
    explain(
      'Filter on the column, or index the expression',
      'An index on `joined` answers conditions on joined itself: =, <, >, BETWEEN. A calculation on the column, such as `extract(month FROM joined) = 3`, can\'t use it: the plan is a Seq Scan with a Filter (tested on every row read), not an Index Cond (answered inside the index); Index Scan and Bitmap Index Scan (which first gathers the matching row positions) both use the index. Rewrite it as a range on the column: March is `joined >= \'2024-03-01\' AND joined < \'2024-04-01\'`. When the filter must be a calculation, index the calculation: `CREATE INDEX ... ON member (lower(email))` serves `WHERE lower(email) = ...` but only that exact expression, and a plain index on email does not.',
      L('CREATE TABLE member (id int PRIMARY KEY, email text, joined date);', "INSERT INTO member SELECT g, 'u' || g || '@Example.com', date '2024-01-01' + g FROM generate_series(1, 300) AS g;", 'CREATE INDEX member_joined_idx ON member (joined);', 'CREATE INDEX member_email_lower_idx ON member (lower(email));', 'SET enable_seqscan = off;', 'EXPLAIN (COSTS OFF) SELECT id FROM member', "  WHERE joined >= '2024-03-01' AND joined < '2024-04-01';", 'EXPLAIN (COSTS OFF) SELECT id FROM member', "  WHERE lower(email) = 'u7@example.com';"),
      "Bitmap Heap Scan on member\n  Recheck Cond: ((joined >= '2024-03-01'::date) AND (joined < '2024-04-01'::date))\n  ->  Bitmap Index Scan on member_joined_idx\n        Index Cond: ((joined >= '2024-03-01'::date) AND (joined < '2024-04-01'::date))\nBitmap Heap Scan on member\n  Recheck Cond: (lower(email) = 'u7@example.com'::text)\n  ->  Bitmap Index Scan on member_email_lower_idx\n        Index Cond: (lower(email) = 'u7@example.com'::text)",
    ),
    explain(
      'Unique and partial indexes',
      '`CREATE UNIQUE INDEX` refuses two rows with the same indexed values. Adding `WHERE condition` makes it partial: it covers only matching rows. Together: "at most one active subscription per member". The rule is checked on every write, UPDATE included: member 8\'s ended row can become active, but turning member 7\'s second row active fails with duplicate key value violates unique constraint "sub_one_active". NULL never equals NULL, so a nullable key never collides; index `COALESCE(key, \'\')` to make missing keys collide. To upsert against a partial index, repeat its condition: `ON CONFLICT (member_id) WHERE state = \'active\' DO NOTHING` skips the row quietly.',
      L('CREATE TABLE sub (id int PRIMARY KEY, member_id int, state text);', "INSERT INTO sub VALUES (1, 7, 'active'), (2, 7, 'ended'), (3, 8, 'ended');", "CREATE UNIQUE INDEX sub_one_active ON sub (member_id) WHERE state = 'active';", "INSERT INTO sub VALUES (4, 7, 'active') ON CONFLICT (member_id) WHERE state = 'active' DO NOTHING;", "UPDATE sub SET state = 'active' WHERE id = 3;", 'SELECT id, state FROM sub ORDER BY id;', "UPDATE sub SET state = 'active' WHERE id = 2;"),
      { output: '1|active\n2|ended\n3|active', error: 'duplicate key value violates unique constraint "sub_one_active"' },
    ),
    explain(
      'Composite indexes and order',
      'An index on `(member_id, created_at DESC)` is sorted by member_id, and within one member by created_at, newest first. So `WHERE member_id = 7 ORDER BY created_at DESC` reads rows already in order, with no Sort step, and `ORDER BY created_at` reads the same index backwards (Index Scan Backward). Sorting by another column, such as total, needs a Sort. created_at is sorted only within one member_id, so a range on the leading column (`member_id >= 7`) or a filter on created_at alone loses that order and the Sort stays, even with PostgreSQL 18\'s skip scan. Every index is also updated on each write.',
      L('CREATE TABLE purchase (id int PRIMARY KEY, member_id int, created_at date, total int);', "INSERT INTO purchase VALUES (1, 7, '2024-01-05', 30), (2, 7, '2024-02-01', 12);", 'CREATE INDEX purchase_member_created_idx ON purchase (member_id, created_at DESC);', 'SET enable_seqscan = off;', 'EXPLAIN (COSTS OFF) SELECT id FROM purchase', '  WHERE member_id = 7 ORDER BY created_at;', 'EXPLAIN (COSTS OFF) SELECT id FROM purchase', '  WHERE member_id = 7 ORDER BY total;'),
      'Index Scan Backward using purchase_member_created_idx on purchase\n  Index Cond: (member_id = 7)\nSort\n  Sort Key: total\n  ->  Index Scan using purchase_member_created_idx on purchase\n        Index Cond: (member_id = 7)',
    ),
    explain(
      'Covering and partial indexes: can this one serve my query?',
      '`INCLUDE (col)` stores extra columns in the index without sorting by them, so a query that reads only indexed and included columns can be answered from the index alone: an Index Only Scan (once VACUUM, the table clean-up command, has marked the pages all-visible). Included columns can be returned but not searched. A partial index serves only a query whose WHERE implies its predicate: `state = \'new\'` is covered, `state <> \'done\'` is not, even if it matches the same rows. In the example the first query uses job_new_idx; the second falls back to a (discouraged) Seq Scan.',
      L('CREATE TABLE job (id int PRIMARY KEY, kind text, state text, prio int);', "INSERT INTO job SELECT g, 'k' || g % 3, CASE WHEN g % 5 = 0 THEN 'done' ELSE 'new' END, g FROM generate_series(1, 400) AS g;", "CREATE INDEX job_new_idx ON job (kind, prio) INCLUDE (id) WHERE state = 'new';", 'VACUUM ANALYZE job;', 'SET enable_seqscan = off;', 'EXPLAIN (COSTS OFF) SELECT id FROM job', "  WHERE state = 'new' AND kind = 'k1' AND prio > 390;", 'EXPLAIN (COSTS OFF) SELECT id FROM job', "  WHERE state <> 'done' AND kind = 'k1' AND prio > 390;"),
      "Index Only Scan using job_new_idx on job\n  Index Cond: ((kind = 'k1'::text) AND (prio > 390))\nSeq Scan on job\n  Disabled: true\n  Filter: ((state <> 'done'::text) AND (prio > 390) AND (kind = 'k1'::text))",
    ),
    explain(
      'Reading the numbers: EXPLAIN ANALYZE',
      '`EXPLAIN` shows the planner\'s guess. `EXPLAIN ANALYZE` runs the statement and adds what happened: `actual rows` against the estimate, and `Rows Removed by Filter`, the rows read and thrown away (a big number beside a small result means an index would help). Costs are the planner\'s unit-less guesses; its row estimates come from statistics that ANALYZE refreshes. Because it really runs, an UPDATE or DELETE really happens: wrap it in BEGIN ... ROLLBACK, as here (the last query shows all 300 rows back). The DELETE reports rows=0.00 because it returns nothing; the Seq Scan under it found 1 row and removed 299. The extra options only keep the output stable.',
      L('CREATE TABLE invoice (id int PRIMARY KEY, email text);', "INSERT INTO invoice SELECT g, 'u' || g FROM generate_series(1, 300) AS g;", 'BEGIN;', 'EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF, BUFFERS OFF)', "  DELETE FROM invoice WHERE email = 'u7';", 'ROLLBACK;', 'SELECT count(*) FROM invoice;'),
      "Delete on invoice (actual rows=0.00 loops=1)\n  ->  Seq Scan on invoice (actual rows=1.00 loops=1)\n        Filter: (email = 'u7'::text)\n        Rows Removed by Filter: 299\n300",
    ),
    watch('Run the statements one at a time. With sequential scans switched off, EXPLAIN shows the plan for `member_id = 7`: Index Scan using purchase_member_created_idx, with Index Cond: (member_id = 7), the leading column of the composite index.'),
    gotcha('An index is used only when the planner thinks it is cheaper than reading the table, and it is not free: every write updates every index. A plain CREATE INDEX blocks writes while it builds; on a live table use `CREATE INDEX CONCURRENTLY` (not inside a transaction). B-tree is the default; jsonb and array containment (`@>`, `?`) need `USING gin`.'),
    recap('An index finds rows by the indexed column or expression; EXPLAIN shows the plan, EXPLAIN ANALYZE the real row counts.', 'Filter on the column, as a range; index an expression when you must filter on it.', 'A partial unique index enforces "one per ... where ..." on INSERT and UPDATE; a query must imply its predicate to use it.', 'A composite index serves its leading columns and returns rows in its order; INCLUDE adds columns for index-only scans.'),
  ],
  'sql-routines': [
    guess('What does the last query return?', L(
      'CREATE TABLE t (n int);',
      'CREATE FUNCTION skip() RETURNS trigger LANGUAGE plpgsql AS $$',
      'BEGIN',
      '  RETURN NULL;',
      'END;',
      '$$;',
      'CREATE TRIGGER t_skip BEFORE INSERT ON t FOR EACH ROW EXECUTE FUNCTION skip();',
      'INSERT INTO t VALUES (1);',
      'SELECT count(*) FROM t;',
    ), ['1', '0', 'An error'], 1, '0', 'A BEFORE row trigger that returns NULL cancels the write for that row, silently.'),
    explain(
      'Your own functions',
      '`CREATE FUNCTION` stores a function in the database, to call like `lower` or `round`; it runs inside the server, next to the data, not in your app. You give its parameters and types, what it RETURNS, the LANGUAGE its body is written in, and the body between `$$` and `$$` (dollar quotes, which save you doubling every quote inside). A `LANGUAGE sql` function runs a query: `add_vat(10)` gives 12.00. PL/pgSQL (`LANGUAGE plpgsql`) is PostgreSQL\'s own language with variables and IF; its body sits between BEGIN and END. `DO $$ BEGIN ... END $$;` runs such a block once, without a name or a result.',
      L('CREATE FUNCTION add_vat(price numeric) RETURNS numeric LANGUAGE sql AS $$', '  SELECT round(price * 1.2, 2)', '$$;', 'SELECT add_vat(10), add_vat(2.50);'),
      '12.00|3.00',
    ),
    explain(
      'A function with logic',
      'PL/pgSQL adds variables and control flow. `DECLARE` lists variables; `UPDATE ... RETURNING qty INTO left_over` stores the changed row\'s value in one (NULL if no row matched), and `SELECT count(*) INTO n FROM t` does the same for a query; `IF ... THEN ... END IF` branches; `RAISE EXCEPTION \'not enough %\', p_item` stops with that message and rolls back what the statement did; `RETURN` hands the value back. `PERFORM query` runs a query and discards its result (a bare SELECT is an error in a function body); `GET DIAGNOSTICS n = ROW_COUNT` counts the rows the last command changed. The first call leaves 6; the second raises.',
      L('CREATE TABLE stock (item text PRIMARY KEY, qty int);', "INSERT INTO stock VALUES ('pen', 10);", 'CREATE FUNCTION take(p_item text, p_n int) RETURNS int LANGUAGE plpgsql AS $$', 'DECLARE left_over int;', 'BEGIN', '  UPDATE stock SET qty = qty - p_n WHERE item = p_item RETURNING qty INTO left_over;', "  IF left_over < 0 THEN RAISE EXCEPTION 'not enough %', p_item; END IF;", '  RETURN left_over;', 'END;', '$$;', "SELECT take('pen', 4);", "SELECT take('pen', 9);"),
      { output: '6', error: 'not enough pen' },
    ),
    explain(
      'Triggers run on every write',
      'A trigger makes the database call a function by itself when rows are inserted, updated or deleted. The function is declared `RETURNS trigger`; `CREATE TRIGGER ... BEFORE INSERT ON member FOR EACH ROW EXECUTE FUNCTION tidy_email()` attaches it, and `FOR EACH ROW` means it runs once for every row written. In a row trigger, `NEW` is the row about to be written, and `:=` assigns to its fields. Returning NEW stores the row, with your changes. Here the email loses its spaces (trim) and capitals (lower) before it is stored: bo@example.com, and `length` counts its 14 characters.',
      L('CREATE TABLE member (id int, email text);', 'CREATE FUNCTION tidy_email() RETURNS trigger LANGUAGE plpgsql AS $$', 'BEGIN', '  NEW.email := lower(trim(NEW.email));', '  RETURN NEW;', 'END;', '$$;', 'CREATE TRIGGER member_tidy BEFORE INSERT ON member', '  FOR EACH ROW EXECUTE FUNCTION tidy_email();', "INSERT INTO member VALUES (1, '  Bo@Example.COM ');", 'SELECT email, length(email) FROM member;'),
      'bo@example.com|14',
    ),
    explain(
      'BEFORE triggers: return NEW or skip',
      'The value a BEFORE row trigger returns decides what happens to the row. Returning NEW writes it (with any changes made to NEW). Returning NULL skips the write for that row: no error, no warning, the row simply isn\'t stored or changed. So a trigger that edits NEW but then returns NULL throws its own work away, and an UPDATE seems to do nothing. In the example both rows of the INSERT are skipped, and the table stays empty.',
      L('CREATE TABLE t (n int);', 'CREATE FUNCTION skip() RETURNS trigger LANGUAGE plpgsql AS $$', 'BEGIN', '  RETURN NULL;', 'END;', '$$;', 'CREATE TRIGGER t_skip BEFORE INSERT ON t FOR EACH ROW EXECUTE FUNCTION skip();', 'INSERT INTO t VALUES (1), (2);', 'SELECT count(*) FROM t;'),
      '0',
    ),
    explain(
      'AFTER triggers, OLD and NEW',
      'An AFTER trigger runs once the change is done. It can no longer alter the row, and its return value is ignored (RETURN NULL is the habit), so it suits logging. In an UPDATE trigger `OLD` is the row before the change and `NEW` the row after, so `NEW.cents - OLD.cents` is how much it changed, here 50. In INSERT triggers there is no OLD, and in DELETE triggers no NEW. A trigger\'s own INSERT fires the target table\'s triggers too, so triggers can chain.',
      L('CREATE TABLE price (item text, cents int);', 'CREATE TABLE price_log (item text, delta int);', "INSERT INTO price VALUES ('pen', 100), ('ink', 300);", 'CREATE FUNCTION log_price() RETURNS trigger LANGUAGE plpgsql AS $$', 'BEGIN', '  INSERT INTO price_log VALUES (NEW.item, NEW.cents - OLD.cents);', '  RETURN NULL;', 'END;', '$$;', 'CREATE TRIGGER price_audit AFTER UPDATE ON price', '  FOR EACH ROW EXECUTE FUNCTION log_price();', "UPDATE price SET cents = cents + 50 WHERE item = 'ink';", 'SELECT item, delta FROM price_log;'),
      'ink|50',
    ),
    explain(
      'Per row, per statement, and only when',
      '`FOR EACH ROW` runs the trigger once for every row the statement changes; `FOR EACH STATEMENT` runs it once per statement, even for zero rows, and sees no NEW or OLD. `WHEN (condition)` limits a row trigger to rows where it is true. `UPDATE OF qty` fires only when qty is named in the SET list, even if its value stays the same. Triggers for one event run in alphabetical order of their names. Here `least(qty, 10)` (the smaller value) touches all three rows, but only 12 and 25 change; with the WHEN the log gets rows 2 and 3 only.',
      L('CREATE TABLE item (id int, qty int);', 'CREATE TABLE item_log (id int);', 'INSERT INTO item VALUES (1, 3), (2, 12), (3, 25);', 'CREATE FUNCTION log_change() RETURNS trigger LANGUAGE plpgsql AS $$', 'BEGIN', '  INSERT INTO item_log VALUES (NEW.id);', '  RETURN NULL;', 'END;', '$$;', 'CREATE TRIGGER item_change AFTER UPDATE ON item FOR EACH ROW', '  WHEN (OLD.qty IS DISTINCT FROM NEW.qty) EXECUTE FUNCTION log_change();', 'UPDATE item SET qty = least(qty, 10);', 'SELECT id FROM item_log ORDER BY id;'),
      '2\n3',
    ),
    watch('Run the statements one at a time: CREATE TABLE, CREATE FUNCTION, CREATE TRIGGER, then the INSERT, which leaves updated_at out. The BEFORE trigger sets it on NEW before the row is stored, so the SELECT shows 1|2024-06-01 12:00:00+00.'),
    gotcha('A BEFORE row trigger that returns NULL (or never reaches RETURN NEW) silently cancels the write for that row, with no error. Row triggers also run once per row, which adds up on bulk writes, and a trigger that writes to another table fires that table\'s triggers in turn.'),
    recap('CREATE FUNCTION stores a function; PL/pgSQL adds DECLARE, IF, RAISE EXCEPTION and RETURN.', 'A trigger calls a function on INSERT, UPDATE or DELETE, once per row or once per statement.', 'BEFORE row triggers return NEW to write (changed) or NULL to skip.', 'AFTER triggers see OLD and NEW; WHEN limits which rows fire them.'),
  ],
  'sql-rls': [
    reasoned(
      'RLS is enabled on a table, and no policy exists yet. What does a role that is subject to RLS see?',
      ['Every row', 'No rows', 'An error on every query'],
      1,
      'With RLS on and no policy allowing them, rows are hidden: the default is deny.',
      'PostgreSQL docs (Row Security Policies): if no policy exists, a default-deny policy is used.',
    ),
    explain(
      'Roles and GRANT',
      'Every connection acts as a role, a database user. The role that creates a table owns it; other roles may do nothing with it until they are granted privileges: `GRANT SELECT ON note TO demo_app` allows reading, and INSERT, UPDATE and DELETE are granted the same way (`GRANT SELECT (body) ON note` limits it to one column). Without a privilege the statement fails: permission denied for table note. `SET ROLE demo_app` switches the session to that role, which is how these examples test what an app\'s role may do; the lines before it run as you, the owner. A comment `-- role x already exists` means x was created for you.',
      L('CREATE ROLE demo_app;', 'CREATE TABLE note (id int PRIMARY KEY, owner_id int, body text);', "INSERT INTO note VALUES (1, 1, 'groceries'), (2, 2, 'taxes');", 'SET ROLE demo_app;', 'SELECT body FROM note;'),
      { setup: roleSetup('demo_app'), output: '', error: 'permission denied for table note' },
    ),
    explain(
      'Row-level security: default deny',
      'GRANT works per table (or column). Row-level security (RLS) adds a filter on which rows a role may see and change. `ALTER TABLE note ENABLE ROW LEVEL SECURITY` switches it on, and from then on a role sees only the rows some policy allows. With no policy at all nothing is allowed, so the query doesn\'t fail, it just sees no rows: the count is 0 though the table holds 2, and the role has SELECT. Unlike an `if` in your app code, a policy binds every client that connects as that role, psql (the command-line client) included.',
      L('CREATE ROLE demo_rls;', 'CREATE TABLE note (id int PRIMARY KEY, owner_id int, body text);', "INSERT INTO note VALUES (1, 1, 'groceries'), (2, 2, 'taxes');", 'GRANT SELECT ON note TO demo_rls;', 'ALTER TABLE note ENABLE ROW LEVEL SECURITY;', 'SET ROLE demo_rls;', 'SELECT count(*) FROM note;'),
      { setup: roleSetup('demo_rls'), output: '0' },
    ),
    explain(
      'Policies with USING',
      '`CREATE POLICY name ON note USING (condition)` allows the rows for which the condition is true. Apps often pass the current user\'s id in a setting: `SET app.user_id = \'2\'` stores it for the session, and `current_setting(\'app.user_id\')` reads it back as text, hence the `::int`. User 2 then sees notes 2 and 3 only. The policy filters first, and the query\'s own WHERE then works on what is left: no visible note starts with g, so that count is 0, though note 1 does.',
      L('CREATE ROLE demo_own;', 'CREATE TABLE note (id int PRIMARY KEY, owner_id int, body text);', "INSERT INTO note VALUES (1, 1, 'groceries'), (2, 2, 'taxes'), (3, 2, 'trip');", 'GRANT SELECT ON note TO demo_own;', 'ALTER TABLE note ENABLE ROW LEVEL SECURITY;', "CREATE POLICY own_notes ON note USING (owner_id = current_setting('app.user_id')::int);", 'SET ROLE demo_own;', "SET app.user_id = '2';", 'SELECT id, body FROM note ORDER BY id;', "SELECT count(*) FROM note WHERE body LIKE 'g%';"),
      { setup: roleSetup('demo_own'), output: '2|taxes\n3|trip\n0' },
    ),
    explain(
      'Passing the user in, safely',
      'A connection pool hands one connection to many users in turn. A plain `SET app.user_id` lasts for the connection, so the next user inherits it. Set it per transaction instead: `SET LOCAL app.user_id = \'2\'` inside BEGIN, or `set_config(\'app.user_id\', \'2\', true)` (true = local), reverts at COMMIT. Read it as `nullif(current_setting(\'app.user_id\', true), \'\')::int`: the `true` returns NULL instead of an error when the setting never existed, and after a SET LOCAL ends it reads as an empty text, not NULL, which `::int` rejects. A NULL makes the policy match nothing. The role can run SET itself, so this is plumbing, not a wall against a hostile client.',
      L('CREATE ROLE demo_pool;', 'CREATE TABLE note (id int PRIMARY KEY, owner_id int, body text);', "INSERT INTO note VALUES (1, 1, 'groceries'), (2, 2, 'taxes'), (3, 2, 'trip');", 'GRANT SELECT ON note TO demo_pool;', 'ALTER TABLE note ENABLE ROW LEVEL SECURITY;', "CREATE POLICY own_notes ON note USING (owner_id = nullif(current_setting('app.user_id', true), '')::int);", 'SET ROLE demo_pool;', 'BEGIN;', "SET LOCAL app.user_id = '2';", 'SELECT count(*) FROM note;', 'COMMIT;', 'SELECT count(*) FROM note;'),
      { setup: roleSetup('demo_pool'), output: '2\n0' },
    ),
    explain(
      'Policies per command, and WITH CHECK',
      '`FOR SELECT`, `FOR INSERT`, `FOR UPDATE` or `FOR DELETE` limits a policy to one command; without FOR it covers all. USING filters existing rows; `WITH CHECK (condition)` tests new rows being written, and a row that fails gets new row violates row-level security policy. Leave WITH CHECK out and USING is used for new rows too. A command with no policy of its own just finds no rows: here no policy allows UPDATE, so it changes nothing and taxes stays. A missing GRANT is an error. `INSERT ... RETURNING` also needs the new row to pass a SELECT policy, or it fails.',
      L('CREATE ROLE demo_cmd;', 'CREATE TABLE note (id int PRIMARY KEY, owner_id int, body text);', "INSERT INTO note VALUES (2, 2, 'taxes');", 'GRANT SELECT, INSERT, UPDATE ON note TO demo_cmd;', 'ALTER TABLE note ENABLE ROW LEVEL SECURITY;', 'CREATE POLICY own_read ON note FOR SELECT USING (owner_id = 2);', 'CREATE POLICY own_insert ON note FOR INSERT WITH CHECK (owner_id = 2);', 'SET ROLE demo_cmd;', "INSERT INTO note VALUES (3, 2, 'trip');", "UPDATE note SET body = 'x' WHERE id = 2;", 'SELECT id, body FROM note ORDER BY id;', "INSERT INTO note VALUES (4, 1, 'draft');"),
      { setup: roleSetup('demo_cmd'), output: '2|taxes\n3|trip', error: 'new row violates row-level security policy for table "note"' },
    ),
    explain(
      'Owners bypass it',
      'Superusers and roles with the BYPASSRLS attribute always bypass RLS, and so, by default, does the table\'s owner. If the app connects as the owner, policies don\'t apply to it: here demo_owner owns note and counts both rows, although the policy allows only owner 2. `ALTER TABLE ... FORCE ROW LEVEL SECURITY` makes the owner subject to the policies too, and the count drops to 1 (FORCE does not bind superusers). A view reads with its creator\'s rights, so a view made by a bypassing role shows every row to its readers; create it `WITH (security_invoker = true)` to apply the caller\'s policies. Connect the app as a role that owns nothing.',
      L('CREATE ROLE demo_owner;', 'CREATE TABLE note (id int PRIMARY KEY, owner_id int);', 'INSERT INTO note VALUES (1, 1), (2, 2);', 'ALTER TABLE note OWNER TO demo_owner;', 'ALTER TABLE note ENABLE ROW LEVEL SECURITY;', 'CREATE POLICY own_notes ON note USING (owner_id = 2);', 'SET ROLE demo_owner;', 'SELECT count(*) FROM note;', 'RESET ROLE;', 'ALTER TABLE note FORCE ROW LEVEL SECURITY;', 'SET ROLE demo_owner;', 'SELECT count(*) FROM note;'),
      { setup: roleSetup('demo_owner'), output: '2\n1' },
    ),
    // CREATE ROLE is cluster-wide: on the build's shared server the role exists from the lesson's own check; the
    // app runs each snippet on a fresh database.
    { ...watch('Run the statements one at a time. As note_reader, with app.user_id set to 2, the policy hides note 1, so the SELECT shows 2|taxes and 3|trip.'), allowError: true },
    gotcha('The table owner bypasses RLS unless FORCE ROW LEVEL SECURITY is set, so policies tested as the owner prove nothing. Test with the role your application really connects as, and set the user per transaction (SET LOCAL), not per connection.'),
    recap('GRANT decides whether a role may use a table; without it, permission denied.', 'With RLS on, a role sees only rows a policy allows: no policy, no rows.', 'USING filters existing rows; WITH CHECK (USING if omitted) tests rows being written; RETURNING needs a SELECT policy.', 'Superusers, BYPASSRLS roles and table owners bypass RLS (FORCE binds owners); on a pool use SET LOCAL.'),
  ],
  'sql-app': [
    guess('What does the last statement return?', L('CREATE TABLE t (name text);', "INSERT INTO t VALUES ('x'' OR ''1''=''1'), ('a');", 'PREPARE find(text) AS SELECT count(*) FROM t WHERE name = $1;', "EXECUTE find('a'' OR ''1''=''1');"), ['2: the injection matched every row', '0: the whole text is compared as one value', 'An error'], 1, '0', 'A parameter is always a value: the quote characters are just part of the text, never SQL.'),
    explain(
      'Placeholders keep values out of the SQL',
      'An app must never paste user input into SQL text: input such as `x\' OR \'1\'=\'1` would close the quote and add SQL of its own (SQL injection). Instead the driver (pg in Node, psycopg, JDBC `PreparedStatement`) sends the SQL with placeholders, `$1`, `$2`, and the values in a separate message, so a value is never read as SQL. `PREPARE` and `EXECUTE` show that shape in SQL, but only as a demonstration: the quotes are doubled by hand (`\'\'`) inside the statement text, so an app that built an EXECUTE string from input would still be injectable. The example compares one complete text.',
      L('CREATE TABLE member (id int, name text);', "INSERT INTO member VALUES (1, 'Ada'), (2, 'Bo');", 'PREPARE by_name(text) AS SELECT id FROM member WHERE name = $1;', "EXECUTE by_name('Bo');", "EXECUTE by_name('x'' OR ''1''=''1');"),
      '2',
    ),
    explain(
      'Placeholders are values, never names',
      'A placeholder can stand wherever a value can: in WHERE, in VALUES, even in LIMIT. It can\'t stand for a table name, a column name or a keyword: `SELECT id FROM $1` fails with syntax error at or near "$1". `ORDER BY $1` is worse, because it runs: it sorts by the text \'total\', the same for every row, so the order isn\'t changed at all. To let users choose a column, check their choice against a fixed list of allowed names in the app, and build the SQL from that list.',
      L('CREATE TABLE purchase (id int, total int);', 'INSERT INTO purchase VALUES (1, 30), (2, 12), (3, 45);', 'PREPARE listing(text) AS SELECT id, $1 AS sort_key FROM purchase ORDER BY $1, id;', "EXECUTE listing('total');", 'PREPARE top(int) AS SELECT id FROM purchase ORDER BY total DESC LIMIT $1;', 'EXECUTE top(2);'),
      '1|total\n2|total\n3|total\n3\n1',
    ),
    explain(
      'Types cross the wire',
      'A placeholder has a type, and an array parameter needs the right one: `bigint[]` for a bigint column. An `int[]` cannot hold 3000000000 (the int limit is 2147483647): the statement fails with integer out of range (SQLSTATE 22003, the error\'s standard code). Drivers add their own rules: Node\'s pg returns bigint and `count(*)` as strings, because JavaScript numbers lose exactness above 2^53, and sends JSON as text, so write `$2::json`. A prepared statement holds one command, so a `BEGIN; SET LOCAL ...; COMMIT;` wrapper is sent as one text with its values written in. `unnest($1::bigint[])` turns an array into rows.',
      L('CREATE TABLE job (id bigint PRIMARY KEY);', 'INSERT INTO job VALUES (1), (3000000000);', 'PREPARE by_ids(bigint[]) AS', '  SELECT id FROM job WHERE id = ANY($1) ORDER BY id;', 'EXECUTE by_ids(ARRAY[3000000000]);', 'PREPARE by_ids32(int[]) AS', '  SELECT id FROM job WHERE id = ANY($1);', 'EXECUTE by_ids32(ARRAY[3000000000]);'),
      { output: '3000000000', error: 'integer out of range' },
    ),
    explain(
      'Reading SQL in app code',
      'App code often builds a query as a JavaScript template literal, text between backticks. Inside it, `${schema}` or `${late ? "AND run_at < now()" : ""}` is replaced by its value before the text goes to the database, while `$1` is left for the driver. The example is the SQL such a template produces when schema is \'app\' and late is true. Read app code by writing out the final statement. Schema-qualified names (app.job) are exact; a quoted "Job" is not job; the values in the array passed to the driver fill $1, $2 in order. When one function builds the text and another sends it, follow the calls from the sender.',
      L('CREATE SCHEMA app;', 'CREATE TABLE app.job (id int PRIMARY KEY, state text, run_at timestamptz);', "INSERT INTO app.job VALUES (1, 'created', now() - interval '1 hour'), (2, 'created', now() + interval '1 hour');", 'PREPARE next_job(text) AS', '  SELECT id FROM app.job WHERE state = $1 AND run_at < now();', "EXECUTE next_job('created');"),
      '1',
    ),
    explain(
      'One query instead of N: = ANY',
      'A page showing 10 members, each with their purchases, might run one query per member: 1 for the members plus 10 more, 11 round trips (the N+1 problem; ORMs with lazy loading do it for you, silently). Fetch all purchases in one query instead. An array is a list value, `ARRAY[7, 9]`, and the parameter type `int[]` means an array of ints. `x = ANY(array)` is true when x equals any element, so `member_id = ANY($1)` gets both members\' purchases in one round trip. A join does the same; either way the number of queries stops growing with N.',
      L('CREATE TABLE purchase (id int, member_id int);', 'INSERT INTO purchase VALUES (1, 7), (2, 9), (3, 7), (4, 5);', 'PREPARE of_members(int[]) AS', '  SELECT member_id, id FROM purchase', '  WHERE member_id = ANY($1) ORDER BY member_id, id;', 'EXECUTE of_members(ARRAY[7, 9]);'),
      '7|1\n7|3\n9|2',
    ),
    explain(
      'Writes that belong together',
      'Each statement an app sends commits on its own unless the app opens a transaction. When several writes must all happen or none, such as an order and its lines, send BEGIN, the statements, and COMMIT, or ROLLBACK if anything fails. With a connection pool, run all of them on the one connection you borrowed and give it back afterwards; a session-level `SET` left on it reaches the next borrower, so set per-request values with `SET LOCAL`. Keep transactions short: row locks are held until they end. Here an order and its lines are written in one transaction; the count shows both lines.',
      L('CREATE TABLE ord (id int PRIMARY KEY);', 'CREATE TABLE line (ord_id int REFERENCES ord, sku text);', 'BEGIN;', 'INSERT INTO ord VALUES (1);', "INSERT INTO line VALUES (1, 'pen'), (1, 'ink');", 'COMMIT;', 'SELECT count(*) FROM line WHERE ord_id = 1;'),
      '2',
    ),
    watch('Run the statements one at a time. EXECUTE member_purchases(7) fills $1 with 7 and returns 1|30 and 3|12. EXECUTE purchases_of(ARRAY[7, 9]) fetches both members in one query: 7|1, 7|3 and 9|2.'),
    gotcha('Parameters stand for values, never for table or column names; when a name must vary, choose it from a fixed list of allowed names in your code. And a parameter has a type: an `int[]` for a bigint column fails above 2147483647, so cast `$1::bigint[]`.'),
    recap('Placeholders ($1) carry values separately, so input can\'t become SQL; EXECUTE with a hand-built string does not.', 'Placeholders can\'t be names: `ORDER BY $1` sorts by a constant.', '`= ANY($1)` with a correctly typed array fetches many rows in one round trip.', 'Writes that belong together go in one transaction on one connection; per-request settings use SET LOCAL.'),
  ],  // ---- sql-internals (WP-SQL-S) ----
  // PGlite is one session with no autovacuum, so what needs several sessions or a running server (lock waits, VACUUM
  // timing, crashes, replication) is text; every example below runs, and every plan or number quoted is its verified output.
  'sql-internals': [
    guess('Where is the row after the UPDATE? `ctid` is a hidden column: the row\'s physical position (page, slot).', L('CREATE TABLE acct (id int PRIMARY KEY, bal int);', 'INSERT INTO acct VALUES (1, 100);', 'UPDATE acct SET bal = 90;', 'SELECT ctid FROM acct;'), ['(0,1): the row was changed in place', '(0,2): the update wrote a new copy of the row', 'An error: ctid is not a column'], 1, '(0,2)', 'PostgreSQL never overwrites a row: an UPDATE writes a new version in the next free slot and leaves the old one behind.'),
    explain(
      'Statistics: where row estimates come from',
      "The planner picks a plan by guessing, from statistics, each step's row count. `ANALYZE` samples the table and stores its size in `pg_class.reltuples` (-1 until analysed) and, per column, `pg_stats` facts: `n_distinct`, common values with their frequencies, a histogram (detail: `default_statistics_target`). Autovacuum, a background worker, runs it as rows change; after a bulk load run it yourself. A condition's guess is its fraction × reltuples; conditions are assumed independent, so fractions multiply: city and zip are 10% each, so 5000 × 0.1 × 0.1 is rows=50; but each city has one zip, and 500 rows match. `CREATE STATISTICS ... (dependencies)` records that: after ANALYZE, rows=500.",
      L('CREATE TABLE ord (id int PRIMARY KEY, city text, zip text);', "INSERT INTO ord SELECT g, 'c' || g % 10, 'z' || g % 10 FROM generate_series(1, 5000) AS g;", 'ANALYZE ord;', 'SELECT c.reltuples, s.n_distinct FROM pg_class c, pg_stats s', "  WHERE c.relname = 'ord' AND s.tablename = 'ord' AND s.attname = 'city';", "EXPLAIN SELECT * FROM ord WHERE city = 'c1' AND zip = 'z1';", 'CREATE STATISTICS ord_cz (dependencies) ON city, zip FROM ord;', 'ANALYZE ord;', "EXPLAIN SELECT * FROM ord WHERE city = 'c1' AND zip = 'z1';"),
      "5000|10\nSeq Scan on ord  (cost=0.00..103.00 rows=50 width=10)\n  Filter: ((city = 'c1'::text) AND (zip = 'z1'::text))\nSeq Scan on ord  (cost=0.00..103.00 rows=500 width=10)\n  Filter: ((city = 'c1'::text) AND (zip = 'z1'::text))",
    ),
    explain(
      'Join strategies, loops and anti joins',
      "A join node is one of three kinds. Nested Loop runs its inner side once per outer row (EXPLAIN ANALYZE prints loops=N): right when the outer side is small and the inner is found through an index, as for customer 7 (a PRIMARY KEY builds the index `cust_pkey`, which `id = 7` uses). Hash Join hashes one input and probes it with the other: right for large unsorted inputs, while the hash table fits in `work_mem`, else in disk batches. Merge Join walks two inputs already sorted on the join key. A bad estimate picks the wrong kind. `NOT EXISTS` becomes an Anti Join, which stops at the first match; `NOT IN (subquery)` cannot, as one NULL makes every test unknown, so it stays a filter with a SubPlan.",
      L('CREATE TABLE cust (id int PRIMARY KEY, name text);', 'CREATE TABLE ord (id int PRIMARY KEY, cust_id int, total int);', "INSERT INTO cust SELECT g, 'n' || g FROM generate_series(1, 1000) AS g;", 'INSERT INTO ord SELECT g, g % 1000 + 1, g FROM generate_series(1, 20000) AS g;', 'CREATE INDEX ord_cust_idx ON ord (cust_id);', 'ANALYZE cust, ord;', 'EXPLAIN (COSTS OFF) SELECT * FROM cust c JOIN ord o ON o.cust_id = c.id;', 'EXPLAIN (COSTS OFF) SELECT * FROM cust c JOIN ord o ON o.cust_id = c.id WHERE c.id = 7;', 'EXPLAIN (COSTS OFF) SELECT name FROM cust c', '  WHERE NOT EXISTS (SELECT 1 FROM ord o WHERE o.cust_id = c.id);', 'EXPLAIN (COSTS OFF) SELECT name FROM cust c', '  WHERE c.id NOT IN (SELECT cust_id FROM ord);'),
      "Hash Join\n  Hash Cond: (o.cust_id = c.id)\n  ->  Seq Scan on ord o\n  ->  Hash\n        ->  Seq Scan on cust c\nNested Loop\n  ->  Index Scan using cust_pkey on cust c\n        Index Cond: (id = 7)\n  ->  Bitmap Heap Scan on ord o\n        Recheck Cond: (cust_id = 7)\n        ->  Bitmap Index Scan on ord_cust_idx\n              Index Cond: (cust_id = 7)\nNested Loop Anti Join\n  ->  Seq Scan on cust c\n  ->  Index Only Scan using ord_cust_idx on ord o\n        Index Cond: (cust_id = c.id)\nSeq Scan on cust c\n  Filter: (NOT (ANY (id = (hashed SubPlan 1).col1)))\n  SubPlan 1\n    ->  Seq Scan on ord",
    ),
    explain(
      'Row versions: how MVCC works',
      "PostgreSQL never overwrites a row. `UPDATE` writes a new row version and marks the old one ended; `DELETE` only marks. Each version carries `xmin` (the transaction that created it), `xmax` (the one that ended it, 0 if none) and `ctid`. A statement takes a snapshot of the committed transactions and sees only the versions it allows, so readers never wait for writers, nor writers for readers (MVCC, multiversion concurrency control). ROLLBACK needs no undo: versions of an aborted transaction are ignored, and stay as dead rows until VACUUM. Here the transaction sees its new version, 90 at (0,2); after ROLLBACK the old version at (0,1) is current again, still carrying the dead transaction's xmax.",
      L('CREATE TABLE acct (id int PRIMARY KEY, bal int);', 'INSERT INTO acct VALUES (1, 100);', 'BEGIN;', 'UPDATE acct SET bal = 90;', 'SELECT bal, ctid FROM acct;', 'ROLLBACK;', 'SELECT bal, ctid, xmax <> 0 AS stale FROM acct;'),
      '90|(0,2)\n100|(0,1)|t',
    ),
    explain(
      'VACUUM, dead rows and the pg_stat views',
      "Ended versions stay as dead rows until `VACUUM` frees their space for reuse; autovacuum starts at about 20% dead. Plain VACUUM runs beside normal queries but seldom shrinks the file; `VACUUM FULL` rewrites the table under an ACCESS EXCLUSIVE lock. VACUUM also keeps the visibility map (pages whose rows all show to everyone) that index-only scans rely on, and freezes old rows, as transaction ids are 32-bit and would wrap around. `pg_stat_user_tables` has `n_dead_tup`, `seq_scan`, `last_autovacuum`; an index whose `idx_scan` in `pg_stat_user_indexes` stays 0 is unused; the `pg_stat_statements` extension ranks queries by time. Counters arrive about a second late; the example forces them.",
      L('CREATE TABLE tally (id int PRIMARY KEY, n int);', 'INSERT INTO tally VALUES (1, 0);', 'UPDATE tally SET n = n + 1;', 'UPDATE tally SET n = n + 1;', 'UPDATE tally SET n = n + 1;', 'DO $$ BEGIN PERFORM pg_stat_force_next_flush(); END $$;', 'SELECT n_live_tup, n_dead_tup FROM pg_stat_user_tables WHERE relname = \'tally\';', 'VACUUM tally;', 'SELECT n_live_tup, n_dead_tup FROM pg_stat_user_tables WHERE relname = \'tally\';'),
      '1|3\n1|0',
    ),
    explain(
      'The write-ahead log: durability and replication',
      "At COMMIT PostgreSQL flushes only the write-ahead log (WAL), one sequential write, not the changed table pages. Changes are logged before pages change, so after a crash the server replays the WAL from the last checkpoint, when all changed pages were last written out (every 5 minutes). Archived WAL gives point-in-time recovery; streamed to a standby (a second server following this one) it gives physical replication of the whole server; logical replication sends row changes per table. An asynchronous standby lags: reads there can be stale. `synchronous_commit = off` (settable per transaction, as here) lets COMMIT return before the flush: a crash can lose the last few commits, never corrupts.",
      L('CREATE TEMP TABLE mark AS SELECT pg_current_wal_lsn() AS lsn;', 'CREATE TABLE note (id int);', 'INSERT INTO note SELECT g FROM generate_series(1, 500) AS g;', 'SELECT pg_current_wal_lsn() > lsn AS wal_grew FROM mark;', 'SHOW synchronous_commit;', 'BEGIN;', 'SET LOCAL synchronous_commit = off;', 'SHOW synchronous_commit;', 'COMMIT;', 'SHOW synchronous_commit;'),
      't\non\noff\non',
    ),
    explain(
      'Table lock modes: who waits for whom',
      "A statement locks the whole table in a mode until its transaction ends: SELECT takes ACCESS SHARE; SELECT ... FOR UPDATE ROW SHARE; INSERT, UPDATE, DELETE ROW EXCLUSIVE; ANALYZE and VACUUM SHARE UPDATE EXCLUSIVE; plain CREATE INDEX SHARE; most ALTER TABLE forms, DROP, TRUNCATE, VACUUM FULL ACCESS EXCLUSIVE. In that order, a mode conflicts with: ACCESS SHARE, only ACCESS EXCLUSIVE; ROW SHARE, EXCLUSIVE and up; ROW EXCLUSIVE, SHARE and up; SHARE, ROW EXCLUSIVE and up but not SHARE; ACCESS EXCLUSIVE, all. So reads and writes coexist, and CREATE INDEX blocks UPDATE, ANALYZE and ALTER TABLE, not SELECT or FOR UPDATE. The example lists the modes held, from `pg_locks`. Row locks are separate.",
      L('CREATE TABLE acct (id int PRIMARY KEY, bal int);', 'INSERT INTO acct VALUES (1, 100);', 'BEGIN;', 'SELECT count(*) FROM acct;', 'UPDATE acct SET bal = 90;', 'CREATE INDEX acct_bal ON acct (bal);', "SELECT mode FROM pg_locks WHERE relation = 'acct'::regclass ORDER BY mode;", 'COMMIT;'),
      '1\nAccessShareLock\nRowExclusiveLock\nShareLock',
    ),
    watch("Run the statements one at a time. The first EXPLAIN ANALYZE joins customers 1 to 3: the inner Bitmap Heap Scan shows rows=20.00 loops=3, an average per loop, so 60 rows in all (Rows Removed by Filter is also per loop). After SET work_mem = '64kB' (the memory limit of each sort or hash step, not of the whole query) the ORDER BY no longer fits, and its Sort line reads Sort Method: external merge, with a Disk size, instead of quicksort with Memory."),
    { kind: 'gotcha', text: "One forgotten open transaction (`idle in transaction` in `pg_stat_activity`) does three harms: its snapshot stops VACUUM removing rows ended after it began; its locks stay; and a DDL statement such as ALTER TABLE waits for ACCESS EXCLUSIVE behind it, while every later query on that table waits behind the DDL. Find it by `state` and `xact_start`, end it with `pg_terminate_backend(pid)`, and prevent it with `idle_in_transaction_session_timeout` for apps and `SET lock_timeout = '2s'` for migrations, so they give up instead of blocking everyone.", code: L('SELECT state, xact_start IS NOT NULL AS in_txn', '  FROM pg_stat_activity WHERE pid = pg_backend_pid();'), verify: { output: 'active|t' } },
    recap('The planner guesses row counts from ANALYZE statistics (reltuples, pg_stats), assumes conditions are independent, and picks nested loop, hash or merge join by cost; EXPLAIN ANALYZE shows actual rows per loop.', 'An UPDATE writes a new row version (xmin, xmax); readers never block writers; VACUUM removes dead versions and keeps the visibility map and frozen rows.', 'COMMIT flushes only the WAL; a crash replays it from the last checkpoint; synchronous_commit = off risks the last commits, not corruption.', 'Statements take table lock modes; only ACCESS EXCLUSIVE stops a SELECT, and a waiting one queues everything behind it, so give migrations a lock_timeout.'),
  ],
  // ---- sql-internals-2 (WP-SQL-S2) ----
  // PGlite runs: hash, GIN, GiST and BRIN plans, prepared-statement plan switching, partition pruning, full text search,
  // ICU collation, an exclusion constraint on a range and a SECURITY DEFINER function with SET ROLE. PGlite lacks: contrib
  // extensions (btree_gist, pg_trgm), a default collation other than byte order, and several sessions (an attacker's
  // search_path); those parts are text or checks decided from the PostgreSQL documentation, and say so.
  'sql-internals-2': [
    guess('Is the comparison true? `<` on text uses the database collation, and this database was created with the default of PGlite.', "SELECT 'a' < 'B';", ['true: a comes before B in the alphabet', 'false: this database compares byte values, and B (66) is lower than a (97)', 'An error: text cannot be compared with <'], 1, 'f', 'The result depends on the collation. PGlite compares byte values, so uppercase letters sort first; a server created with en_US.UTF-8 answers true. Part 5 shows how to choose.'),
    explain(
      "Index types beyond B-tree",
      "A B-tree handles =, <, > and ORDER BY. Other questions need another structure. `USING hash` stores a hash of each value and answers only `=`. GIN (generalized inverted index) maps each element or word to its rows: arrays, jsonb, full text (`tags @> ARRAY[3]`). GiST (generalized search tree) indexes ranges and shapes for overlap and nearest-neighbour (`span && int4range(5, 8)`). BRIN (block range index) keeps the minimum and maximum of each run of table pages: tiny, but only useful when the column follows the physical row order, like a timestamp in an append-only table. PGlite has no contrib extensions (`btree_gist`, `pg_trgm`); a server adds them with CREATE EXTENSION.",
      L("CREATE TABLE ev (id int, tag text, tags int[], at timestamptz, span int4range);", "INSERT INTO ev SELECT g, 'e' || g, ARRAY[g % 100, g % 7], '2024-01-01'::timestamptz + g * interval '1 min', int4range(g, g + 5) FROM generate_series(1, 20000) AS g;", "CREATE INDEX ev_hash ON ev USING hash (tag);", "CREATE INDEX ev_gin ON ev USING gin (tags);", "CREATE INDEX ev_gist ON ev USING gist (span);", "CREATE INDEX ev_brin ON ev USING brin (at);", "ANALYZE ev;", "EXPLAIN (COSTS OFF) SELECT * FROM ev WHERE tag = 'e77';", "EXPLAIN (COSTS OFF) SELECT * FROM ev WHERE tags @> ARRAY[99, 3];", "EXPLAIN (COSTS OFF) SELECT * FROM ev WHERE span && int4range(500, 503);", "EXPLAIN (COSTS OFF) SELECT * FROM ev WHERE at < '2024-01-01 00:10';"),
      "Index Scan using ev_hash on ev\n  Index Cond: (tag = 'e77'::text)\nBitmap Heap Scan on ev\n  Recheck Cond: (tags @> '{99,3}'::integer[])\n  ->  Bitmap Index Scan on ev_gin\n        Index Cond: (tags @> '{99,3}'::integer[])\nBitmap Heap Scan on ev\n  Recheck Cond: (span && '[500,503)'::int4range)\n  ->  Bitmap Index Scan on ev_gist\n        Index Cond: (span && '[500,503)'::int4range)\nBitmap Heap Scan on ev\n  Recheck Cond: (at < '2024-01-01 00:10:00+00'::timestamp with time zone)\n  ->  Bitmap Index Scan on ev_brin\n        Index Cond: (at < '2024-01-01 00:10:00+00'::timestamp with time zone)",
    ),
    explain(
      "Plan caching: custom and generic plans",
      "`PREPARE` parses a statement once; each `EXECUTE` supplies the values for `$1`. Drivers do this for you. The first five executions get custom plans, made for the actual values. Then PostgreSQL also costs a generic plan, made once without values, and uses it if it is not dearer than the custom average. It guesses with average statistics, which a skewed column can fool: owner 1 holds 90% of the rows, so a Seq Scan suits owner 1, yet after five calls with rare owners the generic plan (`$1` in its condition) uses the index for every call, owner 1 too. Fast five times, then slow. `plan_cache_mode = force_custom_plan` stops the switch (default `auto`).",
      L("CREATE TABLE msg (id int PRIMARY KEY, owner int, body text);", "INSERT INTO msg SELECT g, CASE WHEN g % 10 > 0 THEN 1 ELSE g % 997 + 2 END, 'x' FROM generate_series(1, 20000) AS g;", "CREATE INDEX msg_owner ON msg (owner);", "ANALYZE msg;", "PREPARE of(int) AS SELECT count(body) FROM msg WHERE owner = $1;", "EXPLAIN (COSTS OFF) EXECUTE of(1);", "EXECUTE of(5); EXECUTE of(6); EXECUTE of(7); EXECUTE of(8); EXECUTE of(9);", "EXPLAIN (COSTS OFF) EXECUTE of(1);", "SET plan_cache_mode = force_custom_plan;", "EXPLAIN (COSTS OFF) EXECUTE of(1);"),
      "Aggregate\n  ->  Seq Scan on msg\n        Filter: (owner = 1)\n2\n2\n2\n2\n2\nAggregate\n  ->  Index Scan using msg_owner on msg\n        Index Cond: (owner = $1)\nAggregate\n  ->  Seq Scan on msg\n        Filter: (owner = 1)",
    ),
    explain(
      "Partitioning: range, list and pruning",
      "Declarative partitioning splits one logical table into child tables. `PARTITION BY RANGE (day)`, then one child per range: `FROM ('2024-01-01') TO ('2024-04-01')` includes the lower bound and excludes the upper, so April 1 goes to the next child. `LIST` names values (`FOR VALUES IN ('fr', 'de')`), `HASH` uses modulus and remainder. A `DEFAULT` child takes the rest; without one, a row that fits nowhere is an error. Partition pruning: when WHERE compares the key, the planner skips children that cannot match (first two plans); a condition on another column reads every child. Detaching or dropping an old child replaces a huge DELETE. A primary key must contain the partition key.",
      L("CREATE TABLE sale (id int, day date, amt int) PARTITION BY RANGE (day);", "CREATE TABLE sale_q1 PARTITION OF sale FOR VALUES FROM ('2024-01-01') TO ('2024-04-01');", "CREATE TABLE sale_q2 PARTITION OF sale FOR VALUES FROM ('2024-04-01') TO ('2024-07-01');", "CREATE TABLE sale_rest PARTITION OF sale DEFAULT;", "INSERT INTO sale SELECT g, '2024-01-01'::date + g % 200, g FROM generate_series(1, 3000) AS g;", "ANALYZE sale;", "EXPLAIN (COSTS OFF) SELECT * FROM sale WHERE day = '2024-05-10';", "EXPLAIN (COSTS OFF) SELECT * FROM sale WHERE day >= '2024-03-20' AND day < '2024-04-10';", "EXPLAIN (COSTS OFF) SELECT * FROM sale WHERE amt = 5;", "SELECT tableoid::regclass, count(*) FROM sale GROUP BY 1 ORDER BY 1;"),
      "Seq Scan on sale_q2 sale\n  Filter: (day = '2024-05-10'::date)\nAppend\n  ->  Seq Scan on sale_q1 sale_1\n        Filter: ((day >= '2024-03-20'::date) AND (day < '2024-04-10'::date))\n  ->  Seq Scan on sale_q2 sale_2\n        Filter: ((day >= '2024-03-20'::date) AND (day < '2024-04-10'::date))\nAppend\n  ->  Seq Scan on sale_q1 sale_1\n        Filter: (amt = 5)\n  ->  Seq Scan on sale_q2 sale_2\n        Filter: (amt = 5)\n  ->  Seq Scan on sale_rest sale_3\n        Filter: (amt = 5)\nsale_q1|1365\nsale_q2|1365\nsale_rest|270",
    ),
    explain(
      "Full text search: tsvector and tsquery",
      "`LIKE '%cat%'` matches characters, not words, and a B-tree cannot help. Full text search turns a document into a `tsvector`: lexemes (lower-cased, stemmed: `running` becomes `run`; stop words such as `the` dropped) with positions, from `to_tsvector('english', body)`. A search is a `tsquery`: `to_tsquery('english', 'cat & run')` (`&` and, `|` or, `!` not, `<->` followed by), or `websearch_to_tsquery` for typed text. `@@` tests a match; `ts_rank(tsv, query)` scores it (more occurrences, higher). A GIN index on the tsvector, here a stored generated column, makes it fast. Use the same configuration for document and query. On this tiny table seqscan is switched off to show the index.",
      L("CREATE TABLE post (id int, body text, tsv tsvector GENERATED ALWAYS AS (to_tsvector('english', body)) STORED);", "INSERT INTO post (id, body) VALUES (1, 'The cats were running home'), (2, 'A dog and a cat'), (3, 'Cats chase cats; cats nap'), (4, 'A marathon');", "CREATE INDEX post_tsv ON post USING gin (tsv);", "SELECT tsv FROM post WHERE id = 1;", "SELECT id, round(ts_rank(tsv, q)::numeric, 3) FROM post, to_tsquery('english', 'cat') AS q WHERE tsv @@ q ORDER BY 2 DESC, 1;", "SELECT id FROM post WHERE tsv @@ websearch_to_tsquery('english', 'cats -running') ORDER BY id;", "SET enable_seqscan = off;", "EXPLAIN (COSTS OFF) SELECT id FROM post WHERE tsv @@ to_tsquery('english', 'dog');"),
      "'cat':2 'home':5 'run':4\n3|0.083\n1|0.061\n2|0.061\n2\n3\nBitmap Heap Scan on post\n  Recheck Cond: (tsv @@ '''dog'''::tsquery)\n  ->  Bitmap Index Scan on post_tsv\n        Index Cond: (tsv @@ '''dog'''::tsquery)",
    ),
    explain(
      "Collation and exclusion constraints",
      "A collation is the rule that orders and compares text: ORDER BY, `<` and `=` on text, `min`, `max`, and index order. This PGlite database orders by byte value (`Apple` before `apple`); a typical server (en_US.UTF-8) orders like a dictionary. `COLLATE \"und-x-icu\"` picks ICU's language rules. An index is built under one collation: if a library upgrade changes the order, REINDEX. An exclusion constraint generalises UNIQUE to any operator: `EXCLUDE USING gist (during WITH &&)` rejects a row whose range overlaps a stored one (the end is exclusive, so [9,11) and [11,13) coexist). `ON CONFLICT DO NOTHING` skips it. `room WITH =` needs `btree_gist`, absent here.",
      L("CREATE TABLE word (w text);", "INSERT INTO word VALUES ('banana'), ('Cherry'), ('apple'), ('Apple');", "SELECT string_agg(w, ',' ORDER BY w) FROM word;", "SELECT string_agg(w, ',' ORDER BY w COLLATE \"und-x-icu\") FROM word;", "CREATE TABLE slot (id int, during int4range, EXCLUDE USING gist (during WITH &&));", "INSERT INTO slot VALUES (1, '[9,11)'), (2, '[11,13)'), (3, '[12,14)'), (4, '[13,15)')", "  ON CONFLICT DO NOTHING RETURNING id;", "SELECT count(*) FROM slot;"),
      "Apple,Cherry,apple,banana\napple,Apple,banana,Cherry\n1\n2\n4\n3",
    ),
    explain(
      "SECURITY DEFINER functions",
      "A function normally runs with its caller's privileges (`SECURITY INVOKER`). `SECURITY DEFINER` uses its owner's, so it can expose a slice of a table nobody may read: clerk cannot SELECT `hr.payroll` but can call `hr.total_pay()`. Inside, `current_user` is the owner (postgres here); `session_user` stays the login. The pitfall is `search_path`: the caller sets it, so an unqualified `payroll` could reach an object the caller made in an earlier schema or in `pg_temp` (searched first). Add `SET search_path = hr, pg_temp` (pg_temp last), or write `hr.payroll` instead of `payroll`. PUBLIC may EXECUTE new functions: REVOKE first. PGlite has one superuser session; `SET ROLE` stands in for a login.",
      L("CREATE ROLE clerk;", "CREATE SCHEMA hr;", "CREATE TABLE hr.payroll (emp text, pay int);", "INSERT INTO hr.payroll VALUES ('ana', 50), ('bo', 70);", "CREATE FUNCTION hr.total_pay() RETURNS bigint LANGUAGE sql SECURITY DEFINER SET search_path = hr, pg_temp AS $$ SELECT sum(pay) FROM payroll $$;", "CREATE FUNCTION hr.owner_name() RETURNS text LANGUAGE sql SECURITY DEFINER SET search_path = hr, pg_temp AS $$ SELECT current_user::text $$;", "GRANT USAGE ON SCHEMA hr TO clerk;", "SET ROLE clerk;", "SELECT hr.total_pay(), hr.owner_name(), current_user;", "SELECT has_table_privilege('hr.payroll', 'SELECT');"),
      "120|postgres|clerk\nf",
    ),
    watch("Run the statements one at a time. The prepared statement is forced to a generic plan, so the plan keeps $1 instead of a date. Even so, the EXPLAIN ANALYZE output shows Subplans Removed: 2, and only hit_feb is scanned: the planner cannot prune on a parameter it does not know, so the executor prunes when the run starts. After force_custom_plan the pruning happens at planning time, the plan names only hit_feb and the date is written in it."),
    { kind: 'gotcha', text: "On a partitioned table every PRIMARY KEY or UNIQUE constraint must include the partition key, because each child enforces uniqueness only inside itself. PRIMARY KEY (id) on a table partitioned by day is refused (code below); PRIMARY KEY (id, day) is allowed, but then the same id may appear on two days. If you need ids that are unique everywhere, make them unique by construction (a sequence, a UUID). And design for pruning: a query without day in its WHERE reads every child, so more partitions can make it slower, not faster.", code: L('CREATE TABLE visit (id int PRIMARY KEY, day date)', '  PARTITION BY RANGE (day);'), verify: { error: true } },
    recap('Hash answers only =, GIN indexes the elements of arrays, jsonb and tsvector, GiST ranges and shapes, BRIN stores min and max per block range and needs a column that follows row order.', 'A prepared statement gets custom plans for five calls, then may switch to a generic plan that ignores the value; a skewed column can make it slow, and plan_cache_mode = force_custom_plan stops the switch.', 'Partition bounds include the lower end and exclude the upper; WHERE on the key prunes children; a primary key must contain the key; full text search is tsvector @@ tsquery with a GIN index; collation decides text order; EXCLUDE rejects overlaps.', 'SECURITY DEFINER runs as the owner: always SET search_path = schema, pg_temp, schema-qualify names, and REVOKE EXECUTE from PUBLIC before granting it.'),
  ],
};
