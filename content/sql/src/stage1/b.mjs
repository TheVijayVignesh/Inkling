// Stage 1 questions for SQL group B (PostgreSQL 16). Every prompt is self-contained: one fenced block with
// schema, rows and query; every key is verified by execution (see content/tools/build-stage1.mjs).
const f = (text, code) => `${text}\n\n\`\`\`sql\n${code}\n\`\`\``;
const c = (s) => '`' + s + '`';

// ---------- sql-join-patterns ----------
const jpSizes = `CREATE TABLE shirt_size (label text); CREATE TABLE shirt_color (name text);
INSERT INTO shirt_size VALUES ('S'), ('M'), ('L');
INSERT INTO shirt_color VALUES ('red'), ('blue'), ('green');`;
const jpA = `${jpSizes}

SELECT count(*)
FROM shirt_size CROSS JOIN shirt_color
WHERE shirt_color.name <> 'red';`;

const jpLoans = `CREATE TABLE book (id int PRIMARY KEY, title text);
CREATE TABLE loan (id int PRIMARY KEY, book_id int);
INSERT INTO book VALUES (1, 'Dune'), (2, 'Emma'), (3, 'Ulysses');
INSERT INTO loan VALUES (10, 1), (11, 3), (12, NULL);`;

const jpStaff = `CREATE TABLE staff (id int PRIMARY KEY, name text, manager_id int);
INSERT INTO staff VALUES (1, 'Ada', NULL), (2, 'Ben', 1), (3, 'Cy', 1), (4, 'Dee', 2);`;

const jpPlayers = `CREATE TABLE player (id int PRIMARY KEY, name text, team text);
INSERT INTO player VALUES (1, 'Ada', 'red'), (2, 'Ben', 'red'), (3, 'Cy', 'red'), (4, 'Dee', 'blue');`;
const jpC = `${jpPlayers}

SELECT a.name, b.name
FROM player a
JOIN player b ON a.team = b.team AND a.id <> b.id
ORDER BY a.id, b.id;`;

const jpInv = `CREATE TABLE customer (id int PRIMARY KEY, name text);
CREATE TABLE invoice (id int PRIMARY KEY, customer_id int);
INSERT INTO customer VALUES (1, 'Ada'), (2, 'Ben'), (3, 'Cy');
INSERT INTO invoice VALUES (10, 1), (11, 1), (12, 3);`;
const jpD = `${jpInv}

SELECT c.name
FROM customer c
WHERE ___ (SELECT 1 FROM invoice i WHERE i.customer_id = c.id)
ORDER BY c.name;`;

// ---------- sql-subqueries ----------
const sqItems = `CREATE TABLE item (name text, cat text, price int);
INSERT INTO item VALUES ('pen', 'office', 3), ('lamp', 'home', 25), ('ball', 'toy', 9), ('robot', 'toy', 40), ('desk', 'home', 120);`;
const sqA = `${sqItems}

SELECT name FROM item
WHERE price > (SELECT max(price) FROM item WHERE cat = 'toy')
ORDER BY name;`;

const sqDept = `CREATE TABLE dept (id int PRIMARY KEY, name text);
CREATE TABLE emp (id int PRIMARY KEY, name text, dept_id int);
INSERT INTO dept VALUES (1, 'ops'), (2, 'dev'), (3, 'hr');
INSERT INTO emp VALUES (1, 'Ada', 1), (2, 'Ben', 1), (3, 'Cy', 2);`;
const sqB = `${sqDept}

SELECT d.name,
  (SELECT count(*) FROM emp e WHERE e.dept_id = ___.id) AS staff
FROM dept d
ORDER BY d.id;`;

const sqCust = `CREATE TABLE customer (customer_id int PRIMARY KEY, name text);
CREATE TABLE orders (order_id int PRIMARY KEY, customer_id int);
INSERT INTO customer VALUES (1, 'Ada'), (2, 'Ben'), (3, 'Cy');
INSERT INTO orders VALUES (10, 1), (11, 1), (12, 3);`;
const sqC = `${sqCust}

SELECT name
FROM customer c
WHERE EXISTS (
  SELECT 1 FROM orders o WHERE customer_id = customer_id
)
ORDER BY name;`;

const sqTeam = `CREATE TABLE team (id int PRIMARY KEY, name text);
CREATE TABLE player (id int PRIMARY KEY, name text, team_id int);
INSERT INTO team VALUES (1, 'red'), (2, 'blue'), (3, 'green');
INSERT INTO player VALUES (1, 'Ada', 1), (2, 'Ben', 1), (3, 'Cy', 2);`;
const sqQ = {
  two: `SELECT name FROM player WHERE team_id = (SELECT id FROM team WHERE name <> 'red');`,
  cols: `SELECT name FROM player WHERE team_id = (SELECT id, name FROM team WHERE name = 'red');`,
  none: `SELECT name FROM player WHERE team_id = (SELECT id FROM team WHERE name = 'gold');`,
  inn: `SELECT name FROM player WHERE team_id IN (SELECT id FROM team WHERE name <> 'red');`,
  max: `SELECT name FROM player WHERE team_id = (SELECT max(id) FROM team WHERE name <> 'red');`,
};

// ---------- sql-set-ops ----------
const soA = `CREATE TABLE store (city text);
CREATE TABLE warehouse (city text);
INSERT INTO store VALUES ('Oslo'), ('Oslo'), ('Rome');
INSERT INTO warehouse VALUES ('Rome'), ('Kyiv');

SELECT count(*)
FROM (
  SELECT city FROM store
  UNION
  SELECT city FROM warehouse
) AS places;`;

const soSale = `CREATE TABLE sale (product text, yr int);
INSERT INTO sale VALUES ('pen', 2023), ('pen', 2023), ('ink', 2023), ('ink', 2024), ('pad', 2024);`;
const soQ = {
  rev: `SELECT product FROM sale WHERE yr = 2024 EXCEPT SELECT product FROM sale WHERE yr = 2023`,
  ex: `SELECT product FROM sale WHERE yr = 2023 EXCEPT SELECT product FROM sale WHERE yr = 2024`,
  inter: `SELECT product FROM sale WHERE yr = 2023 INTERSECT SELECT product FROM sale WHERE yr = 2024`,
  ne: `SELECT DISTINCT product FROM sale s WHERE yr = 2023 AND NOT EXISTS (SELECT 1 FROM sale t WHERE t.product = s.product AND t.yr = 2024)`,
  all: `SELECT product FROM sale WHERE yr = 2023 EXCEPT ALL SELECT product FROM sale WHERE yr = 2024`,
};

const soC = `CREATE TABLE subscriber (email text);
CREATE TABLE attendee (contact text);
INSERT INTO subscriber VALUES ('zed@x.test'), ('amy@x.test');
INSERT INTO attendee VALUES ('mia@x.test'), ('amy@x.test');

SELECT email FROM subscriber
UNION
SELECT contact FROM attendee
ORDER BY ___;`;

const soD = `CREATE TABLE online_sale (amount int); CREATE TABLE store_sale (amount int);
INSERT INTO online_sale VALUES (20), (35); INSERT INTO store_sale VALUES (20), (10);

SELECT sum(amount) AS total
FROM (
  SELECT amount FROM online_sale
  UNION
  SELECT amount FROM store_sale
) AS s;`;

// ---------- sql-cte ----------
const cteA = `CREATE TABLE invoice (id int PRIMARY KEY, customer text, total int);
INSERT INTO invoice VALUES (1, 'Ada', 120), (2, 'Ada', 80), (3, 'Ben', 200), (4, 'Cy', 90);

WITH big AS (
  SELECT customer, total FROM invoice WHERE total > 100
)
SELECT count(*)
FROM invoice i
JOIN big b ON b.customer = i.customer;`;

const cteSale = `CREATE TABLE sale (cat text, amount int);
INSERT INTO sale VALUES ('toy', 10), ('toy', 30), ('book', 12), ('book', 12), ('food', 50);

WITH totals AS (
  SELECT cat, sum(amount) AS t FROM sale GROUP BY cat
)`;
const cteSetup = `CREATE TABLE sale (cat text, amount int);
INSERT INTO sale VALUES ('toy', 10), ('toy', 30), ('book', 12), ('book', 12), ('food', 50);`;
const cteWith = `WITH totals AS (
  SELECT cat, sum(amount) AS t FROM sale GROUP BY cat
)`;
const cteQ = {
  ok: `SELECT cat FROM totals WHERE t > (SELECT avg(t) FROM totals) ORDER BY cat;`,
  rows: `SELECT cat FROM totals WHERE t > (SELECT avg(amount) FROM sale) ORDER BY cat;`,
  agg: `SELECT cat FROM totals WHERE t > avg(t) ORDER BY cat;`,
  top: `SELECT cat FROM totals ORDER BY t DESC LIMIT 2;`,
  max: `SELECT cat FROM totals WHERE t > (SELECT max(t) FROM totals) ORDER BY cat;`,
};

const cteC = `CREATE TABLE staff (id int PRIMARY KEY, name text, boss_id int);
INSERT INTO staff VALUES (1, 'Ada', NULL), (2, 'Ben', 1), (3, 'Cy', 2), (4, 'Dee', 2);

WITH RECURSIVE team AS (
  SELECT id, name, boss_id FROM staff WHERE name = 'Ada'
  UNION ALL
  SELECT s.id, s.name, s.boss_id FROM staff s JOIN team t ON s.id = t.boss_id
)
SELECT name FROM team ORDER BY id;`;

const cteD = `WITH RECURSIVE pow(n) AS (
  SELECT 1
  UNION ALL
  SELECT n * 2 FROM pow WHERE n < ___
)
SELECT n FROM pow ORDER BY n;`;

// ---------- sql-windows ----------
const wScore = `CREATE TABLE score (player text, pts int);
INSERT INTO score VALUES ('Ada', 90), ('Ben', 80), ('Cy', 80), ('Dee', 70);`;
const wA = `${wScore}

SELECT player, rank() OVER (ORDER BY pts DESC) AS pos
FROM score
ORDER BY pts DESC, player;`;

const wOrders = `CREATE TABLE orders (id int PRIMARY KEY, customer text, total int);
INSERT INTO orders VALUES (1, 'Ada', 30), (2, 'Ben', 50), (3, 'Ada', 20);`;
const wQ = {
  grp: `SELECT id, customer, total, sum(total) FROM orders GROUP BY customer ORDER BY id;`,
  ord: `SELECT id, customer, total, sum(total) OVER (ORDER BY customer) AS cust_total FROM orders ORDER BY id;`,
  all: `SELECT id, customer, total, sum(total) OVER () AS cust_total FROM orders ORDER BY id;`,
  part: `SELECT id, customer, total, sum(total) OVER (PARTITION BY customer) AS cust_total FROM orders ORDER BY id;`,
};

const wC = `CREATE TABLE reading (day int, temp int);
INSERT INTO reading VALUES (1, 10), (2, 20), (4, 40), (7, 70);

SELECT day, sum(temp) OVER (ORDER BY day ___ BETWEEN 1 PRECEDING AND CURRENT ROW) AS two_row_sum
FROM reading
ORDER BY day;`;

const wD = `CREATE TABLE snap (acct text, day int, bal int);
INSERT INTO snap VALUES ('A', 1, 100), ('A', 2, 150), ('B', 1, 70), ('B', 2, 20);

SELECT acct, day, bal,
  last_value(bal) OVER (PARTITION BY acct ORDER BY day) AS closing
FROM snap
ORDER BY acct, day;`;

// ---------- sql-constraints ----------
const kA = `CREATE TABLE club (id int PRIMARY KEY, name text);
CREATE TABLE member (id int PRIMARY KEY, club_id int REFERENCES club ON DELETE SET NULL);
INSERT INTO club VALUES (1, 'chess'), (2, 'rowing');
INSERT INTO member VALUES (1, 1), (2, 1), (3, 2);

DELETE FROM club WHERE id = 1;
SELECT count(*) FROM member WHERE club_id IS NULL;`;

const kCoupon = `CREATE TABLE coupon (id int PRIMARY KEY, code text UNIQUE);
INSERT INTO coupon VALUES (1, 'SAVE10'), (2, NULL);`;

const kC = `CREATE TABLE customer (id int PRIMARY KEY, name text);
CREATE TABLE orders (id int PRIMARY KEY, customer_id int REFERENCES customer(id), total int);
INSERT INTO customer VALUES (1, 'Ada'), (2, 'Ben');
INSERT INTO orders VALUES (10, 1, 40), (11, 1, 15), (12, 2, 20);

DELETE FROM customer WHERE id = 1;
SELECT id FROM orders ORDER BY id;`;

const kItem = `CREATE TABLE item (
  sku text PRIMARY KEY,
  price numeric CHECK (price > 0),
  qty int NOT NULL DEFAULT 0
);
INSERT INTO item VALUES ('A1', 5, 10);`;
const kQ = {
  def: `INSERT INTO item (sku, price) VALUES ('B1', 4);`,
  zero: `INSERT INTO item (sku, price, qty) VALUES ('B2', 0, 1);`,
  nullp: `INSERT INTO item (sku, qty) VALUES ('B3', 3);`,
  nullq: `INSERT INTO item (sku, price, qty) VALUES ('B4', 2, NULL);`,
  dup: `INSERT INTO item (sku, price) VALUES ('A1', 7);`,
};

// ---------- sql-dml ----------
const dA = `CREATE TABLE cart (item text, qty int);
INSERT INTO cart VALUES ('pen', 2), ('ink', 1), ('pad', 4);

UPDATE cart SET qty = qty + 1 WHERE qty < 3;
SELECT sum(qty) FROM cart;`;

const dSet = `CREATE TABLE setting (key text PRIMARY KEY, val text);
INSERT INTO setting VALUES ('theme', 'dark'), ('lang', 'fr');`;
const dHead = `INSERT INTO setting VALUES ('lang', 'en'), ('tz', 'UTC')`;
const dQ = {
  upd: `ON CONFLICT (key) DO UPDATE SET val = EXCLUDED.val RETURNING key;`,
  nothing: `ON CONFLICT (key) DO NOTHING;`,
  ok: `ON CONFLICT (key) DO NOTHING RETURNING key;`,
  plain: `RETURNING key;`,
};

const dC = `CREATE TABLE item (sku text PRIMARY KEY, price int);
CREATE TABLE new_price (sku text, price int);
INSERT INTO item VALUES ('pen', 3), ('ink', 8), ('pad', 5);
INSERT INTO new_price VALUES ('pen', 4), ('pad', 6);

UPDATE item
SET price = new_price.price
FROM new_price
WHERE ___;
SELECT sku, price FROM item ORDER BY sku;`;

const dD = `CREATE TABLE page_view (path text PRIMARY KEY, hits int);
INSERT INTO page_view VALUES ('/home', 5);

INSERT INTO page_view VALUES ('/home', 1)
ON CONFLICT (path) DO UPDATE SET hits = EXCLUDED.hits;
SELECT hits FROM page_view;`;

// ---------- sql-transactions ----------
const tA = `CREATE TABLE cart_item (id int PRIMARY KEY, sku text);
INSERT INTO cart_item VALUES (1, 'pen'), (2, 'ink'), (3, 'pad');

BEGIN;
DELETE FROM cart_item WHERE sku <> 'pen';
ROLLBACK;
SELECT count(*) FROM cart_item;`;

const tBBody = (end, mid) => `CREATE TABLE log (msg text);

BEGIN;
INSERT INTO log VALUES ('a');
SAVEPOINT s1;
INSERT INTO log VALUES ('b');
${mid};
INSERT INTO log VALUES ('c');
${end};
SELECT msg FROM log ORDER BY msg;`;

const tC = `CREATE TABLE stock (sku text PRIMARY KEY, qty int);
INSERT INTO stock VALUES ('A', 10), ('B', 10);

BEGIN;
UPDATE stock SET qty = qty - 2 WHERE sku = 'A';
SAVEPOINT after_a;
UPDATE stock SET qty = qty - 5 WHERE sku = 'B';
ROLLBACK;
COMMIT;
SELECT sku, qty FROM stock ORDER BY sku;`;

export default [
  {
    concept: 'sql-join-patterns',
    lesson: {
      mentalModel:
        'A self join lists one table twice under two aliases to relate its rows to each other (an employee to a manager); a cross join pairs every row of one side with every row of the other. A semi-join keeps the left rows that have at least one match (EXISTS) and never multiplies them; an anti-join keeps the left rows with no match (NOT EXISTS, or LEFT JOIN ... WHERE right.key IS NULL).',
      snippet: `CREATE TABLE member (member_id int, name text);
CREATE TABLE purchase (purchase_id int, member_id int);
INSERT INTO member VALUES (1, 'Ada'), (2, 'Ben'), (3, 'Cy');
INSERT INTO purchase VALUES (10, 1), (11, 1), (12, NULL);
SELECT name FROM member m
WHERE NOT EXISTS (SELECT 1 FROM purchase p WHERE p.member_id = m.member_id)
ORDER BY name;
-- → Ben, Cy   (NOT IN would return no rows: the NULL makes every test unknown)`,
      verify: { output: 'Ben\nCy' },
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: f('How many rows does the query count?', jpA),
        answerKey: { accept: ['6'], match: 'number' },
        difficulty: 1,
        hints: ['A cross join first builds every size-color pair; the WHERE then removes the pairs whose color is red.'],
        verify: {
          checks: [
            { sql: `${jpA}`, output: '6' },
            { sql: `${jpSizes}\nSELECT count(*) FROM shirt_size CROSS JOIN shirt_color;`, output: '9' },
          ],
        },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: f(
          'Every employee row stores the id of its manager; the founder has none. The report must list every employee with their manager\'s name, showing NULL for the founder. Which query does that?',
          jpStaff,
        ),
        choices: [
          c('SELECT e.name, m.name FROM staff e JOIN staff m ON m.id = e.manager_id ORDER BY e.id, m.id;'),
          c('SELECT e.name, m.name FROM staff e LEFT JOIN staff m ON m.manager_id = e.id ORDER BY e.id, m.id;'),
          c('SELECT e.name, m.name FROM staff e LEFT JOIN staff m ON m.id = e.manager_id ORDER BY e.id, m.id;'),
          c('SELECT e.name, m.name FROM staff e, staff m WHERE m.id = e.manager_id OR e.manager_id IS NULL ORDER BY e.id, m.id;'),
        ],
        answerKey: { correct: 2 },
        difficulty: 2,
        hints: ['In each candidate, decide which alias plays the employee and which plays the manager, and what happens to the row whose `manager_id` is NULL.'],
        verify: {
          setup: jpStaff,
          checks: [
            { sql: 'SELECT e.name, m.name FROM staff e JOIN staff m ON m.id = e.manager_id ORDER BY e.id, m.id;', output: 'Ben|Ada\nCy|Ada\nDee|Ben' },
            { sql: 'SELECT e.name, m.name FROM staff e LEFT JOIN staff m ON m.manager_id = e.id ORDER BY e.id, m.id;', output: 'Ada|Ben\nAda|Cy\nBen|Dee\nCy|∅\nDee|∅' },
            { sql: 'SELECT e.name, m.name FROM staff e LEFT JOIN staff m ON m.id = e.manager_id ORDER BY e.id, m.id;', output: 'Ada|∅\nBen|Ada\nCy|Ada\nDee|Ben' },
            { sql: 'SELECT e.name, m.name FROM staff e, staff m WHERE m.id = e.manager_id OR e.manager_id IS NULL ORDER BY e.id, m.id;', output: 'Ada|Ada\nAda|Ben\nAda|Cy\nAda|Dee\nBen|Ada\nCy|Ada\nDee|Ben' },
          ],
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: f(
          'The query should list each pair of teammates exactly once (Ada-Ben, Ada-Cy and Ben-Cy), but it returns six rows. Click the line responsible.',
          jpC,
        ),
        answerKey: { lines: [6] },
        difficulty: 3,
        hints: ['List the (a, b) pairs the join condition lets through for the red team, in both directions.'],
        verify: {
          fix: { line: 6, text: 'JOIN player b ON a.team = b.team AND a.id < b.id' },
          intended: 'Ada|Ben\nAda|Cy\nBen|Cy',
        },
      },
      {
        key: 'd',
        type: 'fill_blank',
        prompt: f('Fill the blank so the query lists each customer who has at least one invoice, once each (Ada has two invoices).', jpD),
        answerKey: { blanks: [['EXISTS', 'exists']] },
        difficulty: 4,
        hints: [],
        verify: { output: 'Ada\nCy' },
      },
    ],
  },

  {
    concept: 'sql-subqueries',
    lesson: {
      mentalModel:
        'A scalar subquery returns one row and one column and can stand wherever a value can; an IN subquery returns a set to test against; EXISTS only asks whether any row comes back. A correlated subquery refers to columns of the current outer row, so it can give a different answer for every outer row. A scalar subquery that returns more than one row is a runtime error, and one that returns no row yields NULL.',
      snippet: `CREATE TABLE emp (id int, name text, dept text, pay int);
INSERT INTO emp VALUES (1, 'Ada', 'ops', 50), (2, 'Ben', 'ops', 70),
  (3, 'Cy', 'dev', 90), (4, 'Dee', 'dev', 60);
SELECT name FROM emp e
WHERE pay > (SELECT avg(pay) FROM emp WHERE dept = e.dept)
ORDER BY name;
-- → Ben, Cy   (each is above the average of their own department: 60 and 75)`,
      verify: { output: 'Ben\nCy' },
      gotcha:
        'A scalar subquery that returns two or more rows raises an error, while one that returns no rows silently becomes NULL, so a comparison against it matches nothing.',
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: f('Which rows does the query return?', sqA),
        choices: [c('desk'), c('robot and desk'), c('lamp, robot and desk'), c('no rows')],
        answerKey: { correct: 0 },
        difficulty: 1,
        hints: [],
        verify: {
          setup: sqItems,
          checks: [
            { sql: `SELECT name FROM item WHERE price > (SELECT max(price) FROM item WHERE cat = 'toy') ORDER BY name;`, output: 'desk' },
            { sql: `SELECT name FROM item WHERE price >= (SELECT max(price) FROM item WHERE cat = 'toy') ORDER BY name;`, output: 'desk\nrobot' },
            { sql: `SELECT name FROM item WHERE price > (SELECT avg(price) FROM item WHERE cat = 'toy') ORDER BY name;`, output: 'desk\nlamp\nrobot' },
            { sql: `SELECT name FROM item WHERE price > (SELECT max(price) FROM item WHERE cat = 'toys') ORDER BY name;`, output: '' },
          ],
        },
      },
      {
        key: 'b',
        type: 'fill_blank',
        prompt: f('Fill the blank so each department shows how many employees it has (0 for hr).', sqB),
        answerKey: { blanks: [['d']] },
        difficulty: 2,
        hints: [],
        verify: { output: 'ops|2\ndev|1\nhr|0' },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: f('The query should list the customers who have placed at least one order (Ada and Cy), but Ben is listed too. Click the line responsible.', sqC),
        answerKey: { lines: [9] },
        difficulty: 3,
        hints: ['Inside the subquery, which table does each unqualified `customer_id` belong to? A name is looked up in the innermost query first.'],
        verify: {
          fix: { line: 9, text: '  SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id' },
          intended: 'Ada\nCy',
        },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: f('Which of these statements raise an error when run? (Each one is run on its own against these tables.)', sqTeam),
        choices: [c(sqQ.two), c(sqQ.cols), c(sqQ.none), c(sqQ.inn), c(sqQ.max)],
        answerKey: { correct: [0, 1] },
        difficulty: 4,
        hints: [],
        verify: {
          setup: sqTeam,
          checks: [
            { sql: sqQ.two, error: 'more than one row returned by a subquery' },
            { sql: sqQ.cols, error: 'subquery must return only one column' },
            { sql: sqQ.none, output: '' },
            { sql: sqQ.inn, output: 'Cy' },
            { sql: sqQ.max, output: '' },
          ],
        },
      },
    ],
  },

  {
    concept: 'sql-set-ops',
    lesson: {
      mentalModel:
        'UNION, INTERSECT and EXCEPT combine the results of two queries; columns are matched by position and the output column names come from the first query. They remove duplicate rows, while the ALL forms keep them (UNION ALL simply concatenates). EXCEPT is not symmetric: A EXCEPT B keeps the rows of A that are absent from B.',
      snippet: `CREATE TABLE trial (member_id int);
CREATE TABLE paid (member_id int);
INSERT INTO trial VALUES (1), (2), (2), (3);
INSERT INTO paid VALUES (2), (3), (4);
SELECT member_id FROM trial
UNION
SELECT member_id FROM paid
ORDER BY member_id;
-- → 1, 2, 3, 4   (UNION ALL would keep all 7 rows)`,
      verify: { output: '1\n2\n3\n4' },
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: f('The query returns a single number. What is it?', soA),
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 1,
        hints: ['Write out the rows of both tables, then drop every repeated city, including repeats inside one table.'],
        verify: {
          checks: [
            { sql: soA, output: '3' },
            { sql: soA.replace('UNION', 'UNION ALL'), output: '5' },
          ],
        },
      },
      {
        key: 'b',
        type: 'multi_select',
        prompt: f(
          'Which queries return exactly one row, pen, which is the only product sold in 2023 that was not sold in 2024?',
          soSale,
        ),
        choices: [c(soQ.rev), c(soQ.ex), c(soQ.inter), c(soQ.ne), c(soQ.all)],
        answerKey: { correct: [1, 3] },
        difficulty: 2,
        hints: [],
        verify: {
          setup: soSale,
          checks: [
            { sql: soQ.rev, output: 'pad' },
            { sql: soQ.ex, output: 'pen' },
            { sql: soQ.inter, output: 'ink' },
            { sql: soQ.ne, output: 'pen' },
            { sql: soQ.all, output: 'pen\npen' },
          ],
        },
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: f('Fill the blank so the combined list of distinct addresses comes out in alphabetical order.', soC),
        answerKey: { blanks: [['email', '1', 'EMAIL']] },
        difficulty: 3,
        hints: ['Whose column names does the combined result carry: the first query\'s, or the second\'s?'],
        verify: { output: 'amy@x.test\nmia@x.test\nzed@x.test' },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: f('The two tables are separate ledgers, and the total should add up every sale in both, but the printed total comes out too low. Click the line responsible.', soD),
        answerKey: { lines: [7] },
        difficulty: 4,
        hints: ['Compare the rows that reach `sum` with all the rows in the two tables: which of them disappear before the sum?'],
        verify: { fix: { line: 7, text: '  UNION ALL' }, intended: '85' },
      },
    ],
  },

  {
    concept: 'sql-cte',
    lesson: {
      mentalModel:
        'WITH names a query so the main statement can read it like a table; the name exists for that one statement only. A recursive CTE joins a seed query and a recursive term with UNION [ALL]: the seed runs once, then the recursive term runs on the rows produced by the previous round, and the CTE ends when a round produces no new rows.',
      snippet: `CREATE TABLE folder (id int, parent_id int, name text);
INSERT INTO folder VALUES (1, NULL, 'root'), (2, 1, 'docs'), (3, 2, 'cv'), (4, 1, 'img');
WITH RECURSIVE tree AS (
  SELECT id, name, 0 AS depth FROM folder WHERE parent_id IS NULL
  UNION ALL
  SELECT f.id, f.name, t.depth + 1 FROM folder f JOIN tree t ON f.parent_id = t.id
)
SELECT name, depth FROM tree ORDER BY id;
-- → root 0, docs 1, cv 2, img 1`,
      verify: { output: 'root|0\ndocs|1\ncv|2\nimg|1' },
      gotcha:
        'If the data contains a cycle, a recursive term with UNION ALL keeps finding rows forever; bound it with a depth limit or track the visited path.',
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: f('What count does the final SELECT report?', cteA),
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 1,
        hints: ['First list the rows `big` holds, then count the invoices (not the customers) that find a match in it.'],
        verify: {
          checks: [
            { sql: cteA, output: '3' },
            { sql: cteA.split('WITH big')[0] + `SELECT customer, total FROM invoice WHERE total > 100 ORDER BY id;`, output: 'Ada|120\nBen|200' },
          ],
        },
      },
      {
        key: 'b',
        type: 'multi_select',
        prompt: f(
          'The report must list exactly the categories toy and food. Which final SELECTs, placed directly after the WITH clause, return exactly those two rows?',
          `${cteSetup}\n\n${cteWith}`,
        ),
        choices: [c(cteQ.ok), c(cteQ.rows), c(cteQ.agg), c(cteQ.top), c(cteQ.max)],
        answerKey: { correct: [0, 3] },
        difficulty: 2,
        hints: [],
        verify: {
          setup: cteSetup,
          checks: [
            { sql: `${cteWith}\n${cteQ.ok}`, output: 'food\ntoy' },
            { sql: `${cteWith}\n${cteQ.rows}`, output: 'book\nfood\ntoy' },
            { sql: `${cteWith}\n${cteQ.agg}`, error: 'aggregate functions are not allowed in WHERE' },
            { sql: `${cteWith}\n${cteQ.top}`, output: 'food\ntoy' },
            { sql: `${cteWith}\n${cteQ.max}`, output: '' },
          ],
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: f('The query should list Ada and everyone who reports to her, directly or indirectly (Ada, Ben, Cy, Dee), but it returns only Ada. Click the line responsible.', cteC),
        answerKey: { lines: [7] },
        difficulty: 3,
        hints: ['Each round feeds the rows found so far into the recursive term. Which `t` column should equal which `s` column to find the people one level further down?'],
        verify: {
          fix: { line: 7, text: '  SELECT s.id, s.name, s.boss_id FROM staff s JOIN team t ON s.boss_id = t.id' },
          intended: 'Ada\nBen\nCy\nDee',
        },
      },
      {
        key: 'd',
        type: 'fill_blank',
        prompt: f('Fill the blank so the query returns exactly the rows 1, 2, 4 and 8.', cteD),
        answerKey: { blanks: [['8', '5', '6', '7']] },
        difficulty: 4,
        hints: [],
        verify: { output: '1\n2\n4\n8' },
      },
    ],
  },

  {
    concept: 'sql-windows',
    lesson: {
      mentalModel:
        'A window function computes a value for each row from a window of related rows, without collapsing rows the way GROUP BY does. PARTITION BY splits the rows into independent groups, and ORDER BY inside OVER sequences them. With an ORDER BY and no frame clause, the frame runs from the start of the partition through the current row and all its peers (rows tied on the sort key), so tied rows share the same running total.',
      snippet: `CREATE TABLE payment (id int, day int, amount int);
INSERT INTO payment VALUES (1, 1, 10), (2, 2, 20), (3, 2, 5), (4, 3, 10);
SELECT id,
  sum(amount) OVER (ORDER BY day) AS by_day,
  sum(amount) OVER (ORDER BY day, id) AS by_row
FROM payment ORDER BY id;
-- → 1: 10 10 | 2: 35 30 | 3: 35 35 | 4: 45 45   (ids 2 and 3 are peers on day)`,
      verify: { output: '1|10|10\n2|35|30\n3|35|35\n4|45|45' },
      gotcha:
        'Rows tied on the ORDER BY key are peers and receive the same running total; add a unique tiebreaker column or a ROWS frame to get a row-by-row total.',
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: f('What value does the query show in the pos column for Dee?', wA),
        answerKey: { accept: ['4'], match: 'number' },
        difficulty: 1,
        hints: ['Ben and Cy tie on points; consider which position the next lower score receives after a tie.'],
        verify: {
          checks: [
            { sql: wA, output: 'Ada|1\nBen|2\nCy|2\nDee|4' },
            { sql: `${wScore}\nSELECT pos FROM (SELECT player, rank() OVER (ORDER BY pts DESC) AS pos FROM score) x WHERE player = 'Dee';`, output: '4' },
          ],
        },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: f(
          'A report must keep one row per order and add a column with the total of all orders placed by the same customer. Which query does that?',
          wOrders,
        ),
        choices: [c(wQ.grp), c(wQ.ord), c(wQ.all), c(wQ.part)],
        answerKey: { correct: 3 },
        difficulty: 2,
        hints: [],
        verify: {
          setup: wOrders,
          checks: [
            { sql: wQ.grp, error: 'must appear in the GROUP BY clause' },
            { sql: wQ.ord, output: '1|Ada|30|50\n2|Ben|50|100\n3|Ada|20|50' },
            { sql: wQ.all, output: '1|Ada|30|100\n2|Ben|50|100\n3|Ada|20|100' },
            { sql: wQ.part, output: '1|Ada|30|50\n2|Ben|50|50\n3|Ada|20|50' },
          ],
        },
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: f('Fill the blank so each row sums its own temp and the temp of the row just before it in day order (day 4 must show 60, even though there is no day 3).', wC),
        answerKey: { blanks: [['ROWS', 'rows']] },
        difficulty: 3,
        hints: [],
        verify: { output: '1|10\n2|30\n4|60\n7|110' },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: f('closing should show each account\'s balance on its last day (150 on both A rows, 20 on both B rows), but every row shows its own bal. Click the line responsible.', wD),
        answerKey: { lines: [5] },
        difficulty: 4,
        hints: ['Which rows does the default frame include for the current row when OVER has an ORDER BY? What would `last_value` see in that frame?'],
        verify: {
          fix: { line: 5, text: '  last_value(bal) OVER (PARTITION BY acct ORDER BY day ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS closing' },
          intended: 'A|1|100|150\nA|2|150|150\nB|1|70|20\nB|2|20|20',
        },
      },
    ],
  },

  {
    concept: 'sql-constraints',
    lesson: {
      mentalModel:
        'Constraints reject any write that would break an invariant: NOT NULL, UNIQUE, PRIMARY KEY, CHECK and FOREIGN KEY. A CHECK only fails when its condition is false, so a NULL value passes unless NOT NULL is also declared. A foreign key stops a child row from pointing at a missing parent, and its ON DELETE action decides what a parent delete does: reject it (the default), CASCADE to the children, or SET NULL on them.',
      snippet: `CREATE TABLE purchase (id int PRIMARY KEY);
CREATE TABLE line_item (
  purchase_id int REFERENCES purchase ON DELETE CASCADE,
  qty int CHECK (qty > 0)
);
INSERT INTO purchase VALUES (1), (2);
INSERT INTO line_item VALUES (1, 2), (1, NULL), (2, 5);
DELETE FROM purchase WHERE id = 1;
SELECT purchase_id, qty FROM line_item;
-- → 2|5   (the NULL qty passed the CHECK; CASCADE removed both items of purchase 1)`,
      verify: { output: '2|5' },
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: f('After the DELETE, what number does the final query return?', kA),
        answerKey: { accept: ['2'], match: 'number' },
        difficulty: 1,
        hints: [],
        verify: {
          checks: [
            { sql: kA, output: '2' },
            { sql: kA.replace('SET NULL', 'CASCADE'), output: '0' },
          ],
        },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: f('Which INSERT is rejected with an error?', kCoupon),
        choices: [
          c(`INSERT INTO coupon VALUES (3, NULL);`),
          c(`INSERT INTO coupon VALUES (4, 'SAVE10');`),
          c(`INSERT INTO coupon VALUES (5, 'save10');`),
          c(`INSERT INTO coupon VALUES (6, 'SAVE10 ');`),
        ],
        answerKey: { correct: 1 },
        difficulty: 2,
        hints: [],
        verify: {
          setup: kCoupon,
          checks: [
            { sql: `INSERT INTO coupon VALUES (3, NULL);\nSELECT count(*) FROM coupon;`, output: '3' },
            { sql: `INSERT INTO coupon VALUES (4, 'SAVE10');`, error: 'duplicate key value' },
            { sql: `INSERT INTO coupon VALUES (5, 'save10');\nSELECT count(*) FROM coupon;`, output: '3' },
            { sql: `INSERT INTO coupon VALUES (6, 'SAVE10 ');\nSELECT count(*) FROM coupon;`, output: '3' },
          ],
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: f('Deleting a customer must also delete that customer\'s orders, leaving only order 12. Instead the DELETE fails with a foreign-key error and nothing changes. Click the line responsible.', kC),
        answerKey: { lines: [2] },
        difficulty: 3,
        hints: ['What does a foreign key do by default when a parent row still has child rows?'],
        verify: {
          fix: { line: 2, text: 'CREATE TABLE orders (id int PRIMARY KEY, customer_id int REFERENCES customer(id) ON DELETE CASCADE, total int);' },
          intended: '12',
        },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: f('Which INSERTs succeed? (Each one is run on its own against the table as shown.)', kItem),
        choices: [c(kQ.def), c(kQ.zero), c(kQ.nullp), c(kQ.nullq), c(kQ.dup)],
        answerKey: { correct: [0, 2] },
        difficulty: 4,
        hints: [],
        verify: {
          setup: kItem,
          checks: [
            { sql: `${kQ.def}\nSELECT count(*) FROM item;`, output: '2' },
            { sql: kQ.zero, error: 'violates check constraint' },
            { sql: `${kQ.nullp}\nSELECT count(*) FROM item;`, output: '2' },
            { sql: kQ.nullq, error: 'null value in column "qty"' },
            { sql: kQ.dup, error: 'duplicate key value' },
          ],
        },
      },
    ],
  },

  {
    concept: 'sql-dml',
    lesson: {
      mentalModel:
        'INSERT adds rows, UPDATE changes the rows its WHERE matches (every row if it has none), and DELETE removes them. RETURNING reports the affected rows: new values for INSERT and UPDATE, old values for DELETE. INSERT ... ON CONFLICT turns a duplicate-key insert into an update (DO UPDATE, where EXCLUDED is the row that was proposed) or skips it (DO NOTHING), all in one atomic statement.',
      snippet: `CREATE TABLE setting (key text PRIMARY KEY, val int);
INSERT INTO setting VALUES ('a', 1), ('b', 2);
INSERT INTO setting VALUES ('b', 20), ('c', 3)
ON CONFLICT (key) DO UPDATE SET val = EXCLUDED.val
RETURNING key, val;
-- → b|20, c|3   (b was updated in place, c was inserted)`,
      verify: { output: 'b|20\nc|3' },
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: f('What total does the final query print?', dA),
        answerKey: { accept: ['9'], match: 'number' },
        difficulty: 1,
        hints: ['The WHERE decides which rows the UPDATE touches; the rows that fail it keep their old qty.'],
        verify: { checks: [{ sql: dA, output: '9' }, { sql: dA.replace(' WHERE qty < 3', ''), output: '10' }] },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: f(
          'The statement must return only the keys that were actually inserted as new rows (here just tz) and must leave the existing settings unchanged. Which ending completes it?',
          `${dSet}\n\n${dHead}`,
        ),
        choices: [c(dQ.upd), c(dQ.nothing), c(dQ.ok), c(dQ.plain)],
        answerKey: { correct: 2 },
        difficulty: 2,
        hints: [],
        verify: {
          setup: dSet,
          checks: [
            { sql: `${dHead}\n${dQ.upd}`, output: 'lang\ntz' },
            { sql: `${dHead}\n${dQ.nothing}`, output: '' },
            { sql: `${dHead}\n${dQ.ok}`, output: 'tz' },
            { sql: `${dHead}\n${dQ.plain}`, error: 'duplicate key value' },
            { sql: `${dHead}\n${dQ.ok}\nSELECT key, val FROM setting ORDER BY key;`, output: 'tz\nlang|fr\ntheme|dark\ntz|UTC' },
          ],
        },
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: f('Fill the blank so pen and pad receive their new prices while ink keeps its current price.', dC),
        answerKey: { blanks: [['new_price.sku = item.sku', 'item.sku = new_price.sku', 'new_price.sku=item.sku', 'item.sku=new_price.sku']] },
        difficulty: 3,
        hints: [],
        verify: { output: 'ink|8\npad|6\npen|4' },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: f('Each tracked visit should add 1 to the counter of its path, so the counter should now read 6, but it reads 1. Click the line responsible.', dD),
        answerKey: { lines: [5] },
        difficulty: 4,
        hints: ['In `DO UPDATE SET hits = ...`, the right-hand side can use the stored row (by table name) and the proposed row (EXCLUDED). Which of the two does this line use?'],
        verify: { fix: { line: 5, text: 'ON CONFLICT (path) DO UPDATE SET hits = page_view.hits + EXCLUDED.hits;' }, intended: '6' },
      },
    ],
  },

  {
    concept: 'sql-transactions',
    lesson: {
      mentalModel:
        'A transaction groups statements into an all-or-nothing unit: COMMIT makes every change permanent together, ROLLBACK discards them all, and ROLLBACK TO a savepoint undoes only what came after it. Isolation decides which concurrent changes a transaction can see; under the default READ COMMITTED each statement sees whatever was committed before that statement started.',
      snippet: `CREATE TABLE account (account_id int PRIMARY KEY, balance int CHECK (balance >= 0));
INSERT INTO account VALUES (1, 100), (2, 0);
BEGIN;
UPDATE account SET balance = balance - 30 WHERE account_id = 1;
UPDATE account SET balance = balance + 30 WHERE account_id = 2;
SAVEPOINT bonus;
UPDATE account SET balance = balance + 5 WHERE account_id = 2;
ROLLBACK TO bonus;
COMMIT;
SELECT account_id, balance FROM account ORDER BY account_id;
-- → 1|70, 2|30   (the transfer committed together; only the +5 was undone)`,
      verify: { output: '1|70\n2|30' },
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: f('How many rows does the cart hold at the end of the script?', tA),
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 1,
        hints: [],
        verify: { checks: [{ sql: tA, output: '3' }, { sql: tA.replace('ROLLBACK', 'COMMIT'), output: '1' }] },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: f('After the savepoint is rolled back and the transaction commits, which rows does the final query return?', tBBody('COMMIT', 'ROLLBACK TO s1')),
        choices: [c('a, b and c'), c('a and c'), c('c only'), c('no rows')],
        answerKey: { correct: 1 },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            { sql: tBBody('COMMIT', 'ROLLBACK TO s1'), output: 'a\nc' },
            { sql: tBBody('COMMIT', 'RELEASE s1'), output: 'a\nb\nc' },
            { sql: tBBody('COMMIT', 'ROLLBACK'), output: 'c' },
            { sql: tBBody('ROLLBACK', 'RELEASE s1'), output: '' },
          ],
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: f('The script must keep the change to A and undo only the change to B, so the last query should show A = 8 and B = 10. It shows 10 for both. Click the line responsible.', tC),
        answerKey: { lines: [8] },
        difficulty: 3,
        hints: ['What does a plain ROLLBACK undo, and is there still a transaction left for the COMMIT afterwards?'],
        verify: { fix: { line: 8, text: 'ROLLBACK TO after_a;' }, intended: 'A|8\nB|10' },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: f(
          'Two sessions run the same version of the work below at the same moment, each meant to add 1 to n, under the default isolation level and with no retry logic (a statement that raises an error is simply abandoned). Which versions always leave n = 2?',
          `CREATE TABLE counter (id int PRIMARY KEY, n int);\nINSERT INTO counter VALUES (1, 0);`,
        ),
        choices: [
          'A single statement: UPDATE counter SET n = n + 1 WHERE id = 1;',
          'The app runs SELECT n FROM counter WHERE id = 1; then UPDATE counter SET n = (value read) + 1 WHERE id = 1; as two separate statements.',
          'BEGIN; SELECT n FROM counter WHERE id = 1 FOR UPDATE; UPDATE counter SET n = (value read) + 1 WHERE id = 1; COMMIT;',
          'BEGIN; SELECT n FROM counter WHERE id = 1; UPDATE counter SET n = (value read) + 1 WHERE id = 1; COMMIT;',
          'BEGIN ISOLATION LEVEL REPEATABLE READ; SELECT n FROM counter WHERE id = 1; UPDATE counter SET n = (value read) + 1 WHERE id = 1; COMMIT;',
        ],
        answerKey: { correct: [0, 2] },
        difficulty: 4,
        hints: [],
        verify: {
          setup: `CREATE TABLE counter (id int PRIMARY KEY, n int);\nINSERT INTO counter VALUES (1, 0);`,
          checks: [
            { sql: `UPDATE counter SET n = n + 1 WHERE id = 1;\nUPDATE counter SET n = n + 1 WHERE id = 1;\nSELECT n FROM counter;`, output: '2' },
            { sql: `BEGIN;\nSELECT n FROM counter WHERE id = 1 FOR UPDATE;\nUPDATE counter SET n = 1 WHERE id = 1;\nCOMMIT;\nBEGIN;\nSELECT n FROM counter WHERE id = 1 FOR UPDATE;\nUPDATE counter SET n = 2 WHERE id = 1;\nCOMMIT;\nSELECT n FROM counter;`, output: '0\n1\n2' },
          ],
          reasoning:
            'PostgreSQL 16, READ COMMITTED default. (0) A concurrent UPDATE of the same row waits for the first to commit, then re-reads the newest row version and applies n + 1, so n = 2. (2) FOR UPDATE locks the row: the second session blocks in its SELECT until the first commits, then reads n = 1 and writes 2. (1) and (3) both read n = 0 without a lock, so both write 1: a lost update (BEGIN/COMMIT around plain reads does not prevent it at READ COMMITTED). (4) At REPEATABLE READ the second UPDATE finds the row changed by a concurrent committed transaction and fails with "could not serialize access due to concurrent update"; with no retry its work is abandoned, so n = 1.',
        },
      },
    ],
  },
];
