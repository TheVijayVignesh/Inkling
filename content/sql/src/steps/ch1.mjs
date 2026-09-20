// SQL Chapter 1 · Querying well (scope B rework, 2026-10-14). Assumes SQL Chapter 0. Each lesson teaches everything its
// checks use; every guess and example runs on PostgreSQL (and PGlite) through build-stage1.mjs, and every result the
// text quotes is the example's verified output. Facts follow the PostgreSQL documentation.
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
/** An explanation whose example runs and gives `output` (rows as a|b, NULL as ∅), or fails with `{ error }`. */
const explain = (title, text, code, output) => ({ kind: 'explain', title, text, code, verify: typeof output === 'string' ? { output } : output });
const watch = (text) => ({ kind: 'watch', text });
const gotcha = (text) => ({ kind: 'gotcha', ...(text ? { text } : {}) });
const recap = (...points) => ({ kind: 'recap', points });
const pg = (page, title) => ({ title: `PostgreSQL docs: ${title}`, url: `https://www.postgresql.org/docs/current/${page}.html` });

const item = L('CREATE TABLE item (name text, price int, qty int);', "INSERT INTO item VALUES ('pen', 2, 5), ('ink', 7, 1), ('pad', 4, 3);");
const chores = L('CREATE TABLE chore (id int, title text, done boolean);', "INSERT INTO chore VALUES (1, 'draft', true), (2, 'review', false), (3, 'ship', false), (4, 'plan', false);");
const people = L('CREATE TABLE person (id int, name text, city text);', "INSERT INTO person VALUES (1, 'Ada', 'Oslo'), (2, 'Bo', NULL), (3, 'Cy', 'Rome');");

export const sources = {
  'sql-select': [pg('queries-select-lists', 'Select Lists'), pg('queries-order', 'Sorting Rows (ORDER BY)'), pg('queries-table-expressions', 'Table Expressions (subqueries in FROM)')],
  'sql-filter': [pg('functions-logical', 'Logical Operators'), pg('queries-order', 'Sorting Rows (ORDER BY)'), pg('queries-limit', 'LIMIT and OFFSET'), { title: 'PostgreSQL docs: Row Constructor Comparison', url: 'https://www.postgresql.org/docs/current/functions-comparisons.html#ROW-WISE-COMPARISON' }],
  'sql-null': [pg('functions-logical', 'Logical Operators'), pg('functions-comparison', 'Comparison Functions and Operators (IS DISTINCT FROM)'), pg('functions-conditional', 'Conditional Expressions (COALESCE, NULLIF)'), pg('functions-aggregate', 'Aggregate Functions')],
  'sql-expressions': [pg('datatype-numeric', 'Numeric Types'), pg('functions-math', 'Mathematical Functions and Operators'), pg('functions-conditional', 'Conditional Expressions (CASE, GREATEST, LEAST)'), pg('sql-expressions', 'Value Expressions (casts)')],
  'sql-time': [pg('datatype-numeric', 'Numeric Types'), pg('datatype-datetime', 'Date/Time Types'), pg('functions-datetime', 'Date/Time Functions and Operators'), { title: 'PostgreSQL docs: AT TIME ZONE', url: 'https://www.postgresql.org/docs/current/functions-datetime.html#FUNCTIONS-DATETIME-ZONECONVERT' }],
};

export default {
  'sql-select': [
    guess('What does the last query do?', L(item, 'SELECT name, price * qty AS total FROM item WHERE total > 8;'), ['Returns pen and pad', 'Fails: column "total" does not exist', 'Returns every row'], 1, undefined, 'WHERE runs on input rows, before the SELECT list names its outputs, so it cannot see the alias.'),
    explain(
      'One output row per input row',
      'The select list builds each row of the result (choosing and computing the columns like this is called projection). For every row that reaches it, the database works out each entry of the list against that row, the input row, and the values become one output row. So a query can compute new values, not only pick columns: `price * qty` multiplies the two columns of the same row, and `upper(name)` turns that row\'s name into capitals (upper is a function, a named calculation written with parentheses). In the example pad gives 4 * 3 = 12, pen 2 * 5 = 10 and ink 7 * 1 = 7.',
      L(item, 'SELECT name, price * qty AS total, upper(name) AS shout', 'FROM item', 'ORDER BY total DESC;'),
      'pad|12|PAD\npen|10|PEN\nink|7|INK',
    ),
    explain(
      'Where an alias can be used',
      'An alias, the name after AS, names a column of the output. It exists only once SELECT has run. Remember the order a query is worked out in, from Chapter 0: FROM, WHERE, SELECT, ORDER BY, LIMIT. WHERE comes before SELECT, so it sees the input row and its columns, never the alias: `WHERE total > 8` fails with column "total" does not exist. Repeat the expression there instead. ORDER BY comes after SELECT, so it can use the alias. The example keeps rows whose total is over 8 (pen and pad) and sorts them by the alias.',
      L(item, 'SELECT name, price * qty AS total', 'FROM item', 'WHERE price * qty > 8', 'ORDER BY total DESC;'),
      'pad|12\npen|10',
    ),
    explain(
      'An alias stands alone',
      'Even where an alias is visible, it only works as a bare name. All entries of one select list are worked out side by side from the same input row, so one entry can\'t use another\'s alias: `price * qty AS total, total * 2` fails. ORDER BY accepts an alias only on its own: `ORDER BY total` works, but `ORDER BY total + 1` is an expression and fails, because inside an expression ORDER BY only sees input columns. The fix is the same: repeat the expression, as the example does for `doubled`.',
      L(item, 'SELECT name, price * qty AS total,', '       price * qty * 2 AS doubled', 'FROM item', 'ORDER BY total DESC;'),
      'pad|12|24\npen|10|20\nink|7|14',
    ),
    explain(
      'When an alias and a column share a name',
      'An alias may reuse the name of a column of the table, as in `-price AS price`, which turns each price negative. A bare name in ORDER BY then could mean either. PostgreSQL picks the output column, the alias. In the example `ORDER BY price` sorts by the negated prices: ink (-7) first, then pad (-4), then pen (-2), which is the opposite of sorting by the stored prices. WHERE never sees aliases, so there `price` is always the column of the table. Pick a new alias name to avoid the confusion.',
      L(item, 'SELECT name, -price AS price', 'FROM item', 'ORDER BY price;'),
      'ink|-7\npad|-4\npen|-2',
    ),
    explain(
      'Name it first, then filter: a subquery in FROM',
      'To filter on an alias, compute it in one query and filter in another. A subquery is a complete SELECT in parentheses inside another query. Placed in FROM, its result acts like a table: the outer query reads its rows, and the inner aliases are now its column names, so the outer WHERE can use them. Give the subquery a name with AS (here `t`; PostgreSQL before 16 requires it). The example computes `total` inside, then the outer query keeps totals over 8 and sorts them: pen|10, pad|12.',
      L(item, 'SELECT name, total', 'FROM (SELECT name, price * qty AS total FROM item) AS t', 'WHERE total > 8', 'ORDER BY total;'),
      'pen|10\npad|12',
    ),
    explain(
      'Slips that still run',
      'Some mistakes raise no error. `AS` is optional, so a forgotten comma turns the next column into an alias: `SELECT name price` returns only the names, under the heading price, and the prices are gone. Write the commas, and write `AS`. `SELECT DISTINCT` removes repeated rows from the result: three items give two `bulk` values, f and t. In ORDER BY (and GROUP BY) a whole number means a position in the select list, so `ORDER BY 1` sorts by the first entry. That is handy in a console, but in saved code adding a column can change what the number means.',
      L(item, 'SELECT name price FROM item ORDER BY 1;', 'SELECT DISTINCT qty > 2 AS bulk FROM item ORDER BY 1;'),
      'ink\npad\npen\nf\nt',
    ),
    watch('Run the statements one at a time. CREATE TABLE and INSERT 2 set up two products. The SELECT works out `net` (price minus discount) for each row, then ORDER BY sorts by that alias, largest first: desk|90.00, then lamp|35.00.'),
    gotcha('An alias is visible only to ORDER BY, and only as a bare name. WHERE, the other entries of the same select list and any expression in ORDER BY can\'t see it: repeat the expression, or compute it in a subquery in FROM and use the name outside.'),
    recap('The select list is worked out once per input row.', 'WHERE runs before SELECT, so it never sees an alias.', 'ORDER BY may use an alias, but only on its own; an alias wins over a column with the same name.', 'To filter on a computed value, compute it in a subquery in FROM.'),
  ],
  'sql-filter': [
    guess('Which titles does the last query return?', L(chores, 'SELECT title FROM chore WHERE NOT done ORDER BY id LIMIT 2 OFFSET 1;'), ['review, ship', 'ship, plan', 'draft, review'], 1, 'ship\nplan', 'WHERE keeps the 3 unfinished chores, ORDER BY sorts them by id, OFFSET 1 skips review, LIMIT 2 keeps the next two.'),
    explain(
      'The order of work',
      'The clauses are worked out in the order from Chapter 0: FROM picks the table, WHERE keeps the rows whose condition is true, SELECT works out the select list, ORDER BY sorts. OFFSET then skips rows of the sorted result and LIMIT keeps the next ones. A boolean column (true or false) is a condition by itself: `WHERE done` keeps finished chores and `WHERE NOT done` the others, because NOT turns true into false. In the example three chores are not done, and sorted by title they read plan, review, ship.',
      L(chores, 'SELECT id, title', 'FROM chore', 'WHERE NOT done', 'ORDER BY title;'),
      '4|plan\n2|review\n3|ship',
    ),
    explain(
      'AND before OR',
      'When a condition mixes AND and OR, AND is worked out first, the way `*` comes before `+`. So `floor = 3 OR sea AND price < 100` means `floor = 3 OR (sea AND price < 100)`: a room passes if it is on floor 3, or if it has a sea view and costs under 100. Rooms 1 (sea, 80) and 3 (floor 3) pass. Parentheses change the grouping: `(floor = 3 OR sea) AND price < 100` demands a price under 100 in every case, so only room 1 passes. When you mix the two, write the parentheses.',
      L('CREATE TABLE room (id int, floor int, sea boolean, price int);', 'INSERT INTO room VALUES (1, 1, true, 80), (2, 2, true, 150),', '  (3, 3, false, 200), (4, 1, false, 60);', 'SELECT id FROM room WHERE floor = 3 OR sea AND price < 100 ORDER BY id;', 'SELECT id FROM room WHERE (floor = 3 OR sea) AND price < 100 ORDER BY id;'),
      '1\n3\n1',
    ),
    explain(
      'Pages: skip the pages before',
      'A page of n rows is `LIMIT n OFFSET k`, where k is the number of rows on all earlier pages: page p starts at `OFFSET (p - 1) * n`. With 2 rows per page, page 1 is OFFSET 0, page 2 is OFFSET 2, page 3 is OFFSET 4. A boolean sorts false before true, so `ORDER BY done, id` lists the unfinished chores first. An OFFSET one too small repeats the last row of the previous page. The sort must also give every row a fixed place: if rows tie, the database may order them differently on each query, so a row can show on two pages or on none. End the sort with a column whose values never repeat, such as `id`.',
      L(chores, 'SELECT id, title FROM chore ORDER BY done, id LIMIT 2;', 'SELECT id, title FROM chore ORDER BY done, id LIMIT 2 OFFSET 2;'),
      '2|review\n3|ship\n4|plan\n1|draft',
    ),
    explain(
      'Keyset paging: start after the last row seen',
      'OFFSET has a cost: the skipped rows still have to be computed, so a large OFFSET is slow (the PostgreSQL docs say so). Keyset paging remembers the last row of the page instead and asks for the rows after it, so nothing is skipped, and a row added earlier in the order can\'t shift the page. With one unique sort column that is `WHERE id > 7 ORDER BY id LIMIT n`. With two, compare them as a pair: row values compare left to right, so `(done, id) > (false, 3)` means after chore 3 in the order of `ORDER BY done, id`. A quoted date such as `(\'2024-05-02\', 7)` is read as a date when the other side is a date column. The example reads the next two chores after id 3: plan, then draft.',
      L(chores, 'SELECT id, title FROM chore', 'WHERE (done, id) > (false, 3)', 'ORDER BY done, id LIMIT 2;'),
      '4|plan\n1|draft',
    ),
    explain(
      'Where NULLs sort',
      'NULL, the missing value, has a place in a sort too: PostgreSQL sorts it as if it were larger than every value. So with ascending order NULLs come last, and with `DESC` they come first. Add `NULLS FIRST` or `NULLS LAST` after a sort column to choose. In the example `ORDER BY done_at DESC` puts the unfinished task (review, no date) at the top, before ship (9 May) and draft (2 May). `ORDER BY done_at DESC NULLS LAST` keeps newest first and moves review to the bottom.',
      L('CREATE TABLE task (id int, title text, done_at date);', "INSERT INTO task VALUES (1, 'draft', '2024-05-02'), (2, 'review', NULL), (3, 'ship', '2024-05-09');", 'SELECT title FROM task ORDER BY done_at DESC;', 'SELECT title FROM task ORDER BY done_at DESC NULLS LAST;'),
      'review\nship\ndraft\nship\ndraft\nreview',
    ),
    watch('Run the statements one at a time. After CREATE TABLE and INSERT 5, the SELECT keeps the four unfinished chores (ids 2 to 5), sorts them by id, skips one with OFFSET 1 and keeps two with LIMIT 2: 3|ship and 4|retro.'),
    gotcha('LIMIT and OFFSET count rows in the sorted order. Without ORDER BY, or when rows tie on the sort columns, that order can change from one query to the next, so pages can repeat or miss rows. End the sort with a column whose values never repeat, such as id.'),
    recap('FROM, WHERE, SELECT, ORDER BY, then OFFSET skips and LIMIT keeps.', 'AND binds before OR: add parentheses when you mix them.', 'Page p of n rows: `LIMIT n OFFSET (p - 1) * n`, over a sort that ends with a unique column.', 'NULLs sort last ascending and first with DESC; NULLS FIRST / LAST choose.'),
  ],
  'sql-null': [
    guess('How many rows does the last query return?', L(people, "SELECT name FROM person WHERE city <> 'Oslo';"), ['2', '1', '3'], 1, 'Cy', "Bo's city is NULL, and NULL <> 'Oslo' is unknown, not true, so WHERE drops Bo."),
    explain(
      'Unknown, not a value',
      'NULL means the value is unknown. A condition can therefore have three results: true, false, or unknown, which SQL also writes as NULL. Any comparison with NULL is unknown: is an unknown city equal to Oslo? Nobody knows. That includes `<>` (not equal), `city = NULL` and even `NULL = NULL`, unlike `None == None` in Python or `null == null` in Java. Arithmetic and functions agree: `1 + NULL` and `upper(NULL)` are NULL. WHERE keeps a row only when its condition is true, so an unknown row is dropped just like a false one. In the example Bo\'s city is NULL, so both comparisons and `upper(city)` show ∅.',
      L(people, "SELECT name, city = 'Oslo' AS in_oslo,", "       city <> 'Oslo' AS elsewhere,", '       upper(city) AS shout', 'FROM person ORDER BY id;'),
      'Ada|t|f|OSLO\nBo|∅|∅|∅\nCy|f|t|ROME',
    ),
    explain(
      'AND, OR and NOT with unknown',
      'AND, OR and NOT handle unknown by asking: would the answer change if the unknown were true or false? `true OR unknown` is true whatever the unknown is, and `false AND unknown` is false. When the answer does depend on it, the result stays unknown: `true AND unknown` is unknown, and so is `NOT unknown`. So `WHERE a OR b` keeps a row with an unknown `a` if `b` is true. In the example `x` is NULL in the only row, and the four expressions give t, f, ∅, ∅.',
      L('CREATE TABLE flag (x boolean);', 'INSERT INTO flag VALUES (NULL);', 'SELECT x OR true, x AND false, x AND true, NOT x FROM flag;'),
      't|f|∅|∅',
    ),
    explain(
      'Testing for NULL',
      'To ask whether a value is missing, write `IS NULL` or `IS NOT NULL`: these always answer true or false, never unknown. `a IS DISTINCT FROM b` is a not-equal that treats NULL as an ordinary value: it is true when one side is NULL and the other is not, and false when both are NULL. `IS NOT DISTINCT FROM` is the matching equals, a null-safe `=`; use it when the other side may itself be NULL. The first query finds the person with no city, Bo. The second asks for everyone not in Oslo and, unlike `city <> \'Oslo\'`, keeps Bo as well as Cy. The third finds Bo again, as IS NULL does.',
      L(people, 'SELECT name FROM person WHERE city IS NULL;', "SELECT name FROM person WHERE city IS DISTINCT FROM 'Oslo' ORDER BY id;", 'SELECT name FROM person WHERE city IS NOT DISTINCT FROM NULL;'),
      'Bo\nBo\nCy\nBo',
    ),
    explain(
      'NOT IN and a NULL in the list',
      '`x IN (...)` can take its list from a subquery, a SELECT in parentheses whose rows become the list. `x NOT IN (list)` is true only if x differs from every value. If the list holds a NULL, "x differs from NULL" is unknown, so NOT IN is never true and WHERE drops every row. Folders 3 and 4 are nobody\'s parent, yet the first query returns nothing, because folder 1 has a NULL parent. The second removes the NULL inside the subquery and returns 3 and 4.',
      L('CREATE TABLE folder (id int, parent int);', 'INSERT INTO folder VALUES (1, NULL), (2, 1), (3, 1), (4, 2);', 'SELECT id FROM folder', 'WHERE id NOT IN (SELECT parent FROM folder) ORDER BY id;', 'SELECT id FROM folder', 'WHERE id NOT IN (SELECT parent FROM folder WHERE parent IS NOT NULL)', 'ORDER BY id;'),
      '3\n4',
    ),
    explain(
      'Counting around NULLs',
      'Chapter 0 showed that `count(*)` counts rows and `count(col)` counts only the rows where the column is not NULL. `count(DISTINCT col)` goes one step further: it counts the different values, each once, and still skips NULL. The example has 5 visits. Two have no visitor, so `count(visitor)` is 3: ana, bo and ana again. Only two different people visited, so `count(DISTINCT visitor)` is 2.',
      L('CREATE TABLE visit (page text, visitor text);', "INSERT INTO visit VALUES ('home', 'ana'), ('shop', NULL), ('home', 'bo'),", "  ('help', 'ana'), ('shop', NULL);", 'SELECT count(*), count(visitor), count(DISTINCT visitor) FROM visit;'),
      '5|3|2',
    ),
    explain(
      'Replacing NULL: coalesce and nullif',
      '`coalesce(a, b, ...)` returns the first argument that is not NULL, so `coalesce(amount, 0)` turns a missing amount into 0. `nullif(a, b)` goes the other way: it gives NULL when a equals b, and a otherwise. That guards a division, because `amount / nullif(hours, 0)` is NULL for 0 hours instead of an error. `sum` or `max` over no rows is NULL (only `count` gives 0), so `coalesce(sum(amount), 0)` gives 0. coalesce fills a NULL in a row that exists; it can\'t bring back a row that WHERE (or a join, Chapter 2) already dropped. In the example cy has no amount and bo no hours; no pay row matches zed.',
      L('CREATE TABLE pay (who text, amount int, hours int);', "INSERT INTO pay VALUES ('ana', 90, 3), ('bo', 40, 0), ('cy', NULL, 2);", 'SELECT who, coalesce(amount, 0) AS paid,', '       amount / nullif(hours, 0) AS rate', 'FROM pay ORDER BY who;', "SELECT sum(amount), coalesce(sum(amount), 0) FROM pay WHERE who = 'zed';"),
      'ana|90|30\nbo|40|∅\ncy|0|∅\n∅|0',
    ),
    watch("Run the statements one at a time. The SELECT gives three rows: 1|f|f (ada is not different from 'ada'), 2|∅|t (the NULL nickname: the comparison is unknown, but IS NULL is true) and 3|t|f."),
    gotcha('`NOT (x = 5)` is still unknown when x is NULL, because NOT of unknown is unknown. So `WHERE NOT (x = 5)` leaves that row out too. Use `x IS DISTINCT FROM 5` when a missing value should count as different.'),
    recap('NULL means unknown; any comparison with it is unknown, and WHERE keeps only true.', '`true OR unknown` is true and `false AND unknown` is false; the rest stays unknown.', 'Test with IS NULL, IS NOT NULL or IS [NOT] DISTINCT FROM; replace NULL with coalesce, guard a division with nullif.', 'One NULL in a NOT IN list makes it match nothing; count(col) and count(DISTINCT col) skip NULLs.'),
  ],
  'sql-expressions': [
    guess('What does this return?', 'SELECT 7 / 2, 7 / 2.0;', ['3.5 and 3.5', '3 and 3.5000000000000000', '3 and 3'], 1, '3|3.5000000000000000', 'Integer divided by integer truncates; once one side is numeric, the decimals stay.'),
    explain(
      'Types decide the result',
      'Every value has a type, and an operator such as `/` behaves according to the types it gets. `7` is an int (a whole number), `2.0` is a numeric (an exact decimal), `\'7\'` is text. An int divided by an int gives an int: the fraction is cut off towards zero, so `7 / 2` is 3 and `-7 / 2` is -3 (Python\'s `/` would give 3.5). `%` gives the remainder, with the sign of the left side: `7 % 2` is 1 and `-7 % 2` is -1 (as in Java; Python gives 1). If one side is numeric, the result is numeric and keeps the decimals: `7 / 2.0` is 3.5 followed by zeros, and how many depends on the values. `round(x, 2)` fixes the count.',
      'SELECT 7 / 2 AS whole, 7 % 2 AS rest, -7 % 2 AS neg_rest, -7 / 2 AS neg,\n       7 / 2.0 AS exact, round(7 / 2.0, 2) AS fixed;',
      '3|1|-1|-3|3.5000000000000000|3.50',
    ),
    explain(
      'Converting with ::',
      '`value::type` converts, or casts, a value to another type: `9::numeric` is the numeric 9. `::` binds tighter than any arithmetic, so `9 / 4::numeric` casts only the 4, and the division is still numeric: 2.25. Casting the result is too late: `(9 / 4)::numeric` divides integers first, giving 2. Arithmetic runs left to right, so `9 / 4 * 1.0` divides first (2) and then gives 2.0, while `9 * 1.0 / 4` makes a numeric first and keeps 2.25. A function such as `round` can\'t bring back what the division already dropped.',
      'SELECT 9::numeric / 4 AS a, 9 / 4::numeric AS b, (9 / 4)::numeric AS c,\n       9 / 4 * 1.0 AS d, 9 * 1.0 / 4 AS e;',
      '2.2500000000000000|2.2500000000000000|2|2.0|2.2500000000000000',
    ),
    explain(
      'Text that looks like numbers',
      'Text sorts character by character: first characters are compared, and the next ones only matter when those are equal (this database compares character codes, so capitals come before lower-case letters). So the text \'100\' comes before \'12\' (both start with 1, and 0 comes before 2), and both come before \'8\'. Numbers stored as text therefore sort wrongly. Sort by a cast, `ORDER BY code::int`, to compare them as numbers: 8, 12, 100. Better still, store numbers in a number column in the first place.',
      L('CREATE TABLE shelf (code text);', "INSERT INTO shelf VALUES ('8'), ('12'), ('100');", 'SELECT code FROM shelf ORDER BY code;', 'SELECT code FROM shelf ORDER BY code::int;'),
      '100\n12\n8\n8\n12\n100',
    ),
    explain(
      'CASE picks the first true WHEN',
      '`CASE WHEN condition THEN result ... ELSE other END` chooses a value per row. The WHENs are tried from the top, and the first one whose condition is true gives the result; later ones are not looked at. So order matters: put the strictest test first. Ada (95) passes `score >= 90` and gets honors; if `score >= 60` came first, it would catch her too and say pass. When no WHEN is true, ELSE gives the result, and with no ELSE the result is NULL, as for Cy (40).',
      L('CREATE TABLE exam (student text, score int);', "INSERT INTO exam VALUES ('Ada', 95), ('Ben', 72), ('Cy', 40);", 'SELECT student,', "  CASE WHEN score >= 90 THEN 'honors'", "       WHEN score >= 60 THEN 'pass' END AS result", 'FROM exam ORDER BY student;'),
      'Ada|honors\nBen|pass\nCy|∅',
    ),
    explain(
      'Counting with CASE',
      '`count(x)` skips NULLs. A CASE without ELSE gives NULL for rows that don\'t match, so `count(CASE WHEN goals > 0 THEN 1 END)` counts only the matching rows (any non-NULL value after THEN works, 1 is the habit). It is often used with `GROUP BY team`, which the Grouping lesson in Chapter 2 covers: it gathers the rows with the same team into one group, and each count then runs per group. Reds played 3 games and scored in 2; blues scored in both of theirs.',
      L('CREATE TABLE game (team text, goals int);', "INSERT INTO game VALUES ('reds', 2), ('reds', 0), ('blues', 1),", "  ('blues', 3), ('reds', 1);", 'SELECT team, count(*) AS games,', '       count(CASE WHEN goals > 0 THEN 1 END) AS scored', 'FROM game GROUP BY team ORDER BY team;'),
      'blues|2|2\nreds|3|2',
    ),
    explain(
      'Functions and limits you will meet',
      '`greatest(a, b, ...)` and `least(...)` return the largest or smallest argument and skip NULLs; they give NULL only when every argument is NULL. `^` is power, not XOR as in Python or Java: it binds tighter than `*` and groups left to right, so `2 * 3 ^ 2` is 18 and `2 ^ 3 ^ 2` is 64. `random()` gives a number from 0 up to, but not including, 1. An `int` holds at most 2147483647: one more fails with `integer out of range`, so ids and counters that may grow use `bigint` (about 9.2e18). `count(*)` is a bigint, as `pg_typeof` (which names a value\'s type) shows. Some drivers, such as node-postgres, return bigint as a string, since a JavaScript number can\'t hold every 64-bit value.',
      "SELECT greatest(3, NULL, 8) AS big, least(NULL, 4, 2) AS small,\n       2 * 3 ^ 2 AS power, pg_typeof(count(*)) AS count_type,\n       2147483647::bigint + 1 AS past_int;",
      '8|2|18|bigint|2147483648',
    ),
    watch('Run the statements one at a time. Account 1 (balance 7) gives 1|3|3.5000000000000000|open: the int division drops the half, the numeric one keeps it. Account 2 (balance 0) matches no WHEN, and with no ELSE its status is ∅.'),
    gotcha(),
    recap('int / int drops the fraction, and `%` takes the sign of the left side; make one side numeric to keep decimals.', '`::` casts the value right before it, and binds tighter than arithmetic.', 'Text sorts character by character, so cast to sort as numbers; CASE gives the first true WHEN, else ELSE, else NULL.', 'greatest and least skip NULL; an int stops at 2147483647, so use bigint for growing ids.'),
  ],
  'sql-time': [
    guess('What does this return?', 'SELECT 0.1::numeric + 0.2::numeric = 0.3, 0.1::float8 + 0.2::float8 = 0.3;', ['t and t', 't and f', 'f and f'], 1, 't|f', 'numeric stores exact decimals; double precision (float8) stores binary approximations, like Python floats or Java doubles.'),
    explain(
      'Exact and approximate numbers',
      'numeric stores decimal digits exactly, so 0.1 + 0.2 is exactly 0.3. `numeric(5,2)` allows 5 digits, 2 after the point, so 3 before it; that suits money. Extra decimals are rounded first (`12.345` is stored as 12.35, and 9.96 into `numeric(3,1)` becomes 10.0 and fits); too many digits before the point is an error. `real` and `double precision` (also written `float8`) store numbers in binary, like Python floats or Java doubles: most decimals can only be approximated, so 0.1 + 0.2 is 0.30000000000000004, not 0.3, and `approx` below is f. `sum` and `avg` of a double precision column stay double precision. Use numeric for exact amounts; never compare approximate numbers with `=`.',
      L('CREATE TABLE coin (x double precision);', 'INSERT INTO coin VALUES (0.1), (0.2);', 'SELECT 0.1::numeric + 0.2::numeric = 0.3 AS exact,', '       sum(x) = 0.3 AS approx, sum(x) AS total,', '       12.345::numeric(5,2) AS rounded', 'FROM coin;'),
      't|f|0.30000000000000004|12.35',
    ),
    explain(
      'Dates and intervals',
      'A `date` is a calendar day, written \'2024-01-31\'; `date \'2024-01-31\'` (a type name before the quoted value) is the same as casting it. An `interval` is a length of time such as `interval \'1 month\'`. Adding them gives a timestamp, a date with a time of day (here midnight); `::date` cuts the time off again. Months follow the calendar: the day of the month is kept unless the new month is too short, and then its last day is used, so 31 January plus a month is 29 February 2024 and 31 March plus a month is 30 April. A date minus a date is a number of days: 29 in February 2024.',
      "SELECT date '2024-01-31' + interval '1 month' AS plus,\n       (date '2024-01-31' + interval '1 month')::date AS d,\n       date '2024-03-31' + interval '1 month' AS apr,\n       date '2024-03-01' - date '2024-02-01' AS days;",
      '2024-02-29 00:00:00|2024-02-29|2024-04-30 00:00:00|29',
    ),
    explain(
      'Two kinds of timestamp',
      '`timestamp` (in full, timestamp without time zone) is a wall-clock reading with no zone. `timestamptz` (timestamp with time zone) is one instant, the same moment everywhere. You write it with an offset from UTC: \'+00\' is UTC, \'+09\' is Tokyo, and \'2024-03-10 21:00+09\' is the same instant as 12:00 UTC. It is always shown in the session time zone, a setting of the connection; this app\'s database uses UTC, so a and b both print as 12:00:00+00. `||` joins two texts, so `\'2024-07-01 08:00\' || \'-04\'` cast to timestamptz is the instant 12:00 UTC (column d); `::text` turns a timestamp into such a text, \'2024-07-01 08:00:00\', so the same trick works on a column.',
      "SELECT timestamptz '2024-03-10 12:00+00' AS a,\n       timestamptz '2024-03-10 21:00+09' AS b,\n       timestamp '2024-03-10 12:00' AS c,\n       ('2024-07-01 08:00' || '-04')::timestamptz AS d;",
      '2024-03-10 12:00:00+00|2024-03-10 12:00:00+00|2024-03-10 12:00:00|2024-07-01 12:00:00+00',
    ),
    explain(
      'AT TIME ZONE, both ways',
      '`AT TIME ZONE zone` converts in both directions. Applied to a timestamptz (an instant), it gives the wall-clock time in that zone: 12:00 UTC on 1 July is 08:00 in New York. Applied to a timestamp (a wall-clock reading), it reads that clock as local time in the zone and gives the instant: 08:00 in New York is 12:00 UTC. A place name such as \'America/New_York\' knows daylight saving time (UTC-4 in July). An abbreviation such as \'EST\' is a fixed offset (UTC-5), so it gives 13:00, an hour off in summer.',
      "SELECT timestamptz '2024-07-01 12:00+00' AT TIME ZONE 'America/New_York' AS ny_clock,\n       timestamp '2024-07-01 08:00' AT TIME ZONE 'America/New_York' AS instant,\n       timestamp '2024-07-01 08:00' AT TIME ZONE 'EST' AS est;",
      '2024-07-01 08:00:00|2024-07-01 12:00:00+00|2024-07-01 13:00:00+00',
    ),
    explain(
      'Whose midnight?',
      '`date_trunc(\'day\', value)` cuts a timestamp down to the start of its day (with \'month\', of its month). For a timestamptz, "the start of the day" depends on a zone, and date_trunc uses the session time zone. Order 1 was paid at 16:30 UTC on 1 March, which is already 01:30 on 2 March in Tokyo (UTC+9). Truncated as is, both orders fall on 1 March. To count Tokyo days, convert to Tokyo\'s wall clock first with AT TIME ZONE, then truncate: order 1 moves to 2 March. `GROUP BY x` gives one result row per distinct x (Chapter 2 teaches it), and `GROUP BY 1` or `ORDER BY 1` means the first entry of the select list.',
      L('CREATE TABLE ord (id int, paid_at timestamptz);', "INSERT INTO ord VALUES (1, '2024-03-01 16:30+00'), (2, '2024-03-01 10:00+00');", "SELECT id, date_trunc('day', paid_at) AS utc_day,", "       date_trunc('day', paid_at AT TIME ZONE 'Asia/Tokyo') AS tokyo_day", 'FROM ord ORDER BY id;'),
      '1|2024-03-01 00:00:00+00|2024-03-02 00:00:00\n2|2024-03-01 00:00:00+00|2024-03-01 00:00:00',
    ),
    explain(
      'Now, and spans that touch',
      '`now()` is the moment the current transaction (statements that succeed or fail together) began: every call inside it gives the same value, while `clock_timestamp()` reads the real clock. An interval can be multiplied and added to a timestamptz: the last query prints 2024-05-01 10:03:00+00. Treat a span as half-open: the start counts, the end does not. A hold from 10:00 to 10:30 and the next from 10:30 touch without overlapping, and at exactly 10:30 only the second is live: test `starts <= t AND ends > t`. With `>=` both match. It waits 20 ms (`pg_sleep`, a function that can stand in FROM like a one-row table) so the clock can move on.',
      L('CREATE TABLE hold (id int, starts timestamptz, ends timestamptz);', "INSERT INTO hold VALUES (1, '2024-05-01 10:00+00', '2024-05-01 10:30+00'),", "  (2, '2024-05-01 10:30+00', '2024-05-01 11:00+00');", "SELECT id FROM hold WHERE starts <= '2024-05-01 10:30+00' AND ends > '2024-05-01 10:30+00';", "SELECT id FROM hold WHERE starts <= '2024-05-01 10:30+00' AND ends >= '2024-05-01 10:30+00';", 'SELECT now() = transaction_timestamp() AS frozen, now() < clock_timestamp() AS moved,', "       timestamptz '2024-05-01 10:00+00' + 3 * interval '1 minute' AS later FROM pg_sleep(0.02);"),
      '2\n1\n2\nt|t|2024-05-01 10:03:00+00',
    ),
    watch("Run the statements one at a time. Both payments happened at the same instant, so GROUP BY paid_at puts them in one group (Chapter 2 covers GROUP BY). The SELECT gives t|2024-03-10 21:00:00: 0.10 + 0.20 is exactly 0.30 in numeric, and 12:00 UTC reads 21:00 on Tokyo's clock."),
    gotcha('A timestamp (without time zone) carries no zone. Casting it to timestamptz with `::timestamptz` silently reads it as session time (UTC in this app), so the same text means a different instant on a server set to another zone. Say which zone you mean with AT TIME ZONE.'),
    recap('numeric is exact; real and double precision, and their sums, are approximate.', 'Interval arithmetic follows the calendar and can be multiplied; now() is the start of the transaction.', 'timestamptz is an instant shown in the session zone; timestamp is a wall clock.', 'AT TIME ZONE converts between the two; date_trunc on a timestamptz uses the session zone; treat spans as half-open, end excluded.'),
  ],
};
