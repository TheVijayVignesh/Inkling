// SQL Chapter 3 · Designing data (scope B rework, 2026-10-14). Assumes SQL Chapters 0–2. Each lesson teaches everything
// its checks use; every guess and example runs on PostgreSQL (and PGlite) through build-stage1.mjs, and every result
// (or error) the text quotes is the example's verified outcome. Facts follow the PostgreSQL documentation.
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
/** An explanation whose example runs and gives `output` (rows as a|b, NULL as ∅), or `{ output, error }` when its last statement fails. */
const explain = (title, text, code, output) => ({ kind: 'explain', title, text, code, verify: typeof output === 'string' ? { output } : output });
const watch = (text) => ({ kind: 'watch', text });
const gotcha = (text) => ({ kind: 'gotcha', ...(text ? { text } : {}) });
const recap = (...points) => ({ kind: 'recap', points });
const pg = (page, title) => ({ title: `PostgreSQL docs: ${title}`, url: `https://www.postgresql.org/docs/current/${page}.html` });

export const sources = {
  'sql-relations': [pg('ddl-constraints', 'Constraints (keys)'), pg('tutorial-fk', 'Tutorial: Foreign Keys'), pg('queries-table-expressions', 'Joined Tables (USING)')],
  'sql-constraints': [pg('ddl-constraints', 'Constraints'), pg('ddl-default', 'Default Values'), pg('datatype-enum', 'Enumerated Types'), pg('sql-createdomain', 'CREATE DOMAIN')],
  'sql-dml': [pg('dml-update', 'Updating Data'), pg('dml-returning', 'Returning Data from Modified Rows'), pg('sql-insert', 'INSERT (ON CONFLICT)'), pg('sql-update', 'UPDATE (FROM)')],
  'sql-views': [pg('tutorial-views', 'Tutorial: Views'), pg('sql-createview', 'CREATE VIEW (updatable views, CHECK OPTION)'), pg('rules-materializedviews', 'Materialized Views'), pg('sql-refreshmaterializedview', 'REFRESH MATERIALIZED VIEW')],
  'sql-jsonb': [pg('datatype-json', 'JSON Types (containment, indexing)'), pg('functions-json', 'JSON Functions and Operators'), pg('indexes-expressional', 'Indexes on Expressions')],
  'sql-migrations': [pg('ddl-alter', 'Modifying Tables'), pg('sql-altertable', 'ALTER TABLE (rewrites, NOT VALID)'), pg('ddl-identity-columns', 'Identity Columns'), pg('functions-sequence', 'Sequence Functions (setval)')],
};

export default {
  'sql-relations': [
    guess('What does the last statement do?', L('CREATE TABLE member (id int PRIMARY KEY);', 'CREATE TABLE purchase (id int PRIMARY KEY, member_id int REFERENCES member);', 'INSERT INTO member VALUES (1);', 'INSERT INTO purchase VALUES (10, 2);'), ['Inserts the purchase', 'Fails: member 2 does not exist', 'Inserts it with member_id NULL'], 1, undefined, 'The foreign key makes PostgreSQL reject a reference to a member that isn\'t there.'),
    explain(
      'Keys name a row',
      'A primary key is the column whose value names one row, like an id. `PRIMARY KEY` makes the database refuse NULL there and refuse a second row with the same value. A key can be several columns together, written `PRIMARY KEY (student_id, course_id)`: then only the pair must be new, so student 1 may take courses 101 and 102, but not 101 twice: the example\'s last INSERT fails with duplicate key value violates unique constraint "enrol_pkey". Choose the columns that really identify one row.',
      L('CREATE TABLE enrol (student_id int, course_id int,', '  PRIMARY KEY (student_id, course_id));', 'INSERT INTO enrol VALUES (1, 101), (1, 102), (2, 101);', 'SELECT count(*) FROM enrol;', 'INSERT INTO enrol VALUES (1, 101);'),
      { output: '3', error: 'duplicate key value violates unique constraint "enrol_pkey"' },
    ),
    explain(
      'UNIQUE: other facts that must not repeat',
      'A primary key only stops repeats of itself. Two members with ids 1 and 2 could still share an email, unless that column says otherwise. `UNIQUE` on a column refuses a second row with the same value there, and `NOT NULL` refuses a missing one. `UNIQUE (a, b)`, written after the columns, applies to the pair, as a composite key does. In the example the second INSERT has a new id but a used email, so it fails with violates unique constraint "member_email_key". `bigint`, which you\'ll see in the lesson snippet, is an int that holds much larger numbers.',
      L('CREATE TABLE member (id int PRIMARY KEY, email text NOT NULL UNIQUE);', "INSERT INTO member VALUES (1, 'ada@x.io');", "INSERT INTO member VALUES (2, 'ada@x.io');"),
      { output: '', error: 'violates unique constraint "member_email_key"' },
    ),
    explain(
      'Foreign keys point at a row',
      'A foreign key is a column that holds another table\'s key, so a purchase can say which member made it. `member_id int REFERENCES member` declares it, pointing at member\'s primary key (`REFERENCES member(id)` names the column). The database then refuses a member_id that no member has: violates foreign key constraint. NULL is allowed and points at nothing, unless the column is also NOT NULL. Deleting a member who still has purchases is refused too, so the references can never dangle.',
      L('CREATE TABLE member (id int PRIMARY KEY, name text);', 'CREATE TABLE purchase (id int PRIMARY KEY, member_id int REFERENCES member);', "INSERT INTO member VALUES (1, 'Ada');", 'INSERT INTO purchase VALUES (10, 1), (11, NULL);', 'SELECT id, member_id FROM purchase ORDER BY id;', 'INSERT INTO purchase VALUES (12, 2);'),
      { output: '10|1\n11|∅', error: 'violates foreign key constraint "purchase_member_id_fkey"' },
    ),
    explain(
      'Deleting a parent: ON DELETE CASCADE',
      'The row a foreign key points at is the parent and the pointing row the child. By default a parent with children can\'t be deleted. `REFERENCES invoice ON DELETE CASCADE` changes that: deleting a parent also deletes every child that points at it. Only real references count: a child whose key is NULL points at no parent and stays. In the example invoice 1 has two lines, which disappear with it; line 3 (invoice 2) and line 4 (NULL) remain. The Constraints lesson shows the other choices.',
      L('CREATE TABLE invoice (id int PRIMARY KEY);', 'CREATE TABLE line (id int PRIMARY KEY,', '  invoice_id int REFERENCES invoice ON DELETE CASCADE);', 'INSERT INTO invoice VALUES (1), (2);', 'INSERT INTO line VALUES (1, 1), (2, 1), (3, 2), (4, NULL);', 'DELETE FROM invoice WHERE id = 1;', 'SELECT id FROM line ORDER BY id;'),
      '3\n4',
    ),
    explain(
      'Each fact in one place',
      'If every order row copied its customer\'s city, a customer who moves would need every copy changed, and updating only one leaves the rows disagreeing. Storing each fact once is called normalisation: the city lives in one customer row, and orders hold the customer\'s key. A handy test for the usual target, third normal form: each non-key column describes the key, the whole key and nothing else. Copying a value on purpose (denormalising) can speed up reads, but then you must keep every copy equal. A join brings the tables together: `JOIN member m USING (member_id)` is like `ON p.member_id = m.member_id`, except that `SELECT *` shows the shared column once.',
      L('CREATE TABLE member (member_id int PRIMARY KEY, name text);', 'CREATE TABLE purchase (purchase_id int PRIMARY KEY,', '  member_id int REFERENCES member);', "INSERT INTO member VALUES (1, 'Ada'), (2, 'Bo');", 'INSERT INTO purchase VALUES (10, 1), (11, 2), (12, 1);', 'SELECT p.purchase_id, m.name', 'FROM purchase p JOIN member m USING (member_id)', 'ORDER BY p.purchase_id;'),
      '10|Ada\n11|Bo\n12|Ada',
    ),
    explain(
      'Many-to-many: a junction table',
      'A student takes many courses and a course has many students. One foreign key can\'t hold that, and a column of comma-separated ids can be neither checked nor joined. Add a junction table with one row per pair: two foreign keys that together are the primary key, so both sides must exist and no pair repeats. One-to-many needs only a foreign key on the many side; many-to-many needs a junction table. A key made of data the rows already have, like this pair, is a natural key; an id the database numbers for you is a surrogate key (the Migrations lesson shows it). To read the pairs, join through `enrol` with USING twice.',
      L('CREATE TABLE student (student_id int PRIMARY KEY, name text);', 'CREATE TABLE course (course_id int PRIMARY KEY, title text);', 'CREATE TABLE enrol (student_id int REFERENCES student, course_id int REFERENCES course,', '  PRIMARY KEY (student_id, course_id));', "INSERT INTO student VALUES (1, 'Ana'), (2, 'Bo');", "INSERT INTO course VALUES (10, 'Art'), (20, 'Biology');", 'INSERT INTO enrol VALUES (1, 10), (1, 20), (2, 20);', 'SELECT s.name, c.title FROM enrol JOIN student s USING (student_id)', '  JOIN course c USING (course_id) ORDER BY s.name, c.title;', 'INSERT INTO enrol VALUES (1, 10);'),
      { output: 'Ana|Art\nAna|Biology\nBo|Biology', error: 'violates unique constraint "enrol_pkey"' },
    ),
    watch('Run the statements one at a time: two CREATE TABLEs (purchase\'s `CHECK (total >= 0)` refuses negative totals; the Constraints lesson covers it), INSERT 2 twice, then the SELECT: ada@x.io|25.00 and ada@x.io|8.50. The email is stored once, and both purchases point at it by key.'),
    gotcha('A key only guarantees what it covers. A primary key on id does not stop the same email, or the same student and course, being stored twice: declare UNIQUE, or make the key the columns that identify one row.'),
    recap('A primary key names one row: never NULL, never repeated; it can span several columns.', 'UNIQUE stops repeats in other columns; a foreign key (REFERENCES) must point at an existing row, and NULL points at nothing.', 'Store each fact once and join to read it; USING (col) shows the shared column once.', 'Many-to-many needs a junction table: two foreign keys that are together the primary key.'),
  ],
  'sql-constraints': [
    guess('What does the last statement do?', L('CREATE TABLE stock (qty int CHECK (qty >= 0));', 'INSERT INTO stock VALUES (NULL);', 'SELECT count(*) FROM stock;'), ['Returns 1: the NULL passed the CHECK', 'The INSERT fails the CHECK', 'Returns 0'], 0, '1', 'A CHECK fails only when its condition is false; for NULL it is unknown, so the row is accepted.'),
    explain(
      'Rules the database enforces',
      'A constraint is a rule on a table that the database checks on every INSERT and UPDATE; a write that breaks it fails with an error and changes nothing, even a many-row INSERT in which only one row is bad. You have met NOT NULL, UNIQUE, PRIMARY KEY and REFERENCES. `CHECK (condition)` adds your own rule: here a price must be above 0. A CHECK refuses a row only when its condition is false. For a NULL price, `price > 0` is unknown, not false, so the row is accepted: item B gets in with no price. In the last INSERT, D breaks the rule, so C is not stored either.',
      L('CREATE TABLE item (sku text PRIMARY KEY, price int CHECK (price > 0));', "INSERT INTO item VALUES ('A', 4), ('B', NULL);", 'SELECT sku, price FROM item ORDER BY sku;', "INSERT INTO item VALUES ('C', 5), ('D', 0);"),
      { output: 'A|4\nB|∅', error: 'violates check constraint "item_price_check"' },
    ),
    explain(
      'DEFAULT fills in what you leave out',
      '`qty int NOT NULL DEFAULT 0` gives qty the value 0 whenever an INSERT leaves the column out, as with item A, which names only sku and price. A column with no DEFAULT gets NULL when left out, like item B\'s price. A DEFAULT is used only when the column is missing from the INSERT: writing NULL yourself is a value, it is not replaced, and here it fails NOT NULL with null value in column "qty" ... violates not-null constraint.',
      L('CREATE TABLE item (sku text PRIMARY KEY, price int, qty int NOT NULL DEFAULT 0);', "INSERT INTO item (sku, price) VALUES ('A', 4);", "INSERT INTO item (sku, qty) VALUES ('B', 2);", 'SELECT sku, price, qty FROM item ORDER BY sku;', "INSERT INTO item VALUES ('C', 3, NULL);"),
      { output: 'A|4|0\nB|∅|2', error: 'violates not-null constraint' },
    ),
    explain(
      'What UNIQUE counts as the same',
      'UNIQUE compares values exactly. Text is case-sensitive, so \'SAVE10\' and \'save10\' are different, and so is \'SAVE10 \' with a trailing space. NULLs never count as equal, because each is unknown, so a UNIQUE column can hold many NULLs (`UNIQUE NULLS NOT DISTINCT`, PostgreSQL 15 and later, makes them collide). In the example four rows go in, two of them NULL; only a second \'SAVE10\' is refused. `UNIQUE (a, b)` compares the pair: (\'x\', 1) and (\'x\', 2) can coexist, (\'x\', 1) twice cannot, and a pair holding a NULL never collides. To refuse codes that differ only in case, index `lower(code)` (Chapter 4).',
      L('CREATE TABLE coupon (id int PRIMARY KEY, code text UNIQUE);', "INSERT INTO coupon VALUES (1, 'SAVE10'), (2, NULL), (3, NULL), (4, 'save10');", 'SELECT count(*) FROM coupon;', "INSERT INTO coupon VALUES (5, 'SAVE10');"),
      { output: '4', error: 'violates unique constraint "coupon_code_key"' },
    ),
    explain(
      'ON DELETE and ON UPDATE: what the children do',
      'A foreign key also says what happens to its children when the parent row is deleted. With nothing written, the delete is refused while children still point at the parent (violates foreign key constraint); `ON DELETE RESTRICT` refuses too (they differ only for a constraint declared `DEFERRABLE INITIALLY DEFERRED`: the default is then checked at COMMIT, so a transaction may insert a child before its parent, while RESTRICT still refuses at once). `CASCADE` deletes the children with it, `SET NULL` keeps them with a NULL key, `SET DEFAULT` with the column\'s default. `ON UPDATE` takes the same words. In the example deleting club 1 sets member 1\'s club to NULL and deletes events 1 and 2.',
      L('CREATE TABLE club (id int PRIMARY KEY);', 'CREATE TABLE member (id int PRIMARY KEY,', '  club_id int REFERENCES club ON DELETE SET NULL);', 'CREATE TABLE event (id int PRIMARY KEY,', '  club_id int REFERENCES club ON DELETE CASCADE);', 'INSERT INTO club VALUES (1), (2);', 'INSERT INTO member VALUES (1, 1), (2, 2);', 'INSERT INTO event VALUES (1, 1), (2, 1), (3, 2);', 'DELETE FROM club WHERE id = 1;', 'SELECT id, club_id FROM member ORDER BY id;', 'SELECT id FROM event;'),
      '1|∅\n2|2\n3',
    ),
    explain(
      'Adding a rule to a table that has rows',
      '`ALTER TABLE t ADD CONSTRAINT name rule` adds a rule later; the name lets `DROP CONSTRAINT name` remove it. The rule can be `UNIQUE (a, b)`, a foreign key, or a CHECK over several columns of the row: `CHECK (verdict <> \'decline\' OR note IS NOT NULL)` means a decline must carry a note. PostgreSQL first tests every existing row; if one breaks the rule, the ALTER fails and the table is unchanged. Here the UNIQUE is added, but Bo\'s decline has no note, so the CHECK is refused. A foreign key does not index its column for you: add an index when you join or delete by it often (Chapter 4).',
      L('CREATE TABLE review (id int PRIMARY KEY, app_id int, reviewer text, verdict text, note text);', "INSERT INTO review VALUES (1, 7, 'ana', 'accept', NULL), (2, 7, 'bo', 'decline', NULL);", 'ALTER TABLE review ADD CONSTRAINT one_per_reviewer UNIQUE (app_id, reviewer);', 'SELECT count(*) FROM review;', "ALTER TABLE review ADD CONSTRAINT decline_needs_note CHECK (verdict <> 'decline' OR note IS NOT NULL);"),
      { output: '2', error: 'violated by some row' },
    ),
    explain(
      'Enums and domains: a fixed set of values',
      '`CREATE TYPE level AS ENUM (\'low\', \'mid\', \'high\')` makes a type for a column that holds one of a few labels. Labels sort in the order listed, not alphabetically, so `lvl >= \'mid\'` means mid or high, and a label not in the list is refused. `ALTER TYPE level ADD VALUE \'urgent\' AFTER \'mid\'` adds one, but a label can\'t be removed or reordered later; you would rebuild the type. A `CHECK (lvl IN (...))` is easier to change but has no order. A domain, `CREATE DOMAIN pct AS int CHECK (VALUE BETWEEN 0 AND 100)`, is a named type with a rule built in, reused by any column; VALUE stands for the value tested.',
      L("CREATE TYPE level AS ENUM ('low', 'mid', 'high');", 'CREATE DOMAIN pct AS int CHECK (VALUE BETWEEN 0 AND 100);', 'CREATE TABLE task (id int PRIMARY KEY, lvl level, done pct);', "INSERT INTO task VALUES (1, 'high', 100), (2, 'low', 40), (3, 'mid', 0);", "SELECT id FROM task WHERE lvl >= 'mid' ORDER BY id;", 'SELECT lvl FROM task ORDER BY lvl;', "ALTER TYPE level ADD VALUE 'urgent' AFTER 'mid';", "INSERT INTO task VALUES (4, 'bogus', 5);"),
      { output: '1\n3\nlow\nmid\nhigh', error: 'invalid input value for enum level' },
    ),
    watch('Run the statements one at a time. The INSERT of three items succeeds, the NULL qty included: its CHECK is unknown, not false. Deleting purchase 1 cascades to both of its items, so the SELECT shows only 2|5.'),
    gotcha('`CHECK (qty > 0)` on its own still lets NULL in, because the check is unknown rather than false. Add NOT NULL when the value must be present.'),
    recap('A write that breaks a constraint fails and changes nothing, however many rows it carries.', 'CHECK refuses only false, so NULL passes unless the column is NOT NULL; DEFAULT fills a column left out, never an explicit NULL.', 'UNIQUE (a, b) compares the pair. ON DELETE and ON UPDATE: refuse (default), RESTRICT, CASCADE, SET NULL, SET DEFAULT. DEFERRABLE INITIALLY DEFERRED checks at COMMIT.', 'ADD CONSTRAINT adds a rule later; an ENUM or a DOMAIN is a type with its allowed values built in.'),
  ],
  'sql-dml': [
    guess('What does the last statement change?', L('CREATE TABLE price (item text, cents int);', "INSERT INTO price VALUES ('pen', 100), ('ink', 300);", 'UPDATE price SET cents = cents * 2;', 'SELECT sum(cents) FROM price;'), ['Only the first row', 'Every row: the sum is 800', 'Nothing without a WHERE'], 1, '800', 'An UPDATE without WHERE changes every row.'),
    explain(
      'UPDATE and DELETE',
      '`UPDATE table SET col = expression WHERE condition` changes the rows whose condition is true, and only those; without WHERE it changes every row. The expression is worked out per row from the old values, so `cents = cents + 10` adds 10 to each matched row. `DELETE FROM table WHERE condition` removes the matching rows. In the example pen (100) and pad (50) are under 200 and get 10 more; ink (300) keeps its price; then the DELETE removes ink.',
      L('CREATE TABLE price (item text, cents int);', "INSERT INTO price VALUES ('pen', 100), ('ink', 300), ('pad', 50);", 'UPDATE price SET cents = cents + 10 WHERE cents < 200;', "DELETE FROM price WHERE item = 'ink';", 'SELECT item, cents FROM price ORDER BY item;'),
      'pad|60\npen|110',
    ),
    explain(
      'RETURNING shows what changed',
      'An INSERT, UPDATE or DELETE normally reports only a count, such as UPDATE 1. Add `RETURNING columns` and it also returns the rows it touched, like a SELECT: the new values for INSERT and UPDATE, the removed values for DELETE. That saves a second query, for example to read a value the database filled in, such as a DEFAULT. In the example the UPDATE returns pen|110, the new price, and the DELETE returns the row it removed, ink|300. Inside a WITH, as in the last chapter, RETURNING is how one statement hands its rows to the next.',
      L('CREATE TABLE price (item text, cents int);', "INSERT INTO price VALUES ('pen', 100), ('ink', 300);", "UPDATE price SET cents = cents + 10 WHERE item = 'pen' RETURNING item, cents;", "DELETE FROM price WHERE item = 'ink' RETURNING item, cents;"),
      'pen|110\nink|300',
    ),
    explain(
      'UPDATE with values from another table',
      '`UPDATE item SET price = new_price.price FROM new_price WHERE new_price.sku = item.sku` joins item to a second table. The WHERE is the join condition: each item row is updated with the values of the new_price row that matches it, and items with no match are left alone, like ink here. Without that condition every item matches every new_price row. If one target row matches several rows, the database uses one of them, and which one is not defined, so make sure each target matches at most once.',
      L('CREATE TABLE item (sku text PRIMARY KEY, price int);', 'CREATE TABLE new_price (sku text, price int);', "INSERT INTO item VALUES ('pen', 3), ('ink', 8), ('pad', 5);", "INSERT INTO new_price VALUES ('pen', 4), ('pad', 6);", 'UPDATE item SET price = new_price.price', 'FROM new_price WHERE new_price.sku = item.sku;', 'SELECT sku, price FROM item ORDER BY sku;'),
      'ink|8\npad|6\npen|4',
    ),
    explain(
      'INSERT ... SELECT: rows from a query',
      'Instead of a VALUES list, an INSERT can take its rows from any SELECT, as `moved` fed `done` in the WITH lesson. Name the target columns after the table and select the same number of columns in the same order; a column you leave out gets its DEFAULT, or NULL. The SELECT may filter, compute, join or aggregate. With a data-modifying WITH, `WITH gone AS (DELETE ... RETURNING id) INSERT ... SELECT id FROM gone` moves rows in one statement. Here the two ok jobs are copied with a computed outcome, then the bad job is removed and logged as DROPPED.',
      L('CREATE TABLE job (id int PRIMARY KEY, state text);', 'CREATE TABLE job_log (job_id int, outcome text, note text);', "INSERT INTO job VALUES (1, 'ok'), (2, 'bad'), (3, 'ok');", 'INSERT INTO job_log (job_id, outcome)', "SELECT id, upper(state) FROM job WHERE state = 'ok';", "WITH gone AS (DELETE FROM job WHERE state = 'bad' RETURNING id)", "INSERT INTO job_log (job_id, outcome) SELECT id, 'DROPPED' FROM gone;", 'SELECT job_id, outcome, note FROM job_log ORDER BY job_id;'),
      '1|OK|∅\n2|DROPPED|∅\n3|OK|∅',
    ),
    explain(
      'Insert or skip: ON CONFLICT DO NOTHING',
      'Inserting a key that already exists fails with duplicate key value, and the whole statement changes nothing. `ON CONFLICT (key) DO NOTHING` changes that: rows whose key exists are skipped, and the others are inserted (the `(key)` may be left out here). With RETURNING, only the rows really inserted come back. In the example theme already exists and keeps its value dark; tz is new, so RETURNING gives just tz.',
      L('CREATE TABLE setting (key text PRIMARY KEY, val text);', "INSERT INTO setting VALUES ('theme', 'dark');", "INSERT INTO setting VALUES ('theme', 'light'), ('tz', 'UTC')", 'ON CONFLICT (key) DO NOTHING RETURNING key;', 'SELECT key, val FROM setting ORDER BY key;'),
      'tz\ntheme|dark\ntz|UTC',
    ),
    explain(
      'Insert or update: ON CONFLICT DO UPDATE',
      '`ON CONFLICT (key) DO UPDATE SET ...` updates the existing row instead, in the same statement; this is called an upsert. Here the target is required: the columns of a unique key, such as `(path)`. In the SET, `EXCLUDED` is the row you tried to insert and the table\'s name is the row already stored. `SET hits = counter.hits + EXCLUDED.hits` adds them: /home becomes 6, /shop is inserted, and RETURNING reports both. An optional `WHERE` after the SET updates only when it is true: the second statement offers 3 hits, which is not above 6, so nothing changes and no row returns.',
      L('CREATE TABLE counter (path text PRIMARY KEY, hits int);', "INSERT INTO counter VALUES ('/home', 5);", "INSERT INTO counter VALUES ('/home', 1), ('/shop', 1)", 'ON CONFLICT (path)', 'DO UPDATE SET hits = counter.hits + EXCLUDED.hits', 'RETURNING path, hits;', "INSERT INTO counter VALUES ('/home', 3)", 'ON CONFLICT (path) DO UPDATE SET hits = EXCLUDED.hits', 'WHERE EXCLUDED.hits > counter.hits RETURNING path;'),
      '/home|6\n/shop|1',
    ),
    watch('Run the statements one at a time. The upsert tries b and c: b exists, so DO UPDATE sets its val to the proposed 20; c is new and is inserted. RETURNING reports b|20 and c|3.'),
    gotcha('One upsert may not hit the same stored row twice: `VALUES (\'red\', 1), (\'red\', 1) ON CONFLICT (word) DO UPDATE ...` fails with ON CONFLICT DO UPDATE command cannot affect row a second time. Combine the repeats first, for example with GROUP BY in an INSERT ... SELECT. Likewise, in an UPDATE ... FROM a target row that matches several source rows is updated from just one of them, which one being undefined.'),
    recap('UPDATE changes the rows its WHERE matches (every row without one); UPDATE ... FROM joins another table.', 'RETURNING reports the rows a write touched: new values, or the removed ones for DELETE.', 'INSERT ... SELECT copies rows from a query; with WITH ... DELETE ... RETURNING it moves them.', 'ON CONFLICT DO NOTHING skips; DO UPDATE (target required) upserts, EXCLUDED being the proposed row.'),
  ],
  'sql-views': [
    guess('What does the last query return?', L('CREATE TABLE t (n int);', 'INSERT INTO t VALUES (1);', 'CREATE VIEW v AS SELECT count(*) AS c FROM t;', 'INSERT INTO t VALUES (2);', 'SELECT c FROM v;'), ['1', '2', '0'], 1, '2', 'A view stores the query, not the result: reading it runs the query on today\'s rows.'),
    explain(
      'A view is a saved query',
      '`CREATE VIEW name AS SELECT ...` stores a query under a name. You then read it like a table, but it holds no rows: each time you read it, PostgreSQL runs the saved query on the table as it is now. So a view is never out of date. In the example `open_task` first shows draft. Then plan is added and draft is marked done, and the same view now shows plan: nobody had to update it.',
      L('CREATE TABLE task (id int PRIMARY KEY, title text, done boolean);', "INSERT INTO task VALUES (1, 'draft', false), (2, 'ship', true);", 'CREATE VIEW open_task AS SELECT id, title FROM task WHERE NOT done;', 'SELECT title FROM open_task;', "INSERT INTO task VALUES (3, 'plan', false);", 'UPDATE task SET done = true WHERE id = 1;', 'SELECT title FROM open_task;'),
      'draft\nplan',
    ),
    explain(
      'A materialized view stores the result',
      '`CREATE MATERIALIZED VIEW` runs the query once and stores the rows it returns. Reading it is fast, because nothing is recomputed, but it does not follow later changes: it can be stale. `REFRESH MATERIALIZED VIEW name` runs the query again and replaces the stored rows. In the example the total is stored as 30; after a third sale of 30 it still says 30, and only after the REFRESH does it say 60. Rows added after a refresh are again left out until the next one.',
      L('CREATE TABLE sale (id int, amount int);', 'INSERT INTO sale VALUES (1, 10), (2, 20);', 'CREATE MATERIALIZED VIEW sale_total AS SELECT sum(amount) AS total FROM sale;', 'INSERT INTO sale VALUES (3, 30);', 'SELECT total FROM sale_total;', 'REFRESH MATERIALIZED VIEW sale_total;', 'SELECT total FROM sale_total;'),
      '30\n60',
    ),
    explain(
      'Writing through a view',
      'A simple view, one that reads one table with no DISTINCT, GROUP BY, LIMIT, aggregate, window function or UNION, can also be written to: an INSERT into the view inserts into the table (other views are read-only). Its WHERE does not stop such writes. Bo is inactive, yet inserting him through `active_member` stores him in member, where the view can\'t show him. Add `WITH CHECK OPTION` at the end of CREATE VIEW to refuse rows the view\'s WHERE would hide; Bo\'s insert then fails with new row violates check option for view "active_member".',
      L('CREATE TABLE member (id int PRIMARY KEY, name text, active boolean);', 'CREATE VIEW active_member AS', '  SELECT id, name, active FROM member WHERE active;', "INSERT INTO active_member VALUES (1, 'Ada', true), (2, 'Bo', false);", 'SELECT name FROM member ORDER BY id;', 'SELECT name FROM active_member ORDER BY id;'),
      'Ada\nBo\nAda',
    ),
    explain(
      'Refreshing without blocking readers',
      'A plain REFRESH locks the materialized view, so queries that read it wait until it finishes. `REFRESH MATERIALIZED VIEW CONCURRENTLY` lets them keep reading the old rows meanwhile. It compares the old and new rows, so it needs a unique index on the view: an index is an extra structure the database keeps to find rows by some columns fast (Chapter 4 covers them), and a unique one also refuses repeats. It must be a plain unique index on columns, no expression and no WHERE, that identify each row, here region; one on (region, total) qualifies too. The view must also already hold data (the first refresh is a plain one). Otherwise the refresh fails.',
      L('CREATE TABLE sale (id int, region text, amount int);', "INSERT INTO sale VALUES (1, 'north', 10), (2, 'south', 5);", 'CREATE MATERIALIZED VIEW region_total AS', '  SELECT region, sum(amount) AS total FROM sale GROUP BY region;', 'CREATE UNIQUE INDEX region_total_idx ON region_total (region);', "INSERT INTO sale VALUES (3, 'north', 4);", 'REFRESH MATERIALIZED VIEW CONCURRENTLY region_total;', 'SELECT region, total FROM region_total ORDER BY region;'),
      'north|14\nsouth|5',
    ),
    explain(
      'What a view fixes when you create it',
      'Two things are decided when a view is created. Its columns: `SELECT *` is expanded then, so a column added to the table later is not in the view; the example adds email, and only the table shows it. And whose rights it uses: a view reads its tables with its owner\'s rights (the permissions of whoever created it), not the reader\'s, so it can show rows that the reader\'s own permissions, or row-level security (rules that hide rows per user, Chapter 4), would hide. `WITH (security_invoker = true)`, PostgreSQL 15 and later, makes the view use the reader\'s rights instead.',
      L('CREATE TABLE person (id int PRIMARY KEY, name text);', 'CREATE VIEW person_all AS SELECT * FROM person;', 'CREATE VIEW person_me WITH (security_invoker = true)', '  AS SELECT id, name FROM person;', "INSERT INTO person VALUES (1, 'Ada');", 'ALTER TABLE person ADD COLUMN email text;', 'SELECT * FROM person_all;', 'SELECT * FROM person;'),
      '1|Ada\n1|Ada|∅',
    ),
    watch('Run the statements one at a time. After purchase 2 is marked paid, the view `paid_purchase` re-runs its query and counts 2. The materialized view `paid_total` still returns its stored 30, because nothing refreshed it.'),
    gotcha('A materialized view can be stale between refreshes. When and how it is refreshed is part of whether your results are right.'),
    recap('A view stores a query and re-runs it on every read; its SELECT * is expanded when it is created.', 'A materialized view stores rows and changes only on REFRESH.', 'A simple view can be written to; WITH CHECK OPTION refuses rows it would hide. A view uses its owner\'s rights unless security_invoker is on.', 'REFRESH ... CONCURRENTLY needs a plain unique index, and a view that already holds data.'),
  ],
  'sql-jsonb': [
    guess('What does the last query return?', L("SELECT '{\"a\": {\"b\": 1}}'::jsonb -> 'a' ->> 'b', '{\"a\": 1}'::jsonb ->> 'z';"), ['1 and an error', '1 and ∅ (NULL)', '"1" and "z"'], 1, '1|∅', '`->>` returns text; a missing key gives NULL rather than an error.'),
    explain(
      'JSON in a column',
      'JSON is a text format for structured data, also used by JavaScript: objects in braces hold "key": value pairs, arrays in brackets hold lists, and values can be strings, numbers, true, false or null. A `jsonb` column stores JSON parsed, so the database can look inside. `->` takes a key and returns the value as jsonb, which keeps JSON\'s quotes ("Ada"). `->>` returns it as text (Ada). A key that isn\'t there gives NULL, not an error.',
      L("SELECT '{\"name\": \"Ada\", \"age\": 36}'::jsonb -> 'name' AS j,", "       '{\"name\": \"Ada\", \"age\": 36}'::jsonb ->> 'name' AS t,", "       '{\"name\": \"Ada\"}'::jsonb ->> 'city' AS missing;"),
      '"Ada"|Ada|∅',
    ),
    explain(
      'JSON null and a missing key',
      'JSON has its own null. With `->`, a key holding null gives the jsonb value null, while a missing key gives SQL NULL (∅). With `->>`, both become SQL NULL, so `profile ->> \'nick\' IS NULL` is true for both. An empty string "" is a value, not NULL, and so is the number 0. If your app must tell "set to null" from "never set", test with `?` (shown two parts on) or compare `->` with \'null\'. In the example members 2 (null) and 3 (no key) count as missing, while 1 (Ace) and 4 ("") do not.',
      L('CREATE TABLE member (id int, profile jsonb);', "INSERT INTO member VALUES (1, '{\"nick\": \"Ace\"}'), (2, '{\"nick\": null}'),", "  (3, '{}'), (4, '{\"nick\": \"\"}');", "SELECT id, profile -> 'nick' AS j, profile ->> 'nick' IS NULL AS missing", 'FROM member ORDER BY id;'),
      '1|"Ace"|f\n2|null|t\n3|∅|t\n4|""|f',
    ),
    explain(
      'Going deeper, and numbers as text',
      'Chain the arrows to go into nested objects: `meta -> \'ship\' ->> \'country\'`. `#>> \'{ship,country}\'` does the same with a path, written as a PostgreSQL text-array literal, not JSON. An array element is taken by its position, counting from 0 (-1 counts from the end), so `-> \'tags\' ->> 1` is the second tag. Since ->> returns text, comparisons on it are text comparisons: \'100\' >= \'18\' is false, because \'0\' comes before \'8\'. Cast first to compare numbers: `(profile ->> \'age\')::int >= 18` keeps Lu and Mo.',
      L('CREATE TABLE member (id int, name text, profile jsonb);', "INSERT INTO member VALUES (1, 'Kai', '{\"age\": 9}'), (2, 'Lu', '{\"age\": 25}'),", "  (3, 'Mo', '{\"age\": 100}');", "SELECT name FROM member WHERE profile ->> 'age' >= '18' ORDER BY id;", "SELECT name FROM member WHERE (profile ->> 'age')::int >= 18 ORDER BY id;"),
      'Kai\nLu\nLu\nMo',
    ),
    explain(
      'Containment with @> and keys with ?',
      '`a @> b` is true when the JSON a contains b: every key of b is in a with a matching value, and an array in b only needs its elements to be in a\'s array. So `meta @> \'{"tags": ["rush"]}\'` finds orders tagged rush among others, and one @> can test several keys at once, nested ones too. The shapes must match: `{"tags": "rush"}` asks for a tags string, not an array, and finds nothing. `meta ? \'tags\'` asks only whether the key exists.',
      L('CREATE TABLE ord (id int, meta jsonb);', "INSERT INTO ord VALUES (1, '{\"tags\": [\"gift\", \"rush\"], \"ship\": {\"country\": \"DE\"}}'),", "  (2, '{\"tags\": [\"rush\"], \"ship\": {\"country\": \"FR\"}}'),", "  (3, '{\"ship\": {\"country\": \"DE\"}}');", "SELECT id FROM ord WHERE meta @> '{\"tags\": [\"rush\"]}' ORDER BY id;", "SELECT id FROM ord WHERE meta @> '{\"tags\": [\"rush\"], \"ship\": {\"country\": \"DE\"}}';", "SELECT id FROM ord WHERE meta ? 'tags' ORDER BY id;"),
      '1\n2\n1\n1\n2',
    ),
    explain(
      'Any, all, length and elements',
      '`?` also finds an array element: `meta -> \'tags\' ? \'rush\'`. `?|` with `array[\'gift\', \'fragile\']` is true when any listed string is an element (or a key of an object); `?&` needs all of them. `jsonb_array_length(...)` counts an array\'s elements, 0 for `[]`. `jsonb_array_elements_text(...)` turns an array into one row per element: gift and rush for order 1. Plain `=` compares the whole value, so `meta -> \'tags\' = \'["rush"]\'` matches order 2 only, as order 1\'s array has two elements; to ask whether an array contains a value, use @> or ?.',
      L('CREATE TABLE ord (id int, meta jsonb);', "INSERT INTO ord VALUES (1, '{\"tags\": [\"gift\", \"rush\"]}'), (2, '{\"tags\": [\"rush\"]}'), (3, '{\"tags\": []}');", "SELECT id FROM ord WHERE meta -> 'tags' ? 'rush' ORDER BY id;", "SELECT id FROM ord WHERE meta -> 'tags' ?| array['gift', 'fragile'];", "SELECT id FROM ord WHERE meta -> 'tags' ?& array['gift', 'rush'];", "SELECT id, jsonb_array_length(meta -> 'tags') FROM ord ORDER BY id;", "SELECT jsonb_array_elements_text(meta -> 'tags') FROM ord WHERE id = 1;", `SELECT id FROM ord WHERE meta -> 'tags' = '["rush"]';`),
      '1\n2\n1\n1\n1|2\n2|1\n3|0\ngift\nrush\n2',
    ),
    explain(
      'Which tests an index can help',
      'On a large table, the database can answer a filter faster with an index, an extra structure kept to find matching rows without reading every row (Chapter 4 covers indexes). For jsonb, `CREATE INDEX ... USING gin (payload)` builds a GIN index that answers containment (@>) and key tests (?, ?|, ?&) on the whole column; adding `jsonb_path_ops` makes a smaller one for @> alone. Neither helps `=` on an extracted value, as in `payload ->> \'type\' = \'click\'` or `payload -> \'type\' = \'"click"\'`, nor a cast of one; use `@>` instead. Or index the expression itself: `CREATE INDEX ON event ((payload ->> \'type\'))`, an ordinary index, used when a query repeats that same expression.',
      L('CREATE TABLE event (id int PRIMARY KEY, payload jsonb);', 'CREATE INDEX event_payload_idx ON event USING gin (payload);', "CREATE INDEX event_type_idx ON event ((payload ->> 'type'));", "INSERT INTO event VALUES (1, '{\"type\": \"click\", \"user_id\": 4}'), (2, '{\"type\": \"view\"}');", "SELECT id FROM event WHERE payload @> '{\"type\": \"click\"}';", "SELECT id FROM event WHERE payload ? 'user_id';", "SELECT id FROM event WHERE payload ->> 'type' = 'view';"),
      '1\n1\n2',
    ),
    watch('Run the statements one at a time. `@>` keeps the members whose profile contains "active": true, members 1 and 2, and `->>` extracts their tier as text: 1|gold and 2|free.'),
    gotcha('`->>` always returns text, so comparing it with a number compares text: \'100\' sorts before \'18\'. Cast it first, as in `(profile ->> \'age\')::int`.'),
    recap('`->` returns jsonb, `->>` returns text; a missing key gives NULL, and so does a JSON null with ->>.', '`@>` tests containment, `?` a key, `?|` any and `?&` all of several; `=` compares the whole value.', 'A GIN index helps @> and ?; to speed up ->> equality, index the expression `((col ->> \'key\'))`.', 'Cast extracted text before comparing numbers.'),
  ],
  'sql-migrations': [
    guess('What does the last statement do?', L('CREATE TABLE member (id int);', 'INSERT INTO member VALUES (1);', 'ALTER TABLE member ADD COLUMN nick text NOT NULL;'), ['Adds the column, empty', 'Fails: existing rows would hold NULL', 'Adds it with an empty string'], 1, undefined, 'Existing rows would have NULL in a NOT NULL column, so PostgreSQL refuses.'),
    explain(
      'Changing a table that has data',
      'A table\'s design, its columns and constraints, is called its schema. Apps change it over time with migrations: scripts that move the schema from one version to the next, run once on the real database. `ALTER TABLE` makes the changes. `ADD COLUMN plan text` adds a column, and existing rows get NULL in it. With a DEFAULT, `ADD COLUMN tier text NOT NULL DEFAULT \'free\'`, they get the default, so NOT NULL holds; without one, it fails on a table that has rows. `ALTER COLUMN plan SET DEFAULT \'basic\'` is different: it applies only to rows inserted afterwards. Ada and Bo keep NULL, and only Cy gets basic.',
      L('CREATE TABLE member (id int, email text);', "INSERT INTO member VALUES (1, 'ada@example.com'), (2, 'bo@example.com');", 'ALTER TABLE member ADD COLUMN plan text;', "ALTER TABLE member ADD COLUMN tier text NOT NULL DEFAULT 'free';", "ALTER TABLE member ALTER COLUMN plan SET DEFAULT 'basic';", "INSERT INTO member (id, email) VALUES (3, 'cy@example.com');", 'SELECT id, plan, tier FROM member ORDER BY id;'),
      '1|∅|free\n2|∅|free\n3|basic|free',
    ),
    explain(
      'Add, backfill, then tighten',
      'To add a required column whose value comes from existing data, take three steps. Add it without NOT NULL. Backfill: an UPDATE fills it in for every existing row. Then `ALTER COLUMN handle SET NOT NULL`, which checks every row and fails with contains null values while any row is still NULL. Here `split_part(email, \'@\', 1)` splits the email at each @ and returns the first part: ada. Bo\'s email is NULL, so his handle stays NULL and the last step fails.',
      L('CREATE TABLE member (id int, email text);', "INSERT INTO member VALUES (1, 'ada@example.com'), (2, NULL);", 'ALTER TABLE member ADD COLUMN handle text;', "UPDATE member SET handle = split_part(email, '@', 1) WHERE handle IS NULL;", 'SELECT id, handle FROM member ORDER BY id;', 'ALTER TABLE member ALTER COLUMN handle SET NOT NULL;'),
      { output: '1|ada\n2|∅', error: 'contains null values' },
    ),
    explain(
      'Changing a column\'s type',
      '`ALTER COLUMN cents TYPE int` converts a column to another type. From text to int, PostgreSQL won\'t guess and fails with cannot be cast automatically to type integer. `USING expression` says how to compute each new value from the old one, usually a cast: `TYPE int USING cents::int`. After that the column holds numbers, so `cents + 1` is arithmetic: 151 and 1251. A value that doesn\'t convert, such as \'abc\', makes the whole ALTER fail.',
      L('CREATE TABLE price (item text, cents text);', "INSERT INTO price VALUES ('pen', '150'), ('ink', '1250');", 'ALTER TABLE price ALTER COLUMN cents TYPE int USING cents::int;', 'SELECT item, cents + 1 AS next FROM price ORDER BY item;'),
      'ink|1251\npen|151',
    ),
    explain(
      'A big table that is in use',
      'On a busy big table, mind two costs. Most ALTER TABLE forms take an ACCESS EXCLUSIVE lock, a reservation that makes every other query on the table wait. Some also scan or rewrite every row. `ADD COLUMN` with no default, or a constant one, is fast. A volatile default such as `random()`, and usually `ALTER COLUMN ... TYPE`, rewrite the table; `SET NOT NULL` scans it. The gentle route: `ADD CONSTRAINT ... CHECK (...) NOT VALID` skips the scan, you backfill, `VALIDATE CONSTRAINT` checks old rows with a weaker lock, and then SET NOT NULL can skip its scan. DDL can run inside a transaction (statements that commit or roll back together, Chapter 4), so a migration wrapped in one is all or nothing.',
      L('CREATE TABLE big (id int PRIMARY KEY, n int);', 'INSERT INTO big VALUES (1, 5), (2, NULL);', 'ALTER TABLE big ADD CONSTRAINT n_set CHECK (n IS NOT NULL) NOT VALID;', 'UPDATE big SET n = 0 WHERE n IS NULL;', 'ALTER TABLE big VALIDATE CONSTRAINT n_set;', 'ALTER TABLE big ALTER COLUMN n SET NOT NULL;', 'SELECT id, n FROM big ORDER BY id;', 'INSERT INTO big VALUES (3, NULL);'),
      { output: '1|5\n2|0', error: 'violates not-null constraint' },
    ),
    explain(
      'Migration files and the old app',
      'A project keeps migrations as numbered files, 001_schema.sql, 002_seed.sql, each run once and in order; sample data is a migration too. Never edit one that has already run elsewhere: add a new file. During a rollout the old version of the app often keeps running against the same database, so a migration is safe if the old app\'s statements still work afterwards. Adding a column that may be NULL, or has a DEFAULT, is safe: old INSERTs that don\'t name it still succeed. Renaming or dropping a column the old app uses breaks it at once: column "name" does not exist.',
      L('CREATE TABLE member (id int PRIMARY KEY, name text);', "INSERT INTO member VALUES (1, 'Ada'), (2, 'Bo');", 'SELECT id, name FROM member ORDER BY id;', 'ALTER TABLE member RENAME COLUMN name TO full_name;', 'SELECT name FROM member;'),
      { output: '1|Ada\n2|Bo', error: 'column "name" does not exist' },
    ),
    explain(
      'Numbering rows: identity columns',
      '`id int GENERATED BY DEFAULT AS IDENTITY` numbers new rows 1, 2, 3 ... from a counter (a sequence) kept beside the table (`serial` is the older form). Such an id is a surrogate key: it only names a row. An INSERT that gives no id takes the next number; one that gives an id uses yours and leaves the counter where it was, so after a seed with ids 1 and 2 the next default insert tries 1 and fails. `setval(pg_get_serial_sequence(\'ticket\', \'id\'), 2)` moves the counter, so the next number is 3. `ALWAYS` refuses your ids unless you write `INSERT INTO t OVERRIDING SYSTEM VALUE VALUES (7)`. A number used by a failed insert, or skipped by `ON CONFLICT DO NOTHING`, is not given back: gaps are normal.',
      L("CREATE TABLE ticket (id int GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, label text);", "INSERT INTO ticket VALUES (1, 'seed'), (2, 'seed');", "SELECT setval(pg_get_serial_sequence('ticket', 'id'), 2);", "INSERT INTO ticket (label) VALUES ('app') RETURNING id;"),
      '2\n3',
    ),
    watch('Run the statements one at a time. ADD COLUMN gives both members a NULL display_name, the UPDATE backfills it from the part of the email before @, and SET NOT NULL then succeeds because every row has a value: 1|ada and 2|bo.'),
    gotcha('`ADD COLUMN ... NOT NULL` without a DEFAULT fails on a table that has rows, and `SET NOT NULL` fails while any row is still NULL: add the column, backfill, then tighten. And a seed that gives explicit ids does not move an identity counter: finish it with `setval`.'),
    recap('ADD COLUMN gives existing rows NULL, or the DEFAULT you add with it; SET DEFAULT only affects rows inserted later.', 'Add, backfill with UPDATE, then SET NOT NULL; on a big table, check what each ALTER locks and rewrites first.', 'Additive changes keep the old app working; renames and drops break it. Migrations are numbered files, run once, in order.', 'Explicit ids do not move an identity counter: call setval after a seed.'),
  ],
};
