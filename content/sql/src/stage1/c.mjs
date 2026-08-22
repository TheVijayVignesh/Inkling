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
      prompt: `Three withdrawals ran at the same moment. Each one first read the balance without locking (all three saw 100), computed the new balance in the application, and wrote it with the UPDATE shown. The writes are applied in the order shown. What does the final query return?\n\n${fence(`CREATE TABLE account (account_id int PRIMARY KEY, balance int);
INSERT INTO account VALUES (1, 100);
UPDATE account SET balance = 95 WHERE account_id = 1;  -- withdraw 5
UPDATE account SET balance = 80 WHERE account_id = 1;  -- withdraw 20
UPDATE account SET balance = 90 WHERE account_id = 1;  -- withdraw 10
SELECT balance FROM account WHERE account_id = 1;`)}`,
      answerKey: { accept: ['90'], match: 'number' },
      difficulty: 1,
      hints: ['Each UPDATE assigns a fixed number; it does not look at what the previous UPDATE left in the row.'],
      verify: {
        checks: [
          {
            sql: `CREATE TABLE account (account_id int PRIMARY KEY, balance int);
INSERT INTO account VALUES (1, 100);
UPDATE account SET balance = 95 WHERE account_id = 1;
UPDATE account SET balance = 80 WHERE account_id = 1;
UPDATE account SET balance = 90 WHERE account_id = 1;
SELECT balance FROM account WHERE account_id = 1;`,
            output: '90',
          },
          {
            sql: `CREATE TABLE account (account_id int PRIMARY KEY, balance int);
INSERT INTO account VALUES (1, 100);
UPDATE account SET balance = balance - 5 WHERE account_id = 1;
UPDATE account SET balance = balance - 20 WHERE account_id = 1;
UPDATE account SET balance = balance - 10 WHERE account_id = 1;
SELECT balance FROM account WHERE account_id = 1;`,
            output: '65',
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
        'Run each transfer at SERIALIZABLE isolation so conflicting writes are ordered',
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
  ],
};

// ---------------------------------------------------------------- indexes
const invoiceData = `CREATE TABLE invoice (invoice_id int PRIMARY KEY, due_date date, total numeric);
INSERT INTO invoice VALUES (1, '2024-02-20', 90), (2, '2024-03-10', 45), (3, '2024-03-28', 12);
CREATE INDEX invoice_due_idx ON invoice (due_date);`;
const purchaseData = `CREATE TABLE purchase (purchase_id int PRIMARY KEY, member_id int, created_at date, total int);
INSERT INTO purchase VALUES (1, 7, '2024-01-05', 30), (2, 7, '2024-02-01', 12), (3, 9, '2024-01-20', 45);
CREATE INDEX purchase_member_created_idx ON purchase (member_id, created_at DESC);`;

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
      prompt: `A report needs the invoices due in March 2024. Which WHERE clause lets PostgreSQL search the index below instead of checking every invoice?\n\n${fence(invoiceData)}`,
      choices: [
        "`WHERE extract(month FROM due_date) = 3 AND extract(year FROM due_date) = 2024`",
        "`WHERE due_date::text LIKE '2024-03%'`",
        "`WHERE due_date >= '2024-03-01' AND due_date < '2024-04-01'`",
        "`WHERE date_trunc('month', due_date) = '2024-03-01'`",
      ],
      answerKey: { correct: 2 },
      difficulty: 1,
      hints: [],
      verify: {
        setup: `${invoiceData}\n${planFn}`,
        checks: [
          ...[
            ["extract(month FROM due_date) = 3 AND extract(year FROM due_date) = 2024", 'f'],
            ["due_date::text LIKE '2024-03%'", 'f'],
            ["due_date >= '2024-03-01' AND due_date < '2024-04-01'", 't'],
            ["date_trunc('month', due_date) = '2024-03-01'", 'f'],
          ].map(([w, o]) => ({ sql: `SELECT plan_of('SELECT invoice_id FROM invoice WHERE ${q2(w)}') LIKE '%invoice_due_idx%';`, output: o })),
          { sql: `SELECT invoice_id FROM invoice WHERE due_date >= '2024-03-01' AND due_date < '2024-04-01' ORDER BY invoice_id;`, output: '2\n3' },
        ],
        reasoning:
          'Checks run with enable_seqscan = off: only the range predicate on the bare column due_date produces a plan that mentions invoice_due_idx; the other three apply a function or cast to the column, so the plain B-tree index cannot be searched. They all return March rows when run, but only by evaluating the expression for every row.',
      },
    },
    {
      key: 'b',
      type: 'fill_blank',
      prompt: `Members must be found by email regardless of letter case, through an index. Fill the blank so the plan below searches \`member_email_lower_idx\`. (\`enable_seqscan = off\` only makes this tiny demo show the index when one is usable.)\n\n${fence(`CREATE TABLE member (member_id int PRIMARY KEY, email text);
INSERT INTO member VALUES (1, 'Ada@Example.com'), (2, 'bo@example.com');
SET enable_seqscan = off;
CREATE INDEX member_email_lower_idx ON member (___);
EXPLAIN (COSTS OFF) SELECT member_id FROM member WHERE lower(email) = 'ada@example.com';`)}`,
      answerKey: { blanks: [['lower(email)', 'LOWER(email)']] },
      difficulty: 2,
      hints: [],
      verify: {
        output:
          "Index Scan using member_email_lower_idx on member\n  Index Cond: (lower(email) = 'ada@example.com'::text)",
      },
    },
    {
      key: 'c',
      type: 'spot_error',
      prompt: `A member may have many cancelled subscriptions but at most one active one. Subscription 1 is cancelled, yet adding an active subscription for the same member fails with a duplicate-key error. Click the line responsible.\n\n${fence(`CREATE TABLE subscription (sub_id int PRIMARY KEY, member_id int, active boolean);
INSERT INTO subscription VALUES (1, 7, false);
CREATE UNIQUE INDEX subscription_member_idx ON subscription (member_id);
INSERT INTO subscription VALUES (2, 7, true);
SELECT sub_id, active FROM subscription ORDER BY sub_id;`)}`,
      answerKey: { lines: [3] },
      difficulty: 3,
      hints: ['Which rows does this unique index cover, and should the cancelled row be one of them?'],
      verify: {
        fix: { line: 3, text: 'CREATE UNIQUE INDEX subscription_member_idx ON subscription (member_id) WHERE active;' },
        intended: { output: '1|f\n2|t' },
      },
    },
    {
      key: 'd',
      type: 'multi_select',
      prompt: `With the index below, which queries can PostgreSQL answer by reading rows straight from the index in the requested order, so that the plan contains no Sort step?\n\n${fence(purchaseData)}`,
      choices: [
        '`WHERE member_id = 7 ORDER BY created_at DESC`',
        '`WHERE member_id >= 7 ORDER BY created_at DESC`',
        '`WHERE member_id = 7 ORDER BY created_at`',
        "`WHERE created_at >= '2024-01-01' ORDER BY created_at DESC`",
        '`WHERE member_id = 7 ORDER BY total`',
      ],
      answerKey: { correct: [0, 2] },
      difficulty: 4,
      hints: ['An index scan returns rows ordered by member_id first, and by created_at only among rows that share one member_id.'],
      verify: {
        setup: `${purchaseData}\n${planFn}`,
        checks: [
          ['member_id = 7 ORDER BY created_at DESC', 'f'],
          ['member_id >= 7 ORDER BY created_at DESC', 't'],
          ['member_id = 7 ORDER BY created_at', 'f'],
          ["created_at >= ''2024-01-01'' ORDER BY created_at DESC", 't'],
          ['member_id = 7 ORDER BY total', 't'],
        ].map(([w, o]) => ({
          sql: `SELECT plan_of('SELECT purchase_id FROM purchase WHERE ${w.includes("''") ? w : q2(w)}') LIKE '%Sort%';`,
          output: o,
        })),
        reasoning:
          'Each check prints whether the EXPLAIN text contains a Sort node (enable_seqscan = off). With member_id = 7 the index delivers created_at order directly, forwards (DESC) or by a backward scan (ASC); with a range on member_id, a filter on created_at only, or a different sort column the index order does not match, so a Sort is needed.',
      },
    },
  ],
};

// ---------------------------------------------------------------- views
const bookingData = `CREATE TABLE booking (booking_id int PRIMARY KEY, room text, status text);
INSERT INTO booking VALUES (1, 'A1', 'held'), (2, 'A1', 'confirmed'), (3, 'B2', 'held');
CREATE VIEW held_booking AS SELECT booking_id, room FROM booking WHERE status = 'held';`;
const saleScript = (create, refresh) => `CREATE TABLE sale (sale_id int PRIMARY KEY, amount int);
INSERT INTO sale VALUES (1, 10), (2, 20);
${create} sale_total AS SELECT sum(amount) AS total FROM sale;
INSERT INTO sale VALUES (3, 30);
SELECT total FROM sale_total;
${refresh}
INSERT INTO sale VALUES (4, 40);
SELECT total FROM sale_total;`;
const regionScript = (col) => `CREATE TABLE sale (sale_id int PRIMARY KEY, region text, amount int);
INSERT INTO sale VALUES (1, 'north', 10), (2, 'north', 7), (3, 'south', 17);
CREATE MATERIALIZED VIEW region_total AS SELECT region, sum(amount) AS total FROM sale GROUP BY region;
CREATE UNIQUE INDEX region_total_idx ON region_total (${col});
INSERT INTO sale VALUES (4, 'west', 9);
REFRESH MATERIALIZED VIEW CONCURRENTLY region_total;
SELECT region, total FROM region_total ORDER BY region;`;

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
      prompt: `What do the two SELECT statements print, in order?\n\n${fence(saleScript('CREATE MATERIALIZED VIEW', 'REFRESH MATERIALIZED VIEW sale_total;'))}`,
      choices: ['30, then 60', '60, then 100', '30, then 100', '60, then 60'],
      answerKey: { correct: 0 },
      difficulty: 2,
      hints: ['After the REFRESH, which sale rows are in the stored result, and does the later INSERT change that result?'],
      verify: {
        checks: [
          { sql: saleScript('CREATE MATERIALIZED VIEW', 'REFRESH MATERIALIZED VIEW sale_total;'), output: '30\n60' },
          // what a plain view would print (the "60, then 100" distractor)
          { sql: saleScript('CREATE VIEW', ''), output: '60\n100' },
          // without any refresh the stored result never changes
          { sql: saleScript('CREATE MATERIALIZED VIEW', ''), output: '30\n30' },
        ],
      },
    },
    {
      key: 'c',
      type: 'spot_error',
      prompt: `Staff add members through the view \`active_member\`, which must only accept active members. The INSERT of the inactive member Bo should be rejected with an error, but it succeeds and Bo is stored. Click the line responsible.\n\n${fence(`CREATE TABLE member (member_id int PRIMARY KEY, name text, active boolean);
INSERT INTO member VALUES (1, 'Ada', true);
CREATE VIEW active_member AS SELECT member_id, name, active FROM member WHERE active;
INSERT INTO active_member VALUES (2, 'Bo', false);
SELECT member_id, name FROM member ORDER BY member_id;`)}`,
      answerKey: { lines: [3] },
      difficulty: 3,
      hints: ["The view's WHERE clause filters what you read through it, but nothing yet makes it apply to rows written through it."],
      verify: {
        fix: {
          line: 3,
          text: 'CREATE VIEW active_member AS SELECT member_id, name, active FROM member WHERE active WITH CHECK OPTION;',
        },
        intended: { error: 'violates check option' },
      },
    },
    {
      key: 'd',
      type: 'fill_blank',
      prompt: `The dashboard must refresh \`region_total\` without blocking readers (REFRESH ... CONCURRENTLY), which requires a unique index whose columns identify each row of the materialized view. Fill the blank so the script ends by printing north|17, south|17 and west|9.\n\n${fence(regionScript('___'))}`,
      answerKey: { blanks: [['region', 'region, total']] },
      difficulty: 4,
      hints: [],
      verify: { output: 'north|17\nsouth|17\nwest|9' },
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
const stockScript = (expr) => `CREATE TABLE stock (item text PRIMARY KEY, qty int);
CREATE TABLE stock_log (item text, delta int);
INSERT INTO stock VALUES ('pen', 10), ('ink', 4);
CREATE FUNCTION log_stock() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO stock_log VALUES (NEW.item, ${expr});
  RETURN NULL;
END;
$$;
CREATE TRIGGER stock_audit AFTER UPDATE ON stock
  FOR EACH ROW EXECUTE FUNCTION log_stock();
UPDATE stock SET qty = qty - 3 WHERE item = 'pen';
UPDATE stock SET qty = qty + 6 WHERE item = 'ink';
SELECT item, delta FROM stock_log ORDER BY item;`;
const memberTrig = `CREATE TABLE member (member_id int PRIMARY KEY, email text);
CREATE FUNCTION normalize_email() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.email := lower(trim(NEW.email));
  RETURN NEW;
END;
$$;
CREATE TRIGGER member_normalize BEFORE INSERT ON member
  FOR EACH ROW EXECUTE FUNCTION normalize_email();
INSERT INTO member VALUES (1, '  Ada@Example.COM ');`;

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
      prompt: `How many characters long is the stored email according to the final query?\n\n${fence(`${memberTrig}\nSELECT length(email) FROM member WHERE member_id = 1;`)}`,
      answerKey: { accept: ['15'], match: 'number' },
      difficulty: 1,
      hints: [],
      verify: {
        checks: [
          { sql: `${memberTrig}\nSELECT length(email) FROM member WHERE member_id = 1;`, output: '15' },
          { sql: `${memberTrig}\nSELECT email FROM member WHERE member_id = 1;`, output: 'ada@example.com' },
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
      prompt: `stock_log must record how much each item's quantity changed (negative for a decrease). Fill the blank so the final query prints ink|6 and pen|-3.\n\n${fence(stockScript('___'))}`,
      answerKey: { blanks: [['NEW.qty - OLD.qty', 'NEW.qty-OLD.qty', 'new.qty - old.qty', '-(OLD.qty - NEW.qty)']] },
      difficulty: 3,
      hints: [],
      verify: { output: 'ink|6\npen|-3' },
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
  ],
};

// ---------------------------------------------------------------- jsonb
const nickData = `CREATE TABLE member (member_id int PRIMARY KEY, profile jsonb);
INSERT INTO member VALUES (1, '{"nick": "Ace"}'), (2, '{"nick": null}'), (3, '{}'), (4, '{"nick": ""}');`;
const ordersData = `CREATE TABLE orders (order_id int PRIMARY KEY, meta jsonb);
INSERT INTO orders VALUES
  (1, '{"tags": ["gift", "rush"], "ship": {"country": "DE", "express": false}}'),
  (2, '{"tags": ["rush"], "ship": {"country": "FR", "express": true}}'),
  (3, '{"tags": ["gift"], "ship": {"country": "DE", "express": true}}');`;
const ageData = `CREATE TABLE member (member_id int PRIMARY KEY, name text, profile jsonb);
INSERT INTO member VALUES (1, 'Kai', '{"age": 9}'), (2, 'Lu', '{"age": 25}'), (3, 'Mo', '{"age": 100}');`;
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
      prompt: `How many members does the final query count?\n\n${fence(`${nickData}\nSELECT count(*) FROM member WHERE profile ->> 'nick' IS NULL;`)}`,
      answerKey: { accept: ['2'], match: 'number' },
      difficulty: 1,
      hints: ['How does ->> report a key that is absent, and how does it report a key whose JSON value is null?'],
      verify: {
        checks: [
          { sql: `${nickData}\nSELECT count(*) FROM member WHERE profile ->> 'nick' IS NULL;`, output: '2' },
          { sql: `${nickData}\nSELECT count(*) FROM member WHERE profile -> 'nick' IS NULL;`, output: '1' },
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
      prompt: `The query should list the members aged 18 or over (Lu and Mo), but it returns Kai and Lu. Click the line responsible.\n\n${fence(`${ageData}
SELECT name
FROM member
WHERE profile ->> 'age' >= '18'
ORDER BY member_id;`)}`,
      answerKey: { lines: [5] },
      difficulty: 3,
      hints: ["Compare the strings '100' and '18' one character at a time, from the left."],
      verify: {
        fix: { line: 5, text: "WHERE (profile ->> 'age')::int >= 18" },
        intended: { output: 'Lu\nMo' },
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
  ],
};

// ---------------------------------------------------------------- migrations
const planScript = (add) => `CREATE TABLE member (member_id int PRIMARY KEY, name text);
INSERT INTO member VALUES (1, 'Ada'), (2, 'Bo'), (3, 'Cy');
${add}
INSERT INTO member (member_id, name) VALUES (4, 'Di');
SELECT count(*) FROM member WHERE plan = 'free';`;
const oldAppData = `CREATE TABLE member (member_id serial PRIMARY KEY, name text NOT NULL, email text);
INSERT INTO member (name, email) VALUES ('Ada', 'ada@example.com');`;
const oldApp = `INSERT INTO member (name, email) VALUES ('Bo', 'bo@example.com');
SELECT name, email FROM member ORDER BY name;`;
const handleScript = (add) => `CREATE TABLE member (member_id int PRIMARY KEY, email text NOT NULL);
INSERT INTO member VALUES (1, 'ada@example.com'), (2, 'bo@example.com');
${add}
UPDATE member SET handle = split_part(email, '@', 1);
SELECT member_id, handle FROM member ORDER BY member_id;`;
const priceScript = (using) => `CREATE TABLE price (item text PRIMARY KEY, cents text);
INSERT INTO price VALUES ('pen', '150'), ('ink', '1250');
ALTER TABLE price ALTER COLUMN cents TYPE int USING ${using};
SELECT item, cents + 1 AS next FROM price ORDER BY item;`;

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
      prompt: `How many members does the final query count on the free plan?\n\n${fence(planScript(`ALTER TABLE member ADD COLUMN plan text;
ALTER TABLE member ALTER COLUMN plan SET DEFAULT 'free';`))}`,
      answerKey: { accept: ['1'], match: 'number' },
      difficulty: 1,
      hints: ['Does SET DEFAULT rewrite the three rows that already exist, or only rows inserted after it?'],
      verify: {
        checks: [
          { sql: planScript(`ALTER TABLE member ADD COLUMN plan text;\nALTER TABLE member ALTER COLUMN plan SET DEFAULT 'free';`), output: '1' },
          { sql: planScript(`ALTER TABLE member ADD COLUMN plan text DEFAULT 'free';`), output: '4' },
        ],
      },
    },
    {
      key: 'b',
      type: 'fill_blank',
      prompt: `The column \`cents\` holds numbers stored as text, and the migration converts it to int keeping the values. Fill the blank so the final query prints ink|1251 and pen|151.\n\n${fence(priceScript('___'))}`,
      answerKey: { blanks: [['cents::int', 'cents::integer', 'CAST(cents AS int)', 'CAST(cents AS integer)', 'cents::int4']] },
      difficulty: 2,
      hints: [],
      verify: { output: 'ink|1251\npen|151' },
    },
    {
      key: 'c',
      type: 'spot_error',
      prompt: `The migration should give every existing member a handle taken from the email, and then print them. Instead it aborts with a not-null error before the backfill UPDATE runs. Click the line responsible.\n\n${fence(handleScript('ALTER TABLE member ADD COLUMN handle text NOT NULL;'))}`,
      answerKey: { lines: [3] },
      difficulty: 3,
      hints: ['At the moment this ALTER runs, what value would the existing rows get for the new column?'],
      verify: {
        fix: { line: 3, text: 'ALTER TABLE member ADD COLUMN handle text;' },
        intended: { output: '1|ada\n2|bo' },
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
      prompt: `Tenant 20 must see only its own invoices (2 and 3). The role tenant_owner owns the table (it runs the migrations) and is also the role the application connects as, and the application sees invoice 1 as well. Click the line responsible.\n\n${fence(invoiceScript('ALTER TABLE invoice ENABLE ROW LEVEL SECURITY;'))}`,
      answerKey: { lines: [5] },
      difficulty: 3,
      hints: ['Which kind of role is not restricted by the policies of the table it owns?'],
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
  ],
};

// ---------------------------------------------------------------- app
const memberApp = `CREATE TABLE member (member_id int PRIMARY KEY, name text, tier text);
INSERT INTO member VALUES (1, 'Ada', 'gold'), (2, 'Bo', 'free'), (3, 'Cy', 'free');`;
const orderApp = `CREATE TABLE orders (order_id int PRIMARY KEY, customer_id int, total int);
INSERT INTO orders VALUES (10, 1, 30), (11, 3, 45), (12, 1, 12), (13, 2, 8);`;
const purchaseApp = `CREATE TABLE purchase (purchase_id int PRIMARY KEY, total int);
INSERT INTO purchase VALUES (1, 30), (2, 12), (3, 45);`;
const listing = (orderBy) => `${purchaseApp}
PREPARE listing(text) AS
SELECT purchase_id, total FROM purchase
${orderBy}
EXECUTE listing('total');`;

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
      prompt: `The text typed into a search box is passed to the prepared statement as a bound value. A visitor types  x' OR '1'='1  into the box (the call below shows exactly that text). What number does the final statement return?\n\n${fence(`${memberApp}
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
      prompt: `The listing is supposed to come back sorted by the column named in the argument (here total, so rows 2, 1, 3). Instead the rows always come back in insertion order, whatever the argument is. Click the line responsible.\n\n${fence(listing('ORDER BY $1;'))}`,
      answerKey: { lines: [5] },
      difficulty: 3,
      hints: ['What does ORDER BY do with a value that is the same for every row?'],
      verify: {
        fix: { line: 5, text: "ORDER BY CASE $1 WHEN 'total' THEN total END, purchase_id;" },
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
  ],
};

export default [locks, indexes, views, routines, jsonb, migrations, rls, app];
