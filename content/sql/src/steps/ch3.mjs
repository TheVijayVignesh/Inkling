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
  'sql-constraints': [pg('ddl-constraints', 'Constraints'), pg('ddl-default', 'Default Values')],
  'sql-dml': [pg('dml-update', 'Updating Data'), pg('dml-returning', 'Returning Data from Modified Rows'), pg('sql-insert', 'INSERT (ON CONFLICT)'), pg('sql-update', 'UPDATE (FROM)')],
  'sql-views': [pg('tutorial-views', 'Tutorial: Views'), pg('sql-createview', 'CREATE VIEW (updatable views, CHECK OPTION)'), pg('rules-materializedviews', 'Materialized Views'), pg('sql-refreshmaterializedview', 'REFRESH MATERIALIZED VIEW')],
  'sql-jsonb': [pg('datatype-json', 'JSON Types'), pg('functions-json', 'JSON Functions and Operators')],
  'sql-migrations': [pg('ddl-alter', 'Modifying Tables'), pg('sql-altertable', 'ALTER TABLE'), pg('functions-string', 'String Functions (split_part)')],
};

export default {
  'sql-relations': [
    guess('What does the last statement do?', L('CREATE TABLE member (id int PRIMARY KEY);', 'CREATE TABLE purchase (id int PRIMARY KEY, member_id int REFERENCES member);', 'INSERT INTO member VALUES (1);', 'INSERT INTO purchase VALUES (10, 2);'), ['Inserts the purchase', 'Fails: member 2 does not exist', 'Inserts it with member_id NULL'], 1, undefined, 'The foreign key makes PostgreSQL reject a reference to a member that isn\'t there.'),
    explain(
      'Keys name a row',
      'A primary key is the column whose value names one row, like an id. `PRIMARY KEY` makes the database refuse NULL there and refuse a second row with the same value: inserting another member with id 1 fails with duplicate key value violates unique constraint "member_pkey". A key can be several columns together, written `PRIMARY KEY (student_id, course_id)`: then only the pair must be new, so student 1 may take courses 101 and 102, but not 101 twice. Choose the columns that really identify one row.',
      L('CREATE TABLE enrol (student_id int, course_id int,', '  PRIMARY KEY (student_id, course_id));', 'INSERT INTO enrol VALUES (1, 101), (1, 102), (2, 101);', 'SELECT count(*) FROM enrol;', 'INSERT INTO enrol VALUES (1, 101);'),
      { output: '3', error: 'duplicate key value violates unique constraint "enrol_pkey"' },
    ),
    explain(
      'UNIQUE: other facts that must not repeat',
      'A primary key only stops repeats of itself. Two members with ids 1 and 2 could still share an email, unless that column says otherwise. `UNIQUE` on a column refuses a second row with the same value there, and `NOT NULL` refuses a missing one. In the example the second INSERT has a new id but a used email, so it fails with violates unique constraint "member_email_key". `bigint`, which you\'ll see in the lesson snippet, is an int that holds much larger numbers.',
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
      'If every order row copied its customer\'s city, a customer who moves would need every copy changed, and updating only one order leaves the rows disagreeing about where the customer lives. Designing tables so each fact is stored once is called normalisation: the city lives in one customer row, and orders hold the customer\'s key. A join brings them together when you read. When both tables name the key column the same, `JOIN member m USING (member_id)` is short for `ON p.member_id = m.member_id`.',
      L('CREATE TABLE member (member_id int PRIMARY KEY, name text);', 'CREATE TABLE purchase (purchase_id int PRIMARY KEY,', '  member_id int REFERENCES member);', "INSERT INTO member VALUES (1, 'Ada'), (2, 'Bo');", 'INSERT INTO purchase VALUES (10, 1), (11, 2), (12, 1);', 'SELECT p.purchase_id, m.name', 'FROM purchase p JOIN member m USING (member_id)', 'ORDER BY p.purchase_id;'),
      '10|Ada\n11|Bo\n12|Ada',
    ),
    watch('Run the statements one at a time: two CREATE TABLEs (purchase\'s `CHECK (total >= 0)` refuses negative totals; the Constraints lesson covers it), INSERT 2 twice, then the SELECT: ada@x.io|25.00 and ada@x.io|8.50. The email is stored once, and both purchases point at it by key.'),
    gotcha('A key only guarantees what it covers. A primary key on id does not stop the same email, or the same student and course, being stored twice: declare UNIQUE, or make the key the columns that identify one row.'),
    recap('A primary key names one row: never NULL, never repeated; it can span several columns.', 'UNIQUE stops repeats in other columns.', 'A foreign key (REFERENCES) must point at an existing row; NULL points at nothing.', 'Store each fact once and join to read it.'),
  ],
  'sql-constraints': [
    guess('What does the last statement do?', L('CREATE TABLE stock (qty int CHECK (qty >= 0));', 'INSERT INTO stock VALUES (NULL);', 'SELECT count(*) FROM stock;'), ['Returns 1: the NULL passed the CHECK', 'The INSERT fails the CHECK', 'Returns 0'], 0, '1', 'A CHECK fails only when its condition is false; for NULL it is unknown, so the row is accepted.'),
    explain(
      'Rules the database enforces',
      'A constraint is a rule on a table that the database checks on every INSERT and UPDATE; a write that breaks it fails with an error and changes nothing. You have met NOT NULL, UNIQUE, PRIMARY KEY and REFERENCES. `CHECK (condition)` adds your own rule: here a price must be above 0. A CHECK refuses a row only when its condition is false. For a NULL price, `price > 0` is unknown, not false, so the row is accepted: item B gets in with no price. Add NOT NULL when a value is required.',
      L('CREATE TABLE item (sku text PRIMARY KEY, price int CHECK (price > 0));', "INSERT INTO item VALUES ('A', 4), ('B', NULL);", 'SELECT sku, price FROM item ORDER BY sku;', "INSERT INTO item VALUES ('C', 0);"),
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
      'UNIQUE compares values exactly. Text is case-sensitive, so \'SAVE10\' and \'save10\' are different, and so is \'SAVE10 \' with a trailing space. NULLs never count as equal to each other, because each is unknown, so a UNIQUE column can hold many NULLs. In the example four rows go in, two of them NULL; only a second \'SAVE10\' is refused. To refuse codes that differ only in case, store them in one case, for example with `upper(code)`, before inserting.',
      L('CREATE TABLE coupon (id int PRIMARY KEY, code text UNIQUE);', "INSERT INTO coupon VALUES (1, 'SAVE10'), (2, NULL), (3, NULL), (4, 'save10');", 'SELECT count(*) FROM coupon;', "INSERT INTO coupon VALUES (5, 'SAVE10');"),
      { output: '4', error: 'violates unique constraint "coupon_code_key"' },
    ),
    explain(
      'ON DELETE: refuse, cascade or set NULL',
      'A foreign key also says what happens when its parent row is deleted. With nothing written, the delete is refused while children still point at the parent (violates foreign key constraint). `ON DELETE CASCADE` deletes those children with it. `ON DELETE SET NULL` keeps the children but sets their foreign key to NULL. In the example deleting club 1 sets member 1\'s club to NULL and deletes events 1 and 2, which belonged to club 1.',
      L('CREATE TABLE club (id int PRIMARY KEY);', 'CREATE TABLE member (id int PRIMARY KEY,', '  club_id int REFERENCES club ON DELETE SET NULL);', 'CREATE TABLE event (id int PRIMARY KEY,', '  club_id int REFERENCES club ON DELETE CASCADE);', 'INSERT INTO club VALUES (1), (2);', 'INSERT INTO member VALUES (1, 1), (2, 2);', 'INSERT INTO event VALUES (1, 1), (2, 1), (3, 2);', 'DELETE FROM club WHERE id = 1;', 'SELECT id, club_id FROM member ORDER BY id;', 'SELECT id FROM event;'),
      '1|∅\n2|2\n3',
    ),
    watch('Run the statements one at a time. The INSERT of three items succeeds, the NULL qty included: its CHECK is unknown, not false. Deleting purchase 1 cascades to both of its items, so the SELECT shows only 2|5.'),
    gotcha('`CHECK (qty > 0)` on its own still lets NULL in, because the check is unknown rather than false. Add NOT NULL when the value must be present.'),
    recap('A write that breaks a constraint fails and changes nothing.', 'CHECK refuses only false; NULL passes unless the column is NOT NULL.', 'DEFAULT fills a column left out of the INSERT, never an explicit NULL.', 'ON DELETE: refuse (default), CASCADE, or SET NULL.'),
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
      'An INSERT, UPDATE or DELETE normally reports only a count, such as UPDATE 1. Add `RETURNING columns` and it also returns the rows it touched, like a SELECT: the new values for INSERT and UPDATE, the removed values for DELETE. That saves a second query, for example to learn the id the database just gave a new row. In the example the UPDATE returns pen|110 and the DELETE returns the row it removed, ink|300.',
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
      'Insert or skip: ON CONFLICT DO NOTHING',
      'Inserting a key that already exists fails with duplicate key value, and the whole statement changes nothing. `ON CONFLICT (key) DO NOTHING` changes that: rows whose key exists are skipped, and the others are inserted. With RETURNING, only the rows really inserted come back. In the example theme already exists and keeps its value dark; tz is new, so RETURNING gives just tz.',
      L('CREATE TABLE setting (key text PRIMARY KEY, val text);', "INSERT INTO setting VALUES ('theme', 'dark');", "INSERT INTO setting VALUES ('theme', 'light'), ('tz', 'UTC')", 'ON CONFLICT (key) DO NOTHING RETURNING key;', 'SELECT key, val FROM setting ORDER BY key;'),
      'tz\ntheme|dark\ntz|UTC',
    ),
    explain(
      'Insert or update: ON CONFLICT DO UPDATE',
      '`ON CONFLICT (key) DO UPDATE SET ...` updates the existing row instead, in the same statement; this is called an upsert. In the SET, `EXCLUDED` is the row you tried to insert and the table\'s name is the row already stored. `SET hits = EXCLUDED.hits` would replace 5 with 1. `SET hits = counter.hits + EXCLUDED.hits` adds them: /home becomes 6. /shop had no conflict and is inserted. RETURNING reports both rows.',
      L('CREATE TABLE counter (path text PRIMARY KEY, hits int);', "INSERT INTO counter VALUES ('/home', 5);", "INSERT INTO counter VALUES ('/home', 1), ('/shop', 1)", 'ON CONFLICT (path)', 'DO UPDATE SET hits = counter.hits + EXCLUDED.hits', 'RETURNING path, hits;'),
      '/home|6\n/shop|1',
    ),
    watch('Run the statements one at a time. The upsert tries b and c: b exists, so DO UPDATE sets its val to the proposed 20; c is new and is inserted. RETURNING reports b|20 and c|3.'),
    gotcha('In an UPDATE ... FROM, a target row that matches several source rows is updated from just one of them, and which one is not defined. Make the join match each target row at most once.'),
    recap('UPDATE changes the rows its WHERE matches; no WHERE means every row.', 'RETURNING reports the rows a write touched.', 'UPDATE ... FROM joins another table; its WHERE is the join condition.', 'ON CONFLICT DO NOTHING skips; DO UPDATE upserts, with EXCLUDED as the proposed row.'),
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
      'A simple view, one that reads plain columns of one table with no grouping, can also be written to: an INSERT into the view inserts into the table. Its WHERE does not stop such writes. Bo is inactive, yet inserting him through `active_member` stores him in member, where the view can\'t show him. Add `WITH CHECK OPTION` at the end of CREATE VIEW to refuse rows the view\'s WHERE would hide; Bo\'s insert then fails with new row violates check option for view "active_member".',
      L('CREATE TABLE member (id int PRIMARY KEY, name text, active boolean);', 'CREATE VIEW active_member AS', '  SELECT id, name, active FROM member WHERE active;', "INSERT INTO active_member VALUES (1, 'Ada', true), (2, 'Bo', false);", 'SELECT name FROM member ORDER BY id;', 'SELECT name FROM active_member ORDER BY id;'),
      'Ada\nBo\nAda',
    ),
    explain(
      'Refreshing without blocking readers',
      'A plain REFRESH locks the materialized view, so queries that read it wait until it finishes. `REFRESH MATERIALIZED VIEW CONCURRENTLY` lets them keep reading the old rows meanwhile. It compares the old and new rows, so it needs a unique index on the view: an index is an extra structure the database keeps to find rows by some columns fast (Chapter 4 covers them), and a unique one also refuses repeats. Its columns must identify each row of the view, here region. Without it, the refresh fails.',
      L('CREATE TABLE sale (id int, region text, amount int);', "INSERT INTO sale VALUES (1, 'north', 10), (2, 'south', 5);", 'CREATE MATERIALIZED VIEW region_total AS', '  SELECT region, sum(amount) AS total FROM sale GROUP BY region;', 'CREATE UNIQUE INDEX region_total_idx ON region_total (region);', "INSERT INTO sale VALUES (3, 'north', 4);", 'REFRESH MATERIALIZED VIEW CONCURRENTLY region_total;', 'SELECT region, total FROM region_total ORDER BY region;'),
      'north|14\nsouth|5',
    ),
    watch('Run the statements one at a time. After purchase 2 is marked paid, the view `paid_purchase` re-runs its query and counts 2. The materialized view `paid_total` still returns its stored 30, because nothing refreshed it.'),
    gotcha('A materialized view can be stale between refreshes. When and how it is refreshed is part of whether your results are right.'),
    recap('A view stores a query and re-runs it on every read.', 'A materialized view stores rows and changes only on REFRESH.', 'A simple view can be written to; WITH CHECK OPTION refuses rows it would hide.', 'REFRESH ... CONCURRENTLY needs a unique index that identifies each row.'),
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
      'Chain the arrows to go into nested objects: `meta -> \'ship\' ->> \'country\'`. `#>> \'{ship,country}\'` does the same with a path, a list of keys. An array element is taken by its position, counting from 0, so `-> \'tags\' ->> 1` is the second tag. Since ->> returns text, comparisons on it are text comparisons: \'100\' >= \'18\' is false, because \'0\' comes before \'8\'. Cast first to compare numbers: `(profile ->> \'age\')::int >= 18` keeps Lu and Mo.',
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
      'Which tests an index can help',
      'On a large table, the database can answer a filter faster with an index, an extra structure kept to find matching rows without reading every row (Chapter 4 covers indexes). For jsonb, `CREATE INDEX ... USING gin (payload)` builds a GIN index. It answers containment (@>) and key existence (?) tests on the whole column. It can\'t help with ->> or -> comparisons such as `payload ->> \'type\' = \'click\'`, or with casts of extracted values: those still check row by row. Prefer @> when a GIN index should help.',
      L('CREATE TABLE event (id int PRIMARY KEY, payload jsonb);', 'CREATE INDEX event_payload_idx ON event USING gin (payload);', "INSERT INTO event VALUES (1, '{\"type\": \"click\", \"user_id\": 4}'), (2, '{\"type\": \"view\"}');", "SELECT id FROM event WHERE payload @> '{\"type\": \"click\"}';", "SELECT id FROM event WHERE payload ? 'user_id';"),
      '1\n1',
    ),
    watch('Run the statements one at a time. `@>` keeps the members whose profile contains "active": true, members 1 and 2, and `->>` extracts their tier as text: 1|gold and 2|free.'),
    gotcha('`->>` always returns text, so comparing it with a number compares text: \'100\' sorts before \'18\'. Cast it first, as in `(profile ->> \'age\')::int`.'),
    recap('`->` returns jsonb, `->>` returns text; a missing key gives NULL.', 'JSON null and a missing key both become NULL with ->>.', '`@>` tests containment, `?` tests a key; a GIN index helps both.', 'Cast extracted text before comparing numbers.'),
  ],
  'sql-migrations': [
    guess('What does the last statement do?', L('CREATE TABLE member (id int);', 'INSERT INTO member VALUES (1);', 'ALTER TABLE member ADD COLUMN nick text NOT NULL;'), ['Adds the column, empty', 'Fails: existing rows would hold NULL', 'Adds it with an empty string'], 1, undefined, 'Existing rows would have NULL in a NOT NULL column, so PostgreSQL refuses.'),
    explain(
      'Changing a table that has data',
      'A table\'s design, its columns and constraints, is called its schema. Apps change it over time with migrations: scripts that move the schema from one version to the next, run once on the real database. `ALTER TABLE` makes the changes. `ADD COLUMN plan text` adds a column, and existing rows get NULL in it. With a DEFAULT, `ADD COLUMN tier text NOT NULL DEFAULT \'free\'`, they get the default instead, so NOT NULL holds. Without a default, `ADD COLUMN ... NOT NULL` fails on a table that has rows.',
      L('CREATE TABLE member (id int, email text);', "INSERT INTO member VALUES (1, 'ada@example.com'), (2, 'bo@example.com');", 'ALTER TABLE member ADD COLUMN plan text;', "ALTER TABLE member ADD COLUMN tier text NOT NULL DEFAULT 'free';", 'SELECT id, plan, tier FROM member ORDER BY id;'),
      '1|∅|free\n2|∅|free',
    ),
    explain(
      'SET DEFAULT is for new rows',
      '`ALTER COLUMN plan SET DEFAULT \'free\'` changes the column\'s default. It applies only to rows inserted afterwards; the rows already there keep whatever they hold, here NULL. In the example Ada and Bo keep NULL, and only Cy, inserted after the change, gets free. To give existing rows a value, run an UPDATE yourself. That differs from ADD COLUMN with a DEFAULT, which fills the existing rows when the column is created.',
      L('CREATE TABLE member (id int, name text);', "INSERT INTO member VALUES (1, 'Ada'), (2, 'Bo');", 'ALTER TABLE member ADD COLUMN plan text;', "ALTER TABLE member ALTER COLUMN plan SET DEFAULT 'free';", "INSERT INTO member (id, name) VALUES (3, 'Cy');", 'SELECT id, plan FROM member ORDER BY id;'),
      '1|∅\n2|∅\n3|free',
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
      'The old app is still running',
      'While a new version of an app is rolled out, the old version often keeps running against the same database. A migration is safe if the old app\'s statements still work afterwards. Adding a column that may be NULL, or has a DEFAULT, is safe: old INSERTs that don\'t name it still succeed. Renaming or dropping a column the old app uses breaks it at once: column "name" does not exist. `serial` (in the example) makes an int column that numbers new rows by itself: 1, 2, ...',
      L('CREATE TABLE member (id serial PRIMARY KEY, name text);', "INSERT INTO member (name) VALUES ('Ada'), ('Bo');", 'SELECT id, name FROM member ORDER BY id;', 'ALTER TABLE member RENAME COLUMN name TO full_name;', 'SELECT name FROM member;'),
      { output: '1|Ada\n2|Bo', error: 'column "name" does not exist' },
    ),
    watch('Run the statements one at a time. ADD COLUMN gives both members a NULL display_name, the UPDATE backfills it from the part of the email before @, and SET NOT NULL then succeeds because every row has a value: 1|ada and 2|bo.'),
    gotcha('`ADD COLUMN ... NOT NULL` without a DEFAULT fails on a table that has rows, and `SET NOT NULL` fails while any row is still NULL: add the column, backfill, then tighten.'),
    recap('ADD COLUMN gives existing rows NULL, or the DEFAULT you add with it.', 'SET DEFAULT only affects rows inserted later.', 'Add, backfill with UPDATE, then SET NOT NULL.', 'Additive changes keep the old app working; renames and drops break it.'),
  ],
};
