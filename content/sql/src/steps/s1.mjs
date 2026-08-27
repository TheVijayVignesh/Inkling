// Step lessons (M10) for the SQL Stage 1 lessons written before Chapter 0. Watch steps step through the lesson snippet;
// gotcha steps use the lesson's gotcha. Every guess and code sample runs on PostgreSQL (build-stage1.mjs).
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
const explain = (title, text, code) => ({ kind: 'explain', title, text, ...(code ? { code } : {}) });
const watch = (text) => ({ kind: 'watch', text });
const gotcha = { kind: 'gotcha' };
const recap = (...points) => ({ kind: 'recap', points });

const item = L('CREATE TABLE item (name text, price int, qty int);', "INSERT INTO item VALUES ('pen', 2, 5), ('ink', 7, 1), ('pad', 4, 3);");
const chores = L('CREATE TABLE chore (id int, title text, done boolean);', "INSERT INTO chore VALUES (1, 'draft', true), (2, 'review', false), (3, 'ship', false), (4, 'plan', false);");
const people = L('CREATE TABLE person (id int, name text, city text);', "INSERT INTO person VALUES (1, 'Ada', 'Oslo'), (2, 'Bo', NULL), (3, 'Cy', 'Rome');");
const teams = L(
  'CREATE TABLE team (id int, name text);',
  'CREATE TABLE player (id int, team_id int, name text);',
  "INSERT INTO team VALUES (1, 'Reds'), (2, 'Blues');",
  "INSERT INTO player VALUES (10, 1, 'Ana'), (11, 1, 'Bo');",
);
const sales = L('CREATE TABLE sale (region text, amount int);', "INSERT INTO sale VALUES ('north', 10), ('north', 30), ('south', 5), ('west', 50);");

export default {
  'sql-select': [
    guess('What does the last query do?', L(item, 'SELECT name, price * qty AS total FROM item WHERE total > 8;'), ['Returns pen and pad', 'Fails: column "total" does not exist', 'Returns every row'], 1, undefined, 'WHERE runs on input rows, before the SELECT list names its outputs, so it cannot see the alias.'),
    explain('Computing per row', 'Each expression in the SELECT list is evaluated once per input row, so SELECT can compute new values, not just pick columns.', L(item, 'SELECT name, price * qty AS total, upper(name) AS shout FROM item ORDER BY name;')),
    explain('Where an alias is visible', 'An alias names an output column. ORDER BY can use it on its own; WHERE and other SELECT expressions cannot, so repeat the expression there.', L(item, 'SELECT name, price * qty AS total FROM item WHERE price * qty > 8 ORDER BY total DESC;')),
    watch('Step through the snippet: the SELECT computes `net` for each product, and ORDER BY sorts by that alias.'),
    gotcha,
    recap('SELECT evaluates expressions per input row.', 'An alias names an output column.', 'ORDER BY may use an alias; WHERE may not.'),
  ],
  'sql-filter': [
    guess('Which titles does the last query return?', L(chores, 'SELECT title FROM chore WHERE NOT done ORDER BY id LIMIT 2 OFFSET 1;'), ['review, ship', 'ship, plan', 'draft, review'], 1, 'ship\nplan', 'WHERE keeps the 3 unfinished chores, ORDER BY sorts them by id, OFFSET 1 skips review, LIMIT 2 keeps the next two.'),
    explain('The order of work', 'PostgreSQL filters with WHERE first, then sorts with ORDER BY, then skips OFFSET rows and keeps LIMIT rows from what is left.', L(chores, 'SELECT id, title FROM chore WHERE NOT done ORDER BY title;')),
    explain('Pages need a total order', 'For pages (LIMIT n OFFSET k) to line up, the sort must have no ties: finish it with a unique column such as `id`.', L(chores, 'SELECT id, title FROM chore ORDER BY done, id LIMIT 2;', 'SELECT id, title FROM chore ORDER BY done, id LIMIT 2 OFFSET 2;')),
    watch('Step through the snippet: four rows pass the filter, one is skipped, two are kept.'),
    gotcha,
    recap('WHERE, then ORDER BY, then OFFSET and LIMIT.', 'Without ORDER BY the order is unspecified.', 'End a paging sort with a unique column.'),
  ],
  'sql-null': [
    guess('How many rows does the last query return?', L(people, "SELECT name FROM person WHERE city <> 'Oslo';"), ['2', '1', '3'], 1, 'Cy', "Bo's city is NULL, and NULL <> 'Oslo' is unknown, not true, so WHERE drops Bo."),
    explain('Unknown, not a value', 'Any comparison with NULL, even `= NULL`, gives NULL (unknown). WHERE keeps only rows where the condition is true.', L(people, 'SELECT name, city = NULL AS eq, city IS NULL AS missing FROM person ORDER BY id;')),
    explain('Testing for NULL', 'Use `IS NULL` / `IS NOT NULL`, or `IS DISTINCT FROM`, which treats NULL as an ordinary comparable value.', L(people, "SELECT name FROM person WHERE city IS DISTINCT FROM 'Oslo' ORDER BY id;")),
    watch('Step through the snippet: row 2 shows ∅ for `differs` but true for `missing`.'),
    gotcha,
    recap('NULL means unknown; comparisons with it are unknown.', 'WHERE keeps only true rows.', 'Use IS NULL or IS DISTINCT FROM.'),
  ],
  'sql-expressions': [
    guess('What does this return?', 'SELECT 7 / 2, 7 / 2.0;', ['3.5 and 3.5', '3 and 3.5000000000000000', '3 and 3'], 1, '3|3.5000000000000000', 'Integer divided by integer truncates; once one side is numeric, the decimals stay.'),
    explain('Types decide behaviour', 'int / int drops the remainder. Cast one side with `::numeric` to keep decimals.', L('SELECT 9 / 4 AS whole, 9::numeric / 4 AS exact, (9 / 4)::numeric AS too_late;')),
    explain('CASE', 'CASE returns the result of the first WHEN that is true, the ELSE value otherwise, and NULL when there is no ELSE.', L('CREATE TABLE t (n int);', 'INSERT INTO t VALUES (-1), (0), (5);', "SELECT n, CASE WHEN n > 0 THEN 'pos' WHEN n < 0 THEN 'neg' END AS sign FROM t;")),
    watch('Step through the snippet: `half_int` truncates 7 / 2 to 3, `half` keeps the decimals, and the CASE gives ∅ for the zero balance.'),
    gotcha,
    recap('int / int truncates; cast to numeric for decimals.', 'CASE picks the first true WHEN.', 'No ELSE means NULL when nothing matches.'),
  ],
  'sql-time': [
    guess('What does this return?', "SELECT 0.1::numeric + 0.2::numeric = 0.3, 0.1::float8 + 0.2::float8 = 0.3;", ['t and t', 't and f', 'f and f'], 1, 't|f', 'numeric stores exact decimals; double precision stores binary approximations, like JavaScript numbers.'),
    explain('Instants and wall clocks', 'A timestamptz is one instant, shown in the session time zone. `AT TIME ZONE` reads it on another zone\'s wall clock.', "SELECT '2024-03-10 12:00+00'::timestamptz AT TIME ZONE 'America/New_York' AS ny;"),
    explain('Calendar arithmetic', 'Intervals follow the calendar: one month after 31 January is the last day of February.', "SELECT date '2024-01-31' + interval '1 month' AS next_month, date '2024-03-01' - date '2024-02-01' AS days;"),
    watch('Step through the snippet: the exact sum compares true, and the same instant reads 21:00 in Tokyo.'),
    gotcha,
    recap('numeric is exact; real and double are approximate.', 'timestamptz is an instant; `AT TIME ZONE` gives a wall clock.', 'Interval arithmetic follows the calendar.'),
  ],
  'sql-aggregate': [
    guess('Which regions does the last query return?', L(sales, 'SELECT region FROM sale GROUP BY region HAVING sum(amount) > 20 ORDER BY region;'), ['north and west', 'west only', 'north, south and west'], 0, 'north\nwest', 'HAVING keeps whole groups: north totals 40 and west 50; south has only 5.'),
    explain('One row per group', 'GROUP BY gathers rows with equal values into a group; each aggregate then gives one value per group.', L(sales, 'SELECT region, count(*), sum(amount) FROM sale GROUP BY region ORDER BY region;')),
    explain('WHERE versus HAVING', 'WHERE removes rows before grouping; HAVING filters groups using aggregate results.', L(sales, 'SELECT region, sum(amount) FROM sale WHERE amount >= 10 GROUP BY region HAVING count(*) >= 2;')),
    watch('Step through the snippet: WHERE drops the -5 row, GROUP BY makes three groups, and HAVING keeps only food.'),
    gotcha,
    recap('GROUP BY makes one row per group.', 'WHERE filters rows; HAVING filters groups.', 'Non-aggregated selected columns must be in GROUP BY.'),
  ],
  'sql-joins': [
    guess('How many rows does the last query return?', L(teams, 'SELECT t.name, p.name FROM team t LEFT JOIN player p ON p.team_id = t.id;'), ['2', '3', '4'], 1, 'Reds|Ana\nReds|Bo\nBlues|∅', 'Reds matches two players (two rows); Blues has none, and LEFT JOIN keeps it once with NULL.'),
    explain('Inner join', 'An inner join returns one row per matching pair. A left row with no match disappears; one with three matches appears three times.', L(teams, 'SELECT t.name, p.name FROM team t JOIN player p ON p.team_id = t.id ORDER BY p.name;')),
    explain('ON versus WHERE', 'In a LEFT JOIN, a condition on the right table belongs in ON. In WHERE it removes the NULL-extended rows and turns the join into an inner one.', L(teams, "SELECT t.name, p.name FROM team t LEFT JOIN player p ON p.team_id = t.id AND p.name = 'Bo' ORDER BY t.name;")),
    watch('Step through the snippet: Blues has no players and appears once with ∅; Reds appears twice.'),
    gotcha,
    recap('A join pairs rows whose ON condition is true.', 'INNER drops unmatched left rows; LEFT keeps them with NULLs.', 'Right-table filters for a left join go in ON.'),
  ],
  'sql-join-patterns': [
    guess('How many rows does the last query return?', L('CREATE TABLE a (x int);', 'CREATE TABLE b (y int);', 'INSERT INTO a VALUES (1), (2), (3);', 'INSERT INTO b VALUES (1), (NULL);', 'SELECT x FROM a WHERE x NOT IN (SELECT y FROM b);'), ['2', '0', '3'], 1, '', 'b contains NULL, so `x NOT IN (...)` is unknown for 2 and 3; WHERE keeps nothing.'),
    explain('Semi- and anti-joins', 'EXISTS keeps left rows with at least one match, never duplicating them. NOT EXISTS keeps those with none, and is safe with NULLs.', L('CREATE TABLE a (x int);', 'CREATE TABLE b (y int);', 'INSERT INTO a VALUES (1), (2), (3);', 'INSERT INTO b VALUES (1), (1), (NULL);', 'SELECT x FROM a WHERE EXISTS (SELECT 1 FROM b WHERE b.y = a.x);', 'SELECT x FROM a WHERE NOT EXISTS (SELECT 1 FROM b WHERE b.y = a.x) ORDER BY x;')),
    explain('Self and cross joins', 'A self join uses one table twice under two aliases. A cross join pairs every row with every row.', L('CREATE TABLE emp (id int, name text, boss_id int);', "INSERT INTO emp VALUES (1, 'Ann', NULL), (2, 'Bo', 1);", 'SELECT e.name, b.name AS boss FROM emp e JOIN emp b ON b.id = e.boss_id;')),
    watch('Step through the snippet: Ada has purchases; Ben and Cy have none and are kept by NOT EXISTS.'),
    gotcha,
    recap('EXISTS: rows with a match, no duplicates.', 'NOT EXISTS: rows without a match, NULL-safe.', 'NOT IN with a NULL in the list returns nothing.'),
  ],
  'sql-subqueries': [
    guess('What does the last query do?', L('CREATE TABLE t (n int);', 'INSERT INTO t VALUES (1), (2);', 'SELECT (SELECT n FROM t) AS one;'), ['Returns 1', 'Fails: more than one row returned', 'Returns 1 and 2'], 1, undefined, 'A scalar subquery must return at most one row; two rows is a runtime error.'),
    explain('Scalar and set subqueries', 'A scalar subquery stands in for one value; an IN subquery provides a set to test against.', L('CREATE TABLE emp (name text, pay int);', "INSERT INTO emp VALUES ('Ada', 50), ('Ben', 70), ('Cy', 90);", 'SELECT name FROM emp WHERE pay > (SELECT avg(pay) FROM emp);')),
    explain('Correlated subqueries', 'A subquery that mentions the outer row runs per outer row, so it can compare each row with its own group.', L('CREATE TABLE emp (name text, dept text, pay int);', "INSERT INTO emp VALUES ('Ada', 'ops', 50), ('Ben', 'ops', 70), ('Cy', 'dev', 90);", 'SELECT name FROM emp e WHERE pay = (SELECT max(pay) FROM emp WHERE dept = e.dept) ORDER BY name;')),
    watch('Step through the snippet: for each employee, the subquery averages their own department.'),
    gotcha,
    recap('Scalar subqueries give one value (or NULL); more rows is an error.', 'IN tests against a set; EXISTS asks if any row exists.', 'Correlated subqueries run per outer row.'),
  ],
  'sql-set-ops': [
    guess('How many rows does the last query return?', L('CREATE TABLE a (x int);', 'CREATE TABLE b (x int);', 'INSERT INTO a VALUES (1), (2), (2);', 'INSERT INTO b VALUES (2), (3);', 'SELECT x FROM a EXCEPT SELECT x FROM b;'), ['2', '1', '3'], 1, '1', 'EXCEPT keeps rows of the first query that are absent from the second, without duplicates: only 1.'),
    explain('UNION and UNION ALL', 'UNION combines two results and removes duplicates; UNION ALL keeps every row.', L('CREATE TABLE a (x int);', 'CREATE TABLE b (x int);', 'INSERT INTO a VALUES (1), (2);', 'INSERT INTO b VALUES (2), (3);', 'SELECT x FROM a UNION ALL SELECT x FROM b ORDER BY x;')),
    explain('INTERSECT and EXCEPT', 'INTERSECT keeps rows in both; EXCEPT keeps rows of the first that are not in the second, so order matters.', L('CREATE TABLE a (x int);', 'CREATE TABLE b (x int);', 'INSERT INTO a VALUES (1), (2);', 'INSERT INTO b VALUES (2), (3);', 'SELECT x FROM a INTERSECT SELECT x FROM b;', 'SELECT x FROM b EXCEPT SELECT x FROM a;')),
    watch('Step through the snippet: UNION merges both lists and drops the duplicates.'),
    gotcha,
    recap('Columns match by position; names come from the first query.', 'Plain forms remove duplicates; ALL keeps them.', 'EXCEPT is not symmetric.'),
  ],
  'sql-cte': [
    guess('What does the last query return?', L('WITH RECURSIVE n AS (', '  SELECT 1 AS i', '  UNION ALL', '  SELECT i + 1 FROM n WHERE i < 4', ')', 'SELECT sum(i) FROM n;'), ['4', '10', '15'], 1, '10', 'The seed gives 1, each round adds the next number until i reaches 4: 1 + 2 + 3 + 4 = 10.'),
    explain('Naming a query', 'WITH gives a query a name that the main statement reads like a table, which keeps long queries readable.', L(sales, 'WITH totals AS (SELECT region, sum(amount) AS t FROM sale GROUP BY region)', 'SELECT region FROM totals WHERE t > 20 ORDER BY region;')),
    explain('Recursion', 'WITH RECURSIVE has a seed query and a recursive term. The term runs on the previous round\'s rows until a round produces nothing.', L('CREATE TABLE folder (id int, parent_id int, name text);', "INSERT INTO folder VALUES (1, NULL, 'root'), (2, 1, 'docs');", 'WITH RECURSIVE up AS (', '  SELECT id, parent_id, name FROM folder WHERE id = 2', '  UNION ALL', '  SELECT f.id, f.parent_id, f.name FROM folder f JOIN up ON f.id = up.parent_id', ')', 'SELECT name FROM up;')),
    watch('Step through the snippet: the seed finds root, then each round finds the next level of folders.'),
    gotcha,
    recap('WITH names a query for one statement.', 'Recursive CTEs: seed, then rounds until no new rows.', 'Bound recursion when data may contain cycles.'),
  ],
  'sql-windows': [
    guess('What does the last query return for each row?', L('CREATE TABLE t (n int);', 'INSERT INTO t VALUES (1), (2), (3);', 'SELECT n, sum(n) OVER (ORDER BY n) FROM t ORDER BY n;'), ['6 on every row', '1, 3, 6 (a running total)', '1, 2, 3'], 1, '1|1\n2|3\n3|6', 'With ORDER BY inside OVER, the window runs from the first row to the current one: a running total.'),
    explain('Keep every row', 'A window function adds a value to each row without collapsing rows the way GROUP BY does.', L(sales, 'SELECT region, amount, sum(amount) OVER () AS grand_total FROM sale ORDER BY amount;')),
    explain('Partitions', 'PARTITION BY restarts the window for each group, like a GROUP BY that keeps the rows.', L(sales, 'SELECT region, amount, rank() OVER (PARTITION BY region ORDER BY amount DESC) AS r FROM sale ORDER BY region, r;')),
    watch('Step through the snippet: ids 2 and 3 tie on day, so `by_day` gives them the same total; `by_row` breaks the tie with id.'),
    gotcha,
    recap('Window functions compute per row from related rows.', 'PARTITION BY groups; ORDER BY inside OVER sequences.', 'Tied rows are peers and share a running total.'),
  ],
  'sql-relations': [
    guess('What does the last statement do?', L('CREATE TABLE member (id int PRIMARY KEY);', 'CREATE TABLE purchase (id int PRIMARY KEY, member_id int REFERENCES member);', 'INSERT INTO member VALUES (1);', 'INSERT INTO purchase VALUES (10, 2);'), ['Inserts the purchase', 'Fails: member 2 does not exist', 'Inserts it with member_id NULL'], 1, undefined, 'The foreign key makes PostgreSQL reject a reference to a member that isn\'t there.'),
    explain('Keys', 'A primary key identifies each row: unique and never NULL. A foreign key stores another table\'s key to point at its row.', L('CREATE TABLE member (id int PRIMARY KEY, email text NOT NULL UNIQUE);', 'CREATE TABLE purchase (id int PRIMARY KEY, member_id int NOT NULL REFERENCES member);')),
    explain('Each fact once', 'Normalization keeps each fact in one place: the email lives only in `member`, and purchases point at it. A join brings them together when needed.', L('CREATE TABLE member (id int PRIMARY KEY, email text);', 'CREATE TABLE purchase (id int PRIMARY KEY, member_id int REFERENCES member);', "INSERT INTO member VALUES (1, 'ada@x.io');", 'INSERT INTO purchase VALUES (10, 1), (11, 1);', 'SELECT p.id, m.email FROM purchase p JOIN member m ON m.id = p.member_id;')),
    watch('Step through the snippet: one email is stored, and both purchases point at it by key.'),
    gotcha,
    recap('Primary keys identify rows.', 'Foreign keys reference rows and reject dangling references.', 'Store each fact once; join to combine.'),
  ],
  'sql-constraints': [
    guess('What does the last statement do?', L('CREATE TABLE stock (qty int CHECK (qty >= 0));', 'INSERT INTO stock VALUES (NULL);', 'SELECT count(*) FROM stock;'), ['Returns 1: the NULL passed the CHECK', 'The INSERT fails the CHECK', 'Returns 0'], 0, '1', 'A CHECK fails only when its condition is false; for NULL it is unknown, so the row is accepted.'),
    explain('Rejecting bad writes', 'NOT NULL, UNIQUE, PRIMARY KEY, CHECK and FOREIGN KEY constraints make PostgreSQL refuse any write that breaks them.', L('CREATE TABLE product (sku text PRIMARY KEY, price int NOT NULL CHECK (price > 0));', "INSERT INTO product VALUES ('lamp', 40);")),
    explain('What a parent delete does', 'A foreign key\'s ON DELETE decides: reject the delete (default), CASCADE to the children, or SET NULL on them.', L('CREATE TABLE parent (id int PRIMARY KEY);', 'CREATE TABLE child (parent_id int REFERENCES parent ON DELETE SET NULL);', 'INSERT INTO parent VALUES (1);', 'INSERT INTO child VALUES (1);', 'DELETE FROM parent;', 'SELECT parent_id IS NULL FROM child;')),
    watch('Step through the snippet: the NULL quantity passes the CHECK, and deleting purchase 1 cascades to its items.'),
    gotcha,
    recap('Constraints reject writes that break invariants.', 'A CHECK lets NULL through; add NOT NULL.', 'ON DELETE: reject, CASCADE or SET NULL.'),
  ],
  'sql-dml': [
    guess('What does the last statement change?', L('CREATE TABLE price (item text, cents int);', "INSERT INTO price VALUES ('pen', 100), ('ink', 300);", 'UPDATE price SET cents = cents * 2;', 'SELECT sum(cents) FROM price;'), ['Only the first row', 'Every row: the sum is 800', 'Nothing without a WHERE'], 1, '800', 'An UPDATE without WHERE changes every row.'),
    explain('RETURNING', 'INSERT, UPDATE and DELETE can report the affected rows with RETURNING, saving a second query.', L('CREATE TABLE task (id int, done boolean);', 'INSERT INTO task VALUES (1, false), (2, false);', 'UPDATE task SET done = true WHERE id = 2 RETURNING id, done;')),
    explain('Upsert', 'INSERT … ON CONFLICT (key) DO UPDATE turns a duplicate-key insert into an update, using EXCLUDED for the proposed row. DO NOTHING skips it.', L('CREATE TABLE counter (key text PRIMARY KEY, n int);', "INSERT INTO counter VALUES ('a', 1);", "INSERT INTO counter VALUES ('a', 1) ON CONFLICT (key) DO UPDATE SET n = counter.n + EXCLUDED.n RETURNING n;")),
    watch('Step through the snippet: the upsert updates b and inserts c, and RETURNING shows both.'),
    gotcha,
    recap('UPDATE and DELETE affect every row their WHERE matches (all, without one).', 'RETURNING reports the affected rows.', 'ON CONFLICT makes an atomic upsert.'),
  ],
  'sql-views': [
    guess('What does the last query return?', L('CREATE TABLE t (n int);', 'INSERT INTO t VALUES (1);', 'CREATE VIEW v AS SELECT count(*) AS c FROM t;', 'INSERT INTO t VALUES (2);', 'SELECT c FROM v;'), ['1', '2', '0'], 1, '2', 'A view stores the query, not the result: reading it runs the query on today\'s rows.'),
    explain('Views', 'A view is a named query. Reading it always reflects the current table rows.', L('CREATE TABLE t (n int);', 'CREATE VIEW big AS SELECT n FROM t WHERE n > 10;', 'INSERT INTO t VALUES (5), (50);', 'SELECT * FROM big;')),
    explain('Materialized views', 'A materialized view stores the result at creation and changes only on REFRESH, so reads are fast but can be stale.', L('CREATE TABLE t (n int);', 'INSERT INTO t VALUES (1);', 'CREATE MATERIALIZED VIEW m AS SELECT count(*) AS c FROM t;', 'INSERT INTO t VALUES (2);', 'SELECT c FROM m;', 'REFRESH MATERIALIZED VIEW m;', 'SELECT c FROM m;')),
    watch('Step through the snippet: after the UPDATE, the view counts 2 but the materialized view still says 30.'),
    gotcha,
    recap('A view stores a query and re-runs it.', 'A materialized view stores a result until REFRESH.', 'Simple views can be written to; WITH CHECK OPTION guards their filter.'),
  ],
  'sql-jsonb': [
    guess('What does the last query return?', L("SELECT '{\"a\": {\"b\": 1}}'::jsonb -> 'a' ->> 'b', '{\"a\": 1}'::jsonb ->> 'z';"), ['1 and an error', '1 and ∅ (NULL)', '"1" and "z"'], 1, '1|∅', '`->>` returns text; a missing key gives NULL rather than an error.'),
    explain('-> and ->>', '`->` returns jsonb, so you can keep going; `->>` returns text, ready to compare with strings.', "SELECT '{\"user\": {\"name\": \"Ada\"}}'::jsonb -> 'user' AS obj, '{\"user\": {\"name\": \"Ada\"}}'::jsonb -> 'user' ->> 'name' AS name;"),
    explain('Containment', '`a @> b` is true when `a` contains everything in `b`. A GIN index on the column speeds it up.', L('CREATE TABLE doc (id int, body jsonb);', "INSERT INTO doc VALUES (1, '{\"tags\": [\"x\", \"y\"]}'), (2, '{\"tags\": [\"y\"]}');", 'CREATE INDEX doc_body_idx ON doc USING gin (body);', "SELECT id FROM doc WHERE body @> '{\"tags\": [\"x\"]}';")),
    watch('Step through the snippet: only active profiles pass `@>`, and `->>` extracts their tier as text.'),
    gotcha,
    recap('`->` gives jsonb; `->>` gives text.', 'A missing key gives NULL.', '`@>` tests containment and can use a GIN index.'),
  ],
  'sql-migrations': [
    guess('What does the last statement do?', L('CREATE TABLE member (id int);', 'INSERT INTO member VALUES (1);', 'ALTER TABLE member ADD COLUMN nick text NOT NULL;'), ['Adds the column, empty', 'Fails: existing rows would hold NULL', 'Adds it with an empty string'], 1, undefined, 'Existing rows would have NULL in a NOT NULL column, so PostgreSQL refuses.'),
    explain('Additive steps', 'Add the column nullable (or with a DEFAULT), backfill existing rows, then tighten with SET NOT NULL.', L('CREATE TABLE member (id int, email text);', "INSERT INTO member VALUES (1, 'ada@x.io');", 'ALTER TABLE member ADD COLUMN nick text;', "UPDATE member SET nick = split_part(email, '@', 1);", 'ALTER TABLE member ALTER COLUMN nick SET NOT NULL;')),
    explain('Defaults apply later', 'SET DEFAULT only affects rows inserted afterwards; existing rows keep their values.', L('CREATE TABLE t (id int, flag boolean);', 'INSERT INTO t VALUES (1, NULL);', 'ALTER TABLE t ALTER COLUMN flag SET DEFAULT false;', 'INSERT INTO t (id) VALUES (2);', 'SELECT id, flag FROM t ORDER BY id;')),
    watch('Step through the snippet: add, backfill, then SET NOT NULL succeeds because every row has a name.'),
    gotcha,
    recap('Migrate in additive steps: add, backfill, tighten.', 'SET DEFAULT affects only new rows.', 'DDL is transactional in PostgreSQL.'),
  ],
  'sql-transactions': [
    guess('What does the last query return?', L('CREATE TABLE t (n int);', 'BEGIN;', 'INSERT INTO t VALUES (1);', 'ROLLBACK;', 'SELECT count(*) FROM t;'), ['1', '0', 'An error'], 1, '0', 'ROLLBACK discards everything since BEGIN.'),
    explain('All or nothing', 'Statements between BEGIN and COMMIT take effect together; ROLLBACK undoes them all.', L('CREATE TABLE account (id int, balance int);', 'INSERT INTO account VALUES (1, 100), (2, 0);', 'BEGIN;', 'UPDATE account SET balance = balance - 40 WHERE id = 1;', 'UPDATE account SET balance = balance + 40 WHERE id = 2;', 'COMMIT;', 'SELECT sum(balance) FROM account;')),
    explain('Savepoints', 'A SAVEPOINT marks a point inside a transaction; ROLLBACK TO it undoes only the later work.', L('CREATE TABLE t (n int);', 'BEGIN;', 'INSERT INTO t VALUES (1);', 'SAVEPOINT s;', 'INSERT INTO t VALUES (2);', 'ROLLBACK TO s;', 'COMMIT;', 'SELECT n FROM t;')),
    watch('Step through the snippet: the transfer commits together, and only the +5 after the savepoint is undone.'),
    gotcha,
    recap('BEGIN … COMMIT applies changes together.', 'ROLLBACK discards them; ROLLBACK TO undoes to a savepoint.', 'READ COMMITTED: each statement sees what was committed before it.'),
  ],
  'sql-locks': [
    reasoned(
      'Two sessions both run `SELECT balance` (100), each subtracts 10 in application code and writes back 90. What is the final balance?',
      ['80', '90', '100'],
      1,
      'Both wrote 90 based on the same read: one update is lost. `SELECT … FOR UPDATE` would make the second session wait and read 90.',
      'Lost update under READ COMMITTED without row locks (PostgreSQL docs, Explicit Locking).',
    ),
    explain('Locking what you read', 'SELECT … FOR UPDATE locks the returned rows until the transaction ends; other writers and lockers of those rows wait.', L('CREATE TABLE account (id int, balance int);', 'INSERT INTO account VALUES (1, 100);', 'BEGIN;', 'SELECT balance FROM account WHERE id = 1 FOR UPDATE;', 'UPDATE account SET balance = 90 WHERE id = 1;', 'COMMIT;')),
    explain('Or compute in the UPDATE', 'A single UPDATE that computes from the current value, like `balance = balance - 10`, is safe without an explicit lock.', L('CREATE TABLE account (id int, balance int);', 'INSERT INTO account VALUES (1, 100);', 'UPDATE account SET balance = balance - 10 WHERE id = 1 RETURNING balance;')),
    watch('Step through the snippet: the FOR UPDATE read holds row 1 until COMMIT, and the UPDATE computes from the current balance.'),
    gotcha,
    recap('Plain SELECT takes no row lock.', 'Read-decide-write needs FOR UPDATE (or an atomic UPDATE).', 'Lock rows in a consistent order to avoid deadlocks.'),
  ],
  'sql-indexes': [
    reasoned(
      'There is an index on `email`. Can `WHERE lower(email) = \'ada@x.io\'` use it?',
      ['Yes, always', 'No: the predicate is on lower(email), not email', 'Only with LIMIT'],
      1,
      'An index stores the indexed expression. A query on a different expression needs an index on that expression, such as `(lower(email))`.',
      'PostgreSQL docs (Indexes on Expressions).',
    ),
    explain('What an index is', 'An index is a separate sorted structure that finds rows by the indexed expression without reading the whole table. Every write must update it too.', L('CREATE TABLE member (id int, email text);', 'CREATE INDEX member_email_idx ON member (email);', 'CREATE INDEX member_email_lower_idx ON member (lower(email));')),
    explain('Reading a plan', 'EXPLAIN shows how PostgreSQL will run a query: a Seq Scan reads every row, an Index Scan uses an index.', L('CREATE TABLE t (n int);', 'INSERT INTO t SELECT generate_series(1, 1000);', 'CREATE INDEX t_n_idx ON t (n);', 'ANALYZE t;', 'EXPLAIN (COSTS OFF) SELECT * FROM t WHERE n = 5;')),
    watch('Step through the snippet: with sequential scans switched off, EXPLAIN shows the composite index being used for `member_id = 7`.'),
    gotcha,
    recap('Indexes find rows by their indexed expression.', 'Composite indexes need their leading columns in the predicate.', 'EXPLAIN shows the chosen access path.'),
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
    explain('Trigger functions', 'A trigger function returns `trigger`. In a BEFORE row trigger it may change `NEW`, and returning `NEW` stores the row.', L('CREATE TABLE t (name text);', 'CREATE FUNCTION tidy() RETURNS trigger LANGUAGE plpgsql AS $$', 'BEGIN', '  NEW.name := trim(NEW.name);', '  RETURN NEW;', 'END;', '$$;', 'CREATE TRIGGER t_tidy BEFORE INSERT ON t FOR EACH ROW EXECUTE FUNCTION tidy();', "INSERT INTO t VALUES ('  Ada  ');", 'SELECT name FROM t;')),
    explain('Before and after', 'BEFORE triggers can change or skip the row; AFTER triggers see the finished change and their return value is ignored. FOR EACH ROW runs once per affected row.'),
    watch('Step through the snippet: the insert leaves `updated_at` out, and the trigger fills it in before the row is stored.'),
    gotcha,
    recap('Triggers run a function on INSERT, UPDATE or DELETE.', 'BEFORE row triggers return NEW to store, NULL to skip.', 'Row triggers run once per row.'),
  ],
  'sql-rls': [
    reasoned(
      'RLS is enabled on a table, and no policy exists yet. What does a role that is subject to RLS see?',
      ['Every row', 'No rows', 'An error on every query'],
      1,
      'With RLS on and no policy allowing them, rows are hidden: the default is deny.',
      'PostgreSQL docs (Row Security Policies): if no policy exists, a default-deny policy is used.',
    ),
    explain('Two layers', 'GRANT decides whether a role may use a table at all. Row-level security then decides which rows it sees (USING) and may write (WITH CHECK).'),
    explain('Owners and superusers', 'Superusers and, by default, the table owner bypass RLS. Test policies with the role your application really uses, or add FORCE ROW LEVEL SECURITY.'),
    // CREATE ROLE is cluster-wide: on the build's shared server the role exists from the lesson's own check; the
    // app runs each snippet on a fresh database.
    { ...watch('Step through the snippet: as `note_reader` with user 2, the policy filters out note 1.'), allowError: true },
    gotcha,
    recap('GRANT controls table access; RLS filters rows.', 'No matching policy means no rows.', 'Owners bypass RLS unless it is forced.'),
  ],
  'sql-app': [
    guess('What does the last statement return?', L('CREATE TABLE t (name text);', "INSERT INTO t VALUES ('x'' OR ''1''=''1'), ('a');", 'PREPARE find(text) AS SELECT count(*) FROM t WHERE name = $1;', "EXECUTE find('a'' OR ''1''=''1');"), ['2: the injection matched every row', '0: the whole text is compared as one value', 'An error'], 1, '0', 'A parameter is always a value: the quote characters are just part of the text, never SQL.'),
    explain('Placeholders', 'The SQL text and its values travel separately: `$1` is filled by the driver as a value, so it can\'t change the query\'s structure. Placeholders can\'t stand for table or column names.', L('CREATE TABLE t (id int, name text);', "INSERT INTO t VALUES (1, 'Ada');", 'PREPARE by_id(int) AS SELECT name FROM t WHERE id = $1;', 'EXECUTE by_id(1);')),
    explain('Avoiding N+1', 'One query per parent row costs a round trip each. Fetch the children for all parents at once with `= ANY($1)` or a join.', L('CREATE TABLE p (member_id int, id int);', 'INSERT INTO p VALUES (7, 1), (9, 2), (7, 3);', 'PREPARE of(int[]) AS SELECT member_id, id FROM p WHERE member_id = ANY($1) ORDER BY member_id, id;', 'EXECUTE of(ARRAY[7, 9]);')),
    watch('Step through the snippet: the first prepared query runs once per member, the second fetches both members in one go.'),
    gotcha,
    recap('Parameters are values, never SQL.', 'Identifiers can\'t be parameters: allowlist them.', 'Batch related reads to avoid N+1; group writes in a transaction.'),
  ],
};
