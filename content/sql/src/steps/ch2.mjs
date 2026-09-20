// SQL Chapter 2 · Combining data (scope B rework, 2026-10-14). Assumes SQL Chapters 0–1. Each lesson teaches everything
// its checks use; every guess and example runs on PostgreSQL (and PGlite) through build-stage1.mjs, and every result
// the text quotes is the example's verified output. Facts follow the PostgreSQL documentation.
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
/** An explanation whose example runs and gives `output` (rows as a|b, NULL as ∅). */
const explain = (title, text, code, output) => ({ kind: 'explain', title, text, code, verify: { output } });
const watch = (text) => ({ kind: 'watch', text });
const gotcha = (text) => ({ kind: 'gotcha', ...(text ? { text } : {}) });
const recap = (...points) => ({ kind: 'recap', points });
const pg = (page, title) => {
  const [p, anchor] = page.split('#');
  return { title: `PostgreSQL docs: ${title}`, url: `https://www.postgresql.org/docs/current/${p}.html${anchor ? '#' + anchor : ''}` };
};

const sales = L('CREATE TABLE sale (region text, amount int);', "INSERT INTO sale VALUES ('north', 10), ('north', 30), ('south', 5), ('west', 50);");
const teams = L(
  'CREATE TABLE team (id int, name text);',
  'CREATE TABLE player (id int, team_id int, name text);',
  "INSERT INTO team VALUES (1, 'Reds'), (2, 'Blues');",
  "INSERT INTO player VALUES (10, 1, 'Ana'), (11, 1, 'Bo');",
);
const shop = L(
  'CREATE TABLE member (id int, name text);',
  'CREATE TABLE purchase (id int, member_id int);',
  "INSERT INTO member VALUES (1, 'Ada'), (2, 'Ben'), (3, 'Cy');",
  'INSERT INTO purchase VALUES (10, 1), (11, 1), (12, 3), (13, NULL);',
);
const emp = L('CREATE TABLE emp (name text, dept text, pay int);', "INSERT INTO emp VALUES ('Ada', 'ops', 50), ('Ben', 'ops', 70),", "  ('Cy', 'dev', 90), ('Dee', 'dev', 60);");
const twoSets = (a, b) => L('CREATE TABLE a (x int);', 'CREATE TABLE b (x int);', `INSERT INTO a VALUES ${a};`, `INSERT INTO b VALUES ${b};`);
const staff = L('CREATE TABLE staff (id int, name text, boss_id int);', "INSERT INTO staff VALUES (1, 'Ada', NULL), (2, 'Ben', 1), (3, 'Cy', 2),", "  (4, 'Dee', 1), (5, 'Eve', 3);");

export const sources = {
  'sql-aggregate': [pg('tutorial-agg', 'Tutorial: Aggregate Functions'), pg('queries-table-expressions#QUERIES-GROUP', 'GROUP BY and HAVING'), pg('sql-expressions#SYNTAX-AGGREGATES', 'Aggregate Expressions (FILTER)'), pg('functions-aggregate', 'Aggregate Functions')],
  'sql-joins': [pg('tutorial-join', 'Tutorial: Joins Between Tables'), pg('queries-table-expressions#QUERIES-JOIN', 'Joined Tables (LEFT, FULL, USING)')],
  'sql-join-patterns': [pg('queries-table-expressions#QUERIES-JOIN', 'Joined Tables (CROSS JOIN, aliases)'), pg('functions-subquery', 'Subquery Expressions (EXISTS)'), pg('tutorial-join', 'Tutorial: self joins')],
  'sql-subqueries': [pg('sql-expressions', 'Value Expressions (scalar subqueries)'), pg('functions-subquery', 'Subquery Expressions (IN, ANY)'), pg('functions-comparisons#FUNCTIONS-COMPARISONS-ANY-SOME', 'ANY with an array')],
  'sql-set-ops': [pg('queries-union', 'Combining Queries (UNION, INTERSECT, EXCEPT)'), pg('queries-order', 'Sorting Rows (ORDER BY)')],
  'sql-cte': [pg('queries-with', 'WITH Queries (Common Table Expressions)'), pg('queries-with#QUERIES-WITH-MODIFYING', 'Data-Modifying Statements in WITH'), pg('queries-with#QUERIES-WITH-CYCLE', 'Cycle Detection')],
  'sql-windows': [pg('tutorial-window', 'Tutorial: Window Functions'), pg('functions-window', 'Window Functions'), pg('sql-expressions#SYNTAX-WINDOW-FUNCTIONS', 'Window Function Calls (frames)')],
};

export default {
  'sql-aggregate': [
    guess('Which regions does the last query return?', L(sales, 'SELECT region FROM sale GROUP BY region HAVING sum(amount) > 20 ORDER BY region;'), ['north and west', 'west only', 'north, south and west'], 0, 'north\nwest', 'HAVING keeps whole groups: north totals 40 and west 50; south has only 5.'),
    explain(
      'One row per group',
      'In Chapter 0 an aggregate such as `count(*)` or `sum(amount)` turned all the rows into one value. `GROUP BY region` first puts the rows into groups, one for each different region, and then every aggregate gives one value per group, so the result has one row per group. The groups come out in no particular order, so add ORDER BY. Rows whose region is NULL are not dropped: together they form one group of their own, shown as ∅. In the example north has 2 sales totalling 40, and the two sales with no region make a fourth group: ∅|2|10.',
      L('CREATE TABLE sale (region text, amount int);', "INSERT INTO sale VALUES ('north', 10), ('north', 30), ('south', 5), ('west', 50),", '  (NULL, 7), (NULL, 3);', 'SELECT region, count(*), sum(amount)', 'FROM sale GROUP BY region ORDER BY region;'),
      'north|2|40\nsouth|1|5\nwest|1|50\n∅|2|10',
    ),
    explain(
      'What the select list may hold',
      'After GROUP BY, each output row stands for a whole group, so every entry of the select list must have one value per group. A grouped column qualifies, because it is the same in every row of the group, and so does an aggregate. A plain column that is neither, such as `amount` in `SELECT region, amount ... GROUP BY region`, fails: column "sale.amount" must appear in the GROUP BY clause or be used in an aggregate function. Which of north\'s two amounts would it show? Aggregate it instead, as with `max(amount)` here. (One exception, for a primary key, comes in the Joins lesson.)',
      L(sales, 'SELECT region, max(amount) AS biggest', 'FROM sale GROUP BY region ORDER BY region;'),
      'north|30\nsouth|5\nwest|50',
    ),
    explain(
      'Grouping by several columns',
      '`GROUP BY` can list several columns. A group is then one distinct combination of their values: shop 1 in 2023 and shop 1 in 2024 are different groups, so the query gives one row per (shop_id, yr) pair, 3 rows here, and not one per shop. Every listed column may appear in the select list next to the aggregates. Rows with NULL in a listed column still group together. To report at a finer grain, such as per shop and per month, add a column to GROUP BY.',
      L('CREATE TABLE sale (shop_id int, yr int, amount int);', 'INSERT INTO sale VALUES (1, 2023, 10), (1, 2023, 5), (1, 2024, 7), (2, 2024, 9);', 'SELECT shop_id, yr, count(*), sum(amount)', 'FROM sale GROUP BY shop_id, yr ORDER BY shop_id, yr;'),
      '1|2023|2|15\n1|2024|1|7\n2|2024|1|9',
    ),
    explain(
      'WHERE before, HAVING after',
      'The order of work gains two steps: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. WHERE removes single rows before the groups are made, so it can\'t use an aggregate: `WHERE sum(amount) > 20` fails with aggregate functions are not allowed in WHERE. HAVING comes after grouping and keeps or drops whole groups, using aggregates. SELECT runs after HAVING, so a name given with AS isn\'t visible there: repeat the aggregate. In the example WHERE drops the 5 in south, grouping leaves north (2 rows, 40) and west, and HAVING keeps north|40.',
      L(sales, 'SELECT region, sum(amount)', 'FROM sale', 'WHERE amount >= 10', 'GROUP BY region', 'HAVING count(*) >= 2;'),
      'north|40',
    ),
    explain(
      'Counting a column skips NULLs',
      'In a grouped query `count(*)` counts the rows of each group, and `count(col)` only the rows where col is not NULL. In the example every call happened, but some have no note: `count(*)` gives each person\'s calls (ana 2, bo 2), while `count(note)` counts the notes (ana 1, bo 0). To count the rows of each group, use `count(*)`. sum, avg, min and max skip NULLs the same way.',
      L('CREATE TABLE call (who text, note text);', "INSERT INTO call VALUES ('ana', NULL), ('ana', 'late'), ('bo', NULL), ('bo', NULL);", 'SELECT who, count(*) AS calls, count(note) AS notes', 'FROM call GROUP BY who ORDER BY who;'),
      'ana|2|1\nbo|2|0',
    ),
    explain(
      'FILTER: a WHERE for one aggregate',
      'To count or add only some rows of a group, put `FILTER (WHERE condition)` after an aggregate. Each aggregate has its own filter, so one query can show a group\'s row count and its large-order count side by side, which a single WHERE cannot. A group with no row passing the filter is still shown, but `count` of nothing is 0 while `sum`, `avg`, `min` and `max` of nothing are NULL, not 0: wrap them in `coalesce(x, 0)` when you want 0. In the example south and west have no order over 20, so big is 0 and big_sum is ∅.',
      L('CREATE TABLE ord (region text, amount int);', "INSERT INTO ord VALUES ('north', 10), ('north', 30), ('south', 5), ('west', 8);", 'SELECT region, count(*) AS n,', '  count(*) FILTER (WHERE amount > 20) AS big,', '  sum(amount) FILTER (WHERE amount > 20) AS big_sum', 'FROM ord GROUP BY region ORDER BY region;'),
      'north|2|1|30\nsouth|1|0|∅\nwest|1|0|∅',
    ),
    watch('Run the statements one at a time. WHERE removes the -5 row first, GROUP BY makes three groups (food with 12 and 30, rent, fun), and HAVING keeps only groups with at least 2 rows: food|2|42.00.'),
    gotcha('An aggregate is not allowed in WHERE: filter groups with HAVING, and repeat the aggregate there, because an AS name is not visible yet. Every column in the select list must be grouped or inside an aggregate (a primary key is the one exception, see Joins).'),
    recap('GROUP BY makes one row per distinct combination of its columns; all NULLs form one group.', 'Select only grouped columns and aggregates. WHERE filters rows before grouping; HAVING filters groups after.', '`count(*)` counts rows; `count(col)`, sum and avg skip NULLs.', '`agg(...) FILTER (WHERE ...)` aggregates some rows only; sum of no rows is NULL, count is 0.'),
  ],
  'sql-joins': [
    guess('How many rows does the last query return?', L(teams, 'SELECT t.name, p.name FROM team t LEFT JOIN player p ON p.team_id = t.id;'), ['2', '3', '4'], 1, 'Reds|Ana\nReds|Bo\nBlues|∅', 'Reds matches two players (two rows); Blues has none, and LEFT JOIN keeps it once with NULL.'),
    explain(
      'Two tables, one join',
      'A database keeps teams in one table and players in another; each player row stores its team\'s id in `team_id`. `A JOIN B ON condition` (also written INNER JOIN) tries every row of A with every row of B and keeps each pair for which the condition is true, as one row holding the columns of both. `FROM team t` gives the table a short alias, t (like `AS t`); `t.name` is team\'s name column, which says which table when both have a name. A row with no partner disappears: Cy\'s team 3 doesn\'t exist and Blues has no players. A row with several partners appears once per partner: Reds twice.',
      L(teams, "INSERT INTO player VALUES (12, 3, 'Cy');", 'SELECT t.name, p.name', 'FROM team t JOIN player p ON p.team_id = t.id', 'ORDER BY p.name;'),
      'Reds|Ana\nReds|Bo',
    ),
    explain(
      'Joins multiply rows',
      'Because a row appears once per match, a join can repeat values, and aggregates then count them again. Order 1 (total 100) has two lines and order 2 (total 50) one, so the join holds order 1 twice: `sum(o.total)` gives 100 + 100 + 50 = 250, not 150. Before you aggregate over a join, ask how many rows each row turns into. Sum the order table on its own, or total each side in a subquery first, when each order must count once. A total joined to rows of finer grain repeats the same way.',
      L('CREATE TABLE ord (id int, total int);', 'CREATE TABLE line (id int, ord_id int);', 'INSERT INTO ord VALUES (1, 100), (2, 50);', 'INSERT INTO line VALUES (1, 1), (2, 1), (3, 2);', 'SELECT sum(o.total) FROM ord o JOIN line l ON l.ord_id = o.id;', 'SELECT sum(total) FROM ord;'),
      '250\n150',
    ),
    explain(
      'LEFT JOIN keeps every left row',
      '`A LEFT JOIN B` (or LEFT OUTER JOIN) keeps every row of A, the left table, the one written first. Matched rows pair up as before. A left row with no match is kept once, with NULL in every column of B: this is called a null-extended row. Blues has no players, so it appears as Blues|∅. To find the left rows with no match at all, keep exactly those null-extended rows: `WHERE p.id IS NULL`, using a right-hand column that is never NULL in a real match.',
      L(teams, 'SELECT t.name, p.name', 'FROM team t LEFT JOIN player p ON p.team_id = t.id', 'ORDER BY t.name, p.name;', 'SELECT t.name FROM team t LEFT JOIN player p ON p.team_id = t.id', 'WHERE p.id IS NULL;'),
      'Blues|∅\nReds|Ana\nReds|Bo\nBlues',
    ),
    explain(
      'ON matches, WHERE filters afterwards',
      'ON decides which pairs match; WHERE then filters the joined rows. That matters for LEFT JOIN. `WHERE i.status = \'open\'` runs after the join, and drops Ada, whose invoice is paid, and Cy, whose null-extended row makes the test unknown: the LEFT JOIN acts like a plain JOIN. Put the condition in ON instead: `ON i.customer_id = c.id AND i.status = \'open\'` matches only open invoices, and customers without one stay, with NULL. The example shows both.',
      L('CREATE TABLE customer (id int, name text);', 'CREATE TABLE invoice (id int, customer_id int, status text);', "INSERT INTO customer VALUES (1, 'Ada'), (2, 'Ben'), (3, 'Cy');", "INSERT INTO invoice VALUES (10, 1, 'paid'), (11, 2, 'open');", 'SELECT c.name, i.id FROM customer c LEFT JOIN invoice i', "  ON i.customer_id = c.id WHERE i.status = 'open';", 'SELECT c.name, i.id FROM customer c LEFT JOIN invoice i', "  ON i.customer_id = c.id AND i.status = 'open' ORDER BY c.name;"),
      'Ben|11\nAda|∅\nBen|11\nCy|∅',
    ),
    explain(
      'Counting over a LEFT JOIN',
      'To count each customer\'s orders, with 0 for those with none, LEFT JOIN and GROUP BY, and count a column of the right table: `count(o.id)` skips the NULL of the null-extended row, so Ben gets 0, while `count(*)` counts that row and says 1. Here GROUP BY lists only `c.id`, yet `c.name` is allowed: when GROUP BY lists a table\'s primary key, that table\'s other columns are allowed too, because the key fixes them. A foreign key such as `o.customer_id` does not do this for another table\'s columns; only a table\'s own primary key does. Without the key, list `c.name` as well.',
      L('CREATE TABLE customer (id int PRIMARY KEY, name text);', 'CREATE TABLE ord (id int PRIMARY KEY, customer_id int);', "INSERT INTO customer VALUES (1, 'Ada'), (2, 'Ben'), (3, 'Cy');", 'INSERT INTO ord VALUES (10, 1), (11, 1), (12, 3);', 'SELECT c.name, count(*) AS all_rows, count(o.id) AS orders', 'FROM customer c LEFT JOIN ord o ON o.customer_id = c.id', 'GROUP BY c.id ORDER BY c.name;'),
      'Ada|2|2\nBen|1|0\nCy|1|1',
    ),
    explain(
      'FULL, RIGHT and USING',
      '`FULL JOIN` keeps the unmatched rows of both sides, with NULLs where the other side is missing: handy to compare two lists. `RIGHT JOIN` is a LEFT JOIN with the tables swapped, so write LEFT instead. `USING (member_id)` replaces `ON a.member_id = b.member_id` when both tables name the column alike, and the result shows that column once. Avoid NATURAL JOIN: it joins on every same-named column, so adding a column to a table silently changes the result. Here Ben has no card and card c3 has no member.',
      L('CREATE TABLE member (member_id int, name text);', 'CREATE TABLE card (member_id int, code text);', "INSERT INTO member VALUES (1, 'Ada'), (2, 'Ben');", "INSERT INTO card VALUES (1, 'c1'), (3, 'c3');", 'SELECT member_id, name, code', 'FROM member FULL JOIN card USING (member_id)', 'ORDER BY member_id;'),
      '1|Ada|c1\n2|Ben|∅\n3|∅|c3',
    ),
    watch('Run the statements one at a time: two CREATE TABLEs, then INSERT 3 twice. The SELECT gives Blues|∅ (no players, kept by LEFT JOIN with NULL), Greens|Cy, Reds|Ana and Reds|Bo (Reds once per player).'),
    gotcha('A condition on the right table in WHERE removes the null-extended rows, so the LEFT JOIN behaves like a plain JOIN. If unmatched left rows must stay, put that condition in ON.'),
    recap('JOIN keeps the pairs whose ON condition is true; a row appears once per match. Joins can repeat rows, and aggregates then count them again.', 'LEFT JOIN keeps unmatched left rows once, with NULLs on the right; ON decides matches, WHERE filters afterwards.', 'To count matches per left row, use count(right.key), not count(*); a primary key in GROUP BY allows its table\'s other columns.', 'FULL keeps unmatched rows of both sides; USING (col) shows the column once; avoid NATURAL.'),
  ],
  'sql-join-patterns': [
    guess('How many rows does the last query return?', L('CREATE TABLE a (x int);', 'CREATE TABLE b (y int);', 'INSERT INTO a VALUES (1), (2), (3);', 'INSERT INTO b VALUES (1), (NULL);', 'SELECT x FROM a WHERE x NOT IN (SELECT y FROM b);'), ['2', '0', '3'], 1, '', 'b contains NULL, so `x NOT IN (...)` is unknown for 2 and 3; WHERE keeps nothing.'),
    explain(
      'Every pair: CROSS JOIN',
      '`A CROSS JOIN B` pairs every row of A with every row of B and has no ON condition. With 2 sizes and 3 colours it gives 2 × 3 = 6 rows, one per combination. Use it when you really want all combinations, such as every size in every colour. A WHERE afterwards filters the pairs as usual: `WHERE name <> \'red\'` would remove the 2 red pairs and leave 4. Writing `FROM a, b` (a comma between tables) also makes every pair, and the join condition then goes in WHERE; forget it and you get every pair.',
      L('CREATE TABLE size (label text);', 'CREATE TABLE colour (name text);', "INSERT INTO size VALUES ('S'), ('M');", "INSERT INTO colour VALUES ('red'), ('blue'), ('green');", 'SELECT label, name FROM size CROSS JOIN colour', 'ORDER BY label, name;'),
      'M|blue\nM|green\nM|red\nS|blue\nS|green\nS|red',
    ),
    explain(
      'A table joined to itself',
      'A self join lists one table twice, under two aliases, to relate its rows to each other. Here each staff row stores its boss\'s id. Read `staff e` as the employee and `staff b` as the boss, then join on "the boss\'s id is the employee\'s boss_id": `b.id = e.boss_id`. Swapping the sides finds the employee\'s reports instead. Ada has no boss (boss_id is NULL), so a plain JOIN would drop her; LEFT JOIN keeps her with ∅.',
      L(staff, 'SELECT e.name, b.name AS boss', 'FROM staff e LEFT JOIN staff b ON b.id = e.boss_id', 'ORDER BY e.id;'),
      'Ada|∅\nBen|Ada\nCy|Ben\nDee|Ada\nEve|Cy',
    ),
    explain(
      'Each pair once',
      'Joining a table to itself to find pairs, such as teammates, needs care. With `a.id <> b.id` every pair comes out twice, as (Ada, Ben) and (Ben, Ada), because both orders pass the test. Use `a.id < b.id` instead: of the two orders only one has the smaller id on the left, so each pair appears once, and a row is never paired with itself. Three players give the three pairs Ada-Ben, Ada-Cy and Ben-Cy.',
      L('CREATE TABLE player (id int, name text);', "INSERT INTO player VALUES (1, 'Ada'), (2, 'Ben'), (3, 'Cy');", 'SELECT a.name, b.name', 'FROM player a JOIN player b ON a.id < b.id', 'ORDER BY a.id, b.id;'),
      'Ada|Ben\nAda|Cy\nBen|Cy',
    ),
    explain(
      'EXISTS: is there at least one?',
      '`EXISTS (subquery)` is true when the subquery returns at least one row; what it selects doesn\'t matter, so `SELECT 1` is usual. Inside, `m.id` refers to the outer row, so it is as if the subquery ran again for each member (PostgreSQL often turns it into a join): a correlated subquery, covered more in the next lesson. This keeps each member who has a purchase once, however many they have (a semi-join). A plain JOIN would list Ada twice, once per purchase. The first query gives Ada and Cy; the JOIN gives Ada, Ada, Cy.',
      L(shop, 'SELECT name FROM member m', 'WHERE EXISTS (SELECT 1 FROM purchase p WHERE p.member_id = m.id)', 'ORDER BY name;', 'SELECT m.name FROM member m JOIN purchase p ON p.member_id = m.id', 'ORDER BY m.name;'),
      'Ada\nCy\nAda\nAda\nCy',
    ),
    explain(
      'NOT EXISTS: none at all',
      '`NOT EXISTS (...)` keeps the rows for which the subquery finds nothing: the members with no purchase (an anti-join). Unlike NOT IN, it is not upset by NULLs: the purchase with no member simply matches nobody. Here purchase 13 has a NULL member_id, so `id NOT IN (SELECT member_id FROM purchase)` is unknown for everyone and counts 0, as Chapter 1 showed, while NOT EXISTS finds Ben. The LEFT JOIN with `WHERE p.id IS NULL` from the Joins lesson gives the same answer.',
      L(shop, 'SELECT name FROM member m', 'WHERE NOT EXISTS (SELECT 1 FROM purchase p WHERE p.member_id = m.id);', 'SELECT count(*) FROM member', 'WHERE id NOT IN (SELECT member_id FROM purchase);'),
      'Ben\n0',
    ),
    watch('Run the statements one at a time. Ada has two purchases, and Ben and Cy have none (purchase 12 has no member). NOT EXISTS keeps Ben and Cy. NOT IN would return no rows here, because the NULL member_id makes every test unknown.'),
    gotcha('NOT IN becomes unknown for every row once its list contains a NULL, so it quietly removes rows you wanted. Use NOT EXISTS for "has no match".'),
    recap('CROSS JOIN makes every pair: rows of A × rows of B.', 'A self join uses two aliases for one table; `a.id < b.id` lists each pair once.', 'EXISTS keeps rows with at least one match, once each.', 'NOT EXISTS keeps rows with no match, and is safe with NULLs.'),
  ],
  'sql-subqueries': [
    guess('What does the last query do?', L('CREATE TABLE t (n int);', 'INSERT INTO t VALUES (1), (2);', 'SELECT (SELECT n FROM t) AS one;'), ['Returns 1', 'Fails: more than one row returned', 'Returns 1 and 2'], 1, undefined, 'A scalar subquery must return at most one row; two rows is a runtime error.'),
    explain(
      'A subquery as a value',
      'A subquery in parentheses can stand wherever a single value can, in WHERE or in the select list, if it returns one column and at most one row. This is a scalar subquery. `(SELECT avg(pay) FROM emp)` runs once and gives 67.5, so the WHERE keeps the people paid more than that: Ben and Cy. In the select list, `(SELECT max(pay) FROM emp) - pay` computes each person\'s gap to the top pay. An aggregate without GROUP BY always gives exactly one row, which makes it a safe scalar subquery.',
      L(emp, 'SELECT name FROM emp WHERE pay > (SELECT avg(pay) FROM emp) ORDER BY name;', 'SELECT name, (SELECT max(pay) FROM emp) - pay AS gap FROM emp ORDER BY name;'),
      'Ben\nCy\nAda|40\nBen|20\nCy|0\nDee|30',
    ),
    explain(
      'Too many rows, or none',
      'A scalar subquery that returns two or more rows stops the query with an error: more than one row returned by a subquery used as an expression. One that returns two columns fails too: subquery must return only one column. One that returns no rows does not fail: it becomes NULL, and a comparison with NULL is unknown, so WHERE quietly keeps nothing. To test against several values, use IN, as in `team_id IN (SELECT id ...)`. The example asks for a value above 5 and gets NULL twice.',
      L('CREATE TABLE t (n int);', 'INSERT INTO t VALUES (1);', 'SELECT (SELECT n FROM t WHERE n > 5) AS none,', '       1 = (SELECT n FROM t WHERE n > 5) AS cmp;'),
      '∅|∅',
    ),
    explain(
      'Many values: IN and ANY',
      '`x IN (SELECT ...)` is true when x equals any value the subquery returns, which may be many rows of one column. It is how you filter by a set of ids, as in the first query: the players of the Oslo teams. `x = ANY (array)` means the same with an array on the right, a list of values held in one value and written `ARRAY[2, 3]`: the second query is `team_id IN (2, 3)`. Applications often pass such an array as a single parameter. A NULL never matches, either way: a NULL row value finds nothing, and a NULL element in the array (`ARRAY[2, NULL]`) equals nothing, not even a NULL row. `IN (subquery)` is the same as `= ANY (subquery)`.',
      L('CREATE TABLE team (id int, city text);', 'CREATE TABLE player (name text, team_id int);', "INSERT INTO team VALUES (1, 'Oslo'), (2, 'Rome'), (3, 'Oslo');", "INSERT INTO player VALUES ('Ana', 1), ('Bo', 2), ('Cy', 3), ('Di', 3);", "SELECT name FROM player WHERE team_id IN (SELECT id FROM team WHERE city = 'Oslo')", '  ORDER BY name;', 'SELECT name FROM player WHERE team_id = ANY (ARRAY[2, 3]) ORDER BY name;'),
      'Ana\nCy\nDi\nBo\nCy\nDi',
    ),
    explain(
      'Correlated: once per outer row',
      'A subquery can use columns of the outer query\'s current row; it is then correlated, and works as if it ran again for every outer row (PostgreSQL often plans it as a join). Here the outer table is `emp e`, and the subquery reads `emp i WHERE i.dept = e.dept`: for Ada (ops) it averages ops, 60; for Cy (dev) it averages dev, 75. Both use the same table, so the aliases e and i say which copy each column belongs to. The lesson snippet uses the same idea in WHERE to find people paid above their own department\'s average.',
      L(emp, 'SELECT name, dept,', '  (SELECT avg(pay) FROM emp i WHERE i.dept = e.dept) AS dept_avg', 'FROM emp e ORDER BY name;'),
      'Ada|ops|60.0000000000000000\nBen|ops|60.0000000000000000\nCy|dev|75.0000000000000000\nDee|dev|75.0000000000000000',
    ),
    explain(
      'Which table does a name mean?',
      'Inside a subquery, a column name without an alias is looked up in the innermost query first, and only then in the outer one. In `EXISTS (SELECT 1 FROM book b WHERE author_id = author_id)` both names are book\'s own column, so the test compares a column with itself and is true for every book: every author passes, Ben too. Writing `b.author_id = a.author_id` links the subquery to the outer row, and only Ada, who wrote a book, remains. Qualify every column in a correlated subquery.',
      L('CREATE TABLE author (author_id int, name text);', 'CREATE TABLE book (book_id int, author_id int);', "INSERT INTO author VALUES (1, 'Ada'), (2, 'Ben');", 'INSERT INTO book VALUES (10, 1);', 'SELECT name FROM author a WHERE EXISTS', '  (SELECT 1 FROM book b WHERE author_id = author_id) ORDER BY name;', 'SELECT name FROM author a WHERE EXISTS', '  (SELECT 1 FROM book b WHERE b.author_id = a.author_id) ORDER BY name;'),
      'Ada\nBen\nAda',
    ),
    watch("Run the statements one at a time. For each employee the subquery averages that employee's own department: ops 60, dev 75. Ben (70) and Cy (90) are above their department's average, so the SELECT returns Ben and Cy."),
    gotcha(),
    recap('A scalar subquery gives one value: one column, at most one row. Two rows is an error; no rows becomes NULL.', '`x IN (subquery)` and `x = ANY (array)` test against many values.', 'A correlated subquery uses the outer row, as if it ran once per row.', 'Unqualified names are looked up in the innermost query first.'),
  ],
  'sql-set-ops': [
    guess('How many rows does the last query return?', L('CREATE TABLE a (x int);', 'CREATE TABLE b (x int);', 'INSERT INTO a VALUES (1), (2), (2);', 'INSERT INTO b VALUES (2), (3);', 'SELECT x FROM a EXCEPT SELECT x FROM b;'), ['2', '1', '3'], 1, '1', 'EXCEPT keeps rows of the first query that are absent from the second, without duplicates: only 1.'),
    explain(
      'UNION stacks two results',
      'A join puts columns side by side; a set operation stacks the rows of two queries, one result under the other. `query1 UNION query2` returns the rows of both and removes duplicate rows, including duplicates inside one query: a holds 1, 2, 2 and b holds 2, 3, and the UNION gives 1, 2, 3. `UNION ALL` keeps every row, duplicates included, all 5 here. UNION ALL is also faster, because it doesn\'t look for duplicates. Within one query, `SELECT DISTINCT` removes duplicate rows the same way: `SELECT DISTINCT x FROM a` gives 1 and 2.',
      L(twoSets('(1), (2), (2)', '(2), (3)'), 'SELECT x FROM a UNION SELECT x FROM b ORDER BY x;', 'SELECT x FROM a UNION ALL SELECT x FROM b ORDER BY x;', 'SELECT DISTINCT x FROM a ORDER BY x;'),
      '1\n2\n3\n1\n2\n2\n2\n3\n1\n2',
    ),
    explain(
      'INTERSECT and EXCEPT',
      '`INTERSECT` keeps the rows that both queries return. `A EXCEPT B` keeps the rows of A that B doesn\'t return. Both remove duplicates, like UNION. EXCEPT is one-sided: a holds 1, 2, 2, 4 and b holds 2, 3, 4, so `a EXCEPT b` is 1 while `b EXCEPT a` is 3. `EXCEPT ALL` counts copies instead: each row of B cancels one copy in A, so with a = 1, 2, 2, 2 and b = 2 it would leave 1, 2, 2. In the example INTERSECT gives 2 and 4.',
      L(twoSets('(1), (2), (2), (4)', '(2), (3), (4)'), 'SELECT x FROM a INTERSECT SELECT x FROM b ORDER BY x;', 'SELECT x FROM a EXCEPT SELECT x FROM b ORDER BY x;', 'SELECT x FROM b EXCEPT SELECT x FROM a ORDER BY x;'),
      '2\n4\n1\n3',
    ),
    explain(
      'NULLs, precedence and types',
      'In set operations and DISTINCT two NULLs count as the same value, unlike `=`, which never matches NULLs (so joins and NOT IN treat them differently). With a = 1, NULL, NULL and b = NULL, 2, `INTERSECT` returns ∅ and `UNION` shows ∅ once. Mixed operators are not read strictly left to right: INTERSECT binds tighter than UNION and EXCEPT, so `SELECT 1 UNION ALL SELECT 2 INTERSECT SELECT 2` means 1 UNION ALL (2 INTERSECT 2): 1 and 2. Use parentheses to say what you mean. Paired columns need compatible types: 1 and 2.5 combine as numbers, but 1 and \'a\' fails.',
      L('CREATE TABLE a (x int);', 'CREATE TABLE b (x int);', 'INSERT INTO a VALUES (1), (NULL), (NULL);', 'INSERT INTO b VALUES (NULL), (2);', 'SELECT x FROM a INTERSECT SELECT x FROM b;', 'SELECT x FROM a UNION SELECT x FROM b ORDER BY x;', 'SELECT 1 UNION ALL SELECT 2 INTERSECT SELECT 2;'),
      '∅\n1\n2\n∅\n1\n2',
    ),
    explain(
      'Columns match by position',
      'The two queries must return the same number of columns, or the statement fails: each UNION query must have the same number of columns. Columns are paired by position, not by name, and their types must fit together. The combined result takes its column names from the first query. So cat\'s `name` and dog\'s `nick` become one column called name, and a constant such as `\'cat\' AS kind` labels where each row came from.',
      L('CREATE TABLE cat (name text);', 'CREATE TABLE dog (nick text);', "INSERT INTO cat VALUES ('Tom'), ('Kit');", "INSERT INTO dog VALUES ('Rex');", "SELECT name, 'cat' AS kind FROM cat", 'UNION', "SELECT nick, 'dog' FROM dog", 'ORDER BY name;'),
      'Kit|cat\nRex|dog\nTom|cat',
    ),
    explain(
      'One ORDER BY, at the end',
      'An ORDER BY written after the last query sorts the whole combined result, not just that last query. It can only use the result\'s column names, which come from the first query, or positions: in the previous example `ORDER BY name` and `ORDER BY 1` work, but `ORDER BY nick` fails with column "nick" does not exist. To count or sum the combined rows, wrap the set operation in a subquery in FROM, as here: 5 rows from `UNION ALL`.',
      L(twoSets('(1), (2), (2)', '(2), (3)'), 'SELECT count(*) FROM (', '  SELECT x FROM a UNION ALL SELECT x FROM b', ') AS both_sets;'),
      '5',
    ),
    watch('Run the statements one at a time. trial holds 1, 2, 2, 3 and paid holds 2, 3, 4. UNION stacks all seven rows, removes the repeated 2s and 3s, and ORDER BY sorts the combined result: 1, 2, 3, 4.'),
    gotcha('ORDER BY after a set operation sorts the combined result, not each query, and it uses the first query\'s column names. And UNION removes duplicates: use UNION ALL when every row counts, such as amounts to be summed.'),
    recap('UNION stacks results and removes duplicates; UNION ALL keeps them.', 'INTERSECT keeps rows in both; A EXCEPT B keeps rows of A not in B.', 'Two NULLs count as equal here; INTERSECT binds tighter than UNION and EXCEPT.', 'Columns pair by position and need compatible types; names come from the first query; one ORDER BY at the end sorts the combined rows.'),
  ],
  'sql-cte': [
    guess('What does the last query return?', L('WITH RECURSIVE n AS (', '  SELECT 1 AS i', '  UNION ALL', '  SELECT i + 1 FROM n WHERE i < 4', ')', 'SELECT sum(i) FROM n;'), ['4', '10', '15'], 1, '10', 'The seed gives 1, each round adds the next number until i reaches 4: 1 + 2 + 3 + 4 = 10.'),
    explain(
      'WITH names a query',
      '`WITH name AS (query)` written before a SELECT gives that query a name, and the SELECT can then read it like a table. Such a named query is called a common table expression, or CTE. It is a subquery in FROM, written first and with a name, which makes a long query read top to bottom. The name exists only for that one statement. The example computes each category\'s total once, in `totals`, then reads it twice: for the rows, and inside a scalar subquery for the average (toy 40, book 24, food 50: average 38).',
      L('CREATE TABLE sale (cat text, amount int);', "INSERT INTO sale VALUES ('toy', 10), ('toy', 30), ('book', 12), ('book', 12),", "  ('food', 50);", 'WITH totals AS (', '  SELECT cat, sum(amount) AS t FROM sale GROUP BY cat', ')', 'SELECT cat, t FROM totals', 'WHERE t > (SELECT avg(t) FROM totals) ORDER BY cat;'),
      'food|50\ntoy|40',
    ),
    explain(
      'A CTE is still a set of rows',
      'Joining with a CTE follows the usual join rules: a row appears once per match. A CTE keeps duplicate rows like any query: `big` has one row per invoice over 100, so a customer with two such invoices would appear twice in it, and each of their invoices would then match twice. Here `big` holds Ada and Ben once each. Joining all invoices to big on the customer keeps every invoice whose customer is in big: Ada\'s two and Ben\'s one, so ids 1, 2 and 3 come back (3 rows, not 2). Aggregates follow the usual rules too: `WHERE t > avg(t)` fails, because an aggregate can\'t be used in WHERE; compute it in a scalar subquery, as in the previous part.',
      L('CREATE TABLE invoice (id int, customer text, total int);', "INSERT INTO invoice VALUES (1, 'Ada', 120), (2, 'Ada', 80), (3, 'Ben', 200),", "  (4, 'Cy', 90);", 'WITH big AS (SELECT customer FROM invoice WHERE total > 100)', 'SELECT i.id FROM invoice i JOIN big b ON b.customer = i.customer', 'ORDER BY i.id;'),
      '1\n2\n3',
    ),
    explain(
      'Several CTEs in one WITH',
      'Write several CTEs in one WITH, separated by commas, with no second WITH. Each can read the CTEs written above it, so a long query becomes a pipeline you read from the top: `totals` sums per category, `big` keeps the large totals, and the final SELECT reads `big`. A CTE can\'t read one written below it: that fails with relation "big" does not exist. Each CTE name in one WITH must be unique: a second CTE called `totals` is an error. When a result is wrong, check the steps in order and find the first CTE whose rows are already wrong, or whose rows have disappeared.',
      L('CREATE TABLE sale (cat text, amount int);', "INSERT INTO sale VALUES ('toy', 10), ('toy', 30), ('book', 12), ('food', 50);", 'WITH totals AS (', '  SELECT cat, sum(amount) AS t FROM sale GROUP BY cat', '), big AS (', '  SELECT cat, t FROM totals WHERE t >= 40', ')', 'SELECT cat FROM big ORDER BY cat;'),
      'food\ntoy',
    ),
    explain(
      'A CTE that changes data',
      'A CTE can change data. `DELETE FROM job WHERE ...` removes rows, and `RETURNING id` makes it hand back the removed rows like a SELECT (Chapter 3 covers both). Name it in WITH and the next statement can use those rows: `moved` deletes the finished jobs and the INSERT copies their ids into `done`, moving rows in one statement. All parts see one snapshot of the database (its state when the statement began) and talk only through RETURNING, so the last statement prints 1: its main query still counts the bad job that its CTE deletes. A data-modifying CTE always runs once to the end, even if nothing reads it.',
      L('CREATE TABLE job (id int, state text);', 'CREATE TABLE done (id int);', "INSERT INTO job VALUES (1, 'ok'), (2, 'bad'), (3, 'ok');", 'WITH moved AS (', "  DELETE FROM job WHERE state = 'ok' RETURNING id", ')', 'INSERT INTO done SELECT id FROM moved;', 'SELECT (SELECT count(*) FROM job) AS jobs, (SELECT count(*) FROM done) AS done;', 'WITH gone AS (DELETE FROM job RETURNING id) SELECT count(*) FROM job;'),
      '1|2\n1',
    ),
    explain(
      'WITH RECURSIVE: rounds until nothing is new',
      '`WITH RECURSIVE` lets a CTE read its own name, to build a result in rounds. Inside are two queries joined by UNION ALL. The first, the seed, runs once: here it gives the row 1. The second, the recursive term, runs on the rows the previous round produced and returns new rows: from 1 it makes 2, then 3, then 4. When a round returns no rows, the work stops. Here the `WHERE i < 4` makes the round after 4 return nothing, so the result is 1, 2, 3, 4. `WITH RECURSIVE pow(n) AS ...` names the columns in parentheses after the name instead.',
      L('WITH RECURSIVE n AS (', '  SELECT 1 AS i', '  UNION ALL', '  SELECT i + 1 FROM n WHERE i < 4', ')', 'SELECT i FROM n;'),
      '1\n2\n3\n4',
    ),
    explain(
      'Walking a tree',
      'Recursion follows links such as boss_id. The seed picks the starting person; the recursive term joins staff to the rows found so far. Which way it walks depends on the join. `s.boss_id = u.id` finds the people whose boss is someone already found: Ben himself and everyone below him (Cy, then Eve). `s.id = a.boss_id` finds the boss of someone already found: Eve herself and everyone above her (Cy, Ben, Ada). With the wrong direction, the recursion finds the wrong people, or none.',
      L(staff, 'WITH RECURSIVE under AS (', "  SELECT id, name FROM staff WHERE name = 'Ben'", '  UNION ALL', '  SELECT s.id, s.name FROM staff s JOIN under u ON s.boss_id = u.id', ')', 'SELECT name FROM under ORDER BY id;'),
      'Ben\nCy\nEve',
    ),
    watch('Run the statements one at a time. The seed finds root (depth 0). Round 1 finds the folders whose parent is root, docs and img (depth 1); round 2 finds cv inside docs (depth 2); round 3 finds nothing, so it stops: root 0, docs 1, cv 2, img 1.'),
    gotcha('If the data has a loop, such as two folders that are each other\'s parent, UNION ALL keeps finding rows and the query never ends. Stop it with `WHERE depth < 10`, with UNION instead of UNION ALL when the repeated rows are identical, or with PostgreSQL\'s `CYCLE id SET is_cycle USING path` after the CTE, which stops a branch once an id repeats on its path and flags it in is_cycle.'),
    recap('`WITH name AS (query)` names a query for one statement; several CTEs are comma-separated and each reads the ones above it. A CTE joins and aggregates like any table.', 'A CTE with DELETE ... RETURNING moves rows in one statement; all parts share one snapshot.', 'WITH RECURSIVE: the seed runs once, the recursive term runs on the last round\'s rows, until a round is empty.', 'The join in the recursive term decides the direction of the walk.'),
  ],
  'sql-windows': [
    guess('What does the last query return for each row?', L('CREATE TABLE t (n int);', 'INSERT INTO t VALUES (1), (2), (3);', 'SELECT n, sum(n) OVER (ORDER BY n) FROM t ORDER BY n;'), ['6 on every row', '1, 3, 6 (a running total)', '1, 2, 3'], 1, '1|1\n2|3\n3|6', 'With ORDER BY inside OVER, the window runs from the first row to the current one: a running total.'),
    explain(
      'Aggregates that keep every row',
      'GROUP BY folds each group into one row. A window function computes over a set of rows too, but every row stays: write `OVER (...)` after an aggregate. `sum(total) OVER ()` sums all rows and shows that total on each one. `PARTITION BY customer` inside OVER splits the rows into separate groups, called partitions, so each row gets its own customer\'s total: Ada\'s orders show 50, Ben\'s 70, while every row keeps its own total. The all-rows column shows 120. Rows with NULL in the partition column form one partition together.',
      L('CREATE TABLE orders (id int, customer text, total int);', "INSERT INTO orders VALUES (1, 'Ada', 30), (2, 'Ben', 70), (3, 'Ada', 20);", 'SELECT id, customer, total,', '  sum(total) OVER (PARTITION BY customer) AS cust_total,', '  sum(total) OVER () AS all_total', 'FROM orders ORDER BY id;'),
      '1|Ada|30|50|120\n2|Ben|70|70|120\n3|Ada|20|50|120',
    ),
    explain(
      'Numbering rows: row_number, rank, dense_rank',
      'Some functions only exist as window functions, and they only make sense with an ORDER BY inside OVER: without one every row is a peer, rank gives 1 everywhere and row_number numbers the rows in no fixed order. `row_number()` numbers the rows 1, 2, 3, ... in that order. `rank()` gives tied rows the same number and then skips: Ben and Cy tie on 80 and both get 2, so Dee gets 4, her place counting everyone before her. `dense_rank()` doesn\'t skip, so Dee gets 3. row_number gives ties different numbers, decided by the remaining sort columns, here the name.',
      L('CREATE TABLE score (player text, pts int);', "INSERT INTO score VALUES ('Ada', 90), ('Ben', 80), ('Cy', 80), ('Dee', 70);", 'SELECT player,', '  row_number() OVER (ORDER BY pts DESC, player) AS rn,', '  rank() OVER (ORDER BY pts DESC) AS rk,', '  dense_rank() OVER (ORDER BY pts DESC) AS dr', 'FROM score ORDER BY pts DESC, player;'),
      'Ada|1|1|1\nBen|2|2|2\nCy|3|2|2\nDee|4|4|3',
    ),
    explain(
      'Running totals and peers',
      'With ORDER BY inside OVER, an aggregate sees a frame: the rows from the start of the partition up to the current row. That makes `sum(amount) OVER (ORDER BY day)` a running total. Rows that tie on the ORDER BY are called peers, and the default frame includes all of the current row\'s peers: payments 2 and 3 share day 2, so both show 35, the total through day 2. Adding a column that never repeats, `ORDER BY day, id`, ends the ties and gives a row-by-row total: 30, then 35.',
      L('CREATE TABLE payment (id int, day int, amount int);', 'INSERT INTO payment VALUES (1, 1, 10), (2, 2, 20), (3, 2, 5), (4, 3, 10);', 'SELECT id,', '  sum(amount) OVER (ORDER BY day) AS by_day,', '  sum(amount) OVER (ORDER BY day, id) AS by_row', 'FROM payment ORDER BY id;'),
      '1|10|10\n2|35|30\n3|35|35\n4|45|45',
    ),
    explain(
      'Choosing the frame: ROWS and RANGE',
      'A frame clause sets the frame yourself. The default with ORDER BY is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`; `ROWS` with the same bounds ends at the current row, so peers are left out, the usual running total (the running column). `ROWS BETWEEN 1 PRECEDING AND CURRENT ROW` counts rows: the row before plus this one, so day 4 sums 20 + 40 = 60 even though there is no day 3. `RANGE` uses values: rows whose day is within 1 of this day, so day 4 finds only itself, 40.',
      L('CREATE TABLE reading (day int, temp int);', 'INSERT INTO reading VALUES (1, 10), (2, 20), (4, 40), (7, 70);', 'SELECT day,', '  sum(temp) OVER (ORDER BY day ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) AS by_rows,', '  sum(temp) OVER (ORDER BY day RANGE BETWEEN 1 PRECEDING AND CURRENT ROW) AS by_range,', '  sum(temp) OVER (ORDER BY day ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running', 'FROM reading ORDER BY day;'),
      '1|10|10|10\n2|30|30|30\n4|60|40|70\n7|110|70|140',
    ),
    explain(
      'Neighbours, first and last',
      '`lag(x)` returns x from the previous row of the partition and `lead(x)` from the next. At the edge there is no such row, so the result is NULL, or the default given as a third argument: `lead(bal, 1, 0)`. `last_value(x)` takes x from the last row of the frame; with the default frame that is the current row, a common surprise: the dflt column below shows each row\'s own balance. Widen the frame to the whole partition to get each account\'s closing balance on every row: 150 for A and 20 for B. first_value works with the default frame, since the frame always starts at the first row.',
      L('CREATE TABLE snap (acct text, day int, bal int);', "INSERT INTO snap VALUES ('A', 1, 100), ('A', 2, 150), ('B', 1, 70), ('B', 2, 20);", 'SELECT acct, day,', '  lag(bal) OVER (PARTITION BY acct ORDER BY day) AS prev,', '  last_value(bal) OVER (PARTITION BY acct ORDER BY day) AS dflt,', '  last_value(bal) OVER (PARTITION BY acct ORDER BY day', '    ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS closing', 'FROM snap ORDER BY acct, day;'),
      'A|1|∅|100|150\nA|2|100|150|150\nB|1|∅|70|20\nB|2|70|20|20',
    ),
    explain(
      'Top rows per group',
      'To keep the best row or rows of each group, rank inside each partition, then filter in an outer query. Window functions are computed after WHERE, so `WHERE rank() OVER (...) = 1` fails with window functions are not allowed in WHERE; put the ranking in a subquery and filter its column. `rank()` keeps ties, so both 90s get rank 1 in dev; `row_number()` with a tie-breaker in ORDER BY picks exactly one (rn). The partition can be an expression, such as a CASE that sorts rows into two groups.',
      L('CREATE TABLE emp (name text, dept text, pay int);', "INSERT INTO emp VALUES ('Ada', 'ops', 50), ('Ben', 'ops', 70), ('Cy', 'dev', 90),", "  ('Dee', 'dev', 60), ('Eve', 'dev', 90);", 'SELECT name, dept, rk, rn FROM (', '  SELECT name, dept,', '    rank() OVER (PARTITION BY dept ORDER BY pay DESC) AS rk,', '    row_number() OVER (PARTITION BY dept ORDER BY pay DESC, name) AS rn', '  FROM emp) x', 'WHERE rk = 1 ORDER BY dept, name;'),
      'Cy|dev|1|1\nEve|dev|1|2\nBen|ops|1|1',
    ),
    watch('Run the statements one at a time. by_day gives 10, 35, 35, 45: payments 2 and 3 are peers on day 2, so both include each other. by_row sorts by day and then id, so it adds them one by one: 10, 30, 35, 45.'),
    gotcha('Rows tied on the ORDER BY inside OVER are peers and get the same running total. Add a column that never repeats to the ORDER BY, or a ROWS frame, for a row-by-row total.'),
    recap('`f(...) OVER (...)` computes over related rows and keeps every row; PARTITION BY splits them into groups.', 'With ORDER BY, the default frame runs from the first row to the current row and its peers; ROWS counts rows, RANGE compares values.', '`lag` and `lead` read neighbours (NULL at the edge); last_value needs a frame that reaches the end.', 'Filter a ranking in an outer query, not WHERE: rank keeps ties, row_number picks one.'),
  ],
};
