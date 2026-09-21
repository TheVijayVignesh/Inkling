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
INSERT INTO player VALUES (1, 'Ada', 'red'), (2, 'Ben', 'red'), (3, 'Cy', 'blue'), (4, 'Dee', 'blue'), (5, 'Eli', 'blue');`;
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

const jpQ = {
  notIn: `SELECT title FROM book WHERE id NOT IN (SELECT book_id FROM loan);`,
  notExists: `SELECT title FROM book b WHERE NOT EXISTS (SELECT 1 FROM loan l WHERE l.book_id = b.id);`,
  left: `SELECT b.title FROM book b LEFT JOIN loan l ON l.book_id = b.id WHERE l.id IS NULL;`,
  inner: `SELECT b.title FROM book b JOIN loan l ON l.book_id = b.id WHERE l.id IS NULL;`,
  notInFixed: `SELECT title FROM book WHERE id NOT IN (SELECT book_id FROM loan WHERE book_id IS NOT NULL);`,
};

const jpFdata = `CREATE TABLE customer (id int PRIMARY KEY, name text);
CREATE TABLE invoice (id int PRIMARY KEY, customer_id int, total int);
INSERT INTO customer VALUES (1, 'Ada'), (2, 'Ben'), (3, 'Cy'), (4, 'Di');
INSERT INTO invoice VALUES (10, 1, 150), (11, 1, 20), (12, 2, 40), (13, 3, 300);`;
const jpF = `${jpFdata}

SELECT count(*)
FROM customer c
WHERE NOT EXISTS (
  SELECT 1 FROM invoice i WHERE i.customer_id = c.id AND i.total > 100
);`;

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

const sqCust = `CREATE TABLE teacher (teacher_id int PRIMARY KEY, name text);
CREATE TABLE class (class_id int PRIMARY KEY, teacher_id int);
INSERT INTO teacher VALUES (1, 'Ana'), (2, 'Bo'), (3, 'Cy');
INSERT INTO class VALUES (10, 1), (11, 3);`;
const sqC = `${sqCust}

SELECT name
FROM teacher t
WHERE NOT EXISTS (
  SELECT 1 FROM class c WHERE teacher_id = teacher_id
)
ORDER BY name;`;

const sqEdata = `CREATE TABLE item (id int PRIMARY KEY, kind text);
CREATE TABLE purchase (buyer text, item_id int);
INSERT INTO item VALUES (1, 'tool'), (2, 'toy'), (3, 'tool');
INSERT INTO purchase VALUES ('Ola', 1), ('Pia', 2), ('Raj', 3), ('Raj', 2);`;
const sqE = `${sqEdata}

SELECT DISTINCT buyer
FROM purchase
WHERE item_id ___ (SELECT id FROM item WHERE kind = 'tool')
ORDER BY buyer;`;
const sqFdata = `CREATE TABLE t (n int);
INSERT INTO t VALUES (1), (2), (3), (NULL), (2);`;
const sqF = `${sqFdata}

SELECT count(*) FROM t
WHERE n = ANY (ARRAY[2, 3, 3, NULL]);`;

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

const soC = `CREATE TABLE staff (full_name text);
CREATE TABLE guest (alias text);
INSERT INTO staff VALUES ('Zoe'), ('Abe');
INSERT INTO guest VALUES ('Max'), ('Abe');

SELECT full_name, 'staff' AS kind FROM staff
UNION
SELECT alias, 'guest' FROM guest
ORDER BY ___, 2;`;

const soEdata = `CREATE TABLE a (x int);
CREATE TABLE b (x int);
INSERT INTO a VALUES (1), (2), (NULL), (NULL);
INSERT INTO b VALUES (NULL), (2), (3);`;
const soE = `${soEdata}

SELECT count(*)
FROM (
  SELECT x FROM a INTERSECT SELECT x FROM b
) AS both_sets;`;
const soFdata = `CREATE TABLE a (x int);
CREATE TABLE b (x int);
INSERT INTO a VALUES (1), (NULL), (NULL);
INSERT INTO b VALUES (NULL), (2);`;
const soFq = {
  inter: `SELECT x FROM a INTERSECT SELECT x FROM b`,
  join: `SELECT a.x FROM a JOIN b ON b.x = a.x`,
  ex: `SELECT x FROM a EXCEPT SELECT x FROM b`,
  ne: `SELECT x FROM a WHERE NOT EXISTS (SELECT 1 FROM b WHERE b.x = a.x)`,
  notIn: `SELECT x FROM a WHERE x NOT IN (SELECT x FROM b)`,
};
const soG = `CREATE TABLE a (x int);
CREATE TABLE b (x int);
CREATE TABLE c (x int);
INSERT INTO a VALUES (1), (2);
INSERT INTO b VALUES (2), (3);
INSERT INTO c VALUES (3), (4);

SELECT x FROM a
UNION
SELECT x FROM b
INTERSECT
SELECT x FROM c
ORDER BY x;`;

const soD = `CREATE TABLE online_sale (amount int); CREATE TABLE store_sale (amount int);
INSERT INTO online_sale VALUES (20), (35); INSERT INTO store_sale VALUES (20), (10);

SELECT sum(amount) AS total
FROM (
  SELECT amount FROM online_sale
  UNION
  SELECT amount FROM store_sale
) AS s;`;

// ---------- sql-cte ----------
const cteA = `CREATE TABLE orders (id int PRIMARY KEY, customer text, total int);
INSERT INTO orders VALUES (1, 'Di', 70), (2, 'Di', 40), (3, 'Eli', 90), (4, 'Eli', 80), (5, 'Eli', 10), (6, 'Fay', 30);

WITH big AS (
  SELECT customer FROM orders WHERE total > 60
)
SELECT count(*)
FROM orders o
JOIN big b ON b.customer = o.customer;`;

const cteEdata = `CREATE TABLE t (n int);
INSERT INTO t VALUES (1), (2);`;
const cteEq = {
  ok: `WITH s AS (SELECT n FROM t), d AS (SELECT n * 2 AS n FROM s) SELECT n FROM d ORDER BY n;`,
  later: `WITH d AS (SELECT n * 2 AS n FROM s), s AS (SELECT n FROM t) SELECT n FROM d ORDER BY n;`,
  twoWith: `WITH s AS (SELECT n FROM t) WITH d AS (SELECT n * 2 AS n FROM s) SELECT n FROM d ORDER BY n;`,
  both: `WITH s AS (SELECT n FROM t), d AS (SELECT n * 2 AS n FROM s) SELECT s.n, d.n FROM s JOIN d ON d.n = s.n * 2 ORDER BY s.n;`,
  twice: `WITH s AS (SELECT n FROM t), s AS (SELECT n + 1 AS n FROM t) SELECT n FROM s ORDER BY n;`,
};
const cteFdata = `CREATE TABLE ord (id int, cust int, total int);
CREATE TABLE cust (id int, region text);
INSERT INTO ord VALUES (1, 1, 50), (2, 2, 70), (3, 3, 20), (4, 1, 90), (5, 2, 80);
INSERT INTO cust VALUES (1, 'north'), (2, 'south');`;
const cteF = `${cteFdata}

WITH a AS (
  SELECT * FROM ord
), b AS (
  SELECT a.id, a.total, c.region FROM a JOIN cust c ON c.id = a.cust
), c AS (
  SELECT * FROM b WHERE total > 60
)
SELECT count(*) FROM c;`;
const cteGdata = `CREATE TABLE task (id int, done boolean);
INSERT INTO task VALUES (1, true), (2, false), (3, true), (4, true), (5, false);`;
const cteG = `${cteGdata}

WITH gone AS (
  DELETE FROM task WHERE done RETURNING id
)
SELECT count(*) FROM task;`;
const cteH = `CREATE TABLE link (a int, b int);
INSERT INTO link VALUES (1, 2), (2, 1);

WITH RECURSIVE walk AS (
  SELECT 1 AS n
  ___
  SELECT l.b FROM link l JOIN walk w ON l.a = w.n
)
SELECT n FROM walk ORDER BY n;`;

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
INSERT INTO score VALUES ('Ada', 95), ('Bo', 88), ('Cy', 88), ('Di', 88), ('Eli', 70);`;
const wA = `${wScore}

SELECT player, rank() OVER (ORDER BY pts DESC) AS pos
FROM score
ORDER BY pts DESC, player;`;

const wOrders = `CREATE TABLE orders (id int PRIMARY KEY, customer text, total int);
INSERT INTO orders VALUES (1, 'Ada', 30), (2, 'Ben', 70), (3, 'Ada', 20);`;
const wQ = {
  grp: `SELECT id, customer, total, sum(total) FROM orders GROUP BY customer ORDER BY id;`,
  ord: `SELECT id, customer, total, sum(total) OVER (ORDER BY customer) AS cust_total FROM orders ORDER BY id;`,
  all: `SELECT id, customer, total, sum(total) OVER () AS cust_total FROM orders ORDER BY id;`,
  part: `SELECT id, customer, total, sum(total) OVER (PARTITION BY customer) AS cust_total FROM orders ORDER BY id;`,
};

const wC = `CREATE TABLE sales (day int, units int);
INSERT INTO sales VALUES (1, 5), (2, 15), (5, 25), (9, 35);

SELECT day, sum(units) OVER (ORDER BY day ___ BETWEEN 1 PRECEDING AND CURRENT ROW) AS two_row_sum
FROM sales
ORDER BY day;`;

const wD = `CREATE TABLE stock (shop text, day int, qty int);
INSERT INTO stock VALUES ('X', 1, 8), ('X', 2, 6), ('X', 3, 9), ('Y', 1, 4), ('Y', 2, 7);

SELECT shop, day, qty,
  last_value(qty) OVER (PARTITION BY shop ORDER BY day) AS closing
FROM stock
ORDER BY shop, day;`;

const wEmp = `CREATE TABLE emp (name text, dept text, pay int);
INSERT INTO emp VALUES ('Ada', 'ops', 50), ('Ben', 'ops', 70), ('Cy', 'dev', 90), ('Dee', 'dev', 60), ('Eve', 'dev', 90), ('Fay', 'hr', 40);`;
const wE = `${wEmp}

SELECT name, dept
FROM emp
WHERE rank() OVER (PARTITION BY dept ORDER BY pay DESC) = 1
ORDER BY dept, name;`;
const wF = `${wEmp}

SELECT name
FROM (
  SELECT name, rank() OVER (PARTITION BY dept ORDER BY pay DESC) AS rk
  FROM emp
) x
WHERE rk = 1
ORDER BY name;`;
const wG = `${wEmp}

SELECT name,
  lag(pay) OVER (PARTITION BY dept ORDER BY pay, name) AS prev
FROM emp
ORDER BY name;`;
const wPay = `CREATE TABLE payment (id int, day int, amount int);
INSERT INTO payment VALUES (1, 1, 15), (2, 2, 10), (3, 2, 20), (4, 3, 5);`;
const wH = `${wPay}

SELECT id, sum(amount) OVER (ORDER BY day) AS running
FROM payment
ORDER BY id;`;

// ---------- sql-constraints ----------
const kA = `CREATE TABLE dept (id int PRIMARY KEY, name text);
CREATE TABLE employee (id int PRIMARY KEY, dept_id int REFERENCES dept ON DELETE SET NULL);
INSERT INTO dept VALUES (1, 'ops'), (2, 'sales'), (3, 'legal');
INSERT INTO employee VALUES (1, 1), (2, 1), (3, 2), (4, 3), (5, 1);

DELETE FROM dept WHERE id = 1;
SELECT count(*) FROM employee WHERE dept_id IS NULL;`;

const kCoupon = `CREATE TABLE promo (id int PRIMARY KEY, code text UNIQUE);
INSERT INTO promo VALUES (1, 'SPRING'), (2, NULL);`;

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
const kRev = `CREATE TABLE application (id int PRIMARY KEY);
CREATE TABLE review (
  id int PRIMARY KEY,
  application_id int NOT NULL REFERENCES application ON DELETE RESTRICT,
  reviewer text,
  verdict text NOT NULL,
  note text,
  UNIQUE (application_id, reviewer),
  CHECK (verdict <> 'decline' OR note IS NOT NULL)
);
INSERT INTO application VALUES (1), (2);
INSERT INTO review VALUES (1, 1, 'ana', 'accept', NULL);`;
const kRevQ = {
  samePair: `INSERT INTO review VALUES (2, 1, 'ana', 'decline', 'too weak');`,
  otherApp: `INSERT INTO review VALUES (2, 2, 'ana', 'accept', NULL);`,
  nullReviewer: `INSERT INTO review VALUES (2, 1, NULL, 'accept', NULL), (3, 1, NULL, 'accept', NULL);`,
  noNote: `INSERT INTO review VALUES (2, 1, 'bo', 'decline', NULL);`,
  del: `DELETE FROM application WHERE id = 1;`,
};
const kStage = `CREATE TYPE page_stage AS ENUM ('draft', 'review', 'live', 'retired');
CREATE TABLE page (id int PRIMARY KEY, stage page_stage);
INSERT INTO page VALUES (1, 'live'), (2, 'draft'), (3, 'retired'), (4, 'review'), (5, 'live');
ALTER TYPE page_stage ADD VALUE 'beta' AFTER 'review';
INSERT INTO page VALUES (6, 'beta');
SELECT count(*) FROM page WHERE stage < 'live';`;
const kSeat = `CREATE TABLE seat (row_no int, seat_no int, PRIMARY KEY (row_no, seat_no));
INSERT INTO seat VALUES (1, 1), (1, 2), (1, 3);`;
const kDeferred = `CREATE TABLE sale (id int PRIMARY KEY);
CREATE TABLE sale_line (id int PRIMARY KEY, sale_id int REFERENCES sale);
BEGIN;
INSERT INTO sale_line VALUES (1, 10);
INSERT INTO sale VALUES (10);
COMMIT;
SELECT count(*) FROM sale_line;`;
const kSeatIns = `INSERT INTO seat VALUES (2, 1), (2, 2), (1, 3), (2, 3);`;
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

const dC = `CREATE TABLE room (code text PRIMARY KEY, rate int);
CREATE TABLE rate_change (code text, rate int);
INSERT INTO room VALUES ('A1', 80), ('B2', 95), ('C3', 70);
INSERT INTO rate_change VALUES ('A1', 85), ('C3', 75);

UPDATE room
SET rate = rate_change.rate
FROM rate_change
WHERE ___;
SELECT code, rate FROM room ORDER BY code;`;

const dD = `CREATE TABLE visitor (page text PRIMARY KEY, seen int);
INSERT INTO visitor VALUES ('/docs', 7);

INSERT INTO visitor VALUES ('/docs', 2)
ON CONFLICT (page) DO UPDATE SET seen = EXCLUDED.seen;
SELECT seen FROM visitor;`;

const dE = `CREATE TABLE task (id int PRIMARY KEY, title text, done boolean);
CREATE TABLE task_archive (id int PRIMARY KEY, title text);
INSERT INTO task VALUES (1, 'plan', true), (2, 'ship', false), (3, 'test', true), (4, 'docs', true), (5, 'demo', false);

WITH moved AS (
  DELETE FROM task WHERE done RETURNING id, title
)
INSERT INTO task_archive SELECT id, title FROM moved;
SELECT sum(id) FROM task_archive;`;

const dF = `CREATE TABLE stock (sku text, qty int);
INSERT INTO stock VALUES ('bolt', 40), ('nut', 5), ('gear', 12), ('cog', 3);

WITH changed AS (
  UPDATE stock SET qty = qty - 5 WHERE qty >= 5 RETURNING qty
)
SELECT sum(qty) FROM changed;`;

const dG = `CREATE TABLE tally (word text PRIMARY KEY, n int NOT NULL);
INSERT INTO tally VALUES ('red', 1);

INSERT INTO tally
VALUES ('red', 1), ('blue', 1), ('red', 1)
ON CONFLICT (word) DO UPDATE SET n = tally.n + EXCLUDED.n;
SELECT word, n FROM tally ORDER BY word;`;

const dHSetup = `CREATE TABLE reading (sensor text PRIMARY KEY, at int, val int);
INSERT INTO reading VALUES ('s1', 10, 5);`;
const dH = `INSERT INTO reading VALUES ('s1', 7, 99), ('s2', 3, 1)
ON CONFLICT (sensor) DO UPDATE SET at = EXCLUDED.at, val = EXCLUDED.val
WHERE EXCLUDED.at > reading.at
RETURNING sensor, val;`;

// ---------- sql-transactions ----------
const tA = `CREATE TABLE cart_item (id int PRIMARY KEY, sku text);
INSERT INTO cart_item VALUES (1, 'pen'), (2, 'ink'), (3, 'pad');

BEGIN;
DELETE FROM cart_item WHERE sku <> 'pen';
ROLLBACK;
SELECT count(*) FROM cart_item;`;

const tBBody = (end, mid) => `CREATE TABLE audit (note text);

BEGIN;
INSERT INTO audit VALUES ('p');
SAVEPOINT sp;
INSERT INTO audit VALUES ('q');
${mid};
INSERT INTO audit VALUES ('r');
${end};
SELECT note FROM audit ORDER BY note;`;

// now() / clock_timestamp() inside one transaction (the INSERT ... FROM pg_sleep waits, so the clock moves on)
const tStamp = `CREATE TABLE stamp (t timestamptz, c timestamptz);
BEGIN;
INSERT INTO stamp VALUES (now(), clock_timestamp());
INSERT INTO stamp SELECT now(), clock_timestamp() FROM pg_sleep(0.05);
COMMIT;
SELECT count(DISTINCT t) AS t_values, count(DISTINCT c) AS c_values FROM stamp;`;

// DDL inside a transaction and a savepoint
const tDdl = `CREATE TABLE a (n int);
BEGIN;
CREATE TABLE b (n int);
SAVEPOINT s;
CREATE TABLE c (n int);
ROLLBACK TO s;
COMMIT;
SELECT count(*) FROM information_schema.tables
WHERE table_schema = current_schema() AND table_name IN ('a', 'b', 'c');`;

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
          'The query should list each pair of teammates exactly once (Ada-Ben, Cy-Dee, Cy-Eli and Dee-Eli), but it returns eight rows. Click the line responsible.',
          jpC,
        ),
        answerKey: { lines: [6] },
        difficulty: 3,
        hints: ['List the (a, b) pairs the join condition lets through for the blue team, in both directions.'],
        verify: {
          fix: { line: 6, text: 'JOIN player b ON a.team = b.team AND a.id < b.id' },
          intended: 'Ada|Ben\nCy|Dee\nCy|Eli\nDee|Eli',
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
      {
        key: 'e',
        type: 'multi_select',
        prompt: f('Which queries return Emma, the only book that was never lent? (loan.book_id contains a NULL: a loan with no book recorded.)', jpLoans),
        choices: [c(jpQ.notIn), c(jpQ.notExists), c(jpQ.left), c(jpQ.inner), c(jpQ.notInFixed)],
        answerKey: { correct: [1, 2, 4] },
        difficulty: 4,
        hints: ['Evaluate each condition for Emma (id 2) against the loan rows, including the NULL one.'],
        verify: {
          setup: jpLoans,
          checks: [
            { sql: jpQ.notIn, output: '' },
            { sql: jpQ.notExists, output: 'Emma' },
            { sql: jpQ.left, output: 'Emma' },
            { sql: jpQ.inner, output: '' },
            { sql: jpQ.notInFixed, output: 'Emma' },
          ],
        },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: f('How many customers does the count report?', jpF),
        answerKey: { accept: ['2'], match: 'number' },
        difficulty: 4,
        hints: ['A customer passes when no invoice of theirs is over 100. Which customers have no invoices at all?'],
        verify: {
          setup: jpFdata,
          checks: [
            { sql: 'SELECT c.name FROM customer c WHERE NOT EXISTS (SELECT 1 FROM invoice i WHERE i.customer_id = c.id AND i.total > 100) ORDER BY c.name;', output: 'Ben\nDi' },
            { sql: jpF.split('\n\n')[1], output: '2' },
          ],
        },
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
        prompt: f('The query should list the teachers who have no class (only Bo), but it returns no rows at all. Click the line responsible.', sqC),
        answerKey: { lines: [9] },
        difficulty: 3,
        hints: ['Inside the subquery, which table does each unqualified `teacher_id` belong to? A name is looked up in the innermost query first.'],
        verify: {
          fix: { line: 9, text: '  SELECT 1 FROM class c WHERE c.teacher_id = t.teacher_id' },
          intended: 'Bo',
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
      {
        key: 'e',
        type: 'fill_blank',
        prompt: f('Fill the blank so the query lists each buyer who bought at least one tool, once each (Ola and Raj).', sqE),
        answerKey: { blanks: [['IN', 'in', '= ANY', '= any']] },
        difficulty: 4,
        hints: [],
        verify: { output: 'Ola\nRaj' },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: f('The table holds the values 1, 2, 3, NULL, 2. How many rows does the query count?', sqF),
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 5,
        hints: ['Which table rows equal one of the array elements? Does NULL equal anything, even NULL?'],
        verify: {
          checks: [
            { sql: sqF, output: '3' },
            { sql: `${sqFdata}\nSELECT n FROM t WHERE n = ANY (ARRAY[2, 3, 3, NULL]) ORDER BY n;`, output: '2\n2\n3' },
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
        prompt: f('Fill the blank so the combined list comes out in alphabetical order of the person\'s name, and by kind within a name (Abe|guest, Abe|staff, Max|guest, Zoe|staff).', soC),
        answerKey: { blanks: [['full_name', '1', 'FULL_NAME']] },
        difficulty: 3,
        hints: ['Whose column names does the combined result carry: the first query\'s, or the second\'s? Does UNION merge the two Abe rows?'],
        verify: { output: 'Abe|guest\nAbe|staff\nMax|guest\nZoe|staff' },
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
      {
        key: 'e',
        type: 'short_answer',
        prompt: f('How many values does the count report?', soE),
        answerKey: { accept: ['2'], match: 'number' },
        difficulty: 4,
        hints: ['Set operations treat two NULLs as the same value. Which values appear in both tables?'],
        verify: {
          setup: soEdata,
          checks: [
            { sql: soE.split('\n\n')[1], output: '2' },
            { sql: 'SELECT x FROM a INTERSECT SELECT x FROM b ORDER BY x;', output: '2\n∅' },
            { sql: 'SELECT count(*) FROM a JOIN b ON b.x = a.x;', output: '1' },
          ],
        },
      },
      {
        key: 'f',
        type: 'multi_select',
        prompt: f('Which queries return a row whose x is NULL?', soFdata),
        choices: [c(soFq.inter), c(soFq.join), c(soFq.ex), c(soFq.ne), c(soFq.notIn)],
        answerKey: { correct: [0, 3] },
        difficulty: 4,
        hints: ['Set operations treat NULLs as equal; = and IN never match a NULL.'],
        verify: {
          setup: soFdata,
          checks: [
            { sql: soFq.inter, output: '∅' },
            { sql: soFq.join, output: '' },
            { sql: soFq.ex, output: '1' },
            { sql: soFq.ne + ' ORDER BY x', output: '1\n∅\n∅' },
            { sql: soFq.notIn, output: '' },
          ],
        },
      },
      {
        key: 'g',
        type: 'short_answer',
        prompt: f('How many rows does the combined query return?', soG),
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 5,
        hints: ['INTERSECT binds tighter than UNION: work out b INTERSECT c first.'],
        verify: {
          checks: [
            { sql: soG, output: '1\n2\n3' },
            { sql: `${soG.split('\n\n')[0]}\nSELECT count(*) FROM (${soG.split('\n\n')[1].replace(/;$/, '')}) q;`, output: '3' },
            { sql: `${soG.split('\n\n')[0]}\n(SELECT x FROM a UNION SELECT x FROM b) INTERSECT SELECT x FROM c;`, output: '3' },
          ],
        },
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
        answerKey: { accept: ['8'], match: 'number' },
        difficulty: 2,
        hints: ['First list the rows `big` holds (one per big order, so a customer can appear twice), then count the orders that find a match in it.'],
        verify: {
          checks: [
            { sql: cteA, output: '8' },
            { sql: cteA.split('WITH big')[0] + `SELECT customer FROM orders WHERE total > 60 ORDER BY id;`, output: 'Di\nEli\nEli' },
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
      {
        key: 'e',
        type: 'multi_select',
        prompt: f('Table t holds the rows 1 and 2. Which statements run without an error? (Each one is run on its own.)', cteEdata),
        choices: [c(cteEq.ok), c(cteEq.later), c(cteEq.twoWith), c(cteEq.both), c(cteEq.twice)],
        answerKey: { correct: [0, 3] },
        difficulty: 4,
        hints: ['Which CTE does each one read, and is it already defined at that point? How many WITH keywords and names does each use?'],
        verify: {
          setup: cteEdata,
          checks: [
            { sql: cteEq.ok, output: '2\n4' },
            { sql: cteEq.later, error: 'does not exist' },
            { sql: cteEq.twoWith, error: 'syntax error' },
            { sql: cteEq.both, output: '1|2\n2|4' },
            { sql: cteEq.twice, error: 'specified more than once' },
          ],
        },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: f('The orders table holds 5 rows. How many rows does the query return?', cteF),
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 4,
        hints: ['Trace the rows step by step: how many does a hold, how many are left in b (is every order\'s customer in cust?), and how many pass the filter in c?'],
        verify: {
          setup: cteFdata,
          checks: [
            { sql: cteF.split('\n\n')[1], output: '3' },
            { sql: 'WITH a AS (SELECT * FROM ord), b AS (SELECT a.id FROM a JOIN cust c ON c.id = a.cust) SELECT count(*) FROM b;', output: '4' },
          ],
        },
      },
      {
        key: 'g',
        type: 'short_answer',
        prompt: f('The table holds 5 tasks, 3 of them done. What number does the WITH statement print?', cteG),
        answerKey: { accept: ['5'], match: 'number' },
        difficulty: 4,
        hints: ['The CTE deletes the done tasks, but all parts of one statement see the same snapshot of the table.'],
        verify: {
          setup: cteGdata,
          checks: [
            { sql: cteG.split('\n\n')[1], output: '5' },
            { sql: `${cteG.split('\n\n')[1]}\nSELECT count(*) FROM task;`, output: '5\n2' },
          ],
        },
      },
      {
        key: 'h',
        type: 'fill_blank',
        prompt: f('The two links form a loop: 1 leads to 2 and 2 leads back to 1. Fill the blank so the query ends and returns 1 and 2. (With the other combining keyword it would never end.)', cteH),
        answerKey: { blanks: [['UNION', 'union']] },
        difficulty: 4,
        hints: ['Which of UNION and UNION ALL discards a row the earlier rounds already produced?'],
        verify: { output: '1\n2' },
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
        prompt: f('What value does the query show in the pos column for Eli?', wA),
        answerKey: { accept: ['5'], match: 'number' },
        difficulty: 1,
        hints: ['Bo, Cy and Di tie on points; consider which position the next lower score receives after a tie.'],
        verify: {
          checks: [
            { sql: wA, output: 'Ada|1\nBo|2\nCy|2\nDi|2\nEli|5' },
            { sql: `${wScore}\nSELECT pos FROM (SELECT player, rank() OVER (ORDER BY pts DESC) AS pos FROM score) x WHERE player = 'Eli';`, output: '5' },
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
            { sql: wQ.ord, output: '1|Ada|30|50\n2|Ben|70|120\n3|Ada|20|50' },
            { sql: wQ.all, output: '1|Ada|30|120\n2|Ben|70|120\n3|Ada|20|120' },
            { sql: wQ.part, output: '1|Ada|30|50\n2|Ben|70|70\n3|Ada|20|50' },
          ],
        },
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: f('Fill the blank so each row sums its own units and the units of the row just before it in day order (day 5 must show 40, even though days 3 and 4 are missing).', wC),
        answerKey: { blanks: [['ROWS', 'rows', 'GROUPS', 'groups']] },
        difficulty: 3,
        hints: [],
        verify: { output: '1|5\n2|20\n5|40\n9|60' },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: f('closing should show each shop\'s quantity on its last day (9 on all X rows, 7 on both Y rows), but every row shows its own qty. Click the line responsible.', wD),
        answerKey: { lines: [5] },
        difficulty: 4,
        hints: ['Which rows does the default frame include for the current row when OVER has an ORDER BY? What would `last_value` see in that frame?'],
        verify: {
          fix: { line: 5, text: '  last_value(qty) OVER (PARTITION BY shop ORDER BY day ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS closing' },
          intended: 'X|1|8|9\nX|2|6|9\nX|3|9|9\nY|1|4|7\nY|2|7|7',
        },
      },
      {
        key: 'e',
        type: 'spot_error',
        prompt: f('The query should list the best-paid employee of each department, ties included (Cy and Eve in dev, Ben in ops, Fay in hr), but it fails with window functions are not allowed in WHERE. Click the line responsible.', wE),
        answerKey: { lines: [6] },
        difficulty: 4,
        hints: ['Window functions are computed after WHERE. Where else could the ranking be computed so that WHERE can use it?'],
        verify: {
          fix: { line: 6, text: 'WHERE pay = (SELECT max(pay) FROM emp e2 WHERE e2.dept = emp.dept)' },
          intended: 'Cy|dev\nEve|dev\nFay|hr\nBen|ops',
        },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: f('How many employees does the query return?', wF),
        answerKey: { accept: ['4'], match: 'number' },
        difficulty: 4,
        hints: ['rank() restarts in each department and gives tied rows the same rank. Which rows have rank 1?'],
        verify: {
          setup: wEmp,
          checks: [
            { sql: wF.split('\n\n')[1], output: 'Ben\nCy\nEve\nFay' },
            { sql: `SELECT count(*) FROM (${wF.split('\n\n')[1].replace(/;$/, '')}) q;`, output: '4' },
          ],
        },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: f('What does the prev column show for Dee?', wG),
        choices: ['50', 'NULL (shown as ∅)', '60', '90'],
        answerKey: { correct: 1 },
        difficulty: 4,
        hints: [],
        verify: {
          setup: wEmp,
          checks: [
            { sql: wG.split('\n\n')[1], output: 'Ada|∅\nBen|50\nCy|60\nDee|∅\nEve|90\nFay|∅' },
            { sql: 'SELECT name, lag(pay) OVER (ORDER BY pay, name) AS prev FROM emp ORDER BY name;', output: 'Ada|40\nBen|60\nCy|70\nDee|50\nEve|90\nFay|∅' },
          ],
        },
      },
      {
        key: 'h',
        type: 'short_answer',
        prompt: f('What does the running column show on the row with id 2?', wH),
        answerKey: { accept: ['45'], match: 'number' },
        difficulty: 4,
        hints: ['Rows 2 and 3 are tied on day. Which rows does the default frame include for row 2?'],
        verify: {
          setup: wPay,
          checks: [
            { sql: wH.split('\n\n')[1], output: '1|15\n2|45\n3|45\n4|50' },
            { sql: 'SELECT id, sum(amount) OVER (ORDER BY day, id) AS running FROM payment ORDER BY id;', output: '1|15\n2|25\n3|45\n4|50' },
          ],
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
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 1,
        hints: [],
        verify: {
          checks: [
            { sql: kA, output: '3' },
            { sql: kA.replace('SET NULL', 'CASCADE'), output: '0' },
          ],
        },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: f('Which INSERT is rejected with an error?', kCoupon),
        choices: [
          c(`INSERT INTO promo VALUES (3, NULL);`),
          c(`INSERT INTO promo VALUES (4, 'SPRING');`),
          c(`INSERT INTO promo VALUES (5, 'spring');`),
          c(`INSERT INTO promo VALUES (6, ' SPRING');`),
        ],
        answerKey: { correct: 1 },
        difficulty: 2,
        hints: [],
        verify: {
          setup: kCoupon,
          checks: [
            { sql: `INSERT INTO promo VALUES (3, NULL);\nSELECT count(*) FROM promo;`, output: '3' },
            { sql: `INSERT INTO promo VALUES (4, 'SPRING');`, error: 'duplicate key value' },
            { sql: `INSERT INTO promo VALUES (5, 'spring');\nSELECT count(*) FROM promo;`, output: '3' },
            { sql: `INSERT INTO promo VALUES (6, ' SPRING');\nSELECT count(*) FROM promo;`, output: '3' },
          ],
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: f('Deleting a customer must also delete that customer\'s orders, leaving only order 12. Instead the DELETE fails with a foreign-key error and nothing changes. Without changing the DELETE, click the line whose definition has to change.', kC),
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
      {
        key: 'e',
        type: 'multi_select',
        prompt: f('Which statements succeed? (Each one is run on its own against the tables as shown.)', kRev),
        choices: [c(kRevQ.samePair), c(kRevQ.otherApp), c(kRevQ.nullReviewer), c(kRevQ.noNote), c(kRevQ.del)],
        answerKey: { correct: [1, 2] },
        difficulty: 4,
        hints: [],
        verify: {
          setup: kRev,
          checks: [
            { sql: kRevQ.samePair, error: 'duplicate key value' },
            { sql: `${kRevQ.otherApp}\nSELECT count(*) FROM review;`, output: '2' },
            { sql: `${kRevQ.nullReviewer}\nSELECT count(*) FROM review;`, output: '3' },
            { sql: kRevQ.noNote, error: 'violates check constraint' },
            { sql: kRevQ.del, error: 'violates RESTRICT setting of foreign key constraint' },
          ],
        },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: f('Some pages are earlier in the publishing flow than live. How many rows does the final query count?', kStage),
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 4,
        hints: ['An enum compares by the order of its labels, and `ADD VALUE ... AFTER` puts the new label in the middle of that order.'],
        verify: {
          checks: [
            { sql: kStage, output: '3' },
            // sorted as text instead of by declaration order the answer would differ
            { sql: kStage.replace("WHERE stage <", 'WHERE stage::text <'), output: '2' },
          ],
        },
      },
      {
        key: 'g',
        type: 'short_answer',
        prompt: f('The last INSERT fails with a duplicate key error. How many rows does seat hold afterwards?', `${kSeat}\n\n${kSeatIns}`),
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 4,
        hints: ['Is the failing statement applied row by row, or as one unit?'],
        verify: {
          setup: kSeat,
          checks: [
            { sql: kSeatIns, error: 'duplicate key value' },
            // psql stops at an error, so the failed statement runs inside a DO block that catches it
            {
              sql: `DO $$ BEGIN\n  ${kSeatIns}\nEXCEPTION WHEN unique_violation THEN NULL;\nEND $$;\nSELECT count(*) FROM seat;`,
              output: '3',
            },
          ],
        },
      },
      {
        key: 'h',
        type: 'spot_error',
        prompt: f('An import inserts each sale line before its sale, inside one transaction, and the COMMIT must succeed. The script fails at the first INSERT with a foreign-key error. Click the line whose definition has to change.', kDeferred),
        answerKey: { lines: [2] },
        difficulty: 5,
        hints: ['The rule is checked after every statement. Can a rule be told to wait until the transaction ends?'],
        verify: {
          fix: { line: 2, text: 'CREATE TABLE sale_line (id int PRIMARY KEY, sale_id int REFERENCES sale DEFERRABLE INITIALLY DEFERRED);' },
          intended: '1',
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
        prompt: f('Fill the blank so A1 and C3 receive their new rates while B2 keeps its current rate.', dC),
        answerKey: {
          blanks: [
            [
              'rate_change.code = room.code',
              'room.code = rate_change.code',
              'rate_change.code=room.code',
              'room.code=rate_change.code',
              'RATE_CHANGE.CODE = ROOM.CODE',
              'ROOM.CODE = RATE_CHANGE.CODE',
              '(rate_change.code = room.code)',
              '(room.code = rate_change.code)',
            ],
          ],
        },
        difficulty: 3,
        hints: [],
        verify: { output: 'A1|85\nB2|95\nC3|75' },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: f('The batch of 2 new visits should be added to the page\'s running total, so the total should now read 9, but it reads 2. Click the line whose definition has to change.', dD),
        answerKey: { lines: [5] },
        difficulty: 4,
        hints: ['In `DO UPDATE SET seen = ...`, the right-hand side can use the stored row (by table name) and the proposed row (EXCLUDED). Which of the two does this line use?'],
        verify: { fix: { line: 5, text: 'ON CONFLICT (page) DO UPDATE SET seen = visitor.seen + EXCLUDED.seen;' }, intended: '9' },
      },
      {
        key: 'e',
        type: 'short_answer',
        prompt: f('The done tasks are archived with one statement. What does the final query print?', dE),
        answerKey: { accept: ['8'], match: 'number' },
        difficulty: 4,
        hints: ['The DELETE inside the WITH removes the done tasks, and RETURNING hands exactly those rows to the INSERT.'],
        verify: {
          checks: [
            { sql: dE, output: '8' },
            { sql: dE.replace('SELECT sum(id) FROM task_archive;', 'SELECT count(*) FROM task;'), output: '2' },
          ],
        },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: f('The UPDATE hands its changed rows to the SELECT. What does the final query print?', dF),
        answerKey: { accept: ['42'], match: 'number' },
        difficulty: 4,
        hints: ['Does RETURNING give the values a row had before the UPDATE, or after it? Which rows does the WHERE let through?'],
        verify: {
          checks: [
            { sql: dF, output: '42' },
            // the old values (what RETURNING would give for a DELETE) would sum to 57
            { sql: dF.replace('UPDATE stock SET qty = qty - 5 WHERE qty >= 5 RETURNING qty', 'DELETE FROM stock WHERE qty >= 5 RETURNING qty'), output: '57' },
          ],
        },
      },
      {
        key: 'g',
        type: 'spot_error',
        prompt: f('Each word in the batch should add 1 to its counter, red twice, so red should end at 3 and blue at 1. Instead the INSERT fails with: ON CONFLICT DO UPDATE command cannot affect row a second time. Click the line whose definition has to change.', dG),
        answerKey: { lines: [5] },
        difficulty: 4,
        hints: ['Which two proposed rows would update the same stored row? What could turn them into one row first?'],
        verify: {
          fix: { line: 5, text: "SELECT word, count(*) FROM (VALUES ('red'), ('blue'), ('red')) AS v(word) GROUP BY word" },
          intended: 'blue|1\nred|3',
        },
      },
      {
        key: 'h',
        type: 'mcq',
        prompt: f('Which rows does the RETURNING clause print?', `${dHSetup}\n\n${dH}`),
        choices: [c('s2|1 only'), c('s1|99 and s2|1'), c('s1|5 and s2|1'), c('Nothing: the statement fails')],
        answerKey: { correct: 0 },
        difficulty: 4,
        hints: ['The WHERE after the SET decides whether the stored row is updated. Is 7 above 10?'],
        verify: {
          setup: dHSetup,
          checks: [
            { sql: dH, output: 's2|1' },
            { sql: dH.replace('\nWHERE EXCLUDED.at > reading.at', ''), output: 's1|99\ns2|1' },
            { sql: `${dH}\nSELECT sensor, val FROM reading ORDER BY sensor;`, output: 's2|1\ns1|5\ns2|1' },
          ],
        },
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
        prompt: f('After the savepoint is rolled back and the transaction commits, which rows does the final query return?', tBBody('COMMIT', 'ROLLBACK TO sp')),
        choices: [c('p, q and r'), c('p and r'), c('r only'), c('no rows')],
        answerKey: { correct: 1 },
        difficulty: 2,
        hints: [],
        verify: {
          checks: [
            { sql: tBBody('COMMIT', 'ROLLBACK TO sp'), output: 'p\nr' },
            { sql: tBBody('COMMIT', 'RELEASE sp'), output: 'p\nq\nr' },
            { sql: tBBody('COMMIT', 'ROLLBACK'), output: 'r' },
            { sql: tBBody('ROLLBACK', 'RELEASE sp'), output: '' },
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
          'BEGIN; SELECT n FROM counter WHERE id = 1 FOR UPDATE; UPDATE counter SET n = (value read) + 1 WHERE id = 1; COMMIT; (FOR UPDATE is a row lock, taught in the next lesson: another session that wants that row waits until this transaction ends and then reads the newest value.)',
          'BEGIN; SELECT n FROM counter WHERE id = 1; UPDATE counter SET n = (value read) + 1 WHERE id = 1; COMMIT;',
          'BEGIN ISOLATION LEVEL REPEATABLE READ; SELECT n FROM counter WHERE id = 1; UPDATE counter SET n = (value read) + 1 WHERE id = 1; COMMIT; (the whole transaction sees one snapshot; a write to a row changed meanwhile fails with an error)',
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
      {
        key: 'e',
        type: 'mcq',
        prompt: f(
          'The transaction writes two rows, 0.05 seconds apart (the second INSERT waits that long before it runs). The final query counts the distinct values in each column. What does it print?',
          tStamp,
        ),
        choices: [c('1|1'), c('2|2'), c('2|1'), c('1|2')],
        answerKey: { correct: 3 },
        difficulty: 4,
        hints: ['Which of the two functions reads the real clock each time it is called, and which keeps the time the transaction began?'],
        verify: {
          checks: [
            { sql: tStamp, output: '1|2' },
            { sql: tStamp.replace('now(), clock_timestamp() FROM pg_sleep', 'clock_timestamp(), clock_timestamp() FROM pg_sleep'), output: '2|2' },
          ],
        },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: f('How many of the tables a, b and c exist after the script has run? (`information_schema.tables` lists the existing tables, and `current_schema()` is the schema in use.)', tDdl),
        answerKey: { accept: ['2'], match: 'number' },
        difficulty: 4,
        hints: [],
        verify: {
          checks: [
            { sql: tDdl, output: '2' },
            { sql: tDdl.replace('ROLLBACK TO s', 'RELEASE s'), output: '3' },
            { sql: tDdl.replace('ROLLBACK TO s;\nCOMMIT', 'ROLLBACK'), output: '1' },
          ],
        },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: `Two connections, A and B, run this transaction on the counter table (n starts at 0). The statements interleave in the order of the transcript below; B's UPDATE starts while A's transaction is still open. What happens at READ COMMITTED, and what at REPEATABLE READ?\n\n\`\`\`text\nA: BEGIN;\nB: BEGIN;\nA: UPDATE counter SET n = n + 1 WHERE id = 1;\nB: UPDATE counter SET n = n + 1 WHERE id = 1;\nA: COMMIT;\nB: COMMIT;\n\`\`\``,
        choices: [
          'At both levels B\'s UPDATE fails at once with could not serialize access, so n ends at 1',
          'READ COMMITTED: B waits for A, then adds 1 to A\'s value, so n = 2. REPEATABLE READ: once A commits, B\'s UPDATE fails with could not serialize access; after a retry n = 2',
          'At both levels B reads 0 and writes 1, so one increment is lost and n = 1',
          'READ COMMITTED: n = 1, an increment is lost. REPEATABLE READ: n = 2',
        ],
        answerKey: { correct: 1 },
        difficulty: 5,
        hints: ['A write to a row that another open transaction has changed waits for that transaction. What each level does once the wait ends is where they differ.'],
        verify: {
          checks: [
            // the READ COMMITTED outcome: the second UPDATE applies to the committed value
            { sql: `CREATE TABLE counter (id int PRIMARY KEY, n int);\nINSERT INTO counter VALUES (1, 0);\nUPDATE counter SET n = n + 1 WHERE id = 1;\nUPDATE counter SET n = n + 1 WHERE id = 1;\nSELECT n FROM counter;`, output: '2' },
          ],
          reasoning:
            'Two sessions, so decided from the PostgreSQL docs (Transaction Isolation): a writer that meets a row changed by an open transaction waits for it. READ COMMITTED then re-evaluates against the newest committed version (n = 1 becomes 2). REPEATABLE READ cannot move its snapshot, so it fails with ERROR could not serialize access due to concurrent update (SQLSTATE 40001); the retry sees 1 and writes 2. The run above is the READ COMMITTED result in one session. Choices 2 and 3 describe the read-then-write lost update, which a single UPDATE does not suffer.',
        },
      },
    ],
  },
];
