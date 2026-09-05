// SQL Chapter 4 · PostgreSQL in production (scope B rework, 2026-10-14). Assumes SQL Chapters 0–3. Each lesson teaches
// everything its checks use; every guess and example runs on PostgreSQL (and PGlite) through build-stage1.mjs, and every
// result (or error) the text quotes is the example's verified outcome. Behaviour that needs two sessions at once
// (isolation, row locks, deadlocks) can't run in one script: it is stated from the PostgreSQL documentation
// (Transaction Isolation, Explicit Locking) and the single-session parts are shown running.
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
const watch = (text) => ({ kind: 'watch', text });
const gotcha = (text) => ({ kind: 'gotcha', ...(text ? { text } : {}) });
const recap = (...points) => ({ kind: 'recap', points });
const pg = (page, title) => ({ title: `PostgreSQL docs: ${title}`, url: `https://www.postgresql.org/docs/current/${page}.html` });
// Roles are shared by the whole server, so the build drops an example's role before the example creates it again (the
// app runs each example in a fresh database, where the CREATE ROLE in the code is enough).
const roleSetup = (r) => `DROP ROLE IF EXISTS ${r};\nDO $$ BEGIN EXECUTE format('GRANT USAGE ON SCHEMA %I TO PUBLIC', current_schema()); END $$;`;

export const sources = {
  'sql-transactions': [pg('tutorial-transactions', 'Tutorial: Transactions'), pg('transaction-iso', 'Transaction Isolation'), pg('sql-savepoint', 'SAVEPOINT')],
  'sql-locks': [pg('explicit-locking', 'Explicit Locking (row locks, deadlocks)'), pg('sql-select', 'SELECT: the locking clause')],
  'sql-indexes': [pg('indexes-intro', 'Indexes: Introduction'), pg('indexes-expressional', 'Indexes on Expressions'), pg('indexes-partial', 'Partial Indexes'), pg('indexes-ordering', 'Indexes and ORDER BY')],
  'sql-routines': [pg('xfunc-sql', 'SQL Functions'), pg('plpgsql-trigger', 'PL/pgSQL Trigger Functions'), pg('sql-createtrigger', 'CREATE TRIGGER')],
  'sql-rls': [pg('ddl-rowsecurity', 'Row Security Policies'), pg('sql-createpolicy', 'CREATE POLICY'), pg('ddl-priv', 'Privileges (GRANT)')],
  'sql-app': [pg('sql-prepare', 'PREPARE'), pg('functions-comparisons', 'Row and Array Comparisons (ANY)'), pg('sql-syntax-lexical', 'Lexical Structure (quotes in strings)')],
};

export default {
  'sql-transactions': [
    guess('What does the last query return?', L('CREATE TABLE t (n int);', 'BEGIN;', 'INSERT INTO t VALUES (1);', 'ROLLBACK;', 'SELECT count(*) FROM t;'), ['1', '0', 'An error'], 1, '0', 'ROLLBACK discards everything since BEGIN.'),
    explain(
      'All or nothing',
      'A transfer is two changes: take 40 from one account, add 40 to the other. If only the first happened, money would vanish. A transaction groups statements so they take effect together or not at all. `BEGIN` starts one; `COMMIT` makes all its changes permanent at once. Until then, other connections don\'t see them. Without BEGIN, each statement is its own transaction and is committed as soon as it finishes. In the example both updates commit together: 60 and 40.',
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
      '`SAVEPOINT name` marks a point inside a transaction. `ROLLBACK TO name` undoes only what came after that mark; the transaction stays open, the earlier work stays, and you can carry on and COMMIT. Here a is kept, b is undone, and c is added after, so the table ends with a and c. A plain `ROLLBACK` (without TO) still ends the whole transaction and discards everything, a included; a COMMIT after it has no transaction left to commit.',
      L('CREATE TABLE log (msg text);', 'BEGIN;', "INSERT INTO log VALUES ('a');", 'SAVEPOINT s1;', "INSERT INTO log VALUES ('b');", 'ROLLBACK TO s1;', "INSERT INTO log VALUES ('c');", 'COMMIT;', 'SELECT msg FROM log ORDER BY msg;'),
      'a\nc',
    ),
    explain(
      'Two sessions at once: isolation',
      'Many connections use a database at the same moment. Isolation decides what each transaction sees of the others. The default, READ COMMITTED, lets each statement see what was committed before it started. A single `UPDATE counter SET n = n + 1` is safe: if another session is updating the row, it waits, then adds 1 to the new value. Reading n first and writing "the value I read + 1" later is not: both sessions can read 0 and both write 1. `BEGIN ISOLATION LEVEL REPEATABLE READ` instead makes the second writer fail with could not serialize access due to concurrent update, so the app must retry. This example shows the safe form.',
      L('CREATE TABLE counter (id int, n int);', 'INSERT INTO counter VALUES (1, 0);', 'UPDATE counter SET n = n + 1 WHERE id = 1;', 'UPDATE counter SET n = n + 1 WHERE id = 1;', 'SELECT n FROM counter;'),
      '2',
    ),
    watch('Run the statements one at a time. The two transfer UPDATEs run inside BEGIN; the bonus +5 comes after SAVEPOINT bonus and is undone by ROLLBACK TO bonus; COMMIT keeps the rest. The SELECT shows 1|70 and 2|30.'),
    gotcha('A transaction makes changes all-or-nothing, but it does not stop two sessions from reading the same value and both writing from it. For read-then-write, compute in one UPDATE, lock the row (next lesson), or use a stricter isolation level and retry.'),
    recap('BEGIN ... COMMIT applies changes together; ROLLBACK discards them all.', 'An error aborts the transaction; nothing half-done is kept.', 'ROLLBACK TO a savepoint undoes only the later work.', 'READ COMMITTED: each statement sees what was committed before it started.'),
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
      'A plain SELECT locks nothing. Suppose three withdrawals each read the balance (all see 100), work out the new balance in the app, and write it as a fixed number: 95, 80, 90. Each UPDATE simply sets the number it was given, so the last one wins: 90, and two withdrawals are lost. That is a lost update. The cure is not to write a value computed from an old read: either compute in the UPDATE itself, or lock the row while you read it.',
      L('CREATE TABLE account (id int, balance int);', 'INSERT INTO account VALUES (1, 100);', 'UPDATE account SET balance = 95 WHERE id = 1;  -- withdraw 5', 'UPDATE account SET balance = 80 WHERE id = 1;  -- withdraw 20', 'UPDATE account SET balance = 90 WHERE id = 1;  -- withdraw 10', 'SELECT balance FROM account;'),
      '90',
    ),
    explain(
      'SELECT ... FOR UPDATE',
      '`SELECT ... FOR UPDATE` locks the rows it returns until the transaction ends with COMMIT or ROLLBACK. Another session that tries to UPDATE, DELETE or lock those rows waits until then, and then sees the committed values; plain SELECTs are not blocked. The lock is on table rows, so each result row must be one table row: FOR UPDATE fails with an aggregate (FOR UPDATE is not allowed with aggregate functions), GROUP BY or DISTINCT. Lock only what you will change: here job 1, and the UPDATE names exactly that row.',
      L('CREATE TABLE job (id int, status text);', "INSERT INTO job VALUES (1, 'queued'), (2, 'queued'), (3, 'done');", 'BEGIN;', "SELECT id FROM job WHERE status = 'queued' ORDER BY id LIMIT 1 FOR UPDATE;", "UPDATE job SET status = 'running' WHERE id = 1;", 'COMMIT;', 'SELECT id, status FROM job ORDER BY id;'),
      '1\n1|running\n2|queued\n3|done',
    ),
    explain(
      'Not waiting: SKIP LOCKED and NOWAIT',
      'Several workers taking jobs from one table would all wait for the same first row. `FOR UPDATE SKIP LOCKED` skips rows another transaction has locked and returns the rest, so each worker gets a different job. `FOR UPDATE NOWAIT` fails at once with an error instead of waiting. In one session nothing is locked by anyone else, so here both queries just return their rows: the LIMIT 1 query gives seat 1, the SKIP LOCKED query seats 1 and 3 (seat 2 is held).',
      L('CREATE TABLE seat (id int, held boolean);', 'INSERT INTO seat VALUES (1, false), (2, true), (3, false);', 'BEGIN;', 'SELECT id FROM seat WHERE NOT held ORDER BY id LIMIT 1 FOR UPDATE;', 'SELECT id FROM seat WHERE NOT held ORDER BY id FOR UPDATE SKIP LOCKED;', 'COMMIT;'),
      '1\n1\n3',
    ),
    explain(
      'Deadlocks: lock in one order',
      'Transfer A locks account 1 and then wants 2; transfer B, at the same moment, locks 2 and then wants 1. Each waits for the other forever: a deadlock. PostgreSQL detects it and aborts one of them with deadlock detected; which one is not predictable. The fix is to lock rows in the same order everywhere, for example both rows in one statement sorted by id, `WHERE id IN (2, 1) ORDER BY id FOR UPDATE`. Then whoever locks row 1 first also gets row 2, and the other simply waits.',
      L('CREATE TABLE account (id int, balance int);', 'INSERT INTO account VALUES (1, 100), (2, 100);', 'BEGIN;', 'SELECT id, balance FROM account WHERE id IN (2, 1) ORDER BY id FOR UPDATE;', 'UPDATE account SET balance = balance - 10 WHERE id = 2;', 'UPDATE account SET balance = balance + 10 WHERE id = 1;', 'COMMIT;', 'SELECT id, balance FROM account ORDER BY id;'),
      '1|100\n2|100\n1|110\n2|90',
    ),
    watch('Run the statements one at a time. The FOR UPDATE read returns 100 and holds row 1 until COMMIT; the UPDATE subtracts 5 from the current balance. The last SELECT shows 1|95 and 2|40.'),
    gotcha('Two transactions that lock the same rows in opposite orders can deadlock, and PostgreSQL then aborts one of them. Lock rows in a consistent order, and be ready to retry an aborted transaction.'),
    recap('A plain SELECT takes no lock: read, compute, write can lose updates.', 'FOR UPDATE locks the returned table rows until COMMIT or ROLLBACK.', 'SKIP LOCKED skips locked rows; NOWAIT fails instead of waiting.', 'Lock rows in one consistent order to avoid deadlocks.'),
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
      'Without help, a filter reads every row of the table: a Seq Scan (sequential scan). An index is a separate structure, sorted by the indexed column, that leads straight to the matching rows, like a book\'s index. `CREATE INDEX name ON table (column)` builds one. `EXPLAIN` shows the plan the database chose instead of running the query. The planner picks whatever looks cheaper, and on a small table that is a Seq Scan, so the examples turn those off with `SET enable_seqscan = off`. The filter on `due` then uses the index: Bitmap Index Scan on invoice_due_idx.',
      L('CREATE TABLE invoice (id int PRIMARY KEY, due date);', "INSERT INTO invoice SELECT g, date '2024-01-01' + g FROM generate_series(1, 300) AS g;", 'CREATE INDEX invoice_due_idx ON invoice (due);', 'SET enable_seqscan = off;', "EXPLAIN (COSTS OFF) SELECT id FROM invoice WHERE due = '2024-03-10';"),
      "Bitmap Heap Scan on invoice\n  Recheck Cond: (due = '2024-03-10'::date)\n  ->  Bitmap Index Scan on invoice_due_idx\n        Index Cond: (due = '2024-03-10'::date)",
    ),
    explain(
      'Write the filter on the indexed column',
      'An index on `due` is sorted by due, so it can answer conditions on due itself: =, <, >, BETWEEN. A condition on a calculation of the column, such as `extract(month FROM due) = 3` (the month number) or `due::text LIKE \'2024-03%\'`, can\'t use it: the index isn\'t sorted by that, so the plan is a Seq Scan with a Filter. Rewrite such filters as a range on the column: "due in March" is `due >= \'2024-03-01\' AND due < \'2024-04-01\'`, and the plan shows the range as Index Cond. (`generate_series(1, 300)` above makes the numbers 1 to 300, one invoice each.)',
      L('CREATE TABLE invoice (id int PRIMARY KEY, due date);', "INSERT INTO invoice SELECT g, date '2024-01-01' + g FROM generate_series(1, 300) AS g;", 'CREATE INDEX invoice_due_idx ON invoice (due);', 'SET enable_seqscan = off;', 'EXPLAIN (COSTS OFF) SELECT id FROM invoice', "  WHERE due >= '2024-03-01' AND due < '2024-04-01';"),
      "Bitmap Heap Scan on invoice\n  Recheck Cond: ((due >= '2024-03-01'::date) AND (due < '2024-04-01'::date))\n  ->  Bitmap Index Scan on invoice_due_idx\n        Index Cond: ((due >= '2024-03-01'::date) AND (due < '2024-04-01'::date))",
    ),
    explain(
      'Indexes on expressions',
      'When the filter must use a calculation, index the calculation. `CREATE INDEX ... ON member (lower(email))` stores lower(email) for each row, sorted, so a query written as `WHERE lower(email) = \'ada@example.com\'` can use it: the plan shows Index Scan using member_email_lower_idx. A plain index on email can\'t serve that query: without the expression index, the plan is a Seq Scan. The query must use exactly the indexed expression.',
      L('CREATE TABLE member (id int PRIMARY KEY, email text);', "INSERT INTO member VALUES (1, 'Ada@Example.com'), (2, 'bo@example.com');", 'CREATE INDEX member_email_lower_idx ON member (lower(email));', 'SET enable_seqscan = off;', 'EXPLAIN (COSTS OFF) SELECT id FROM member', "  WHERE lower(email) = 'ada@example.com';"),
      "Index Scan using member_email_lower_idx on member\n  Index Cond: (lower(email) = 'ada@example.com'::text)",
    ),
    explain(
      'Partial and unique indexes',
      '`CREATE UNIQUE INDEX` also refuses two rows with the same indexed values, like a UNIQUE constraint. Adding `WHERE condition` makes the index partial: it only covers the rows that match. Together they express rules such as "at most one active subscription per member": `UNIQUE INDEX ... ON sub (member_id) WHERE active`. Member 7 can have any number of cancelled rows and one active one; a second active one fails with duplicate key value violates unique constraint "sub_one_active".',
      L('CREATE TABLE sub (id int PRIMARY KEY, member_id int, active boolean);', 'INSERT INTO sub VALUES (1, 7, false), (2, 7, false);', 'CREATE UNIQUE INDEX sub_one_active ON sub (member_id) WHERE active;', 'INSERT INTO sub VALUES (3, 7, true);', 'SELECT count(*) FROM sub;', 'INSERT INTO sub VALUES (4, 7, true);'),
      { output: '3', error: 'duplicate key value violates unique constraint "sub_one_active"' },
    ),
    explain(
      'Composite indexes and order',
      'An index on `(member_id, created_at DESC)` is sorted by member_id, and within one member by created_at, newest first. So `WHERE member_id = 7 ORDER BY created_at DESC` reads rows already in order, with no Sort step, and `ORDER BY created_at` reads the same index backwards (Index Scan Backward). Sorting by another column, such as total, needs a Sort. A filter on created_at alone, without member_id, doesn\'t match the index\'s leading column, so its rows aren\'t in created_at order either. Every index must also be updated on each write.',
      L('CREATE TABLE purchase (id int PRIMARY KEY, member_id int, created_at date, total int);', "INSERT INTO purchase VALUES (1, 7, '2024-01-05', 30), (2, 7, '2024-02-01', 12);", 'CREATE INDEX purchase_member_created_idx ON purchase (member_id, created_at DESC);', 'SET enable_seqscan = off;', 'EXPLAIN (COSTS OFF) SELECT id FROM purchase', '  WHERE member_id = 7 ORDER BY created_at;', 'EXPLAIN (COSTS OFF) SELECT id FROM purchase', '  WHERE member_id = 7 ORDER BY total;'),
      'Index Scan Backward using purchase_member_created_idx on purchase\n  Index Cond: (member_id = 7)\nSort\n  Sort Key: total\n  ->  Index Scan using purchase_member_created_idx on purchase\n        Index Cond: (member_id = 7)',
    ),
    watch('Run the statements one at a time. With sequential scans switched off, EXPLAIN shows the plan for `member_id = 7`: Index Scan using purchase_member_created_idx, with Index Cond: (member_id = 7), the leading column of the composite index.'),
    gotcha('An index is used only when the planner thinks it is cheaper than reading the table. A filter on a calculation of the column (lower(email), due_date + 30) can\'t use a plain index on the column, and a query that matches most of a table is better served by reading the table.'),
    recap('An index finds rows by the indexed column or expression; EXPLAIN shows the plan.', 'Filter on the column itself, as a range; index an expression when you must filter on it.', 'A partial unique index enforces "one per ... where ...".', 'A composite index serves its leading columns and returns rows in its order.'),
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
      '`CREATE FUNCTION` stores a function in the database, to call like `lower` or `round`. You give its parameters and types, what it RETURNS, the LANGUAGE its body is written in, and the body between `$$` and `$$` (dollar quotes, which save you doubling every quote inside). A `LANGUAGE sql` function runs a query: `add_vat(10)` gives 12.00. PL/pgSQL (`LANGUAGE plpgsql`) is PostgreSQL\'s own language with variables and IF; its body sits between BEGIN and END.',
      L('CREATE FUNCTION add_vat(price numeric) RETURNS numeric LANGUAGE sql AS $$', '  SELECT round(price * 1.2, 2)', '$$;', 'SELECT add_vat(10), add_vat(2.50);'),
      '12.00|3.00',
    ),
    explain(
      'Triggers run on every write',
      'A trigger makes the database call a function by itself when rows are inserted, updated or deleted. The function is declared `RETURNS trigger`; `CREATE TRIGGER ... BEFORE INSERT ON member FOR EACH ROW EXECUTE FUNCTION tidy_email()` attaches it. In a row trigger, `NEW` is the row about to be written, and `:=` assigns to its fields. Returning NEW stores the row, with your changes. Here the email loses its spaces (trim) and capitals (lower) before it is stored: bo@example.com, and `length` counts its 14 characters.',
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
      'An AFTER trigger runs once the change is done. It can no longer alter the row, and its return value is ignored (RETURN NULL is the habit), so it suits logging. In an UPDATE trigger `OLD` is the row before the change and `NEW` the row after, so `NEW.cents - OLD.cents` is how much it changed, here 50. In INSERT triggers there is no OLD, and in DELETE triggers no NEW.',
      L('CREATE TABLE price (item text, cents int);', 'CREATE TABLE price_log (item text, delta int);', "INSERT INTO price VALUES ('pen', 100), ('ink', 300);", 'CREATE FUNCTION log_price() RETURNS trigger LANGUAGE plpgsql AS $$', 'BEGIN', '  INSERT INTO price_log VALUES (NEW.item, NEW.cents - OLD.cents);', '  RETURN NULL;', 'END;', '$$;', 'CREATE TRIGGER price_audit AFTER UPDATE ON price', '  FOR EACH ROW EXECUTE FUNCTION log_price();', "UPDATE price SET cents = cents + 50 WHERE item = 'ink';", 'SELECT item, delta FROM price_log;'),
      'ink|50',
    ),
    explain(
      'Once per row, and only when',
      '`FOR EACH ROW` runs the trigger once for every row the statement changes, which adds up on large updates. `WHEN (condition)` in CREATE TRIGGER runs it only for rows where the condition is true. `UPDATE item SET qty = least(qty, 10)` (least returns the smaller value) touches all three rows, but only 12 and 25 actually change, to 10; 3 stays 3. With `WHEN (OLD.qty IS DISTINCT FROM NEW.qty)` the log gets rows 2 and 3 only. `BEFORE UPDATE OF status` likewise limits a trigger to updates naming that column.',
      L('CREATE TABLE item (id int, qty int);', 'CREATE TABLE item_log (id int);', 'INSERT INTO item VALUES (1, 3), (2, 12), (3, 25);', 'CREATE FUNCTION log_change() RETURNS trigger LANGUAGE plpgsql AS $$', 'BEGIN', '  INSERT INTO item_log VALUES (NEW.id);', '  RETURN NULL;', 'END;', '$$;', 'CREATE TRIGGER item_change AFTER UPDATE ON item FOR EACH ROW', '  WHEN (OLD.qty IS DISTINCT FROM NEW.qty) EXECUTE FUNCTION log_change();', 'UPDATE item SET qty = least(qty, 10);', 'SELECT id FROM item_log ORDER BY id;'),
      '2\n3',
    ),
    watch('Run the statements one at a time: CREATE TABLE, CREATE FUNCTION, CREATE TRIGGER, then the INSERT, which leaves updated_at out. The BEFORE trigger sets it on NEW before the row is stored, so the SELECT shows 1|2024-06-01 12:00:00+00.'),
    gotcha('A BEFORE row trigger that returns NULL (or never reaches RETURN NEW) silently cancels the write for that row, with no error. Row triggers also run once per row, which adds up on bulk writes.'),
    recap('CREATE FUNCTION stores a function; the body sits between $$ quotes.', 'A trigger calls a function on INSERT, UPDATE or DELETE.', 'BEFORE row triggers return NEW to write (changed) or NULL to skip.', 'AFTER triggers see OLD and NEW; WHEN limits which rows fire them.'),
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
      'Every connection acts as a role, a database user. The role that creates a table owns it; other roles may do nothing with it until they are granted privileges: `GRANT SELECT ON note TO demo_app` allows reading, and INSERT, UPDATE and DELETE are granted the same way. Without a privilege the statement fails: permission denied for table note. `SET ROLE demo_app` switches the session to that role, which is how these examples test what an app\'s role may do.',
      L('CREATE ROLE demo_app;', 'CREATE TABLE note (id int PRIMARY KEY, owner_id int, body text);', "INSERT INTO note VALUES (1, 1, 'groceries'), (2, 2, 'taxes');", 'SET ROLE demo_app;', 'SELECT body FROM note;'),
      { setup: roleSetup('demo_app'), output: '', error: 'permission denied for table note' },
    ),
    explain(
      'Row-level security: default deny',
      'GRANT is all or nothing for a table. Row-level security (RLS) adds a filter on which rows a role may see and change. `ALTER TABLE note ENABLE ROW LEVEL SECURITY` switches it on, and from then on a role sees only the rows some policy allows. With no policy at all nothing is allowed, so the query doesn\'t fail, it just sees no rows: the count is 0 though the table holds 2, and the role has SELECT.',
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
      'Policies per command, and WITH CHECK',
      '`FOR SELECT`, `FOR INSERT`, `FOR UPDATE` or `FOR DELETE` limits a policy to one command; without FOR it covers all. USING filters existing rows; `WITH CHECK (condition)` tests new rows being written, and a row that fails gets new row violates row-level security policy. A command with no policy of its own is not an error: it just finds no rows. Here the role may update, but no policy allows UPDATE, so the UPDATE changes nothing and taxes stays. A missing GRANT, in contrast, is an error.',
      L('CREATE ROLE demo_cmd;', 'CREATE TABLE note (id int PRIMARY KEY, owner_id int, body text);', "INSERT INTO note VALUES (2, 2, 'taxes');", 'GRANT SELECT, INSERT, UPDATE ON note TO demo_cmd;', 'ALTER TABLE note ENABLE ROW LEVEL SECURITY;', 'CREATE POLICY own_read ON note FOR SELECT USING (owner_id = 2);', 'CREATE POLICY own_insert ON note FOR INSERT WITH CHECK (owner_id = 2);', 'SET ROLE demo_cmd;', "INSERT INTO note VALUES (3, 2, 'trip');", "UPDATE note SET body = 'x' WHERE id = 2;", 'SELECT id, body FROM note ORDER BY id;', "INSERT INTO note VALUES (4, 1, 'draft');"),
      { setup: roleSetup('demo_cmd'), output: '2|taxes\n3|trip', error: 'new row violates row-level security policy for table "note"' },
    ),
    explain(
      'Owners bypass it',
      'Superusers always bypass RLS, and so, by default, does the table\'s owner. If the app connects as the role that owns the table, the policies don\'t apply to it at all: here demo_owner owns note and counts both rows, although the policy allows only owner 2. `ALTER TABLE ... FORCE ROW LEVEL SECURITY` makes the owner subject to the policies too, and the count drops to 1. Better still, let the app connect as a role that doesn\'t own the tables, and test policies as that role.',
      L('CREATE ROLE demo_owner;', 'CREATE TABLE note (id int PRIMARY KEY, owner_id int);', 'INSERT INTO note VALUES (1, 1), (2, 2);', 'ALTER TABLE note OWNER TO demo_owner;', 'ALTER TABLE note ENABLE ROW LEVEL SECURITY;', 'CREATE POLICY own_notes ON note USING (owner_id = 2);', 'SET ROLE demo_owner;', 'SELECT count(*) FROM note;', 'RESET ROLE;', 'ALTER TABLE note FORCE ROW LEVEL SECURITY;', 'SET ROLE demo_owner;', 'SELECT count(*) FROM note;'),
      { setup: roleSetup('demo_owner'), output: '2\n1' },
    ),
    // CREATE ROLE is cluster-wide: on the build's shared server the role exists from the lesson's own check; the
    // app runs each snippet on a fresh database.
    { ...watch('Run the statements one at a time. As note_reader, with app.user_id set to 2, the policy hides note 1, so the SELECT shows 2|taxes and 3|trip.'), allowError: true },
    gotcha('The table owner bypasses RLS unless FORCE ROW LEVEL SECURITY is set, so policies tested as the owner prove nothing. Test with the role your application really connects as.'),
    recap('GRANT decides whether a role may use a table; without it, permission denied.', 'With RLS on, a role sees only rows a policy allows: no policy, no rows.', 'USING filters existing rows; WITH CHECK tests rows being written.', 'Superusers and table owners bypass RLS unless it is forced.'),
  ],
  'sql-app': [
    guess('What does the last statement return?', L('CREATE TABLE t (name text);', "INSERT INTO t VALUES ('x'' OR ''1''=''1'), ('a');", 'PREPARE find(text) AS SELECT count(*) FROM t WHERE name = $1;', "EXECUTE find('a'' OR ''1''=''1');"), ['2: the injection matched every row', '0: the whole text is compared as one value', 'An error'], 1, '0', 'A parameter is always a value: the quote characters are just part of the text, never SQL.'),
    explain(
      'Placeholders keep values out of the SQL',
      'An app should never paste user input into SQL text: input such as `x\' OR \'1\'=\'1` would close the quote and add SQL of its own (SQL injection). Instead the SQL has placeholders, `$1`, `$2`, and the values travel separately; the database driver does this for you. `PREPARE` and `EXECUTE` show the same mechanism in SQL. A value is compared as one complete text, so the trick finds no one. Inside a text literal a quote is written twice, `\'\'`, so `\'x\'\' OR ...\'` is that text.',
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
      'One query instead of N: = ANY',
      'A page showing several members, each with their purchases, might run one query per member: N members, N trips to the database (the N+1 problem, counting the query for the members). Fetch all purchases in one query instead. An array is a list value, `ARRAY[7, 9]`, and the parameter type `int[]` means an array of ints. `x = ANY(array)` is true when x equals any element, so `member_id = ANY($1)` gets both members\' purchases in one round trip.',
      L('CREATE TABLE purchase (id int, member_id int);', 'INSERT INTO purchase VALUES (1, 7), (2, 9), (3, 7), (4, 5);', 'PREPARE of_members(int[]) AS', '  SELECT member_id, id FROM purchase', '  WHERE member_id = ANY($1) ORDER BY member_id, id;', 'EXECUTE of_members(ARRAY[7, 9]);'),
      '7|1\n7|3\n9|2',
    ),
    explain(
      'Writes that belong together',
      'Each statement an app sends commits on its own unless the app opens a transaction. When several writes must all happen or none, such as creating an order and its lines, the app sends BEGIN, the statements, and COMMIT, and ROLLBACK if anything fails, as in the Transactions lesson. Here an order and its lines are written in one transaction, and the count shows both lines committed with the order. Keep transactions short: row locks are held until they end.',
      L('CREATE TABLE ord (id int PRIMARY KEY);', 'CREATE TABLE line (ord_id int REFERENCES ord, sku text);', 'BEGIN;', 'INSERT INTO ord VALUES (1);', "INSERT INTO line VALUES (1, 'pen'), (1, 'ink');", 'COMMIT;', 'SELECT count(*) FROM line WHERE ord_id = 1;'),
      '2',
    ),
    watch('Run the statements one at a time. EXECUTE member_purchases(7) fills $1 with 7 and returns 1|30 and 3|12. EXECUTE purchases_of(ARRAY[7, 9]) fetches both members in one query: 7|1, 7|3 and 9|2.'),
    gotcha('Parameters stand for values, never for table or column names. When a name must vary, choose it from a fixed list of allowed names in your code.'),
    recap('Placeholders ($1) carry values separately, so input can\'t become SQL.', 'Placeholders can\'t be names: `ORDER BY $1` sorts by a constant.', '`= ANY($1)` with an array fetches many rows in one round trip.', 'Writes that belong together go in one transaction.'),
  ],
};
