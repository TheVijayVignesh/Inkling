// Stage 1 questions: SQL group C (locks, indexes, views, routines, jsonb, migrations, rls, app).
const fence = (code) => `\`\`\`sql\n${code}\n\`\`\``;

// ---- shared helpers for verification only ----
// plan_of(q) returns the EXPLAIN (COSTS OFF) text of q, so a check can ask "does the plan contain an index / a Sort?".
const planFn = `CREATE FUNCTION plan_of(q text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE r text; o text := '';
BEGIN
  FOR r IN EXECUTE 'EXPLAIN (COSTS OFF) ' || q LOOP o := o || r || E'\\n'; END LOOP;
  RETURN o;
END;
$$;
SET enable_seqscan = off;`;
const q2 = (s) => s.replace(/'/g, "''");

// ---------------------------------------------------------------- locks
const seatData = `CREATE TABLE seat (seat_id int PRIMARY KEY, row_no int, held boolean);
INSERT INTO seat VALUES (1, 1, false), (2, 1, true), (3, 2, false);`;
const jobData = `CREATE TABLE job (job_id int PRIMARY KEY, status text);
INSERT INTO job VALUES (1, 'queued'), (2, 'queued'), (3, 'done');`;
const jobQuery = (updateLine) => `${jobData}
BEGIN;
SELECT job_id FROM job WHERE status = 'queued' ORDER BY job_id LIMIT 1 FOR UPDATE;
${updateLine}
COMMIT;
SELECT job_id, status FROM job ORDER BY job_id;`;

const locks = {
  concept: 'sql-locks',
  lesson: {
    mentalModel:
      'A plain SELECT takes no row lock, so two sessions can read the same balance, compute from it in application code and overwrite each other (a lost update). SELECT ... FOR UPDATE locks the rows it returns until COMMIT or ROLLBACK: a concurrent FOR UPDATE or UPDATE on those rows waits, then sees the committed values. A single UPDATE that computes from the current value (balance = balance - 5) is already safe; locks matter when you read, decide, then write.',
    snippet: `CREATE TABLE account (account_id int PRIMARY KEY, balance int);
INSERT INTO account VALUES (1, 100), (2, 40);
BEGIN;
SELECT balance FROM account WHERE account_id = 1 FOR UPDATE;  -- row 1 stays locked until COMMIT
UPDATE account SET balance = balance - 5 WHERE account_id = 1;
COMMIT;
SELECT account_id, balance FROM account ORDER BY account_id;
-- → 100 (the locked read), then 1|95 and 2|40`,
    gotcha:
      'Two transactions that lock the same rows in opposite orders can deadlock (PostgreSQL aborts one of them). Lock rows in a consistent order, and be ready to retry an aborted transaction.',
    verify: { output: '100\n1|95\n2|40' },
  },
  questions: [
    {
      key: 'a',
      type: 'short_answer',
      prompt: `Three withdrawals ran at the same moment. Each one first read the balance without locking (all three saw 120), computed the new balance in the application, and wrote it with the UPDATE shown. The writes are applied in the order shown. What does the final query return?\n\n${fence(`CREATE TABLE wallet (wallet_id int PRIMARY KEY, balance int);
INSERT INTO wallet VALUES (1, 120);
UPDATE wallet SET balance = 100 WHERE wallet_id = 1;  -- withdraw 20
UPDATE wallet SET balance = 85 WHERE wallet_id = 1;   -- withdraw 35
UPDATE wallet SET balance = 110 WHERE wallet_id = 1;  -- withdraw 10
SELECT balance FROM wallet WHERE wallet_id = 1;`)}`,
      answerKey: { accept: ['110'], match: 'number' },
      difficulty: 1,
      hints: ['Each UPDATE assigns a fixed number; it does not look at what the previous UPDATE left in the row.'],
      verify: {
        checks: [
          {
            sql: `CREATE TABLE wallet (wallet_id int PRIMARY KEY, balance int);
INSERT INTO wallet VALUES (1, 120);
UPDATE wallet SET balance = 100 WHERE wallet_id = 1;
UPDATE wallet SET balance = 85 WHERE wallet_id = 1;
UPDATE wallet SET balance = 110 WHERE wallet_id = 1;
SELECT balance FROM wallet WHERE wallet_id = 1;`,
            output: '110',
          },
          {
            sql: `CREATE TABLE wallet (wallet_id int PRIMARY KEY, balance int);
INSERT INTO wallet VALUES (1, 120);
UPDATE wallet SET balance = balance - 20 WHERE wallet_id = 1;
UPDATE wallet SET balance = balance - 35 WHERE wallet_id = 1;
UPDATE wallet SET balance = balance - 10 WHERE wallet_id = 1;
SELECT balance FROM wallet WHERE wallet_id = 1;`,
            output: '55',
          },
        ],
      },
    },
    {
      key: 'b',
      type: 'multi_select',
      prompt: `A booking tool wants to lock seats with SELECT ... FOR UPDATE. Which of these statements are rejected with an error instead of locking rows?\n\n${fence(seatData)}`,
      choices: [
        '`SELECT count(*) FROM seat WHERE NOT held FOR UPDATE;`',
        '`SELECT seat_id FROM seat WHERE NOT held ORDER BY seat_id LIMIT 1 FOR UPDATE;`',
        '`SELECT row_no, count(*) FROM seat GROUP BY row_no FOR UPDATE;`',
        '`SELECT seat_id FROM seat WHERE NOT held FOR UPDATE SKIP LOCKED;`',
        '`SELECT DISTINCT row_no FROM seat FOR UPDATE;`',
      ],
      answerKey: { correct: [0, 2, 4] },
      difficulty: 2,
      hints: ['A lock is placed on actual table rows. Ask which single table row each result row of the statement corresponds to.'],
      verify: {
        setup: seatData,
        checks: [
          { sql: 'SELECT count(*) FROM seat WHERE NOT held FOR UPDATE;', error: 'FOR UPDATE is not allowed with aggregate functions' },
          { sql: 'SELECT seat_id FROM seat WHERE NOT held ORDER BY seat_id LIMIT 1 FOR UPDATE;', output: '1' },
          { sql: 'SELECT row_no, count(*) FROM seat GROUP BY row_no FOR UPDATE;', error: 'FOR UPDATE is not allowed with GROUP BY clause' },
          { sql: 'SELECT seat_id FROM seat WHERE NOT held FOR UPDATE SKIP LOCKED;', output: '1\n3' },
          { sql: 'SELECT DISTINCT row_no FROM seat FOR UPDATE;', error: 'FOR UPDATE is not allowed with DISTINCT clause' },
        ],
      },
    },
    {
      key: 'c',
      type: 'spot_error',
      prompt: `Each worker must claim exactly one queued job: the lowest job_id, which its transaction locks first. After this worker commits, job 2 is also 'running' although it should still be 'queued'. Click the line responsible.\n\n${fence(jobQuery(`UPDATE job SET status = 'running' WHERE status = 'queued';`))}`,
      answerKey: { lines: [5] },
      difficulty: 3,
      hints: ['Which rows does this UPDATE touch, and does the earlier locking SELECT limit that set?'],
      verify: {
        fix: { line: 5, text: `UPDATE job SET status = 'running' WHERE job_id = 1;` },
        intended: { output: '1\n1|running\n2|queued\n3|done' },
      },
    },
    {
      key: 'd',
      type: 'mcq',
      prompt: `Two transfers run at the same time: transfer(1, 2, 10) and transfer(2, 1, 5). Every so often one of them is aborted with "deadlock detected". Which change guarantees these two calls can no longer deadlock each other, while both still complete without an error?\n\n${fence(`CREATE TABLE account (account_id int PRIMARY KEY, balance int);
INSERT INTO account VALUES (1, 100), (2, 100);
-- transfer(from_id, to_id, amount) runs this in one transaction:
BEGIN;
SELECT balance FROM account WHERE account_id = from_id FOR UPDATE;
SELECT balance FROM account WHERE account_id = to_id FOR UPDATE;
UPDATE account SET balance = balance - amount WHERE account_id = from_id;
UPDATE account SET balance = balance + amount WHERE account_id = to_id;
COMMIT;`)}`,
      choices: [
        'Run each transfer at SERIALIZABLE isolation (the strictest level, from the Transactions lesson) so conflicting writes are ordered',
        'Add NOWAIT to both FOR UPDATE reads so a transaction never waits for a lock',
        'Replace both FOR UPDATE reads with plain SELECTs, because the UPDATEs lock the rows anyway',
        'Lock both rows in one SELECT with ORDER BY account_id FOR UPDATE, always lowest id first',
      ],
      answerKey: { correct: 3 },
      difficulty: 4,
      hints: ['Trace which row each transfer locks first, and which row it then waits for.'],
      verify: {
        setup: `CREATE TABLE account (account_id int PRIMARY KEY, balance int);
INSERT INTO account VALUES (1, 100), (2, 100);`,
        checks: [
          // the ordered statement locks id 1 before id 2 whichever way the transfer goes
          { sql: `SELECT account_id FROM account WHERE account_id IN (2, 1) ORDER BY account_id FOR UPDATE;`, output: '1\n2' },
          { sql: `SELECT account_id FROM account WHERE account_id IN (1, 2) ORDER BY account_id FOR UPDATE;`, output: '1\n2' },
          // the unordered form locks in the order each caller names the rows
          { sql: `SELECT balance FROM account WHERE account_id = 2 FOR UPDATE;`, output: '100' },
        ],
        reasoning:
          'Concurrent, so not executable in one script. With the current code transfer(1,2) holds row 1 and waits for row 2 while transfer(2,1) holds row 2 and waits for row 1: a cycle, hence a deadlock. If every transfer locks rows in ascending account_id order (the ORDER BY ... FOR UPDATE rows are locked in output order), the second transfer waits for row 1 before taking anything, so no cycle can form. SERIALIZABLE does not change lock order (it can add serialization failures); NOWAIT turns waiting into a lock_not_available error for one call; plain SELECTs leave the UPDATEs locking in from-then-to order, so the cycle remains.',
      },
    },
    {
      key: 'e',
      type: 'fill_blank',
      prompt: `Many workers run the claim below at the same moment. Fill the blank so that a worker whose first open task is locked by another worker neither waits nor fails, but takes the next open task.\n\n${fence(`CREATE TABLE task (task_id int PRIMARY KEY, state text);
INSERT INTO task VALUES (1, 'open'), (2, 'open'), (3, 'open');
WITH next AS (
  SELECT task_id FROM task WHERE state = 'open'
  ORDER BY task_id LIMIT 1 FOR UPDATE ___
)
UPDATE task SET state = 'taken' FROM next WHERE task.task_id = next.task_id
RETURNING task.task_id;`)}`,
      answerKey: { blanks: [['SKIP LOCKED', 'skip locked', 'Skip Locked']] },
      difficulty: 4,
      hints: ['One locking option waits, one fails at once, one passes over the locked row. Which is the third?'],
      verify: { output: '1' },
    },
    {
      key: 'f',
      type: 'mcq',
      prompt: `Jobs 1 to 4 are all queued. Sessions A and C hold the row locks shown and have not committed. Session B now runs the claim. Which job ids does B receive?\n\n${fence(`-- session A:  BEGIN; SELECT job_id FROM job WHERE job_id = 1 FOR UPDATE;
-- session C:  BEGIN; SELECT job_id FROM job WHERE job_id = 3 FOR UPDATE;
-- session B:
WITH next AS (
  SELECT job_id FROM job WHERE status = 'queued'
  ORDER BY job_id LIMIT 2 FOR UPDATE SKIP LOCKED)
UPDATE job SET status = 'running' FROM next
WHERE job.job_id = next.job_id RETURNING job.job_id;`)}`,
      choices: [
        '2 and 4, at once',
        '1 and 2, after waiting for session A to finish',
        '2 and 3, after waiting for session C to finish',
        'An error: could not obtain lock on row',
      ],
      answerKey: { correct: 0 },
      difficulty: 4,
      hints: ['SKIP LOCKED passes over a row another transaction has locked. LIMIT 2 asks for two rows that could be locked.'],
      verify: {
        checks: [
          // what B's SELECT can lock: jobs 1 and 3 are held by A and C, so B's scan sees only jobs 2 and 4 as free
          {
            sql: `CREATE TABLE job (job_id int PRIMARY KEY, status text);
INSERT INTO job VALUES (1, 'held by A'), (2, 'queued'), (3, 'held by C'), (4, 'queued');
WITH next AS (
  SELECT job_id FROM job WHERE status = 'queued'
  ORDER BY job_id LIMIT 2 FOR UPDATE SKIP LOCKED)
UPDATE job SET status = 'running' FROM next
WHERE job.job_id = next.job_id RETURNING job.job_id;`,
            output: '2\n4',
          },
        ],
        reasoning:
          'Two sessions at once cannot run here, so the locks of A and C are modelled by taking jobs 1 and 3 out of the free rows; the check shows the statement then claims 2 and 4. PostgreSQL docs (SELECT, locking clause): with SKIP LOCKED any selected rows that cannot be immediately locked are skipped, and locking stops once enough rows have been returned to satisfy the LIMIT; so B passes over jobs 1 and 3 without waiting or failing (NOWAIT would raise the error; plain FOR UPDATE would wait).',
      },
    },
    {
      key: 'g',
      type: 'spot_error',
      prompt: `Two clients both checked that seat 3 was free and now run the same booking code. Only the first booking may succeed: the second UPDATE must change no row, and the seat must stay with the first client, ana. The final query shows bo instead. Click the line responsible.\n\n${fence(`CREATE TABLE seat (seat_id int PRIMARY KEY, holder text);
INSERT INTO seat VALUES (3, NULL);
-- both clients saw seat 3 free; the two bookings now arrive one after the other:
UPDATE seat SET holder = 'ana' WHERE seat_id = 3;
UPDATE seat SET holder = 'bo' WHERE seat_id = 3;
SELECT holder FROM seat WHERE seat_id = 3;`)}`,
      answerKey: { lines: [4, 5] },
      difficulty: 4,
      hints: ['The earlier check is already stale when the UPDATE runs. What can the UPDATE itself test, in the same statement?'],
      verify: {
        fix: { line: 5, text: `UPDATE seat SET holder = 'bo' WHERE seat_id = 3 AND holder IS NULL;` },
        intended: { output: 'ana' },
      },
    },
    {
      key: 'h',
      type: 'multi_select',
      prompt: `Two clients try to book the last seat at the same moment, under the default isolation level. Which designs guarantee that at most one of them is told the booking succeeded?\n\n${fence(`CREATE TABLE seat (seat_id int PRIMARY KEY, holder text);
INSERT INTO seat VALUES (3, NULL);
CREATE TABLE booking (seat_id int PRIMARY KEY, client text);`)}`,
      choices: [
        'Read the seat, and if holder is NULL run `UPDATE seat SET holder = \'me\' WHERE seat_id = 3;` (two separate statements)',
        'Run `UPDATE seat SET holder = \'me\' WHERE seat_id = 3 AND holder IS NULL RETURNING seat_id;` and treat "no row returned" as refused',
        'BEGIN; run `SELECT holder FROM seat WHERE seat_id = 3 FOR UPDATE;`; if holder is NULL, UPDATE it; COMMIT',
        'BEGIN; run `SELECT holder FROM seat WHERE seat_id = 3;` (no lock); if holder is NULL, UPDATE it; COMMIT',
        'Run `INSERT INTO booking VALUES (3, \'me\');` and treat a duplicate-key error as refused',
      ],
      answerKey: { correct: [1, 2, 4] },
      difficulty: 4,
      hints: [],
      verify: {
        setup: `CREATE TABLE seat (seat_id int PRIMARY KEY, holder text);
INSERT INTO seat VALUES (3, NULL);
CREATE TABLE booking (seat_id int PRIMARY KEY, client text);`,
        checks: [
          // 0 and 3: both clients read NULL before either writes, so both UPDATEs run and the second silently replaces the first
          { sql: `UPDATE seat SET holder = 'ana' WHERE seat_id = 3;\nUPDATE seat SET holder = 'bo' WHERE seat_id = 3;\nSELECT holder FROM seat WHERE seat_id = 3;`, output: 'bo' },
          // 1: the second UPDATE finds holder no longer NULL and returns no row
          { sql: `UPDATE seat SET holder = 'ana' WHERE seat_id = 3 AND holder IS NULL RETURNING seat_id;\nUPDATE seat SET holder = 'bo' WHERE seat_id = 3 AND holder IS NULL RETURNING seat_id;\nSELECT holder FROM seat WHERE seat_id = 3;`, output: '3\nana' },
          // 2: the second client's locked read has to wait for the first to commit, so it runs after it and sees 'ana'
          { sql: `BEGIN;\nSELECT holder FROM seat WHERE seat_id = 3 FOR UPDATE;\nUPDATE seat SET holder = 'ana' WHERE seat_id = 3;\nCOMMIT;\nBEGIN;\nSELECT holder FROM seat WHERE seat_id = 3 FOR UPDATE;\nCOMMIT;`, output: '∅\nana' },
          // 4: the second INSERT violates the primary key
          { sql: `INSERT INTO booking VALUES (3, 'ana');\nINSERT INTO booking VALUES (3, 'bo');`, error: 'duplicate key value violates unique constraint' },
        ],
        reasoning:
          'The two sessions are replayed one after the other in the order the database would let them proceed. Without a lock or a guard (options 0 and 3) both clients have already read NULL, so both UPDATEs run and the second wins silently: BEGIN ... COMMIT around a plain read does not lock at READ COMMITTED. Options 1, 2 and 4 make the second client see the first one\'s result: the guarded UPDATE re-checks holder against the newest committed row, FOR UPDATE makes the second reader wait for the first COMMIT, and the primary key refuses the second row.',
      },
    },
  ],
};

// ---------------------------------------------------------------- indexes
const saleData = `CREATE TABLE sale (sale_id int PRIMARY KEY, placed date, total numeric);
INSERT INTO sale VALUES (1, '2022-12-30', 90), (2, '2023-03-10', 45), (3, '2023-11-28', 12);
CREATE INDEX sale_placed_idx ON sale (placed);`;
const ticketData = `CREATE TABLE ticket (ticket_id int PRIMARY KEY, event_id int, sold_at date, price int);
INSERT INTO ticket VALUES (1, 7, '2024-01-05', 30), (2, 7, '2024-02-01', 12), (3, 9, '2024-01-20', 45);
CREATE INDEX ticket_event_sold_idx ON ticket (event_id, sold_at DESC);
SET enable_seqscan = off;`;
const taskData = `CREATE TABLE task (task_id int PRIMARY KEY, queue text, state text);
INSERT INTO task VALUES (1, 'mail', 'active'), (2, 'mail', 'created'), (3, 'sms', 'created');
CREATE UNIQUE INDEX task_one_active_idx ON task (queue) WHERE state = 'active';`;
const jobIdx = `CREATE TABLE job (job_id int PRIMARY KEY, queue text, run_at timestamptz, state text, size int);
CREATE INDEX job_queued_idx ON job (queue, run_at) INCLUDE (size) WHERE state = 'queued';`;
const logScript = `CREATE TABLE event_log (log_id int PRIMARY KEY, level text);
INSERT INTO event_log SELECT g, CASE WHEN g % 10 = 0 THEN 'error' ELSE 'info' END FROM generate_series(1, 50) AS g;
EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF, BUFFERS OFF)
SELECT log_id FROM event_log WHERE level = 'error';`;

const indexes = {
  concept: 'sql-indexes',
  lesson: {
    mentalModel:
      'An index is a separate sorted structure that lets PostgreSQL find rows by their indexed expression without reading the whole table, so the predicate has to be written in terms of that expression and, for a composite index, its leading columns. A composite index on (a, b) also hands rows back in (a, b) order, which can replace a sort. Every index must be updated on each INSERT, UPDATE and DELETE, and EXPLAIN shows which access path the planner picked.',
    snippet: `CREATE TABLE purchase (purchase_id int PRIMARY KEY, member_id int, created_at date);
INSERT INTO purchase VALUES (1, 7, '2024-01-05'), (2, 7, '2024-02-01'), (3, 9, '2024-01-20');
CREATE INDEX purchase_member_created_idx ON purchase (member_id, created_at DESC);
SET enable_seqscan = off;  -- the table is tiny: make the planner show the index path
EXPLAIN (COSTS OFF) SELECT * FROM purchase WHERE member_id = 7;
-- → Index Scan using purchase_member_created_idx on purchase
--     Index Cond: (member_id = 7)`,
    gotcha:
      'The planner uses an index only when it looks cheaper than a sequential scan: a predicate on an expression of the column (lower(email), due_date + 30) cannot use a plain index on the column, and a query that matches most of a table is better served by reading the table.',
    verify: { output: 'Index Scan using purchase_member_created_idx on purchase\n  Index Cond: (member_id = 7)' },
  },
  questions: [
    {
      key: 'a',
      type: 'mcq',
      prompt: `A report needs the sales placed in 2023. Which WHERE clause lets PostgreSQL search the index below instead of checking every sale?\n\n${fence(saleData)}`,
      choices: [
        "`WHERE extract(year FROM placed) = 2023`",
        "`WHERE placed::text LIKE '2023%'`",
        "`WHERE placed >= '2023-01-01' AND placed < '2024-01-01'`",
        "`WHERE date_trunc('year', placed) = '2023-01-01'`",
      ],
      answerKey: { correct: 2 },
      difficulty: 1,
      hints: [],
      verify: {
        setup: `${saleData}\n${planFn}`,
        checks: [
          ...[
            ['extract(year FROM placed) = 2023', 'f'],
            ["placed::text LIKE '2023%'", 'f'],
            ["placed >= '2023-01-01' AND placed < '2024-01-01'", 't'],
            ["date_trunc('year', placed) = '2023-01-01'", 'f'],
          ].map(([w, o]) => ({ sql: `SELECT plan_of('SELECT sale_id FROM sale WHERE ${q2(w)}') LIKE '%sale_placed_idx%';`, output: o })),
          { sql: `SELECT sale_id FROM sale WHERE placed >= '2023-01-01' AND placed < '2024-01-01' ORDER BY sale_id;`, output: '2\n3' },
        ],
        reasoning:
          'Checks run with enable_seqscan = off: only the range predicate on the bare column placed produces a plan that mentions sale_placed_idx; the other three apply a function or cast to the column, so the plain B-tree index cannot be searched. They all return the 2023 rows when run, but only by evaluating the expression for every row.',
      },
    },
    {
      key: 'b',
      type: 'fill_blank',
      prompt: `Accounts are looked up by handle ignoring capitals and any spaces around it, through an index. Fill the blank so the plan below searches \`account_handle_idx\`. (\`enable_seqscan = off\` only makes this tiny demo show the index when one is usable.)\n\n${fence(`CREATE TABLE account (account_id int PRIMARY KEY, handle text);
INSERT INTO account VALUES (1, ' Ada_L '), (2, 'bo_x');
SET enable_seqscan = off;
CREATE INDEX account_handle_idx ON account (___);
EXPLAIN (COSTS OFF) SELECT account_id FROM account WHERE lower(trim(handle)) = 'ada_l';`)}`,
      answerKey: { blanks: [['lower(trim(handle))', 'LOWER(TRIM(handle))', 'lower(TRIM(handle))', 'lower(btrim(handle))']] },
      difficulty: 2,
      hints: [],
      verify: {
        output: "Index Scan using account_handle_idx on account\n  Index Cond: (lower(TRIM(BOTH FROM handle)) = 'ada_l'::text)",
      },
    },
    {
      key: 'c',
      type: 'spot_error',
      prompt: `A customer may have many addresses but at most one default address. Address 1 is not the default, yet adding a default address for the same customer fails with a duplicate-key error. Click the line that defines the rule that is too broad.\n\n${fence(`CREATE TABLE address (address_id int PRIMARY KEY, customer_id int, is_default boolean);
INSERT INTO address VALUES (1, 7, false);
CREATE UNIQUE INDEX address_default_idx ON address (customer_id);
INSERT INTO address VALUES (2, 7, true);
SELECT address_id, is_default FROM address ORDER BY address_id;`)}`,
      answerKey: { lines: [3] },
      difficulty: 3,
      hints: ['Which rows does this unique index cover, and should the non-default row be one of them?'],
      verify: {
        fix: { line: 3, text: 'CREATE UNIQUE INDEX address_default_idx ON address (customer_id) WHERE is_default;' },
        intended: { output: '1|f\n2|t' },
      },
    },
    {
      key: 'd',
      type: 'multi_select',
      prompt: `With the index below, which queries can PostgreSQL answer by reading rows straight from the index in the requested order, so that the plan contains no Sort step?\n\n${fence(ticketData)}`,
      choices: [
        '`WHERE event_id = 7 ORDER BY sold_at DESC`',
        '`WHERE event_id >= 7 ORDER BY sold_at DESC`',
        '`WHERE event_id = 7 ORDER BY sold_at`',
        "`WHERE sold_at >= '2024-01-01' ORDER BY sold_at DESC`",
        '`WHERE event_id = 7 ORDER BY price`',
      ],
      answerKey: { correct: [0, 2] },
      difficulty: 4,
      hints: ['An index scan returns rows ordered by event_id first, and by sold_at only among rows that share one event_id.'],
      verify: {
        setup: `${ticketData}\n${planFn}`,
        checks: [
          ['event_id = 7 ORDER BY sold_at DESC', 'f'],
          ['event_id >= 7 ORDER BY sold_at DESC', 't'],
          ['event_id = 7 ORDER BY sold_at', 'f'],
          ["sold_at >= ''2024-01-01'' ORDER BY sold_at DESC", 't'],
          ['event_id = 7 ORDER BY price', 't'],
        ].map(([w, o]) => ({
          sql: `SELECT plan_of('SELECT ticket_id FROM ticket WHERE ${w.includes("''") ? w : q2(w)}') LIKE '%Sort%';`,
          output: o,
        })),
        reasoning:
          'Each check prints whether the EXPLAIN text contains a Sort node (enable_seqscan = off). With event_id = 7 the index delivers sold_at order directly, forwards (DESC) or by a backward scan (ASC); with a range on event_id, a filter on sold_at only, or a different sort column the index order does not match, so a Sort is needed.',
      },
    },
    {
      key: 'e',
      type: 'multi_select',
      prompt: `Which of these statements fail with a duplicate-key error (each one on its own, right after the setup; a skipped row is not an error)?\n\n${fence(taskData)}`,
      choices: [
        "`INSERT INTO task VALUES (4, 'mail', 'active');`",
        "`UPDATE task SET state = 'active' WHERE task_id = 2;`",
        "`UPDATE task SET queue = 'sms' WHERE task_id = 2;`",
        "`INSERT INTO task VALUES (4, 'mail', 'created');`",
        "`UPDATE task SET state = 'active' WHERE task_id = 3;`",
        "`INSERT INTO task VALUES (4, 'mail', 'active') ON CONFLICT (queue) WHERE state = 'active' DO NOTHING;`",
      ],
      answerKey: { correct: [0, 1] },
      difficulty: 4,
      hints: ['The index holds only the rows that are active. Which statements would put a second active row into one queue?'],
      verify: {
        setup: taskData,
        checks: [
          { sql: `INSERT INTO task VALUES (4, 'mail', 'active');`, error: 'duplicate key value violates unique constraint "task_one_active_idx"' },
          { sql: `UPDATE task SET state = 'active' WHERE task_id = 2;`, error: 'duplicate key value violates unique constraint "task_one_active_idx"' },
          { sql: `UPDATE task SET queue = 'sms' WHERE task_id = 2;\nSELECT queue FROM task WHERE task_id = 2;`, output: 'sms' },
          { sql: `INSERT INTO task VALUES (4, 'mail', 'created');\nSELECT count(*) FROM task WHERE queue = 'mail';`, output: '3' },
          { sql: `UPDATE task SET state = 'active' WHERE task_id = 3;\nSELECT count(*) FROM task WHERE state = 'active';`, output: '2' },
          { sql: `INSERT INTO task VALUES (4, 'mail', 'active') ON CONFLICT (queue) WHERE state = 'active' DO NOTHING;\nSELECT count(*) FROM task;`, output: '3' },
        ],
      },
    },
    {
      key: 'f',
      type: 'mcq',
      prompt: `Which query can PostgreSQL answer using the index below (the plan mentions \`job_queued_idx\`)?\n\n${fence(jobIdx)}`,
      choices: [
        "`WHERE queue = 'mail' ORDER BY run_at`",
        "`WHERE state IN ('queued', 'running') AND queue = 'mail'`",
        "`WHERE queue = 'mail' AND state <> 'done'`",
        "`WHERE queue = 'mail' AND state = 'queued' ORDER BY run_at`",
      ],
      answerKey: { correct: 3 },
      difficulty: 4,
      hints: ['A partial index holds only some rows. When may the planner assume every row the query needs is in it?'],
      verify: {
        setup: `${jobIdx}\nINSERT INTO job SELECT g, 'mail', now() + g * interval '1 minute', CASE WHEN g % 2 = 0 THEN 'queued' ELSE 'done' END, g FROM generate_series(1, 20) AS g;\n${planFn}`,
        checks: [
          ["queue = ''mail'' ORDER BY run_at", 'f'],
          ["state IN (''queued'', ''running'') AND queue = ''mail''", 'f'],
          ["queue = ''mail'' AND state <> ''done''", 'f'],
          ["queue = ''mail'' AND state = ''queued'' ORDER BY run_at", 't'],
        ].map(([w, o]) => ({ sql: `SELECT plan_of('SELECT job_id FROM job WHERE ${w}') LIKE '%job_queued_idx%';`, output: o })),
        reasoning:
          'Each check prints whether the EXPLAIN text (enable_seqscan = off) mentions the partial index. PostgreSQL docs (Partial Indexes): the index is usable only if the query\'s WHERE condition implies the index predicate; the planner has no general theorem prover, so state = \'queued\' must appear (or be implied by a simple comparison) in the query.',
      },
    },
    {
      key: 'g',
      type: 'short_answer',
      prompt: `There is no index on level, so the query reads the whole table. Which number does the line \`Rows Removed by Filter\` show in the plan the script prints?\n\n${fence(logScript)}`,
      answerKey: { accept: ['45'], match: 'number' },
      difficulty: 4,
      hints: [],
      verify: {
        checks: [
          { sql: logScript, output: "Seq Scan on event_log (actual rows=5.00 loops=1)\n  Filter: (level = 'error'::text)\n  Rows Removed by Filter: 45" },
        ],
      },
    },
    {
      key: 'h',
      type: 'fill_blank',
      prompt: `Two active jobs with the same name and no key (skey is NULL) must be refused, but the index treats two NULLs as different. Fill the blank so the second INSERT fails with a duplicate-key error.\n\n${fence(`CREATE TABLE sync_job (job_id int PRIMARY KEY, name text, skey text, state text);
CREATE UNIQUE INDEX sync_job_one_idx ON sync_job (name, ___) WHERE state = 'active';
INSERT INTO sync_job VALUES (1, 'sync', NULL, 'active');
INSERT INTO sync_job VALUES (2, 'sync', NULL, 'active');`)}`,
      answerKey: { blanks: [["COALESCE(skey, '')", "coalesce(skey, '')"]] },
      difficulty: 4,
      hints: ['An expression that turns the missing key into a value that equals itself.'],
      verify: { error: 'duplicate key value violates unique constraint "sync_job_one_idx"' },
    },
  ],
};

// ---------------------------------------------------------------- views
const bookingData = `CREATE TABLE booking (booking_id int PRIMARY KEY, room text, status text);
INSERT INTO booking VALUES (1, 'A1', 'held'), (2, 'A1', 'confirmed'), (3, 'B2', 'held');
CREATE VIEW held_booking AS SELECT booking_id, room FROM booking WHERE status = 'held';`;
const saleScript = (create, refresh) => `CREATE TABLE pay (pay_id int PRIMARY KEY, amount int);
INSERT INTO pay VALUES (1, 5), (2, 15);
${create} pay_total AS SELECT sum(amount) AS total FROM pay;
INSERT INTO pay VALUES (3, 25);
SELECT total FROM pay_total;
${refresh}
INSERT INTO pay VALUES (4, 35);
SELECT total FROM pay_total;`;
const regionScript = (col) => `CREATE TABLE shop_sale (sale_id int PRIMARY KEY, city text, amount int);
INSERT INTO shop_sale VALUES (1, 'oslo', 10), (2, 'oslo', 7), (3, 'rome', 17);
CREATE MATERIALIZED VIEW city_total AS SELECT city, sum(amount) AS total FROM shop_sale GROUP BY city;
CREATE UNIQUE INDEX city_total_idx ON city_total (${col});
INSERT INTO shop_sale VALUES (4, 'bern', 9);
REFRESH MATERIALIZED VIEW CONCURRENTLY city_total;
SELECT city, total FROM city_total ORDER BY city;`;
const freeSeat = `CREATE TABLE seat (seat_id int PRIMARY KEY, label text);
CREATE TABLE booking (booking_id int PRIMARY KEY, seat_id int REFERENCES seat, status text);
INSERT INTO seat VALUES (1, 'A1'), (2, 'A2'), (3, 'A3');
INSERT INTO booking VALUES (1, 1, 'confirmed'), (2, 2, 'held');
CREATE VIEW free_seat AS
SELECT label FROM seat s
WHERE NOT EXISTS (
  SELECT 1 FROM booking b
  WHERE b.seat_id = s.seat_id AND b.status = 'confirmed'
);
SELECT label FROM free_seat ORDER BY label;`;
const teamBase = `CREATE TABLE score (game_id int PRIMARY KEY, team text, pts int);
INSERT INTO score VALUES (1, 'red', 10), (2, 'blue', 7);
CREATE MATERIALIZED VIEW team_score AS SELECT team, sum(pts) AS total FROM score GROUP BY team;`;
const teamIdx = {
  plain: 'CREATE UNIQUE INDEX team_score_idx ON team_score (team);',
  expr: 'CREATE UNIQUE INDEX team_score_idx ON team_score (lower(team));',
  partial: 'CREATE UNIQUE INDEX team_score_idx ON team_score (team) WHERE total > 0;',
  pair: 'CREATE UNIQUE INDEX team_score_idx ON team_score (team, total);',
  nonUnique: 'CREATE INDEX team_score_idx ON team_score (team);',
};
const teamRefresh = `INSERT INTO score VALUES (3, 'green', 4);
REFRESH MATERIALIZED VIEW CONCURRENTLY team_score;
SELECT count(*) FROM team_score;`;
const frozenStar = `CREATE TABLE room (room_id int PRIMARY KEY, label text);
CREATE VIEW room_all AS SELECT * FROM room;
INSERT INTO room VALUES (1, 'attic');
ALTER TABLE room ADD COLUMN floor int;
UPDATE room SET floor = 3;
SELECT * FROM room_all;`;

const views = {
  concept: 'sql-views',
  lesson: {
    mentalModel:
      "A view stores a query, not data: each time you read it, PostgreSQL runs the stored query against the current table rows. A materialized view stores the query's result when it is created and changes only on REFRESH MATERIALIZED VIEW, so reads are cheap but can be stale. A simple view over one table can also be written to, and WITH CHECK OPTION rejects writes that the view's WHERE clause would hide.",
    snippet: `CREATE TABLE purchase (purchase_id int PRIMARY KEY, total int, paid_at date);
INSERT INTO purchase VALUES (1, 30, '2024-05-01'), (2, 50, NULL);
CREATE VIEW paid_purchase AS SELECT purchase_id, total FROM purchase WHERE paid_at IS NOT NULL;
CREATE MATERIALIZED VIEW paid_total AS SELECT sum(total) AS total FROM paid_purchase;
UPDATE purchase SET paid_at = '2024-05-02' WHERE purchase_id = 2;
SELECT count(*) FROM paid_purchase;  -- → 2: the view re-runs its query
SELECT total FROM paid_total;        -- → 30: the stored result, not refreshed`,
    verify: { output: '2\n30' },
  },
  questions: [
    {
      key: 'a',
      type: 'short_answer',
      prompt: `After these changes, how many bookings does the view `+'`held_booking`'+` report in the final query?\n\n${fence(`${bookingData}
UPDATE booking SET status = 'confirmed' WHERE booking_id = 1;
INSERT INTO booking VALUES (4, 'B2', 'held'), (5, 'C3', 'held');
DELETE FROM booking WHERE booking_id = 3;
SELECT count(*) FROM held_booking;`)}`,
      answerKey: { accept: ['2'], match: 'number' },
      difficulty: 1,
      hints: ['The view holds no rows of its own: apply the three data changes to booking first, then run the view\'s filter once.'],
      verify: {
        checks: [
          {
            sql: `${bookingData}
UPDATE booking SET status = 'confirmed' WHERE booking_id = 1;
INSERT INTO booking VALUES (4, 'B2', 'held'), (5, 'C3', 'held');
DELETE FROM booking WHERE booking_id = 3;
SELECT count(*) FROM held_booking;`,
            output: '2',
          },
          {
            sql: `${bookingData}
UPDATE booking SET status = 'confirmed' WHERE booking_id = 1;
INSERT INTO booking VALUES (4, 'B2', 'held'), (5, 'C3', 'held');
DELETE FROM booking WHERE booking_id = 3;
SELECT booking_id FROM held_booking ORDER BY booking_id;`,
            output: '4\n5',
          },
        ],
      },
    },
    {
      key: 'b',
      type: 'mcq',
      prompt: `What do the two SELECT statements print, in order?\n\n${fence(saleScript('CREATE MATERIALIZED VIEW', 'REFRESH MATERIALIZED VIEW pay_total;'))}`,
      choices: ['20, then 45', '45, then 80', '20, then 80', '45, then 45'],
      answerKey: { correct: 0 },
      difficulty: 2,
      hints: ['After the REFRESH, which pay rows are in the stored result, and does the later INSERT change that result?'],
      verify: {
        checks: [
          { sql: saleScript('CREATE MATERIALIZED VIEW', 'REFRESH MATERIALIZED VIEW pay_total;'), output: '20\n45' },
          // what a plain view would print (the "45, then 80" distractor)
          { sql: saleScript('CREATE VIEW', ''), output: '45\n80' },
          // without any refresh the stored result never changes
          { sql: saleScript('CREATE MATERIALIZED VIEW', ''), output: '20\n20' },
        ],
      },
    },
    {
      key: 'c',
      type: 'spot_error',
      prompt: `Staff add clients through the view \`live_client\`, which must only accept live clients. The INSERT of the lapsed client Kit should be rejected with an error, but it succeeds and Kit is stored. Click the line whose definition has to change.\n\n${fence(`CREATE TABLE client (client_id int PRIMARY KEY, name text, live boolean);
INSERT INTO client VALUES (1, 'Ona', true);
CREATE VIEW live_client AS SELECT client_id, name, live FROM client WHERE live;
INSERT INTO live_client VALUES (2, 'Kit', false);
SELECT client_id, name FROM client ORDER BY client_id;`)}`,
      answerKey: { lines: [3] },
      difficulty: 3,
      hints: ["The view's WHERE clause filters what you read through it, but nothing yet makes it apply to rows written through it."],
      verify: {
        fix: {
          line: 3,
          text: 'CREATE VIEW live_client AS SELECT client_id, name, live FROM client WHERE live WITH CHECK OPTION;',
        },
        intended: { error: 'violates check option' },
      },
    },
    {
      key: 'd',
      type: 'fill_blank',
      prompt: `The dashboard must refresh \`city_total\` without blocking readers (REFRESH ... CONCURRENTLY), which requires a plain unique index whose columns identify each row of the materialized view. Fill the blank so the script ends by printing bern|9, oslo|17 and rome|17.\n\n${fence(regionScript('___'))}`,
      answerKey: { blanks: [['city', 'city, total', 'CITY']] },
      difficulty: 4,
      hints: [],
      verify: { output: 'bern|9\noslo|17\nrome|17' },
    },
    {
      key: 'e',
      type: 'spot_error',
      prompt: `A seat is free when it has no confirmed and no held booking. The final query lists A2 and A3, but A2 is held. Click the line whose definition has to change.\n\n${fence(freeSeat)}`,
      answerKey: { lines: [9] },
      difficulty: 4,
      hints: ['The view lists a seat when no booking matches the subquery. Which bookings does the subquery let through?'],
      verify: {
        fix: { line: 9, text: "  WHERE b.seat_id = s.seat_id AND b.status IN ('confirmed', 'held')" },
        intended: { output: 'A3' },
      },
    },
    {
      key: 'f',
      type: 'multi_select',
      prompt: `Which of these unique indexes lets \`REFRESH MATERIALIZED VIEW CONCURRENTLY team_score\` run? (Each one is created on its own against the view as shown, and the refresh is tried after a new score is added.)\n\n${fence(teamBase)}`,
      choices: [`\`${teamIdx.plain}\``, `\`${teamIdx.expr}\``, `\`${teamIdx.partial}\``, `\`${teamIdx.pair}\``, `\`${teamIdx.nonUnique}\``],
      answerKey: { correct: [0, 3] },
      difficulty: 4,
      hints: [],
      verify: {
        setup: teamBase,
        checks: [
          { sql: `${teamIdx.plain}\n${teamRefresh}`, output: '3' },
          { sql: `${teamIdx.expr}\n${teamRefresh}`, error: 'cannot refresh materialized view' },
          { sql: `${teamIdx.partial}\n${teamRefresh}`, error: 'cannot refresh materialized view' },
          { sql: `${teamIdx.pair}\n${teamRefresh}`, output: '3' },
          { sql: `${teamIdx.nonUnique}\n${teamRefresh}`, error: 'cannot refresh materialized view' },
        ],
      },
    },
    {
      key: 'g',
      type: 'short_answer',
      prompt: `How many columns does the final query return? (\`ALTER TABLE ... ADD COLUMN\` adds a column to an existing table.)\n\n${fence(frozenStar)}`,
      answerKey: { accept: ['2'], match: 'number' },
      difficulty: 4,
      hints: ['When is the `*` in a view\'s SELECT turned into a list of columns?'],
      verify: {
        checks: [
          { sql: frozenStar, output: '1|attic' },
          // the column count itself: the keys of the row as JSON
          { sql: frozenStar.replace('SELECT * FROM room_all;', 'SELECT count(*) FROM (SELECT row_to_json(t) AS j FROM room_all t) q, json_object_keys(q.j);'), output: '2' },
          { sql: frozenStar.replace('SELECT * FROM room_all;', 'SELECT * FROM room;'), output: '1|attic|3' },
        ],
      },
    },
  ],
};

// ---------------------------------------------------------------- routines
const itemScript = (when) => `CREATE TABLE item (item_id int PRIMARY KEY, qty int);
CREATE TABLE item_log (item_id int);
INSERT INTO item VALUES (1, 3), (2, 12), (3, 25), (4, 10);
CREATE FUNCTION log_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO item_log VALUES (NEW.item_id);
  RETURN NEW;
END;
$$;
CREATE TRIGGER item_change AFTER UPDATE ON item
  FOR EACH ${when} EXECUTE FUNCTION log_change();
UPDATE item SET qty = least(qty, 10);
SELECT count(*) FROM item_log;`;
const ticketScript = (ret) => `CREATE TABLE ticket (ticket_id int PRIMARY KEY, title text, status text);
INSERT INTO ticket VALUES (1, 'Login fails', 'open');
CREATE FUNCTION close_stamp() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.title := NEW.title || ' [closed]';
${ret}
END;
$$;
CREATE TRIGGER ticket_close BEFORE UPDATE OF status ON ticket
  FOR EACH ROW WHEN (NEW.status = 'closed') EXECUTE FUNCTION close_stamp();
UPDATE ticket SET status = 'closed' WHERE ticket_id = 1;
SELECT title, status FROM ticket;`;
const memberTrig = `CREATE TABLE login (login_id int PRIMARY KEY, handle text);
CREATE FUNCTION tidy_handle() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.handle := trim(lower(NEW.handle)) || '@corp.io';
  RETURN NEW;
END;
$$;
CREATE TRIGGER login_tidy BEFORE INSERT ON login
  FOR EACH ROW EXECUTE FUNCTION tidy_handle();
INSERT INTO login VALUES (1, '  Kim_L ');`;
const archiveScript = (a1, a2) => `CREATE TABLE stock (item text PRIMARY KEY, qty int);
CREATE TABLE stock_gone (item text, qty int);
INSERT INTO stock VALUES ('pen', 10), ('ink', 4);
CREATE FUNCTION keep_gone() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO stock_gone VALUES (${a1}.item, ${a2}.qty);
  RETURN NULL;
END;
$$;
CREATE TRIGGER stock_archive AFTER DELETE ON stock
  FOR EACH ROW EXECUTE FUNCTION keep_gone();
DELETE FROM stock WHERE qty < 5;
SELECT item, qty FROM stock_gone;`;
const freeCount = `CREATE TABLE seat (seat_id int PRIMARY KEY, taken boolean);
INSERT INTO seat VALUES (1, true), (2, false), (3, false), (4, true);
CREATE FUNCTION free_count(limit_n int) RETURNS int LANGUAGE plpgsql AS $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM seat WHERE NOT taken;
  IF n > limit_n THEN RETURN limit_n * 4; END IF;
  RETURN n;
END;
$$;
SELECT free_count(1) + free_count(5);`;
const readingScript = (extra) => `CREATE TABLE reading (reading_id int PRIMARY KEY, val int);
CREATE TABLE audit (note text);
INSERT INTO reading VALUES (1, 5), (2, 6), (3, 7);
CREATE FUNCTION note_row() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN INSERT INTO audit VALUES ('row'); RETURN NULL; END;
$$;
CREATE FUNCTION note_stmt() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN INSERT INTO audit VALUES ('stmt'); RETURN NULL; END;
$$;
CREATE TRIGGER reading_row AFTER UPDATE ON reading FOR EACH ROW EXECUTE FUNCTION note_row();
CREATE TRIGGER reading_stmt AFTER UPDATE ON reading FOR EACH STATEMENT EXECUTE FUNCTION note_stmt();
UPDATE reading SET val = val + 1;
UPDATE reading SET val = val + 1 WHERE reading_id > ${extra};
SELECT count(*) FROM audit;`;
const restock = (setLine) => `CREATE TABLE item (id int PRIMARY KEY, qty int);
INSERT INTO item VALUES (1, 5);
CREATE FUNCTION restock(p_id int, p_n int) RETURNS int LANGUAGE plpgsql AS $$
DECLARE new_qty int;
BEGIN
${setLine}
  IF new_qty IS NULL THEN RAISE EXCEPTION 'no item %', p_id; END IF;
  RETURN new_qty;
END;
$$;
SELECT restock(1, 3);`;
const chainScript = (limit) => `CREATE TABLE sale (sale_id int PRIMARY KEY, amount int);
CREATE TABLE sale_log (sale_id int, amount int);
CREATE TABLE big_sale (sale_id int);
CREATE FUNCTION log_sale() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO sale_log VALUES (NEW.sale_id, NEW.amount);
  RETURN NULL;
END;
$$;
CREATE FUNCTION flag_big() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.amount >= ${limit} THEN INSERT INTO big_sale VALUES (NEW.sale_id); END IF;
  RETURN NULL;
END;
$$;
CREATE TRIGGER sale_log_t AFTER INSERT ON sale FOR EACH ROW EXECUTE FUNCTION log_sale();
CREATE TRIGGER big_sale_t AFTER INSERT ON sale_log FOR EACH ROW EXECUTE FUNCTION flag_big();
INSERT INTO sale VALUES (1, 40), (2, 250), (3, 100);
SELECT (SELECT count(*) FROM sale_log) AS logged, (SELECT count(*) FROM big_sale) AS big;`;

const routines = {
  concept: 'sql-routines',
  lesson: {
    mentalModel:
      'A trigger runs a PL/pgSQL trigger function automatically when a row is inserted, updated or deleted. In a BEFORE ... FOR EACH ROW trigger the function may change NEW, and its return value decides the outcome: returning NEW stores the (modified) row, returning NULL silently skips the operation for that row. AFTER triggers see the finished change and their return value is ignored. A FOR EACH ROW trigger runs once for every affected row.',
    snippet: `CREATE TABLE note (note_id int PRIMARY KEY, body text, updated_at timestamptz);
CREATE FUNCTION touch_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := '2024-06-01 12:00+00';
  RETURN NEW;
END;
$$;
CREATE TRIGGER note_touch BEFORE INSERT OR UPDATE ON note
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
INSERT INTO note (note_id, body) VALUES (1, 'draft');
SELECT note_id, updated_at FROM note;
-- → 1|2024-06-01 12:00:00+00`,
    gotcha:
      'A BEFORE row trigger that returns NULL (or forgets RETURN NEW) silently cancels the write for that row, with no error. Row triggers also run once per row, which adds up on bulk writes.',
    verify: { output: '1|2024-06-01 12:00:00+00' },
  },
  questions: [
    {
      key: 'a',
      type: 'short_answer',
      prompt: `How many characters long is the stored handle according to the final query?\n\n${fence(`${memberTrig}\nSELECT length(handle) FROM login WHERE login_id = 1;`)}`,
      answerKey: { accept: ['13'], match: 'number' },
      difficulty: 1,
      hints: [],
      verify: {
        checks: [
          { sql: `${memberTrig}\nSELECT length(handle) FROM login WHERE login_id = 1;`, output: '13' },
          { sql: `${memberTrig}\nSELECT handle FROM login WHERE login_id = 1;`, output: 'kim_l@corp.io' },
        ],
      },
    },
    {
      key: 'b',
      type: 'spot_error',
      prompt: `Closing ticket 1 should leave it with the title 'Login fails [closed]' and status 'closed'. Instead the UPDATE seems to do nothing: the final query still shows the original title and status 'open'. Click the line responsible.\n\n${fence(ticketScript('  RETURN NULL;'))}`,
      answerKey: { lines: [6] },
      difficulty: 2,
      hints: ['Look at what the trigger function hands back to PostgreSQL once it has changed the row, and what that value means for a BEFORE trigger.'],
      verify: {
        fix: { line: 6, text: '  RETURN NEW;' },
        intended: { output: 'Login fails [closed]|closed' },
      },
    },
    {
      key: 'c',
      type: 'fill_blank',
      prompt: `A trigger must copy every deleted stock row into stock_gone. Fill both blanks with the name PostgreSQL gives the row that is being deleted, so the final query prints ink|4.\n\n${fence(archiveScript('___', '___'))}`,
      answerKey: { blanks: [['OLD', 'old'], ['OLD', 'old']] },
      difficulty: 3,
      hints: ['Which of NEW and OLD exists in a DELETE trigger?'],
      verify: { output: 'ink|4' },
    },
    {
      key: 'd',
      type: 'mcq',
      prompt: `How many rows does the final query count?\n\n${fence(itemScript('ROW').replace(
        'FOR EACH ROW EXECUTE',
        'FOR EACH ROW WHEN (OLD.qty IS DISTINCT FROM NEW.qty) EXECUTE',
      ))}`,
      choices: [
        '4: once for every row the UPDATE visited',
        '2: once for each row whose qty actually changed',
        '1: once for the whole statement',
        '0: an AFTER trigger cannot write to another table',
      ],
      answerKey: { correct: 1 },
      difficulty: 4,
      hints: ['Apply least(qty, 10) to each row, then keep only the rows where the new qty differs from the old one.'],
      verify: {
        checks: [
          {
            sql: itemScript('ROW').replace('FOR EACH ROW EXECUTE', 'FOR EACH ROW WHEN (OLD.qty IS DISTINCT FROM NEW.qty) EXECUTE'),
            output: '2',
          },
          { sql: itemScript('ROW'), output: '4' },
          { sql: itemScript('STATEMENT'), output: '1' },
          {
            sql: itemScript('ROW').replace('FOR EACH ROW EXECUTE', 'FOR EACH ROW WHEN (OLD.qty IS DISTINCT FROM NEW.qty) EXECUTE') + '\nSELECT item_id FROM item_log ORDER BY item_id;',
            output: '2\n2\n3',
          },
        ],
      },
    },
    {
      key: 'e',
      type: 'short_answer',
      prompt: `The final query calls the function twice and adds the two results. What number does it return?\n\n${fence(freeCount)}`,
      answerKey: { accept: ['6'], match: 'number' },
      difficulty: 4,
      hints: ['Work out n first: how many seats are not taken? Then follow the IF for each argument.'],
      verify: {
        checks: [
          { sql: freeCount, output: '6' },
          { sql: freeCount.replace('free_count(1) + free_count(5)', 'free_count(1), free_count(5)'), output: '4|2' },
        ],
      },
    },
    {
      key: 'f',
      type: 'short_answer',
      prompt: `How many rows does the audit table hold at the end of the script?\n\n${fence(readingScript('9'))}`,
      answerKey: { accept: ['5'], match: 'number' },
      difficulty: 4,
      hints: ['Count the row-trigger calls and the statement-trigger calls for each UPDATE. Does a statement trigger need a changed row?'],
      verify: {
        checks: [
          { sql: readingScript('9'), output: '5' },
          { sql: readingScript('0'), output: '8' },
          { sql: readingScript('9') + `\nSELECT note, count(*) FROM audit GROUP BY note ORDER BY note;`, output: '5\nrow|3\nstmt|2' },
        ],
      },
    },
    {
      key: 'g',
      type: 'spot_error',
      prompt: `restock(1, 3) must add 3 to item 1 and return the new quantity, 8. Instead the call fails with "no item 1". Click the line responsible.\n\n${fence(restock('  UPDATE item SET qty = qty + p_n WHERE id = p_id;'))}`,
      answerKey: { lines: [6] },
      difficulty: 4,
      hints: ['Which line puts a value into new_qty?'],
      verify: {
        fix: { line: 6, text: '  UPDATE item SET qty = qty + p_n WHERE id = p_id RETURNING qty INTO new_qty;' },
        intended: { output: '8' },
      },
    },
    {
      key: 'h',
      type: 'mcq',
      prompt: `Three tables (sale, sale_log, big_sale), two trigger functions (log_sale, flag_big) and two triggers (sale_log_t on sale, big_sale_t on sale_log) are defined below. What does the final query print (the rows in sale_log, then the rows in big_sale)?\n\n${fence(chainScript('100'))}`,
      choices: ['3|2', '3|3', '3|0', '1|1'],
      answerKey: { correct: 0 },
      difficulty: 4,
      hints: ['The first trigger inserts into sale_log. Does that insert fire the triggers on sale_log?'],
      verify: {
        checks: [
          { sql: chainScript('100'), output: '3|2' },
          { sql: chainScript('1000'), output: '3|0' },
          { sql: chainScript('0'), output: '3|3' },
        ],
      },
    },
  ],
};

// ---------------------------------------------------------------- jsonb
const nickData = `CREATE TABLE member (member_id int PRIMARY KEY, profile jsonb);
INSERT INTO member VALUES (1, '{"phone": "555"}'), (2, '{"phone": null}'), (3, '{"fax": "1"}'), (4, '{"phone": ""}'), (5, '{"phone": null}');`;
const ordersData = `CREATE TABLE orders (order_id int PRIMARY KEY, meta jsonb);
INSERT INTO orders VALUES
  (1, '{"tags": ["gift", "rush"], "ship": {"country": "DE", "express": false}}'),
  (2, '{"tags": ["rush"], "ship": {"country": "FR", "express": true}}'),
  (3, '{"tags": ["gift"], "ship": {"country": "DE", "express": true}}');`;
const ageData = `CREATE TABLE member (member_id int PRIMARY KEY, name text, profile jsonb);
INSERT INTO member VALUES (1, 'Ida', '{"years": 8}'), (2, 'Jo', '{"years": 45}'), (3, 'Kit', '{"years": 150}');`;
const docData = `CREATE TABLE doc (id int PRIMARY KEY, body jsonb);
INSERT INTO doc VALUES
  (1, '{"tags": ["a", "b"], "lang": "en"}'),
  (2, '{"tags": ["a"], "lang": "de"}'),
  (3, '{"lang": null}'),
  (4, '{"tags": ["b"]}');`;
const docWhere = [
  `body -> 'tags' ? 'a'`,
  `body ? 'a'`,
  `body @> '{"tags": "a"}'`,
  `body @> '{"tags": ["a"]}'`,
  `body -> 'tags' ?| array['a', 'z']`,
  `body -> 'tags' = '["a"]'`,
];
const langData = `CREATE TABLE member (member_id int PRIMARY KEY, profile jsonb);
INSERT INTO member VALUES (1, '{"langs": ["fr", "de", "en"]}'), (2, '{"langs": ["es", "it"]}');`;
const typeData = `CREATE TABLE event (event_id int PRIMARY KEY, payload jsonb);
INSERT INTO event VALUES (1, '{"type": "click"}'), (2, '{"type": "view"}');`;
const typeIdx = [
  'CREATE INDEX ev_idx ON event USING gin (payload);',
  "CREATE INDEX ev_idx ON event ((payload ->> 'type'));",
  'CREATE INDEX ev_idx ON event USING gin (payload jsonb_path_ops);',
  'CREATE INDEX ev_idx ON event (payload);',
];
const lenData = `CREATE TABLE ord (id int PRIMARY KEY, meta jsonb);
INSERT INTO ord VALUES
  (1, '{"tags": ["gift", "rush", "fragile"]}'),
  (2, '{"tags": []}'),
  (3, '{"note": "call first"}'),
  (4, '{"tags": ["rush"]}');`;
const eventData = `CREATE TABLE event (event_id int PRIMARY KEY, payload jsonb);
INSERT INTO event VALUES (1, '{"type": "click", "user_id": 4, "qty": 2}'), (2, '{"type": "view", "qty": 9}');
CREATE INDEX event_payload_idx ON event USING gin (payload);`;

const jsonb = {
  concept: 'sql-jsonb',
  lesson: {
    mentalModel:
      'jsonb stores parsed JSON, so operators work on its structure: -> returns jsonb, ->> returns text, and a missing key gives NULL. @> tests whether one jsonb value contains another. A GIN index on the column can speed up containment (@>) and key-existence (?) tests, but not comparisons on text extracted with ->>.',
    snippet: `CREATE TABLE member (member_id int PRIMARY KEY, profile jsonb);
INSERT INTO member VALUES
  (1, '{"tier": "gold", "active": true}'),
  (2, '{"tier": "free", "active": true}'),
  (3, '{"tier": "gold", "active": false}');
SELECT member_id, profile ->> 'tier' AS tier
FROM member
WHERE profile @> '{"active": true}'
ORDER BY member_id;
-- → 1|gold and 2|free`,
    verify: { output: '1|gold\n2|free' },
  },
  questions: [
    {
      key: 'a',
      type: 'short_answer',
      prompt: `How many members does the final query count?\n\n${fence(`${nickData}\nSELECT count(*) FROM member WHERE profile ->> 'phone' IS NULL;`)}`,
      answerKey: { accept: ['3'], match: 'number' },
      difficulty: 1,
      hints: ['How does ->> report a key that is absent, and how does it report a key whose JSON value is null?'],
      verify: {
        checks: [
          { sql: `${nickData}\nSELECT count(*) FROM member WHERE profile ->> 'phone' IS NULL;`, output: '3' },
          { sql: `${nickData}\nSELECT count(*) FROM member WHERE profile -> 'phone' IS NULL;`, output: '1' },
        ],
      },
    },
    {
      key: 'b',
      type: 'mcq',
      prompt: `Which WHERE clause returns exactly the orders that have the 'rush' tag and ship to Germany (only order 1)?\n\n${fence(ordersData)}`,
      choices: [
        `\`WHERE meta -> 'tags' = '["rush"]' AND meta #>> '{ship,country}' = 'DE'\``,
        `\`WHERE meta @> '{"tags": ["rush"]}' OR meta @> '{"ship": {"country": "DE"}}'\``,
        `\`WHERE meta @> '{"tags": "rush", "ship": "DE"}'\``,
        `\`WHERE meta @> '{"tags": ["rush"], "ship": {"country": "DE"}}'\``,
      ],
      answerKey: { correct: 3 },
      difficulty: 2,
      hints: [],
      verify: {
        setup: ordersData,
        checks: [
          { sql: `SELECT order_id FROM orders WHERE meta -> 'tags' = '["rush"]' AND meta #>> '{ship,country}' = 'DE' ORDER BY order_id;`, output: '' },
          { sql: `SELECT order_id FROM orders WHERE meta @> '{"tags": ["rush"]}' OR meta @> '{"ship": {"country": "DE"}}' ORDER BY order_id;`, output: '1\n2\n3' },
          { sql: `SELECT order_id FROM orders WHERE meta @> '{"tags": "rush", "ship": "DE"}' ORDER BY order_id;`, output: '' },
          { sql: `SELECT order_id FROM orders WHERE meta @> '{"tags": ["rush"], "ship": {"country": "DE"}}' ORDER BY order_id;`, output: '1' },
        ],
      },
    },
    {
      key: 'c',
      type: 'spot_error',
      prompt: `The query should list the members with 21 or more years (Jo and Kit), but it returns Ida and Jo. Click the line whose definition has to change.\n\n${fence(`${ageData}
SELECT name
FROM member
WHERE profile ->> 'years' >= '21'
ORDER BY member_id;`)}`,
      answerKey: { lines: [5] },
      difficulty: 3,
      hints: ["Compare the strings '150' and '21' one character at a time, from the left."],
      verify: {
        fix: { line: 5, text: "WHERE (profile ->> 'years')::int >= 21" },
        intended: { output: 'Jo\nKit' },
      },
    },
    {
      key: 'd',
      type: 'multi_select',
      prompt: `The table below has a default GIN index on \`payload\`. Which filters can PostgreSQL answer by searching that index?\n\n${fence(eventData)}`,
      choices: [
        `\`WHERE payload @> '{"type": "click"}'\``,
        `\`WHERE payload ->> 'type' = 'click'\``,
        `\`WHERE payload ? 'user_id'\``,
        `\`WHERE payload -> 'type' = '"click"'\``,
        `\`WHERE (payload ->> 'qty')::int > 5\``,
      ],
      answerKey: { correct: [0, 2] },
      difficulty: 4,
      hints: [],
      verify: {
        setup: `${eventData}\n${planFn}`,
        checks: [
          ["payload @> '{\"type\": \"click\"}'", 't'],
          ["payload ->> 'type' = 'click'", 'f'],
          ["payload ? 'user_id'", 't'],
          ["payload -> 'type' = '\"click\"'", 'f'],
          ["(payload ->> 'qty')::int > 5", 'f'],
        ].map(([w, o]) => ({
          sql: `SELECT plan_of('SELECT event_id FROM event WHERE ${q2(w)}') LIKE '%event_payload_idx%';`,
          output: o,
        })),
        reasoning:
          'Checks run with enable_seqscan = off and print whether the plan mentions event_payload_idx: the default jsonb_ops GIN index supports @> and ? but not = or > on extracted values, so those fall back to scanning the table.',
      },
    },
    {
      key: 'e',
      type: 'multi_select',
      prompt: `Which WHERE clauses return exactly the documents tagged 'a' (documents 1 and 2)?\n\n${fence(docData)}`,
      choices: docWhere.map((w) => `\`WHERE ${w}\``),
      answerKey: { correct: [0, 3, 4] },
      difficulty: 4,
      hints: [],
      verify: {
        setup: docData,
        checks: [
          ...docWhere.map((w, i) => ({ sql: `SELECT id FROM doc WHERE ${w} ORDER BY id;`, output: ['1\n2', '', '', '1\n2', '1\n2', '2'][i] })),
        ],
      },
    },
    {
      key: 'f',
      type: 'fill_blank',
      prompt: `Fill the blank so the query prints each member's second language: 1|de and 2|it.\n\n${fence(`${langData}
SELECT member_id, profile -> 'langs' ->> ___ AS second
FROM member
ORDER BY member_id;`)}`,
      answerKey: { blanks: [['1']] },
      difficulty: 4,
      hints: ['Array positions count from 0.'],
      verify: { output: '1|de\n2|it' },
    },
    {
      key: 'g',
      type: 'mcq',
      prompt: `The table below is large. Which single index can PostgreSQL use to answer \`WHERE payload ->> 'type' = 'click'\` without reading every row?\n\n${fence(typeData)}`,
      choices: typeIdx.map((i) => `\`${i.replace('ev_idx ', '')}\``),
      answerKey: { correct: 1 },
      difficulty: 4,
      hints: [],
      verify: {
        setup: `${typeData}\n${planFn}`,
        checks: typeIdx.map((idx, i) => ({
          sql: `${idx}\nSELECT plan_of('SELECT event_id FROM event WHERE payload ->> ''type'' = ''click''') LIKE '%ev_idx%';`,
          output: i === 1 ? 't' : 'f',
        })),
        reasoning:
          'Each check creates one index, then prints whether the EXPLAIN text (enable_seqscan = off) mentions it: only the B-tree index on the expression (payload ->> \'type\') matches the filter; GIN (either class) and a B-tree on the whole jsonb column do not support ->> equality.',
      },
    },
    {
      key: 'h',
      type: 'short_answer',
      prompt: `Each order stores its tags as a JSON array, and one order has no tags key at all. What number does the final query return?\n\n${fence(`${lenData}\nSELECT sum(jsonb_array_length(meta -> 'tags')) FROM ord;`)}`,
      answerKey: { accept: ['4'], match: 'number' },
      difficulty: 4,
      hints: ['What does `meta -> \'tags\'` return for an order with no tags key, and what does sum do with NULL?'],
      verify: {
        checks: [
          { sql: `${lenData}\nSELECT sum(jsonb_array_length(meta -> 'tags')) FROM ord;`, output: '4' },
          { sql: `${lenData}\nSELECT id, jsonb_array_length(meta -> 'tags') FROM ord ORDER BY id;`, output: '1|3\n2|0\n3|∅\n4|1' },
        ],
      },
    },
  ],
};

// ---------------------------------------------------------------- migrations
const planScript = (add) => `CREATE TABLE account (account_id int PRIMARY KEY, owner text);
INSERT INTO account VALUES (1, 'Ada'), (2, 'Bo'), (3, 'Cy'), (4, 'Dee');
${add}
INSERT INTO account (account_id, owner) VALUES (5, 'Eli'), (6, 'Fay');
SELECT count(*) FROM account WHERE status = 'active';`;
const oldAppData = `CREATE TABLE member (member_id serial PRIMARY KEY, name text NOT NULL, email text);
INSERT INTO member (name, email) VALUES ('Ada', 'ada@example.com');`;
const oldApp = `INSERT INTO member (name, email) VALUES ('Bo', 'bo@example.com');
SELECT name, email FROM member ORDER BY name;`;
const handleScript = (add) => `CREATE TABLE staff (staff_id int PRIMARY KEY, work_email text NOT NULL);
INSERT INTO staff VALUES (1, 'kai@corp.io'), (2, 'lu@corp.io');
${add}
UPDATE staff SET login = split_part(work_email, '@', 1);
SELECT staff_id, login FROM staff ORDER BY staff_id;`;
const priceScript = (using) => `CREATE TABLE gauge (site text PRIMARY KEY, mm text);
INSERT INTO gauge VALUES ('north', '150'), ('delta', '1250');
ALTER TABLE gauge ALTER COLUMN mm TYPE int USING ${using};
SELECT site, mm + 1 AS next FROM gauge ORDER BY site;`;
const identityE = `CREATE TABLE room (id int GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, name text UNIQUE);
INSERT INTO room (name) VALUES ('attic');
INSERT INTO room VALUES (5, 'barn');
INSERT INTO room (name) VALUES ('attic') ON CONFLICT DO NOTHING;
INSERT INTO room (name) VALUES ('cellar') RETURNING id;`;
const rewriteSetup = `CREATE TABLE big (id int PRIMARY KEY, n int);
INSERT INTO big SELECT g, g FROM generate_series(1, 100) g;`;
const rewriteQ = [
  'ALTER TABLE big ADD COLUMN flag int NOT NULL DEFAULT 0;',
  'ALTER TABLE big ADD COLUMN stamp float DEFAULT random();',
  'ALTER TABLE big ALTER COLUMN n TYPE bigint;',
  'ALTER TABLE big ALTER COLUMN n SET NOT NULL;',
  'ALTER TABLE big ADD COLUMN note text;',
];
const overrideG = `CREATE TABLE ticket (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, label text);
INSERT INTO ticket ___ VALUES (7, 'migrated');
SELECT id, label FROM ticket;`;

const migrations = {
  concept: 'sql-migrations',
  lesson: {
    mentalModel:
      'A migration moves the schema from one known version to the next, and during a rollout the old and new application versions may both be running. Safe steps are additive: add a nullable column (or one with a DEFAULT), backfill existing rows, then tighten with SET NOT NULL once every row complies. SET DEFAULT only affects rows inserted later; it never rewrites existing ones. PostgreSQL DDL is transactional, so a failed step rolls back with the rest of its transaction.',
    snippet: `CREATE TABLE member (member_id int PRIMARY KEY, email text NOT NULL);
INSERT INTO member VALUES (1, 'ada@example.com'), (2, 'bo@example.com');
ALTER TABLE member ADD COLUMN display_name text;
UPDATE member SET display_name = split_part(email, '@', 1) WHERE display_name IS NULL;
ALTER TABLE member ALTER COLUMN display_name SET NOT NULL;
SELECT member_id, display_name FROM member ORDER BY member_id;
-- → 1|ada and 2|bo`,
    gotcha:
      'ADD COLUMN ... NOT NULL without a DEFAULT fails on a table that already has rows, and SET NOT NULL fails while any row is still NULL: add the column, backfill, then tighten.',
    verify: { output: '1|ada\n2|bo' },
  },
  questions: [
    {
      key: 'a',
      type: 'short_answer',
      prompt: `How many accounts does the final query count with the status active?\n\n${fence(planScript(`ALTER TABLE account ADD COLUMN status text;
ALTER TABLE account ALTER COLUMN status SET DEFAULT 'active';`))}`,
      answerKey: { accept: ['2'], match: 'number' },
      difficulty: 1,
      hints: ['Does SET DEFAULT rewrite the four rows that already exist, or only rows inserted after it?'],
      verify: {
        checks: [
          { sql: planScript(`ALTER TABLE account ADD COLUMN status text;\nALTER TABLE account ALTER COLUMN status SET DEFAULT 'active';`), output: '2' },
          { sql: planScript(`ALTER TABLE account ADD COLUMN status text DEFAULT 'active';`), output: '6' },
        ],
      },
    },
    {
      key: 'b',
      type: 'fill_blank',
      prompt: `The column \`mm\` holds numbers stored as text, and the migration converts it to int keeping the values. Fill the blank so the final query prints delta|1251 and north|151.\n\n${fence(priceScript('___'))}`,
      answerKey: {
        blanks: [
          ['mm::int', 'mm::integer', 'mm::int4', 'mm :: int', 'mm::INT', 'mm::INTEGER', '(mm)::int', 'CAST(mm AS int)', 'CAST(mm AS integer)', 'cast(mm as int)', 'cast(mm as integer)', 'CAST(mm AS INT)'],
        ],
      },
      difficulty: 2,
      hints: [],
      verify: { output: 'delta|1251\nnorth|151' },
    },
    {
      key: 'c',
      type: 'spot_error',
      prompt: `The migration should give every existing staff member a login taken from the work email, and then print them. Instead it aborts with a not-null error before the backfill UPDATE runs. Click the line whose definition has to change.\n\n${fence(handleScript('ALTER TABLE staff ADD COLUMN login text NOT NULL;'))}`,
      answerKey: { lines: [3] },
      difficulty: 3,
      hints: ['At the moment this ALTER runs, what value would the existing rows get for the new column?'],
      verify: {
        fix: { line: 3, text: 'ALTER TABLE staff ADD COLUMN login text;' },
        intended: { output: '1|kai\n2|lu' },
      },
    },
    {
      key: 'd',
      type: 'multi_select',
      prompt: `The running version of the app only ever executes the two statements at the end of the script below. A migration is applied to the populated table while that version is still serving traffic. Which single migration statements can be applied and leave both app statements working?\n\n${fence(`${oldAppData}
-- old app:
INSERT INTO member (name, email) VALUES ('Bo', 'bo@example.com');
SELECT name, email FROM member ORDER BY name;`)}`,
      choices: [
        '`ALTER TABLE member ADD COLUMN phone text;`',
        '`ALTER TABLE member RENAME COLUMN email TO contact_email;`',
        "`ALTER TABLE member ADD COLUMN tier text NOT NULL DEFAULT 'free';`",
        '`ALTER TABLE member ADD COLUMN tier text NOT NULL;`',
        '`ALTER TABLE member DROP COLUMN email;`',
      ],
      answerKey: { correct: [0, 2] },
      difficulty: 4,
      hints: [],
      verify: {
        setup: oldAppData,
        checks: [
          { sql: `ALTER TABLE member ADD COLUMN phone text;\n${oldApp}`, output: 'Ada|ada@example.com\nBo|bo@example.com' },
          { sql: `ALTER TABLE member RENAME COLUMN email TO contact_email;\n${oldApp}`, error: 'column "email" of relation "member" does not exist' },
          { sql: `ALTER TABLE member ADD COLUMN tier text NOT NULL DEFAULT 'free';\n${oldApp}`, output: 'Ada|ada@example.com\nBo|bo@example.com' },
          { sql: `ALTER TABLE member ADD COLUMN tier text NOT NULL;\n${oldApp}`, error: 'contains null values' },
          { sql: `ALTER TABLE member DROP COLUMN email;\n${oldApp}`, error: 'column "email" of relation "member" does not exist' },
        ],
      },
    },
    {
      key: 'e',
      type: 'short_answer',
      prompt: `What id does the final INSERT return?\n\n${fence(identityE)}`,
      answerKey: { accept: ['3'], match: 'number' },
      difficulty: 4,
      hints: ['The counter moves only when an insert takes a number from it. Which of these inserts do?'],
      verify: {
        checks: [
          { sql: identityE, output: '3' },
          // the explicit id 5 did not move the counter; without the skipped insert cellar would be 2
          { sql: identityE.replace("INSERT INTO room (name) VALUES ('attic') ON CONFLICT DO NOTHING;\n", ''), output: '2' },
        ],
      },
    },
    {
      key: 'f',
      type: 'multi_select',
      prompt: `The table \`big\` holds 50 million rows. Which of these statements make PostgreSQL rewrite the whole table (every row is written again)?\n\n${fence(`CREATE TABLE big (id int PRIMARY KEY, n int);`)}`,
      choices: rewriteQ.map((q) => `\`${q}\``),
      answerKey: { correct: [1, 2] },
      difficulty: 4,
      hints: [],
      verify: {
        setup: rewriteSetup,
        // A rewrite gives the table a new file: relfilenode changes.
        checks: rewriteQ.map((q, i) => ({
          sql: `CREATE TABLE before AS SELECT relfilenode AS f FROM pg_class WHERE oid = 'big'::regclass;\n${q}\nSELECT (SELECT relfilenode FROM pg_class WHERE oid = 'big'::regclass) <> f FROM before;`,
          output: [1, 2].includes(i) ? 't' : 'f',
        })),
        reasoning:
          'Each check prints whether the ALTER gave the table a new relfilenode (a rewrite): a volatile DEFAULT (random()) and a type change to bigint rewrite it; a constant DEFAULT, SET NOT NULL (which only scans) and a nullable column do not.',
      },
    },
    {
      key: 'g',
      type: 'fill_blank',
      prompt: `The column \`id\` is GENERATED ALWAYS, which refuses an id you give. Fill the blank so the migration keeps the old id 7 and the final query prints 7|migrated.\n\n${fence(overrideG)}`,
      answerKey: { blanks: [['OVERRIDING SYSTEM VALUE', 'overriding system value']] },
      difficulty: 4,
      hints: [],
      verify: { output: '7|migrated' },
    },
  ],
};

// ---------------------------------------------------------------- rls
const docPrelude = `-- role report_app already exists
CREATE TABLE document (doc_id int PRIMARY KEY, tenant_id int, title text);
INSERT INTO document VALUES (1, 10, 'Q1 plan'), (2, 20, 'Q1 budget'), (3, 20, 'Hiring'), (4, 20, 'Q2 plan');
ALTER TABLE document ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON document USING (tenant_id = current_setting('app.tenant')::int);
GRANT SELECT ON document TO report_app;
SET ROLE report_app;
SET app.tenant = '20';`;
const entryPrelude = `-- role ledger_app already exists
CREATE TABLE entry (entry_id int PRIMARY KEY, owner_id int, memo text);
INSERT INTO entry VALUES (1, 5, 'rent'), (2, 5, 'power');
ALTER TABLE entry ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_insert ON entry FOR INSERT WITH CHECK (owner_id = 5);
GRANT SELECT, INSERT ON entry TO ledger_app;
SET ROLE ledger_app;
INSERT INTO entry VALUES (3, 5, 'water');`;
const invoiceScript = (rls) => `-- role tenant_owner already exists
CREATE TABLE invoice (invoice_id int PRIMARY KEY, tenant_id int, total int);
INSERT INTO invoice VALUES (1, 10, 90), (2, 20, 40), (3, 20, 15);
ALTER TABLE invoice OWNER TO tenant_owner;
${rls}
CREATE POLICY tenant_only ON invoice USING (tenant_id = current_setting('app.tenant')::int);
SET ROLE tenant_owner;
SET app.tenant = '20';
SELECT invoice_id FROM invoice ORDER BY invoice_id;`;
const journalPrelude = `-- role journal_app already exists
CREATE TABLE journal (entry_id int PRIMARY KEY, owner_id int, body text);
INSERT INTO journal VALUES (1, 1, 'groceries'), (2, 2, 'taxes');
ALTER TABLE journal ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_read ON journal FOR SELECT USING (owner_id = current_setting('app.user_id')::int);
CREATE POLICY own_insert ON journal FOR INSERT WITH CHECK (owner_id = current_setting('app.user_id')::int);
GRANT SELECT, INSERT, UPDATE ON journal TO journal_app;
SET ROLE journal_app;
SET app.user_id = '2';`;
const receiptPrelude = `-- role till_app already exists
CREATE TABLE receipt (receipt_id int PRIMARY KEY, till_id int, total int);
ALTER TABLE receipt ENABLE ROW LEVEL SECURITY;
CREATE POLICY till_insert ON receipt FOR INSERT WITH CHECK (till_id = 5);
GRANT SELECT, INSERT ON receipt TO till_app;
SET ROLE till_app;`;
const diaryPrelude = `-- role diary_app already exists
CREATE TABLE diary (entry_id int PRIMARY KEY, owner_id int, body text);
INSERT INTO diary VALUES (1, 1, 'groceries'), (2, 2, 'taxes');
ALTER TABLE diary ENABLE ROW LEVEL SECURITY;
CREATE POLICY mine ON diary USING (owner_id = current_setting('app.user_id')::int);
GRANT SELECT, INSERT, UPDATE, DELETE ON diary TO diary_app;
SET ROLE diary_app;
SET app.user_id = '2';`;
const memoPrelude = (force) => `-- role viewer_app already exists
CREATE TABLE memo (memo_id int PRIMARY KEY, tenant_id int, body text);
INSERT INTO memo VALUES (1, 10, 'plan'), (2, 20, 'budget'), (3, 20, 'hiring');
ALTER TABLE memo ENABLE ROW LEVEL SECURITY;
CREATE POLICY by_tenant ON memo USING (tenant_id = current_setting('app.tenant')::int);
CREATE VIEW memo_all AS SELECT memo_id, body FROM memo;
CREATE VIEW memo_inv WITH (security_invoker = true) AS SELECT memo_id, body FROM memo;
${force}GRANT SELECT ON memo, memo_all, memo_inv TO viewer_app;
SET ROLE viewer_app;
SET app.tenant = '20';`;
const drop = (r) => `DROP ROLE IF EXISTS ${r};\nCREATE ROLE ${r};\nDO $$ BEGIN EXECUTE format('GRANT USAGE ON SCHEMA %I TO ${r}', current_schema()); END $$;`;

const rls = {
  concept: 'sql-rls',
  lesson: {
    mentalModel:
      'Table privileges (GRANT) decide whether a role may touch a table at all; row-level security then filters which rows it sees and may write. Once RLS is enabled, a role that is subject to it sees no rows unless a policy allows them: USING filters existing rows, WITH CHECK validates rows being written. Superusers and, by default, the table owner bypass RLS.',
    snippet: `CREATE ROLE note_reader;
CREATE TABLE note (note_id int PRIMARY KEY, owner_id int, body text);
INSERT INTO note VALUES (1, 1, 'groceries'), (2, 2, 'taxes'), (3, 2, 'trip');
ALTER TABLE note ENABLE ROW LEVEL SECURITY;
CREATE POLICY owner_reads ON note USING (owner_id = current_setting('app.user_id')::int);
GRANT SELECT ON note TO note_reader;
SET ROLE note_reader;
SET app.user_id = '2';
SELECT note_id, body FROM note ORDER BY note_id;
-- → 2|taxes and 3|trip (note 1 belongs to user 1)`,
    // The snippet creates the role itself (it runs as written in the app's console); the shared PG16 cluster only needs
    // it gone first and the run's schema usable by any role.
    verify: { setup: `DROP ROLE IF EXISTS note_reader;\nDO $$ BEGIN EXECUTE format('GRANT USAGE ON SCHEMA %I TO PUBLIC', current_schema()); END $$;`, output: '2|taxes\n3|trip' },
  },
  questions: [
    {
      key: 'a',
      type: 'short_answer',
      prompt: `As report_app, how many documents with a title starting with Q does the final query count?\n\n${fence(`${docPrelude}\nSELECT count(*) FROM document WHERE title LIKE 'Q%';`)}`,
      answerKey: { accept: ['2'], match: 'number' },
      difficulty: 1,
      hints: ['Decide which documents the role can see at all before applying the title filter.'],
      verify: {
        setup: drop('report_app'),
        checks: [
          { sql: `${docPrelude}\nSELECT count(*) FROM document WHERE title LIKE 'Q%';`, output: '2' },
          { sql: `${docPrelude}\nSELECT doc_id FROM document ORDER BY doc_id;`, output: '2\n3\n4' },
        ],
      },
    },
    {
      key: 'b',
      type: 'mcq',
      prompt: `What does the final query print?\n\n${fence(`${entryPrelude}\nSELECT count(*) FROM entry;`)}`,
      choices: [
        '3: all rows, because the role was granted SELECT',
        '1: only the row that passed the policy',
        '0: the INSERT succeeded but no row is visible to the role',
        'an error: permission denied for table entry',
      ],
      answerKey: { correct: 2 },
      difficulty: 2,
      hints: ['Which commands does the only policy apply to, and what can the role see for a command with no policy?'],
      verify: {
        setup: drop('ledger_app'),
        checks: [
          { sql: `${entryPrelude}\nSELECT count(*) FROM entry;`, output: '0' },
          { sql: `${entryPrelude.replace('SET ROLE ledger_app;', 'RESET ROLE;')}\nSELECT count(*) FROM entry;`, output: '3' },
        ],
      },
    },
    {
      key: 'c',
      type: 'spot_error',
      prompt: `Tenant 20 must see only its own invoices (2 and 3). The role tenant_owner owns the table (it runs the migrations) and is also the role the application connects as, and the application sees invoice 1 as well. Without changing who owns the table, click the line that must be extended.\n\n${fence(invoiceScript('ALTER TABLE invoice ENABLE ROW LEVEL SECURITY;'))}`,
      answerKey: { lines: [5] },
      difficulty: 3,
      hints: ['ENABLE alone does not bind the table owner. Which ALTER TABLE option does?'],
      verify: {
        setup: drop('tenant_owner'),
        fix: { line: 5, text: 'ALTER TABLE invoice ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;' },
        intended: { output: '2\n3' },
      },
    },
    {
      key: 'd',
      type: 'multi_select',
      prompt: `Which of these statements raise an error when run as journal_app (each one on its own, right after the setup)?\n\n${fence(journalPrelude)}`,
      choices: [
        "`INSERT INTO journal VALUES (3, 1, 'draft');`",
        "`INSERT INTO journal VALUES (3, 2, 'draft');`",
        "`UPDATE journal SET body = 'x' WHERE entry_id = 2;`",
        '`DELETE FROM journal WHERE entry_id = 2;`',
        '`SELECT body FROM journal;`',
      ],
      answerKey: { correct: [0, 3] },
      difficulty: 4,
      hints: [],
      verify: {
        setup: `${drop('journal_app')}\n${journalPrelude}`,
        checks: [
          { sql: `INSERT INTO journal VALUES (3, 1, 'draft');`, error: 'row-level security policy' },
          { sql: `INSERT INTO journal VALUES (3, 2, 'draft');\nSELECT body FROM journal ORDER BY entry_id;`, output: 'taxes\ndraft' },
          { sql: `UPDATE journal SET body = 'x' WHERE entry_id = 2;\nRESET ROLE;\nSELECT body FROM journal WHERE entry_id = 2;`, output: 'taxes' },
          { sql: `DELETE FROM journal WHERE entry_id = 2;`, error: 'permission denied for table journal' },
          { sql: `SELECT body FROM journal;`, output: 'taxes' },
        ],
      },
    },
    {
      key: 'e',
      type: 'mcq',
      prompt: `What does the final statement do?\n\n${fence(`${receiptPrelude}\nINSERT INTO receipt VALUES (3, 5, 40) RETURNING receipt_id;`)}`,
      choices: [
        'It inserts the row and returns 3',
        'It fails: new row violates row-level security policy',
        'It inserts the row and returns nothing',
        'It fails: permission denied for table receipt',
      ],
      answerKey: { correct: 1 },
      difficulty: 4,
      hints: ['RETURNING reads the new row back. Which policy decides what the role may read?'],
      verify: {
        setup: drop('till_app'),
        checks: [
          { sql: `${receiptPrelude}\nINSERT INTO receipt VALUES (3, 5, 40) RETURNING receipt_id;`, error: 'new row violates row-level security policy' },
          // the same INSERT without RETURNING is allowed by the INSERT policy; the role just cannot read the row back
          { sql: `${receiptPrelude}\nINSERT INTO receipt VALUES (3, 5, 40);\nRESET ROLE;\nSELECT count(*) FROM receipt;`, output: '1' },
        ],
      },
    },
    {
      key: 'f',
      type: 'multi_select',
      prompt: `The policy has no FOR and no WITH CHECK clause. Which of these statements raise an error when run as diary_app (each one on its own, right after the setup)?\n\n${fence(diaryPrelude)}`,
      choices: [
        "`INSERT INTO diary VALUES (3, 2, 'trip');`",
        "`INSERT INTO diary VALUES (3, 1, 'draft');`",
        '`UPDATE diary SET owner_id = 1 WHERE entry_id = 2;`',
        '`DELETE FROM diary WHERE entry_id = 1;`',
        "`UPDATE diary SET body = 'x' WHERE entry_id = 1;`",
      ],
      answerKey: { correct: [1, 2] },
      difficulty: 4,
      hints: ['With no WITH CHECK, the USING condition also tests the new version of a row being written.'],
      verify: {
        setup: `${drop('diary_app')}\n${diaryPrelude}`,
        checks: [
          { sql: `INSERT INTO diary VALUES (3, 2, 'trip');\nSELECT count(*) FROM diary;`, output: '2' },
          { sql: `INSERT INTO diary VALUES (3, 1, 'draft');`, error: 'new row violates row-level security policy' },
          { sql: `UPDATE diary SET owner_id = 1 WHERE entry_id = 2;`, error: 'new row violates row-level security policy' },
          { sql: `DELETE FROM diary WHERE entry_id = 1;\nRESET ROLE;\nSELECT count(*) FROM diary;`, output: '2' },
          { sql: `UPDATE diary SET body = 'x' WHERE entry_id = 1;\nRESET ROLE;\nSELECT body FROM diary WHERE entry_id = 1;`, output: 'groceries' },
        ],
      },
    },
    {
      key: 'g',
      type: 'mcq',
      prompt: `A pooled connection serves a request that sets the tenant for its transaction only. After the request has committed, another request on the same connection reads the setting. What does the last query print?\n\n${fence(`BEGIN;
SET LOCAL app.tenant = '20';
COMMIT;
SELECT current_setting('app.tenant', true) IS NULL;`)}`,
      choices: [
        'true (the setting is NULL again)',
        'false (the setting is still 20)',
        'false (the setting is an empty text, not NULL)',
        'An error: unrecognized configuration parameter',
      ],
      answerKey: { correct: 2 },
      difficulty: 4,
      hints: ['The name app.tenant has been used in this session. What value does it fall back to when the transaction that set it locally ends?'],
      verify: {
        checks: [
          { sql: `BEGIN;\nSET LOCAL app.tenant = '20';\nCOMMIT;\nSELECT current_setting('app.tenant', true) IS NULL;`, output: 'f' },
          { sql: `BEGIN;\nSET LOCAL app.tenant = '20';\nCOMMIT;\nSELECT current_setting('app.tenant', true) = '';`, output: 't' },
          { sql: `SELECT current_setting('app.tenant', true) IS NULL;`, output: 't' },
        ],
      },
    },
    {
      key: 'h',
      type: 'multi_select',
      prompt: `viewer_app runs each query below with app.tenant set to 20. Which queries return only tenant 20's two memos? (Every setup line before SET ROLE runs as the owner, a superuser.)\n\n${fence(memoPrelude(''))}`,
      choices: [
        '`SELECT body FROM memo;`',
        '`SELECT body FROM memo_all;`',
        '`SELECT body FROM memo_inv;`',
        '`SELECT body FROM memo_all;` after the owner has also run `ALTER TABLE memo FORCE ROW LEVEL SECURITY;`',
      ],
      answerKey: { correct: [0, 2] },
      difficulty: 4,
      hints: ['Whose rights does a view use when it reads the table, and does that role obey the policy?'],
      verify: {
        setup: drop('viewer_app'),
        checks: [
          { sql: `${memoPrelude('')}\nSELECT body FROM memo ORDER BY memo_id;`, output: 'budget\nhiring' },
          { sql: `${memoPrelude('')}\nSELECT body FROM memo_all ORDER BY memo_id;`, output: 'plan\nbudget\nhiring' },
          { sql: `${memoPrelude('')}\nSELECT body FROM memo_inv ORDER BY memo_id;`, output: 'budget\nhiring' },
          { sql: `${memoPrelude('ALTER TABLE memo FORCE ROW LEVEL SECURITY;\n')}\nSELECT body FROM memo_all ORDER BY memo_id;`, output: 'plan\nbudget\nhiring' },
        ],
      },
    },
  ],
};

// ---------------------------------------------------------------- app
const memberApp = `CREATE TABLE member (member_id int PRIMARY KEY, name text, tier text);
INSERT INTO member VALUES (1, 'Ada', 'gold'), (2, 'Bo', 'free'), (3, 'Cy', 'free');`;
const orderApp = `CREATE TABLE orders (order_id int PRIMARY KEY, customer_id int, total int);
INSERT INTO orders VALUES (10, 1, 30), (11, 3, 45), (12, 1, 12), (13, 2, 8);`;
const purchaseApp = `CREATE TABLE purchase (purchase_id int PRIMARY KEY, total int);
INSERT INTO purchase VALUES (1, 30), (2, 12), (3, 45);`;
const productApp = `CREATE TABLE product (product_id int PRIMARY KEY, price int);
INSERT INTO product VALUES (1, 30), (2, 12), (3, 45);`;
const listing = (orderBy) => `${productApp}
PREPARE catalog(text) AS
SELECT product_id, price FROM product
${orderBy}
EXECUTE catalog('price');`;
const jsFence = (code) => '```js\n' + code + '\n```';

const app = {
  concept: 'sql-app',
  lesson: {
    mentalModel:
      "A query's SQL text and its values travel separately: placeholders ($1, $2) are filled in by the driver, so a value can never change the structure of the query. Placeholders stand for values only, never for table or column names. Fetching related rows with one query per parent (N+1) costs a round trip each; one query with = ANY($1) or a join fetches them together. Statements that must succeed or fail together belong in one transaction.",
    snippet: `CREATE TABLE purchase (purchase_id int PRIMARY KEY, member_id int, total int);
INSERT INTO purchase VALUES (1, 7, 30), (2, 9, 45), (3, 7, 12);
PREPARE member_purchases(int) AS
  SELECT purchase_id, total FROM purchase WHERE member_id = $1 ORDER BY purchase_id;
EXECUTE member_purchases(7);  -- → 1|30 and 3|12
PREPARE purchases_of(int[]) AS
  SELECT member_id, purchase_id FROM purchase WHERE member_id = ANY($1) ORDER BY member_id, purchase_id;
EXECUTE purchases_of(ARRAY[7, 9]);  -- one query for both members: 7|1, 7|3, 9|2`,
    verify: { output: '1|30\n3|12\n7|1\n7|3\n9|2' },
  },
  questions: [
    {
      key: 'a',
      type: 'short_answer',
      prompt: `A driver sends the query below with the text typed into a search box as the value of $1, apart from the SQL text. A visitor types  x' OR '1'='1  into the box (the EXECUTE line writes that value as an SQL literal, with its quotes doubled). What number does the final statement return?\n\n${fence(`${memberApp}
PREPARE find_member(text) AS SELECT count(*) FROM member WHERE name = $1;
EXECUTE find_member('x'' OR ''1''=''1');`)}`,
      answerKey: { accept: ['0'], match: 'number' },
      difficulty: 1,
      hints: ['A bound value is compared as one complete string. Does any member have exactly that name?'],
      verify: {
        checks: [
          {
            sql: `${memberApp}
PREPARE find_member(text) AS SELECT count(*) FROM member WHERE name = $1;
EXECUTE find_member('x'' OR ''1''=''1');`,
            output: '0',
          },
          // the same text pasted into the query string would have changed the query itself
          { sql: `${memberApp}\nSELECT count(*) FROM member WHERE name = 'x' OR '1'='1';`, output: '3' },
        ],
      },
    },
    {
      key: 'b',
      type: 'mcq',
      prompt: `A page lists customers 1 and 3. Today the app runs \`SELECT order_id, total FROM orders WHERE customer_id = $1\` once per customer, two round trips. Which single prepared statement returns the same rows for the id array {1, 3} in one round trip?\n\n${fence(orderApp)}`,
      choices: [
        '`PREPARE q(int[]) AS SELECT order_id, total FROM orders WHERE customer_id = ANY($1) ORDER BY order_id;`',
        '`PREPARE q(int[]) AS SELECT order_id, total FROM orders WHERE customer_id = $1 ORDER BY order_id;`',
        '`PREPARE q(int[]) AS SELECT order_id, total FROM orders WHERE customer_id = ALL($1) ORDER BY order_id;`',
        '`PREPARE q(int[]) AS SELECT order_id, total FROM orders WHERE customer_id BETWEEN ($1)[1] AND ($1)[2] ORDER BY order_id;`',
      ],
      answerKey: { correct: 0 },
      difficulty: 2,
      hints: [],
      verify: {
        setup: orderApp,
        checks: [
          { sql: `PREPARE q(int[]) AS SELECT order_id, total FROM orders WHERE customer_id = ANY($1) ORDER BY order_id;\nEXECUTE q(ARRAY[1, 3]);`, output: '10|30\n11|45\n12|12' },
          { sql: `PREPARE q(int[]) AS SELECT order_id, total FROM orders WHERE customer_id = $1 ORDER BY order_id;`, error: 'operator does not exist' },
          { sql: `PREPARE q(int[]) AS SELECT order_id, total FROM orders WHERE customer_id = ALL($1) ORDER BY order_id;\nEXECUTE q(ARRAY[1, 3]);`, output: '' },
          { sql: `PREPARE q(int[]) AS SELECT order_id, total FROM orders WHERE customer_id BETWEEN ($1)[1] AND ($1)[2] ORDER BY order_id;\nEXECUTE q(ARRAY[1, 3]);`, output: '10|30\n11|45\n12|12\n13|8' },
        ],
      },
    },
    {
      key: 'c',
      type: 'spot_error',
      prompt: `The listing is supposed to come back sorted by the column named in the argument (here price, so rows 2, 1, 3). Instead the rows always come back in insertion order, whatever the argument is. Click the line responsible.\n\n${fence(listing('ORDER BY $1;'))}`,
      answerKey: { lines: [5] },
      difficulty: 3,
      hints: ['What does ORDER BY do with a value that is the same for every row?'],
      verify: {
        fix: { line: 5, text: "ORDER BY CASE $1 WHEN 'price' THEN price END, product_id;" },
        intended: { output: '2|12\n1|30\n3|45' },
      },
    },
    {
      key: 'd',
      type: 'multi_select',
      prompt: `A developer tries to turn each of these statements into a prepared statement with a bound parameter. Which ones does PostgreSQL reject with an error?\n\n${fence(purchaseApp)}`,
      choices: [
        '`PREPARE q(int) AS SELECT purchase_id FROM purchase LIMIT $1;`',
        '`PREPARE q(text) AS SELECT purchase_id FROM $1;`',
        '`PREPARE q(numeric) AS SELECT purchase_id FROM purchase WHERE total > $1;`',
        '`PREPARE q(text) AS ALTER TABLE purchase RENAME COLUMN total TO $1;`',
        '`PREPARE q(int, int) AS INSERT INTO purchase (purchase_id, total) VALUES ($1, $2);`',
      ],
      answerKey: { correct: [1, 3] },
      difficulty: 4,
      hints: [],
      verify: {
        setup: purchaseApp,
        checks: [
          { sql: 'PREPARE q(int) AS SELECT purchase_id FROM purchase LIMIT $1;\nEXECUTE q(2);', output: '1\n2' },
          { sql: 'PREPARE q(text) AS SELECT purchase_id FROM $1;', error: true },
          { sql: 'PREPARE q(numeric) AS SELECT purchase_id FROM purchase WHERE total > $1;\nEXECUTE q(20);', output: '1\n3' },
          { sql: 'PREPARE q(text) AS ALTER TABLE purchase RENAME COLUMN total TO $1;', error: true },
          { sql: 'PREPARE q(int, int) AS INSERT INTO purchase (purchase_id, total) VALUES ($1, $2);\nEXECUTE q(4, 9);\nSELECT count(*) FROM purchase;', output: '4' },
        ],
      },
    },
    {
      key: 'e',
      type: 'fill_blank',
      prompt: `A ticket id is a bigint, and the app passes the ids it wants as an array. Fill the blank with the element type so the last statement returns ticket b instead of failing.\n\n${fence(`CREATE TABLE ticket (ticket_id bigint PRIMARY KEY, title text);
INSERT INTO ticket VALUES (1, 'a'), (4294967296, 'b');
PREPARE by_ids(___[]) AS
  SELECT title FROM ticket WHERE ticket_id = ANY($1) ORDER BY title;
EXECUTE by_ids(ARRAY[4294967296]);`)}`,
      answerKey: { blanks: [['bigint', 'int8']] },
      difficulty: 4,
      hints: ['The largest value an int can hold is 2147483647.'],
      verify: { output: 'b' },
    },
    {
      key: 'f',
      type: 'short_answer',
      prompt: `The app builds its query as a JavaScript template literal. Table task holds (id, owner, status): (1, 'ana', 'open'), (2, 'ana', 'done'), (3, 'bo', 'open'), (4, 'ana', 'open'). With open = true and first = false, the app runs the code below, and the driver binds $1 to 'ana'. What is the first id the database returns?\n\n${jsFence(`const sql = \x60SELECT id FROM task WHERE owner = $1
  \${open ? "AND status = 'open'" : ''}
  \${first ? 'ORDER BY id LIMIT 1' : 'ORDER BY id DESC'}\x60;
await db.query(sql, ['ana']);`)}`,
      answerKey: { accept: ['4'], match: 'number' },
      difficulty: 4,
      hints: ['Write out the final SQL first: which ternary branch is taken in each place?'],
      verify: {
        setup: `CREATE TABLE task (id int PRIMARY KEY, owner text, status text);
INSERT INTO task VALUES (1, 'ana', 'open'), (2, 'ana', 'done'), (3, 'bo', 'open'), (4, 'ana', 'open');`,
        checks: [
          // open = true, first = false: the resolved SQL
          { sql: `PREPARE q(text) AS SELECT id FROM task WHERE owner = $1 AND status = 'open' ORDER BY id DESC;\nEXECUTE q('ana');`, output: '4\n1' },
          // the other branches, for comparison
          { sql: `PREPARE q(text) AS SELECT id FROM task WHERE owner = $1 AND status = 'open' ORDER BY id LIMIT 1;\nEXECUTE q('ana');`, output: '1' },
          { sql: `PREPARE q(text) AS SELECT id FROM task WHERE owner = $1 ORDER BY id DESC;\nEXECUTE q('ana');`, output: '4\n2\n1' },
        ],
      },
    },
    {
      key: 'g',
      type: 'multi_select',
      prompt: `Table task has the columns (id, owner, status). A request for ana's open tasks (open = true) also returns tasks it should not, because the code below joins the two conditions with OR instead of AND. A regression test seeds rows and asserts which ids come back. Which seed rows make the test fail with this code but pass after the OR is changed to AND? (A row that both versions treat the same does not count.)\n\n${jsFence(`const sql = \x60SELECT id FROM task WHERE owner = $1 \${open ? "OR status = 'open'" : ''}\x60;
await db.query(sql, ['ana']);`)}`,
      choices: ["a task of ana's with status 'open'", "a task of bo's with status 'open'", "a task of ana's with status 'done'", "a task of bo's with status 'done'"],
      answerKey: { correct: [1, 2] },
      difficulty: 4,
      hints: ['For each kind of row, would the OR version and the AND version return it? A row that both versions treat the same cannot tell them apart.'],
      verify: {
        setup: `CREATE TABLE task (id int PRIMARY KEY, owner text, status text);\nPREPARE with_or(text) AS SELECT id FROM task WHERE owner = $1 OR status = 'open';\nPREPARE with_and(text) AS SELECT id FROM task WHERE owner = $1 AND status = 'open';`,
        checks: [
          // each check seeds one row and prints what the OR version returns, a marker, then what the AND version returns
          { sql: `INSERT INTO task VALUES (1, 'ana', 'open');\nEXECUTE with_or('ana');\nSELECT '--';\nEXECUTE with_and('ana');`, output: '1\n--\n1' },
          { sql: `INSERT INTO task VALUES (1, 'bo', 'open');\nEXECUTE with_or('ana');\nSELECT '--';\nEXECUTE with_and('ana');`, output: '1\n--' },
          { sql: `INSERT INTO task VALUES (1, 'ana', 'done');\nEXECUTE with_or('ana');\nSELECT '--';\nEXECUTE with_and('ana');`, output: '1\n--' },
          { sql: `INSERT INTO task VALUES (1, 'bo', 'done');\nEXECUTE with_or('ana');\nSELECT '--';\nEXECUTE with_and('ana');`, output: '--' },
        ],
      },
    },
    {
      key: 'h',
      type: 'spot_error',
      prompt: `A worker marks jobs failed by passing their ids as an array literal in text. The call for job 5000000000 fails with an error instead of updating it. Click the line to change.\n\n${fence(`CREATE TABLE job (id bigint PRIMARY KEY, state text);
INSERT INTO job VALUES (1, 'active'), (5000000000, 'active');
PREPARE fail_jobs(text) AS
  UPDATE job SET state = 'failed' WHERE id = ANY($1::int[]) RETURNING id;
EXECUTE fail_jobs('{5000000000}');`)}`,
      answerKey: { lines: [4] },
      difficulty: 4,
      hints: ['What is the largest value an int can hold, and what type is the id column?'],
      verify: {
        fix: { line: 4, text: `  UPDATE job SET state = 'failed' WHERE id = ANY($1::bigint[]) RETURNING id;` },
        intended: { output: '5000000000' },
      },
    },
  ],
};

// ---------------------------------------------------------------- internals (WP-SQL-S, "Under the hood")
// PGlite is a single session with no autovacuum: checks stick to what one session shows (plans, pg_stat counters forced with
// pg_stat_force_next_flush, ctid/xmin, the lock modes of its own transaction in pg_locks). Anything that needs two sessions
// or a crash (lock waits, snapshots of other transactions, synchronous_commit loss, replication) is decided from the
// PostgreSQL documentation and says so in its `reasoning`.
const flush = `DO $$ BEGIN PERFORM pg_stat_force_next_flush(); END $$;`;
const nIdxData = `CREATE TABLE doc (id int PRIMARY KEY, title text, owner int);
CREATE INDEX doc_title_idx ON doc (title);
CREATE INDEX doc_owner_idx ON doc (owner);
INSERT INTO doc SELECT g, 'T' || g, g % 50 FROM generate_series(1, 2000) AS g;
ANALYZE doc;`;
const nIdxScript = (titleQuery) => `${nIdxData}
SELECT count(*) FROM doc WHERE id = 15;
${titleQuery}
SELECT count(*) FROM doc WHERE owner = 7;
${flush}
SELECT indexrelname FROM pg_stat_user_indexes WHERE relname = 'doc' AND idx_scan = 0;`;
const invData = `CREATE TABLE invoice (id int PRIMARY KEY, paid boolean);
INSERT INTO invoice VALUES (1, false);`;
/** Runs one statement in a transaction and lists the table lock modes the transaction holds on invoice. */
const modesOf = (stmt) => `BEGIN;\n${stmt}\nSELECT mode FROM pg_locks WHERE relation = 'invoice'::regclass ORDER BY mode;\nCOMMIT;`;
const shopData = `CREATE TABLE shop (id int PRIMARY KEY, country text, currency text);
INSERT INTO shop SELECT g, 'k' || g % 5, 'cur' || g % 5 FROM generate_series(1, 2000) AS g;
ANALYZE shop;`;
const shopExplain = `EXPLAIN SELECT * FROM shop WHERE country = 'k2' AND currency = 'cur2';`;
const flightData = `CREATE TABLE flight (id int PRIMARY KEY, airport text, city text);
INSERT INTO flight SELECT g, 'A' || g % 4, 'City' || g % 4 FROM generate_series(1, 2400) AS g;
ANALYZE flight;`;
const flightScript = (kind, analyze) => `${flightData}
CREATE STATISTICS flight_ac (${kind}) ON airport, city FROM flight;
${analyze} flight;
EXPLAIN SELECT * FROM flight WHERE airport = 'A1' AND city = 'City1';`;
const flightPlan = (rows) => `Seq Scan on flight  (cost=0.00..49.00 rows=${rows} width=13)\n  Filter: ((airport = 'A1'::text) AND (city = 'City1'::text))`;
const teamData = `CREATE TABLE team (id int PRIMARY KEY, region text);
CREATE TABLE player (id int PRIMARY KEY, team_id int, score int);
INSERT INTO team SELECT g, CASE WHEN g <= 5 THEN 'north' ELSE 'south' END FROM generate_series(1, 200) AS g;
INSERT INTO player SELECT g, g % 200 + 1, g / 200 % 10 FROM generate_series(1, 10000) AS g;
CREATE INDEX player_team_idx ON player (team_id);
ANALYZE team, player;`;
const analyzeOpts = 'ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF, BUFFERS OFF';
const teamQuery = `EXPLAIN (${analyzeOpts})\n  SELECT * FROM team t JOIN player p ON p.team_id = t.id\n  WHERE t.region = 'north' AND p.score >= 8;`;
const teamPlan = `Nested Loop (actual rows=50.00 loops=1)
  ->  Seq Scan on team t (actual rows=5.00 loops=1)
        Filter: (region = 'north'::text)
        Rows Removed by Filter: 195
  ->  Bitmap Heap Scan on player p (actual rows=10.00 loops=5)
        Recheck Cond: (t.id = team_id)
        Filter: (score >= 8)
        Rows Removed by Filter: 40
        Heap Blocks: exact=250
        ->  Bitmap Index Scan on player_team_idx (actual rows=50.00 loops=5)
              Index Cond: (team_id = t.id)
              Index Searches: 5`;
const noteData = `CREATE TABLE note (id int PRIMARY KEY, body text);
INSERT INTO note SELECT g, 'x' FROM generate_series(1, 3000) AS g;
ANALYZE note;`;
const noteScan = `EXPLAIN (${analyzeOpts}) SELECT id FROM note WHERE id < 100;`;
const noteScanPlan = (fetches) => `Index Only Scan using note_pkey on note (actual rows=99.00 loops=1)\n  Index Cond: (id < 100)\n  Heap Fetches: ${fetches}\n  Index Searches: 1`;

const internals = {
  concept: 'sql-internals',
  lesson: {
    mentalModel:
      'The planner chooses join strategies from row estimates that come from ANALYZE statistics (and assumes columns are independent unless CREATE STATISTICS says otherwise). PostgreSQL never overwrites a row: an UPDATE writes a new row version, readers use snapshots and never block writers, and VACUUM later frees the dead versions. A commit flushes only the write-ahead log, which a crash replays; every statement takes a table lock whose mode decides who waits.',
    snippet: `CREATE TABLE cust (id int PRIMARY KEY, name text);
CREATE TABLE ord (id int PRIMARY KEY, cust_id int, total int);
INSERT INTO cust SELECT g, 'n' || g FROM generate_series(1, 1000) AS g;
INSERT INTO ord SELECT g, g % 1000 + 1, g FROM generate_series(1, 20000) AS g;
CREATE INDEX ord_cust_idx ON ord (cust_id);
ANALYZE cust, ord;
EXPLAIN (${analyzeOpts})
  SELECT * FROM cust c JOIN ord o ON o.cust_id = c.id WHERE c.id < 4;
SET work_mem = '64kB';
EXPLAIN (${analyzeOpts})
  SELECT * FROM ord ORDER BY total DESC;`,
    gotcha:
      'A transaction left open (idle in transaction) keeps VACUUM from removing dead rows, keeps its locks, and makes any DDL that waits for ACCESS EXCLUSIVE block every later query on the table; use idle_in_transaction_session_timeout and give migrations a lock_timeout.',
    verify: {
      output:
        'Nested Loop (actual rows=60.00 loops=1)\n  ->  Index Scan using cust_pkey on cust c (actual rows=3.00 loops=1)\n        Index Cond: (id < 4)\n        Index Searches: 1\n  ->  Bitmap Heap Scan on ord o (actual rows=20.00 loops=3)\n        Recheck Cond: (c.id = cust_id)\n        Heap Blocks: exact=60\n        ->  Bitmap Index Scan on ord_cust_idx (actual rows=20.00 loops=3)\n              Index Cond: (cust_id = c.id)\n              Index Searches: 3\nSort (actual rows=20000.00 loops=1)\n  Sort Key: total DESC\n  Sort Method: external merge  Disk: 464kB\n  ->  Seq Scan on ord (actual rows=20000.00 loops=1)',
    },
  },
  questions: [
    {
      key: 'a',
      type: 'short_answer',
      prompt: `The three queries below ran on a table with three indexes. The last query lists the indexes that no query has used. Which index name does it print? (The DO line only makes the session publish its counters at once; normally they arrive about a second later.)\n\n${fence(nIdxScript(`SELECT count(*) FROM doc WHERE lower(title) = 't42';`))}`,
      answerKey: { accept: ['doc_title_idx'], match: 'text' },
      difficulty: 2,
      hints: ['An index is used only when the query compares the indexed column itself. Which of the three queries does that for each index?'],
      verify: {
        checks: [
          { sql: nIdxScript(`SELECT count(*) FROM doc WHERE lower(title) = 't42';`), output: '1\n1\n40\ndoc_title_idx' },
          // with a plain comparison on title the title index is used as well, so nothing is reported
          { sql: nIdxScript(`SELECT count(*) FROM doc WHERE title = 'T42';`), output: '1\n1\n40' },
        ],
      },
    },
    {
      key: 'b',
      type: 'mcq',
      prompt: `A deployment script runs one statement inside a transaction, while the application keeps running plain SELECTs on the table. Which statement makes those SELECTs wait until the transaction ends?\n\n${fence(`CREATE TABLE invoice (id int PRIMARY KEY, paid boolean);`)}`,
      choices: [
        '`UPDATE invoice SET paid = true WHERE id = 1;`',
        '`CREATE INDEX invoice_paid_idx ON invoice (paid);`',
        '`ANALYZE invoice;`',
        '`ALTER TABLE invoice ADD COLUMN note text;`',
      ],
      answerKey: { correct: 3 },
      difficulty: 3,
      hints: ['Each statement locks the table in a mode. Which mode is the only one that conflicts with the ACCESS SHARE lock of a SELECT?'],
      verify: {
        setup: invData,
        checks: [
          { sql: modesOf(`UPDATE invoice SET paid = true WHERE id = 1;`), output: 'RowExclusiveLock' },
          { sql: modesOf(`CREATE INDEX invoice_paid_idx ON invoice (paid);`), output: 'ShareLock' },
          { sql: modesOf(`ANALYZE invoice;`), output: 'ShareUpdateExclusiveLock' },
          { sql: modesOf(`ALTER TABLE invoice ADD COLUMN note text;`), output: 'AccessExclusiveLock' },
        ],
        reasoning:
          'Modes observed in pg_locks above (own session). Only ACCESS EXCLUSIVE conflicts with the ACCESS SHARE lock a plain SELECT takes (PostgreSQL docs, Explicit Locking, table 13.2); ROW EXCLUSIVE, SHARE and SHARE UPDATE EXCLUSIVE all let readers through. Needs two sessions to watch the wait, so the conflict itself is decided from the documented table.',
      },
    },
    {
      key: 'c',
      type: 'short_answer',
      prompt: `ANALYZE has just run. The planner treats the two conditions as independent. What number does it print after rows= on the Seq Scan line of the plan?\n\n${fence(`${shopData}\n${shopExplain}`)}`,
      answerKey: { accept: ['80'], match: 'number' },
      difficulty: 3,
      hints: ['Each country is one fifth of the 2000 rows, and so is each currency. Multiply the two fractions, then the row count.'],
      verify: {
        checks: [
          { sql: `${shopData}\n${shopExplain}`, output: "Seq Scan on shop  (cost=0.00..41.00 rows=80 width=12)\n  Filter: ((country = 'k2'::text) AND (currency = 'cur2'::text))" },
          // the real count is 400: the estimate is only right once the dependency is recorded and analysed
          { sql: `${shopData}\nCREATE STATISTICS shop_cc (dependencies) ON country, currency FROM shop;\nANALYZE shop;\n${shopExplain}`, output: "Seq Scan on shop  (cost=0.00..41.00 rows=400 width=12)\n  Filter: ((country = 'k2'::text) AND (currency = 'cur2'::text))" },
          { sql: `${shopData}\nSELECT count(*) FROM shop WHERE country = 'k2' AND currency = 'cur2';`, output: '400' },
        ],
      },
    },
    {
      key: 'd',
      type: 'fill_blank',
      prompt: `Every airport is in exactly one city, but the planner guesses 150 rows for the query below and 600 come back. Fill the blanks so that the last plan guesses 600.\n\n${fence(flightScript('___', '___'))}`,
      answerKey: { blanks: [['dependencies', 'mcv'], ['ANALYZE', 'analyze']] },
      difficulty: 3,
      hints: ['One statistics kind records that one column determines another. And a statistics object holds nothing until a second statement fills it.'],
      verify: {
        output: flightPlan(600),
      },
    },
    {
      key: 'e',
      type: 'short_answer',
      prompt: `This is the plan of a join from team to player, printed by EXPLAIN (${analyzeOpts}). In all, how many rows did the Filter on the Bitmap Heap Scan on player remove?\n\n${fence(teamPlan).replace('```sql', '```text')}`,
      answerKey: { accept: ['200'], match: 'number' },
      difficulty: 4,
      hints: ['The inner scan ran several times. Is the number shown a total, or what one run did?'],
      verify: {
        setup: teamData,
        checks: [
          // the plan in the prompt is the real output
          { sql: teamQuery, output: teamPlan },
          // 40 removed per run times 5 runs: the north players who fail score >= 8
          { sql: `SELECT count(*) FROM team t JOIN player p ON p.team_id = t.id WHERE t.region = 'north' AND NOT (p.score >= 8);`, output: '200' },
        ],
      },
    },
    {
      key: 'f',
      type: 'multi_select',
      prompt: 'Which statements about row versions, VACUUM and the visibility map are true?',
      choices: [
        'After one UPDATE of a one-row table, the table holds two row versions until VACUUM removes the old one',
        'A SELECT waits for another session\'s UPDATE of the same rows to commit before it reads them',
        'Plain VACUUM locks the table against reads and writes while it runs',
        'ROLLBACK removes the row versions the transaction wrote at once, so nothing is left for VACUUM',
        'A transaction left open can stop VACUUM from removing row versions that ended after the transaction began',
        'An Index Only Scan can skip a table page only if VACUUM has marked it all-visible',
      ],
      answerKey: { correct: [0, 4, 5] },
      difficulty: 4,
      hints: ['Ask what each statement would change in the heap, then who has to wait, and for how long.'],
      verify: {
        checks: [
          { sql: `CREATE TABLE one (n int);\nINSERT INTO one VALUES (1);\nUPDATE one SET n = 2;\n${flush}\nSELECT n_live_tup, n_dead_tup FROM pg_stat_user_tables WHERE relname = 'one';`, output: '1|1' },
          { sql: `CREATE TABLE t (n int);\nBEGIN;\nINSERT INTO t SELECT g FROM generate_series(1, 5) AS g;\nROLLBACK;\n${flush}\nSELECT n_live_tup, n_dead_tup FROM pg_stat_user_tables WHERE relname = 't';`, output: '0|5' },
          { sql: `${noteData}\n${noteScan}\nVACUUM note;\n${noteScan}`, output: `${noteScanPlan(99)}\n${noteScanPlan(0)}` },
        ],
        reasoning:
          'Choice 0 and 3 run above (1 live + 1 dead after the update; 5 dead and 0 live after a rolled-back insert). Choice 5: Heap Fetches 99 before VACUUM, 0 after (run above); routine-vacuuming docs on the visibility map. Choice 1 is false: reading never blocks writing (MVCC intro). Choice 2 is false: plain VACUUM takes SHARE UPDATE EXCLUSIVE, which does not conflict with reads or writes; only VACUUM FULL needs ACCESS EXCLUSIVE (routine-vacuuming). Choice 4 is true: cleanup cannot remove versions an open snapshot may still need (routine-vacuuming, wraparound recovery steps); it needs two sessions to watch.',
      },
    },
    {
      key: 'g',
      type: 'mcq',
      prompt: `A service writes audit rows in transactions that set synchronous_commit to off, and keeps the default everywhere else. The server loses power just after an audit transaction's COMMIT returned to the application. After the restart, which outcome is possible?\n\n${fence(`BEGIN;\nSET LOCAL synchronous_commit = off;\nINSERT INTO audit (event) VALUES ('login');\nCOMMIT;  -- returns at once\n-- the power fails here`)}`,
      choices: [
        'The login row may be missing, but the database is consistent and every earlier synchronous transaction is intact',
        'The table files are corrupted and the database has to be restored from a backup',
        'The login row is certainly there, because COMMIT returned',
        'The login row is partly there: some of its columns were stored and the others were not',
      ],
      answerKey: { correct: 0 },
      difficulty: 5,
      hints: ['What does the setting skip at COMMIT, and what is still guaranteed about the order in which the log is replayed?'],
      verify: {
        checks: [
          { sql: `CREATE TABLE audit (event text);\nBEGIN;\nSET LOCAL synchronous_commit = off;\nINSERT INTO audit (event) VALUES ('login');\nCOMMIT;\nSELECT count(*) FROM audit;\nSHOW synchronous_commit;`, output: '1\non' },
        ],
        reasoning:
          'Needs a crash, so decided from the PostgreSQL docs (Asynchronous Commit): the risk is the loss of the last few transactions, not corruption; transactions replay in commit order so no inconsistency appears; a whole transaction is kept or lost, never part of one. The run above only shows the setting is per transaction (on again after COMMIT).',
      },
    },
    {
      key: 'h',
      type: 'multi_select',
      prompt: `Session A has run CREATE INDEX invoice_paid_idx ON invoice (paid) inside a transaction and has not committed yet, so it holds a SHARE lock on the table. Which of these statements, started by session B, have to wait for A?\n\n${fence(`CREATE TABLE invoice (id int PRIMARY KEY, paid boolean);`)}`,
      choices: [
        '`SELECT count(*) FROM invoice;`',
        '`UPDATE invoice SET paid = true WHERE id = 1;`',
        '`CREATE INDEX invoice_id_paid_idx ON invoice (id, paid);`',
        '`SELECT id FROM invoice WHERE id = 1 FOR UPDATE;`',
        '`ANALYZE invoice;`',
        '`ALTER TABLE invoice ADD COLUMN note text;`',
      ],
      answerKey: { correct: [1, 4, 5] },
      difficulty: 5,
      hints: ['Find the mode each statement of B needs, then look up which modes conflict with SHARE.'],
      verify: {
        setup: invData,
        checks: [
          { sql: modesOf(`CREATE INDEX invoice_paid_idx ON invoice (paid);`), output: 'ShareLock' },
          { sql: modesOf(`SELECT count(*) FROM invoice;`), output: '1\nAccessShareLock' },
          { sql: modesOf(`UPDATE invoice SET paid = true WHERE id = 1;`), output: 'RowExclusiveLock' },
          { sql: modesOf(`CREATE INDEX invoice_id_paid_idx ON invoice (id, paid);`), output: 'ShareLock' },
          { sql: modesOf(`SELECT id FROM invoice WHERE id = 1 FOR UPDATE;`), output: '1\nRowShareLock' },
          { sql: modesOf(`ANALYZE invoice;`), output: 'ShareUpdateExclusiveLock' },
          { sql: modesOf(`ALTER TABLE invoice ADD COLUMN note text;`), output: 'AccessExclusiveLock' },
        ],
        reasoning:
          'Modes observed in pg_locks above (own session). Conflicts from the documented table (Explicit Locking, 13.2): SHARE conflicts with ROW EXCLUSIVE, SHARE UPDATE EXCLUSIVE, SHARE ROW EXCLUSIVE, EXCLUSIVE and ACCESS EXCLUSIVE, and does not conflict with ACCESS SHARE, ROW SHARE or SHARE. So the UPDATE (ROW EXCLUSIVE), ANALYZE (SHARE UPDATE EXCLUSIVE) and ALTER TABLE (ACCESS EXCLUSIVE) wait; the SELECT, the second CREATE INDEX (SHARE) and FOR UPDATE (ROW SHARE) do not. The waits need two sessions.',
      },
    },
  ],
};

// ---------------------------------------------------------------- internals2 (WP-SQL-S2, "Under the hood II")
// PGlite runs: index-type plans, plan switching of a prepared statement, partition placement and pruning, tsvector, ICU
// collation, exclusion constraints on ranges and SECURITY DEFINER with SET ROLE. It has no contrib extensions (btree_gist),
// one session (no attacker, no concurrent use) and byte-order default collation; checks that need those are decided from
// the PostgreSQL documentation (CREATE FUNCTION: writing SECURITY DEFINER functions safely) and say so in `reasoning`.
const x2_auditData = `CREATE TABLE audit (id int, at timestamptz);
INSERT INTO audit SELECT g, '2024-01-01'::timestamptz + g * interval '1 minute' FROM generate_series(1, 50000) AS g;`;
const x2_auditQuery = `EXPLAIN (COSTS OFF) SELECT * FROM audit WHERE at >= '2024-02-01' AND at < '2024-02-02';`;
const x2_auditCond = `((at >= '2024-02-01 00:00:00+00'::timestamp with time zone) AND (at < '2024-02-02 00:00:00+00'::timestamp with time zone))`;
const x2_ticketData = `CREATE TABLE ticket (id int PRIMARY KEY, assignee int, title text);
INSERT INTO ticket SELECT g, CASE WHEN g % 5 > 0 THEN 1 ELSE g % 997 + 2 END, 'x' FROM generate_series(1, 20000) AS g;
CREATE INDEX ticket_assignee ON ticket (assignee);
ANALYZE ticket;
PREPARE mine(int) AS SELECT count(title) FROM ticket WHERE assignee = $1;`;
const x2_ticketRun = `${x2_ticketData}
EXPLAIN (COSTS OFF) EXECUTE mine(1);
EXECUTE mine(5); EXECUTE mine(6); EXECUTE mine(7); EXECUTE mine(8); EXECUTE mine(9);`;
const x2_shiftData = `CREATE TABLE shift (id int, day date) PARTITION BY RANGE (day);
CREATE TABLE shift_w1 PARTITION OF shift FOR VALUES FROM ('2024-03-01') TO ('2024-03-08');
CREATE TABLE shift_w2 PARTITION OF shift FOR VALUES FROM ('2024-03-08') TO ('2024-03-15');
CREATE TABLE shift_w3 PARTITION OF shift FOR VALUES FROM ('2024-03-15') TO ('2024-03-22');
INSERT INTO shift VALUES (1, '2024-03-08'), (2, '2024-03-15');`;
const x2_memoScript = (idx, op) => `CREATE TABLE memo (id int, body text);
INSERT INTO memo VALUES (1, 'Ships carry containers'), (2, 'A ship sails'), (3, 'Trains run');
CREATE INDEX memo_fts ON memo USING ${idx} (to_tsvector('english', body));
SELECT count(*) FROM memo WHERE to_tsvector('english', body) ${op} to_tsquery('english', 'ship');`;
const x2_wordScript = `CREATE TABLE word (w text);
INSERT INTO word VALUES ('zebra'), ('Zoo'), ('apple'), ('Apple'), ('Zed');
SELECT w FROM word ORDER BY w COLLATE "und-x-icu" LIMIT 1 OFFSET 2;`;
const x2_stayScript = (ins) => `CREATE TABLE stay (id int, during daterange, EXCLUDE USING gist (during WITH &&));
INSERT INTO stay VALUES ${ins}
  ON CONFLICT DO NOTHING;
SELECT count(*) FROM stay;`;
const x2_stayRows = `(1, '[2024-05-01,2024-05-04)'), (2, '[2024-05-04,2024-05-06)'), (3, '[2024-05-05,2024-05-09)'),
  (4, '[2024-05-06,2024-05-08)'), (5, '[2024-05-08,2024-05-10)')`;
const x2_rIndexData = `CREATE TABLE r (id int, tag text, rnd int, d date) PARTITION BY RANGE (d);
CREATE TABLE r1 PARTITION OF r FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
INSERT INTO r SELECT g, 'e' || g, (g * 7919) % 20011, '2024-01-01'::date + g % 300 FROM generate_series(1, 20000) AS g;
CREATE INDEX r_hash ON r USING hash (tag);
CREATE INDEX r_brin ON r USING brin (rnd);
ANALYZE r;`;
const x2_opsData = `CREATE ROLE staff;
CREATE SCHEMA ops;
CREATE TABLE ops.salary (emp text, pay int);
INSERT INTO ops.salary VALUES ('ana', 100);
GRANT USAGE ON SCHEMA ops TO staff;`;
const x2_raiseFn = (extra) => `CREATE FUNCTION ops.raise(who text, pct int) RETURNS void LANGUAGE sql SECURITY DEFINER${extra}
  AS $$ UPDATE salary SET pay = pay * (100 + pct) / 100 WHERE emp = who $$;`;

const internals2 = {
  concept: 'sql-internals-2',
  lesson: {
    mentalModel:
      'Beyond the B-tree, hash serves only equality, GIN indexes the elements of arrays and text-search vectors, GiST ranges and shapes, BRIN the min and max of block ranges of a column that follows row order. A prepared statement uses custom plans five times and may then switch to a generic plan that ignores the value, which a skewed column can make slow. Partitions are pruned by conditions on the key; full text search matches a tsvector with a tsquery; a collation decides text order; an exclusion constraint rejects overlapping ranges; a SECURITY DEFINER function runs with its owner\'s privileges and needs a fixed search_path.',
    snippet: `CREATE TABLE hit (day date, n int) PARTITION BY RANGE (day);
CREATE TABLE hit_jan PARTITION OF hit FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
CREATE TABLE hit_feb PARTITION OF hit FOR VALUES FROM ('2024-02-01') TO ('2024-03-01');
CREATE TABLE hit_mar PARTITION OF hit FOR VALUES FROM ('2024-03-01') TO ('2024-04-01');
INSERT INTO hit SELECT '2024-01-01'::date + g % 90, g FROM generate_series(1, 3000) AS g;
ANALYZE hit;
PREPARE by_day(date) AS SELECT count(*) FROM hit WHERE day = $1;
SET plan_cache_mode = force_generic_plan;
EXPLAIN (${analyzeOpts}) EXECUTE by_day('2024-02-10');
SET plan_cache_mode = force_custom_plan;
EXPLAIN (${analyzeOpts}) EXECUTE by_day('2024-02-10');`,
    gotcha:
      'A primary key or unique constraint on a partitioned table must include the partition key, so uniqueness of the other columns alone cannot be enforced; and a query without the key in its WHERE reads every partition.',
    verify: {
      output:
        'Aggregate (actual rows=1.00 loops=1)\n  ->  Append (actual rows=33.00 loops=1)\n        Subplans Removed: 2\n        ->  Seq Scan on hit_feb hit_1 (actual rows=33.00 loops=1)\n              Filter: (day = $1)\n              Rows Removed by Filter: 924\nAggregate (actual rows=1.00 loops=1)\n  ->  Seq Scan on hit_feb hit (actual rows=33.00 loops=1)\n        Filter: (day = \'2024-02-10\'::date)\n        Rows Removed by Filter: 924',
    },
  },
  questions: [
    {
      key: 'a',
      type: 'short_answer',
      prompt: `The table below is only ever appended to, so the column at rises with the row position. A report reads one day with the query shown. Which index type (hash, gin, gist or brin) gives the smallest index that the planner can use for this query? Answer with its name.\n\n${fence(`CREATE TABLE audit (id int, at timestamptz);  -- rows are appended in time order\nSELECT * FROM audit WHERE at >= '2024-02-01' AND at < '2024-02-02';`)}`,
      answerKey: { accept: ['brin'], match: 'text' },
      difficulty: 2,
      hints: ['Which of the four types answers range conditions (>=, <) and stays tiny when values follow the physical order of the rows?'],
      verify: {
        setup: x2_auditData,
        checks: [
          { sql: `CREATE INDEX audit_at ON audit USING brin (at);\nANALYZE audit;\n${x2_auditQuery}`, output: `Bitmap Heap Scan on audit\n  Recheck Cond: ${x2_auditCond}\n  ->  Bitmap Index Scan on audit_at\n        Index Cond: ${x2_auditCond}` },
          { sql: `CREATE INDEX audit_at ON audit USING brin (at);\nSELECT amname FROM pg_class c JOIN pg_am a ON a.oid = c.relam WHERE c.relname = 'audit_at';`, output: 'brin' },
          // a hash index cannot answer a range, so the table is scanned
          { sql: `CREATE INDEX audit_at ON audit USING hash (at);\nANALYZE audit;\n${x2_auditQuery}`, output: `Seq Scan on audit\n  Filter: ${x2_auditCond}` },
        ],
      },
    },
    {
      key: 'b',
      type: 'mcq',
      prompt: `A service prepares the statement below. For about the first five calls every owner is answered at once. Then calls for owner 1, who holds 80% of the rows, become slow, and EXPLAIN EXECUTE now shows Index Cond: (assignee = $1). Which setting makes the planner plan each call for its own value again?\n\n${fence(`PREPARE mine(int) AS\n  SELECT count(title) FROM ticket WHERE assignee = $1;`)}`,
      choices: ['`SET plan_cache_mode = force_generic_plan;`', '`SET work_mem = \'256MB\';`', '`SET plan_cache_mode = force_custom_plan;`', '`SET enable_seqscan = off;`'],
      answerKey: { correct: 2 },
      difficulty: 3,
      hints: ['The $1 in the plan shows which kind of plan is running. Which setting forbids that kind?'],
      verify: {
        checks: [
          // default: owner 1 gets a seq scan, then after the rare owners the plan keeps $1 (generic)
          { sql: x2_ticketRun + `\nEXPLAIN (COSTS OFF) EXECUTE mine(1);`, output: 'Aggregate\n  ->  Seq Scan on ticket\n        Filter: (assignee = 1)\n4\n4\n5\n4\n4\nAggregate\n  ->  Index Scan using ticket_assignee on ticket\n        Index Cond: (assignee = $1)' },
          { sql: x2_ticketRun + `\nSET plan_cache_mode = force_custom_plan;\nEXPLAIN (COSTS OFF) EXECUTE mine(1);`, output: 'Aggregate\n  ->  Seq Scan on ticket\n        Filter: (assignee = 1)\n4\n4\n5\n4\n4\nAggregate\n  ->  Seq Scan on ticket\n        Filter: (assignee = 1)' },
          { sql: x2_ticketRun + `\nSET plan_cache_mode = force_generic_plan;\nEXPLAIN (COSTS OFF) EXECUTE mine(1);`, output: 'Aggregate\n  ->  Seq Scan on ticket\n        Filter: (assignee = 1)\n4\n4\n5\n4\n4\nAggregate\n  ->  Index Scan using ticket_assignee on ticket\n        Index Cond: (assignee = $1)' },
        ],
        reasoning:
          'The plan with $1 is a generic plan (PostgreSQL docs, PREPARE); force_custom_plan makes every call a custom plan with the value written in (run above), force_generic_plan does the opposite, work_mem and enable_seqscan change neither kind of plan. The slowness itself needs timing; the plans show the cause.',
      },
    },
    {
      key: 'c',
      type: 'short_answer',
      prompt: `Which table holds the row with id 1 after the script runs? Answer with the table name.\n\n${fence(`${x2_shiftData}\nSELECT id, tableoid::regclass FROM shift ORDER BY id;`)}`,
      answerKey: { accept: ['shift_w2'], match: 'text' },
      difficulty: 3,
      hints: ['In FROM x TO y, which end belongs to the partition and which to the next one?'],
      verify: {
        checks: [
          { sql: `${x2_shiftData}\nSELECT id, tableoid::regclass FROM shift ORDER BY id;`, output: '1|shift_w2\n2|shift_w3' },
        ],
      },
    },
    {
      key: 'd',
      type: 'fill_blank',
      prompt: `Two of the three memos mention a ship (the stemmer reduces Ships to ship). Fill the blanks so that the index can serve the search and the query prints 2.\n\n${fence(x2_memoScript('___', '___'))}`,
      answerKey: { blanks: [['gin', 'GIN', 'gist', 'GIST'], ['@@']] },
      difficulty: 3,
      hints: ['One index method keeps a list of rows for each word. And one operator tests a tsvector against a tsquery.'],
      verify: { output: '2' },
    },
    {
      key: 'e',
      type: 'short_answer',
      prompt: `A table of room stays rejects overlapping ranges (each range ends before its second date). The INSERT skips every row that conflicts. How many rows does the last query count?\n\n${fence(x2_stayScript(x2_stayRows))}`,
      answerKey: { accept: ['4'], match: 'number' },
      difficulty: 4,
      hints: ['Compare each new row only with the rows that were really stored. A skipped row blocks nothing, and a range that ends on the day the next one starts does not overlap it.'],
      verify: {
        checks: [
          { sql: x2_stayScript(x2_stayRows), output: '4' },
          // were the end inclusive, rows 2, 4 and 5 would all touch their neighbour
          { sql: x2_stayScript(x2_stayRows).replace(/daterange/, 'daterange').replace(/'\[(\d{4}-\d\d-\d\d),(\d{4}-\d\d-\d\d)\)'/g, "'[$1,$2]'"), output: '2' },
        ],
      },
    },
    {
      key: 'f',
      type: 'multi_select',
      prompt: 'Which statements are true?',
      choices: [
        'A hash index on a text column can answer `tag = \'e5\'` but not `tag > \'e5\'`',
        'A BRIN index is a good choice for a column whose values are in random order in the table',
        'A table partitioned by day may declare PRIMARY KEY (id)',
        'A query with no condition on the partition key still reads every partition',
        'A GIN index on an int[] column can serve `tags @> ARRAY[3]`',
        'A prepared statement is planned again for the actual values on every call',
      ],
      answerKey: { correct: [0, 3, 4] },
      difficulty: 4,
      hints: ['Test each claim against what the index or the partition key can do with the condition.'],
      verify: {
        setup: x2_rIndexData,
        checks: [
          { sql: `EXPLAIN (COSTS OFF) SELECT * FROM r WHERE tag = 'e5';`, output: 'Index Scan using r1_tag_idx on r1 r\n  Index Cond: (tag = \'e5\'::text)' },
          { sql: `EXPLAIN (COSTS OFF) SELECT * FROM r WHERE tag > 'e19990';`, output: "Seq Scan on r1 r\n  Filter: (tag > 'e19990'::text)" },
          { sql: `EXPLAIN (COSTS OFF) SELECT * FROM r WHERE rnd BETWEEN 100 AND 110;`, output: 'Seq Scan on r1 r\n  Filter: ((rnd >= 100) AND (rnd <= 110))' },
          { sql: `CREATE TABLE p (id int PRIMARY KEY, day date) PARTITION BY RANGE (day);`, error: true },
          { sql: `CREATE TABLE tg (tags int[]);\nINSERT INTO tg SELECT ARRAY[g % 100, g % 7] FROM generate_series(1, 20000) AS g;\nCREATE INDEX tg_gin ON tg USING gin (tags);\nANALYZE tg;\nEXPLAIN (COSTS OFF) SELECT * FROM tg WHERE tags @> ARRAY[3, 99];`, output: "Bitmap Heap Scan on tg\n  Recheck Cond: (tags @> '{3,99}'::integer[])\n  ->  Bitmap Index Scan on tg_gin\n        Index Cond: (tags @> '{3,99}'::integer[])" },
        ],
        reasoning:
          'Choice 0: the hash index serves the equality and the range falls back to a Seq Scan (run above). Choice 1 false: on a column in random order the BRIN index is not used (Seq Scan above); PostgreSQL docs, Index Types: BRIN needs values correlated with the physical order. Choice 2 false: the PRIMARY KEY is refused (error above). Choice 3 true: pruning needs a condition on the key; the lesson plan for a condition on another column appends every child. Choice 4 true: Bitmap Index Scan on a GIN index (run above). Choice 5 false: custom plans only for the first executions, then possibly a generic one (docs, PREPARE).',
      },
    },
    {
      key: 'g',
      type: 'short_answer',
      prompt: `The words are sorted with ICU rules: lower case before upper case at equal letters, and letters compared before case. What does the query print?\n\n${fence(x2_wordScript)}`,
      answerKey: { accept: ['zebra'], match: 'text' },
      difficulty: 4,
      hints: ['Write the five words in order under the ICU rules first, then count from offset 0.'],
      verify: {
        checks: [
          { sql: x2_wordScript, output: 'zebra' },
          // under the default (byte order) the same query gives another word
          { sql: x2_wordScript.replace(' COLLATE "und-x-icu"', ''), output: 'Zoo' },
        ],
      },
    },
    {
      key: 'h',
      type: 'mcq',
      prompt: `Staff may not UPDATE ops.salary, so the owner wrote the function below and granted EXECUTE on it to staff. A security review finds that any role allowed to create objects in an earlier schema of the caller's search_path could make salary mean another table. Which change closes that hole and keeps the feature?\n\n${fence(x2_raiseFn(''))}`,
      choices: ['Replace SECURITY DEFINER with SECURITY INVOKER', 'Grant UPDATE on ops.salary to staff', 'Declare the function VOLATILE', 'Add SET search_path = ops, pg_temp to the function'],
      answerKey: { correct: 3 },
      difficulty: 5,
      hints: ['Which part of the function does the caller control? Fix that part, not the privileges.'],
      verify: {
        setup: x2_opsData,
        checks: [
          // with the fixed search_path, staff can still raise a salary through the function (the feature stays)
          { sql: `${x2_raiseFn(' SET search_path = ops, pg_temp')}\nSET ROLE staff;\nSELECT ops.raise('ana', 10);\nRESET ROLE;\nSELECT pay FROM ops.salary;\nSELECT proconfig FROM pg_proc WHERE proname = 'raise';`, output: '∅\n110\n{"search_path=ops, pg_temp"}' },
          // as invoker the same call fails for staff
          { sql: `${x2_raiseFn('').replace(' SECURITY DEFINER', '')}\nSET ROLE staff;\nSELECT ops.raise('ana', 10);`, error: true },
        ],
        reasoning:
          'Needs a second user who creates a lookalike object, so the attack is decided from the PostgreSQL docs (CREATE FUNCTION, Writing SECURITY DEFINER Functions Safely): the search_path must exclude schemas writable by untrusted users and pg_temp must come last; the SET clause does that. The runs above show that the fixed function still works for staff and records the setting, that SECURITY INVOKER fails for staff (so choice 0 removes the feature); granting UPDATE (choice 1) removes the point of the function; volatility (choice 2) does not change which objects are found.',
      },
    },
  ],
};

export default [locks, indexes, views, routines, jsonb, migrations, rls, app, internals, internals2];
