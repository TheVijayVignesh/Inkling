const F = (code) => '```sql\n' + code + '\n```';
const ok = (sql, output) => ({ sql, output });

// ---------- sql-relations ----------
const relA = `CREATE TABLE author (author_id int PRIMARY KEY, email text NOT NULL UNIQUE);
CREATE TABLE book (book_id int PRIMARY KEY, author_id int NOT NULL REFERENCES author, title text NOT NULL);
INSERT INTO author VALUES (1, 'ann@x.io'), (2, 'bo@x.io');
INSERT INTO book VALUES (10, 1, 'Tides');`;
const relB = `CREATE TABLE invoice (invoice_id int PRIMARY KEY, customer text NOT NULL);
CREATE TABLE invoice_line (line_id int PRIMARY KEY, invoice_id int REFERENCES invoice ON DELETE CASCADE, qty int NOT NULL);
INSERT INTO invoice VALUES (1, 'Ada'), (2, 'Ben');
INSERT INTO invoice_line VALUES (1, 1, 3), (2, 1, 1), (3, 2, 5), (4, NULL, 2);
DELETE FROM invoice WHERE invoice_id = 1;
SELECT count(*) FROM invoice_line;`;
const relC = `CREATE TABLE enrollment (student_id int, course_id int, PRIMARY KEY (student_id));
INSERT INTO enrollment VALUES (1, 101), (1, 102), (2, 101);
SELECT count(*) FROM enrollment;`;
const relD = `CREATE TABLE ship_order (order_id int PRIMARY KEY, customer_id int NOT NULL, customer_city text NOT NULL, item text NOT NULL);
INSERT INTO ship_order VALUES (1, 7, 'Oslo', 'lamp'), (2, 7, 'Oslo', 'desk'), (3, 8, 'Rome', 'pen');`;

// ---------- sql-select ----------
const selA = `CREATE TABLE cart_item (item text PRIMARY KEY, qty int NOT NULL, unit_price numeric(6,2) NOT NULL);
INSERT INTO cart_item VALUES ('tea', 3, 4.50), ('mug', 2, 9.00), ('jar', 10, 1.20);
SELECT item, qty * unit_price AS line_total
FROM cart_item
ORDER BY line_total DESC
LIMIT 1;`;
const selBdata = `CREATE TABLE booking (room text, nights int, rate numeric(7,2));
INSERT INTO booking VALUES ('A1', 2, 90.00), ('B2', 4, 120.00), ('C3', 1, 250.00);`;
const selB = `${selBdata}
SELECT room, nights * rate AS total
FROM booking
WHERE total > 300
ORDER BY room;`;
const selCdata = `CREATE TABLE stock (item text PRIMARY KEY, qty int NOT NULL);
INSERT INTO stock VALUES ('bolt', 40), ('nut', 5), ('gear', 12);`;
const selDdata = `CREATE TABLE line_item (item text, price numeric(6,2), qty int);
INSERT INTO line_item VALUES ('pen', 2.50, 6), ('ink', 7.00, 1), ('pad', 4.00, 4);`;

// ---------- sql-filter ----------
const fltA = `CREATE TABLE room_rate (room text PRIMARY KEY, nightly int NOT NULL);
INSERT INTO room_rate VALUES ('A1', 90), ('B2', 140), ('C3', 75), ('D4', 210);
SELECT room
FROM room_rate
ORDER BY nightly ___
LIMIT 2;`;
const fltBdata = `CREATE TABLE room (id int PRIMARY KEY, floor int NOT NULL, has_view boolean NOT NULL, price int NOT NULL);
INSERT INTO room VALUES (1, 1, true, 80), (2, 2, false, 60), (3, 2, true, 150), (4, 3, true, 90), (5, 3, false, 200), (6, 1, false, 50);`;
const fltC = `CREATE TABLE ticket (id int PRIMARY KEY, subject text NOT NULL);
INSERT INTO ticket VALUES (1, 'login'), (2, 'refund'), (3, 'crash'), (4, 'typo'), (5, 'slow'), (6, 'export');
SELECT id, subject
FROM ticket
ORDER BY id
LIMIT 3 OFFSET 2;`;
const fltDdata = `CREATE TABLE task (id int PRIMARY KEY, title text NOT NULL, done_at date);
INSERT INTO task VALUES (1, 'draft', '2024-05-02'), (2, 'review', NULL), (3, 'ship', '2024-05-09'), (4, 'retro', NULL);`;

// ---------- sql-null ----------
const nullData = `CREATE TABLE support_ticket (id int PRIMARY KEY, title text NOT NULL, assignee text, priority int);
INSERT INTO support_ticket VALUES (1, 'login bug', 'ana', 3), (2, 'typo', NULL, 1), (3, 'crash', 'ben', 3), (4, 'slow page', NULL, 3), (5, 'refund', 'ana', NULL);`;
const nullC = `CREATE TABLE ticket_m (id int PRIMARY KEY, merged_into int);
INSERT INTO ticket_m VALUES (1, NULL), (2, 1), (3, NULL), (4, 2);
SELECT id
FROM ticket_m
WHERE id NOT IN (SELECT merged_into FROM ticket_m)
ORDER BY id;`;

// ---------- sql-expressions ----------
const exA = `CREATE TABLE exam (student text PRIMARY KEY, score int NOT NULL);
INSERT INTO exam VALUES ('Ada', 95), ('Ben', 72), ('Cy', 40);
SELECT student,
  CASE WHEN score >= 60 THEN 'pass'
       WHEN score >= 90 THEN 'honors'
       ELSE 'fail' END AS result
FROM exam
ORDER BY student;`;
const exBdata = `CREATE TABLE pack (items int NOT NULL, boxes int NOT NULL);
INSERT INTO pack VALUES (10, 4);`;
const exC = `CREATE TABLE shipment_lot (lot text PRIMARY KEY, units int NOT NULL);
INSERT INTO shipment_lot VALUES ('9', 50), ('10', 20), ('100', 5), ('11', 30);
SELECT lot
FROM shipment_lot
ORDER BY lot;`;
const exD = `CREATE TABLE invoice_x (id int PRIMARY KEY, customer text NOT NULL, status text NOT NULL);
INSERT INTO invoice_x VALUES (1, 'Ada', 'paid'), (2, 'Ada', 'open'), (3, 'Ben', 'open'), (4, 'Ben', 'paid'), (5, 'Ben', 'paid');
SELECT customer, count(CASE WHEN status = 'paid' THEN ___ END) AS paid_count
FROM invoice_x
GROUP BY customer
ORDER BY customer;`;

// ---------- sql-time ----------
const tmA = `CREATE TABLE fee (code text PRIMARY KEY, amount double precision NOT NULL);
INSERT INTO fee VALUES ('a', 0.1), ('b', 0.2);
SELECT sum(amount) = 0.3 FROM fee;`;
const tmBdata = `CREATE TABLE subscription (id int PRIMARY KEY, started date NOT NULL);
INSERT INTO subscription VALUES (1, '2024-01-31');`;
const tmC = `CREATE TABLE payment (id int PRIMARY KEY, paid_at timestamptz NOT NULL);
INSERT INTO payment VALUES (1, '2024-03-01 16:30:00+00'), (2, '2024-03-01 10:00:00+00');
SELECT date_trunc('day', paid_at) AS tokyo_day, count(*)
FROM payment
GROUP BY 1
ORDER BY 1;`;
const tmDdata = `CREATE TABLE meeting (city text, starts_local timestamp NOT NULL);
INSERT INTO meeting VALUES ('New York', '2024-07-01 08:00:00');`;

// ---------- sql-aggregate ----------
const agA = `CREATE TABLE sale (id int PRIMARY KEY, region text NOT NULL, amount numeric(8,2) NOT NULL);
INSERT INTO sale VALUES (1, 'north', 120), (2, 'north', 80), (3, 'south', 60), (4, 'south', 30), (5, 'west', 500);
SELECT region, sum(amount) AS total
FROM sale
GROUP BY region
___ sum(amount) > 100
ORDER BY region;`;
const agBdata = `CREATE TABLE invoice (id int PRIMARY KEY, customer text NOT NULL, status text NOT NULL, amount int NOT NULL);
INSERT INTO invoice VALUES (1, 'Ada', 'paid', 70), (2, 'Ada', 'open', 90), (3, 'Ben', 'paid', 30), (4, 'Ben', 'paid', 60), (5, 'Cy', 'paid', 120);`;
const agC = `CREATE TABLE visit (id int PRIMARY KEY, clinic text NOT NULL, referral text);
INSERT INTO visit VALUES (1, 'east', NULL), (2, 'east', 'gp'), (3, 'west', NULL), (4, 'west', NULL);
SELECT clinic, count(referral) AS visits
FROM visit
GROUP BY clinic
ORDER BY clinic;`;
const agDdata = `CREATE TABLE parcel (id int PRIMARY KEY, carrier text, kg numeric(5,1) NOT NULL);
INSERT INTO parcel VALUES (1, 'dhl', 2.0), (2, NULL, 1.5), (3, 'ups', 4.0), (4, NULL, 0.5), (5, 'dhl', 3.0), (6, NULL, 2.5);`;
const agDq = `SELECT carrier, count(*)
FROM parcel
GROUP BY carrier
HAVING count(*) >= 2
ORDER BY carrier;`;

// ---------- sql-joins ----------
const jnA = `CREATE TABLE product (sku text PRIMARY KEY, name text NOT NULL);
CREATE TABLE sale (sale_id int PRIMARY KEY, sku text NOT NULL REFERENCES product, qty int NOT NULL);
INSERT INTO product VALUES ('p1', 'lamp'), ('p2', 'desk'), ('p3', 'pen');
INSERT INTO sale VALUES (1, 'p1', 2), (2, 'p1', 1), (3, 'p3', 5);
SELECT p.name, s.qty
FROM product p
___ JOIN sale s ON s.sku = p.sku
ORDER BY p.name, s.qty;`;
const jnBdata = `CREATE TABLE guest (guest_id int PRIMARY KEY, name text NOT NULL);
CREATE TABLE booking (booking_id int PRIMARY KEY, guest_id int NOT NULL REFERENCES guest, nights int NOT NULL);
INSERT INTO guest VALUES (1, 'Ada'), (2, 'Ben'), (3, 'Cy');
INSERT INTO booking VALUES (1, 1, 2), (2, 1, 1), (3, 3, 4);`;
const jnC = `CREATE TABLE customer (id int PRIMARY KEY, name text NOT NULL);
CREATE TABLE invoice (id int PRIMARY KEY, customer_id int NOT NULL, status text NOT NULL);
INSERT INTO customer VALUES (1, 'Ada'), (2, 'Ben'), (3, 'Cy');
INSERT INTO invoice VALUES (10, 1, 'paid'), (11, 2, 'open'), (12, 3, 'paid');
SELECT c.name, i.id AS paid_invoice
FROM customer c
LEFT JOIN invoice i ON i.customer_id = c.id
WHERE i.status = 'paid'
ORDER BY c.name;`;
const jnD = `CREATE TABLE invoice (invoice_id int PRIMARY KEY, total numeric(8,2) NOT NULL);
CREATE TABLE invoice_line (line_id int PRIMARY KEY, invoice_id int NOT NULL REFERENCES invoice, sku text NOT NULL);
INSERT INTO invoice VALUES (1, 100.00), (2, 50.00);
INSERT INTO invoice_line VALUES (1, 1, 'a'), (2, 1, 'b'), (3, 1, 'c'), (4, 2, 'a');
SELECT sum(i.total)
FROM invoice i
JOIN invoice_line l ON l.invoice_id = i.invoice_id;`;

export default [
  {
    concept: 'sql-relations',
    lesson: {
      mentalModel:
        "A table is a relation: rows that all share one declared set of columns and types. A primary key identifies each row, and a foreign key stores another row's key instead of copying its data, so the database rejects a reference to a row that does not exist. Normalization means each fact lives in exactly one place: here a member's email is stored once in `member`, and `purchase` points at it by key.",
      snippet: `CREATE TABLE member (member_id bigint PRIMARY KEY, email text NOT NULL UNIQUE);
CREATE TABLE purchase (
  purchase_id bigint PRIMARY KEY,
  member_id bigint NOT NULL REFERENCES member,
  total numeric(8,2) NOT NULL CHECK (total >= 0)
);
INSERT INTO member VALUES (1, 'ada@x.io'), (2, 'bo@x.io');
INSERT INTO purchase VALUES (10, 1, 25.00), (11, 1, 8.50);
SELECT m.email, p.total
FROM purchase p JOIN member m USING (member_id)
ORDER BY p.purchase_id;
-- → ada@x.io|25.00 and ada@x.io|8.50: one stored email, two purchases pointing at it`,
      gotcha:
        'A key only guarantees what it covers: a primary key on one column does not stop duplicate business facts (say, the same email twice) unless you also declare UNIQUE, CHECK or a composite key.',
      verify: { output: 'ada@x.io|25.00\nada@x.io|8.50' },
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `Starting from the data in this script, exactly one of the statements below succeeds and the other three are rejected. Which one succeeds?\n\n${F(relA)}`,
        choices: [
          "`INSERT INTO book VALUES (10, 2, 'Dunes');`",
          "`INSERT INTO author VALUES (3, 'ann@x.io');`",
          "`INSERT INTO book VALUES (11, 1, 'Tides');`",
          "`INSERT INTO book VALUES (12, 3, 'Reefs');`",
        ],
        answerKey: { correct: 2 },
        difficulty: 1,
        hints: [],
        verify: {
          setup: relA,
          checks: [
            ok("INSERT INTO book VALUES (11, 1, 'Tides');", ''),
            { sql: "INSERT INTO book VALUES (10, 2, 'Dunes');", error: 'duplicate key' },
            { sql: "INSERT INTO author VALUES (3, 'ann@x.io');", error: 'duplicate key' },
            { sql: "INSERT INTO book VALUES (12, 3, 'Reefs');", error: 'violates foreign key' },
          ],
        },
      },
      {
        key: 'b',
        type: 'short_answer',
        prompt: `How many rows does invoice_line contain once the script finishes?\n\n${F(relB)}`,
        answerKey: { accept: ['2'], match: 'number' },
        difficulty: 2,
        hints: ['A cascade follows references. Which `invoice_line` rows actually reference invoice 1?'],
        verify: { checks: [ok(relB, '2')] },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: `A student may enroll in many courses, but must not be enrolled in the same course twice. Instead of returning 3, the script fails with a duplicate key error on the INSERT. Click the line responsible.\n\n${F(relC)}`,
        answerKey: { lines: [1] },
        difficulty: 3,
        hints: ['Student 1 appears in two rows. Which combination of columns should identify one enrollment?'],
        verify: {
          fix: { line: 1, text: 'CREATE TABLE enrollment (student_id int, course_id int, PRIMARY KEY (student_id, course_id));' },
          intended: { output: '3' },
        },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: `Customer 7 moves from Oslo to Bergen, and the shop runs \`UPDATE ship_order SET customer_city = 'Bergen' WHERE order_id = 2;\` on the table below. Select all statements that are true.\n\n${F(relD)}`,
        choices: [
          'Orders 1 and 2 now disagree about where customer 7 lives.',
          'The primary key on `order_id` would have rejected that UPDATE.',
          'Keeping the city in a `customer` table keyed by `customer_id`, which orders reference, leaves one row to update.',
          'Adding `UNIQUE (customer_id)` to `ship_order` would prevent the disagreement without losing any orders.',
        ],
        answerKey: { correct: [0, 2] },
        difficulty: 4,
        hints: [],
        verify: {
          setup: relD,
          checks: [
            ok("UPDATE ship_order SET customer_city = 'Bergen' WHERE order_id = 2;\nSELECT count(DISTINCT customer_city) FROM ship_order WHERE customer_id = 7;", '2'),
            ok("UPDATE ship_order SET customer_city = 'Bergen' WHERE order_id = 2;\nSELECT customer_city FROM ship_order WHERE order_id = 2;", 'Bergen'),
            ok(
              "CREATE TABLE customer (customer_id int PRIMARY KEY, city text NOT NULL);\nINSERT INTO customer VALUES (7, 'Oslo'), (8, 'Rome');\nCREATE TABLE ord2 (order_id int PRIMARY KEY, customer_id int NOT NULL REFERENCES customer, item text);\nINSERT INTO ord2 VALUES (1, 7, 'lamp'), (2, 7, 'desk');\nUPDATE customer SET city = 'Bergen' WHERE customer_id = 7;\nSELECT count(DISTINCT c.city) FROM ord2 o JOIN customer c USING (customer_id) WHERE customer_id = 7;",
              '1',
            ),
            { sql: 'ALTER TABLE ship_order ADD UNIQUE (customer_id);', error: 'could not create unique index' },
          ],
        },
      },
    ],
  },
  {
    concept: 'sql-select',
    lesson: {
      mentalModel:
        'SELECT builds each output row by evaluating its expressions against an input row, so it can compute new values as well as pick columns. An alias only names an output column. ORDER BY can refer to that name on its own, but WHERE and the other expressions in the same SELECT list are evaluated against the input row and cannot see it.',
      snippet: `CREATE TABLE product (sku text PRIMARY KEY, price numeric(6,2) NOT NULL, discount numeric(6,2) NOT NULL);
INSERT INTO product VALUES ('lamp', 40.00, 5.00), ('desk', 120.00, 30.00);
SELECT sku, price - discount AS net
FROM product
ORDER BY net DESC;
-- → desk|90.00 then lamp|35.00 (ORDER BY may use the alias; WHERE could not)`,
      gotcha:
        'An alias is not visible to WHERE, nor inside another expression of the same SELECT list or inside an expression in ORDER BY; repeat the expression or wrap the query in a subquery.',
      verify: { output: 'desk|90.00\nlamp|35.00' },
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: `Which \`item\` does the query return? Type the item name.\n\n${F(selA)}`,
        answerKey: { accept: ['mug'], match: 'text' },
        difficulty: 1,
        hints: [],
        verify: { checks: [ok(selA, 'mug|18.00')] },
      },
      {
        key: 'b',
        type: 'spot_error',
        prompt: `The query should list the rooms whose total cost (nights * rate) exceeds 300, which is only B2. It fails with: column "total" does not exist. Click the line responsible.\n\n${F(selB)}`,
        answerKey: { lines: [5] },
        difficulty: 2,
        hints: ['Which output name does this clause refer to, and is that output list computed before or after this clause runs?'],
        verify: {
          fix: { line: 5, text: 'WHERE nights * rate > 300' },
          intended: { output: 'B2|480.00' },
        },
      },
      {
        key: 'c',
        type: 'mcq',
        prompt: `In which order does the final query return the items?\n\n${F(`${selCdata}\nSELECT item, -qty AS qty\nFROM stock\nORDER BY qty;`)}`,
        choices: ['bolt, gear, nut', 'nut, gear, bolt', 'bolt, nut, gear', 'gear, nut, bolt'],
        answerKey: { correct: 0 },
        difficulty: 3,
        hints: ['`qty` names both a column of `stock` and an output column. Which one does a bare name in `ORDER BY` pick?'],
        verify: {
          setup: selCdata,
          checks: [
            ok('SELECT item, -qty AS qty FROM stock ORDER BY qty;', 'bolt|-40\ngear|-12\nnut|-5'),
            ok('SELECT item, -qty AS qty FROM stock ORDER BY stock.qty;', 'nut|-5\ngear|-12\nbolt|-40'),
          ],
        },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: `Select every query that runs without an error.\n\n${F(selDdata)}`,
        choices: [
          '`SELECT price * qty AS total FROM line_item WHERE total > 10;`',
          '`SELECT price * qty AS total FROM line_item ORDER BY total;`',
          '`SELECT price * qty AS total, total * 2 AS doubled FROM line_item;`',
          '`SELECT price * qty AS total FROM line_item ORDER BY total + 1;`',
          '`SELECT total FROM (SELECT price * qty AS total FROM line_item) AS t WHERE total > 10;`',
        ],
        answerKey: { correct: [1, 4] },
        difficulty: 4,
        hints: [],
        verify: {
          setup: selDdata,
          checks: [
            ok('SELECT price * qty AS total FROM line_item ORDER BY total;', '7.00\n15.00\n16.00'),
            ok('SELECT total FROM (SELECT price * qty AS total FROM line_item) AS t WHERE total > 10 ORDER BY total;', '15.00\n16.00'),
            { sql: 'SELECT price * qty AS total FROM line_item WHERE total > 10;', error: 'column "total" does not exist' },
            { sql: 'SELECT price * qty AS total, total * 2 AS doubled FROM line_item;', error: 'column "total" does not exist' },
            { sql: 'SELECT price * qty AS total FROM line_item ORDER BY total + 1;', error: 'column "total" does not exist' },
          ],
        },
      },
    ],
  },
  {
    concept: 'sql-filter',
    lesson: {
      mentalModel:
        'WHERE keeps only the rows for which its condition is true. ORDER BY then sorts the survivors, and OFFSET skips rows while LIMIT keeps the next n, both counted in that sorted order. Without ORDER BY the row order is unspecified, so a page boundary is only meaningful over a total order (add a unique column as the last sort key).',
      snippet: `CREATE TABLE chore (id int PRIMARY KEY, title text NOT NULL, done boolean NOT NULL);
INSERT INTO chore VALUES (1, 'draft', true), (2, 'review', false), (3, 'ship', false),
  (4, 'retro', false), (5, 'plan', false);
SELECT id, title
FROM chore
WHERE NOT done
ORDER BY id
LIMIT 2 OFFSET 1;
-- → 3|ship and 4|retro (filter, sort, skip 1 of 4, keep 2)`,
      gotcha:
        'LIMIT/OFFSET over an ORDER BY with ties (or no ORDER BY) can repeat or skip rows between pages; end the sort with a unique column.',
      verify: { output: '3|ship\n4|retro' },
    },
    questions: [
      {
        key: 'a',
        type: 'fill_blank',
        prompt: `Fill the blank so the query returns the two most expensive rooms.\n\n${F(fltA)}`,
        answerKey: { blanks: [['DESC', 'desc']] },
        difficulty: 1,
        hints: [],
        verify: { output: 'D4\nB2' },
      },
      {
        key: 'b',
        type: 'short_answer',
        prompt: `How many rooms does this query count?\n\n${F(`${fltBdata}\nSELECT count(*)\nFROM room\nWHERE floor = 3 OR has_view AND price < 100;`)}`,
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 2,
        hints: ['One of `AND` and `OR` binds tighter. Group the condition accordingly, then test each room.'],
        verify: {
          setup: fltBdata,
          checks: [
            ok('SELECT count(*) FROM room WHERE floor = 3 OR has_view AND price < 100;', '3'),
            ok('SELECT count(*) FROM room WHERE (floor = 3 OR has_view) AND price < 100;', '2'),
          ],
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: `The support page shows 3 tickets per page. Page 1 is ids 1 to 3, and this query is meant to return page 2 (ids 4 to 6). Instead it returns ids 3, 4 and 5, repeating the last ticket of page 1. Click the line responsible.\n\n${F(fltC)}`,
        answerKey: { lines: [6] },
        difficulty: 3,
        hints: ['How many rows must be skipped to get past a full first page?'],
        verify: {
          fix: { line: 6, text: 'LIMIT 3 OFFSET 3;' },
          intended: { output: '4|typo\n5|slow\n6|export' },
        },
      },
      {
        key: 'd',
        type: 'mcq',
        prompt: `The board must list the most recently completed tasks first, with unfinished tasks (NULL \`done_at\`) at the bottom, ties broken by \`id\`. Which \`ORDER BY\` clause does that?\n\n${F(fltDdata)}`,
        choices: [
          '`ORDER BY done_at DESC, id`',
          '`ORDER BY done_at ASC NULLS LAST, id`',
          '`ORDER BY done_at IS NULL DESC, done_at DESC, id`',
          '`ORDER BY done_at DESC NULLS LAST, id`',
        ],
        answerKey: { correct: 3 },
        difficulty: 4,
        hints: [],
        verify: {
          setup: fltDdata,
          checks: [
            ok('SELECT id FROM task ORDER BY done_at DESC NULLS LAST, id;', '3\n1\n2\n4'),
            ok('SELECT id FROM task ORDER BY done_at DESC, id;', '2\n4\n3\n1'),
            ok('SELECT id FROM task ORDER BY done_at ASC NULLS LAST, id;', '1\n3\n2\n4'),
            ok('SELECT id FROM task ORDER BY done_at IS NULL DESC, done_at DESC, id;', '2\n4\n3\n1'),
          ],
        },
      },
    ],
  },
  {
    concept: 'sql-null',
    lesson: {
      mentalModel:
        'NULL means "unknown", not a value, so any comparison with it, including `= NULL`, yields unknown rather than true or false. WHERE, HAVING and join conditions keep a row only when the condition is true, so unknown acts like false there. AND, OR and NOT follow three-valued logic (true OR unknown is true, false AND unknown is false); test for NULL with IS NULL or IS DISTINCT FROM.',
      snippet: `CREATE TABLE member (member_id int PRIMARY KEY, nickname text);
INSERT INTO member VALUES (1, 'ada'), (2, NULL), (3, 'cy');
SELECT member_id,
       nickname <> 'ada' AS differs,
       nickname IS NULL AS missing
FROM member
ORDER BY member_id;
-- → 1|f|f, 2|∅|t, 3|t|f (the NULL row is neither equal nor unequal to 'ada')`,
      verify: { output: '1|f|f\n2|∅|t\n3|t|f' },
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: `What number does the final query return?\n\n${F(`${nullData}\nSELECT count(*) FROM support_ticket WHERE assignee <> 'ana';`)}`,
        answerKey: { accept: ['1'], match: 'number' },
        difficulty: 1,
        hints: ["For the rows with no assignee, is `assignee <> 'ana'` true, false or unknown?"],
        verify: { setup: nullData, checks: [ok("SELECT count(*) FROM support_ticket WHERE assignee <> 'ana';", '1')] },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: `Which ids does the final query return?\n\n${F(`${nullData}\nSELECT id FROM support_ticket\nWHERE assignee = 'ana' OR priority >= 3\nORDER BY id;`)}`,
        choices: ['1, 3, 5', '1, 3, 4, 5', '1, 2, 3, 4, 5', '1, 3'],
        answerKey: { correct: 1 },
        difficulty: 2,
        hints: [],
        verify: {
          setup: nullData,
          checks: [ok("SELECT id FROM support_ticket WHERE assignee = 'ana' OR priority >= 3 ORDER BY id;", '1\n3\n4\n5')],
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: `The query should list the tickets that no other ticket was merged into (ids 3 and 4), but it returns no rows. Click the line responsible.\n\n${F(nullC)}`,
        answerKey: { lines: [5] },
        difficulty: 3,
        hints: ['What does the subquery return for tickets 1 and 3, and what is `4 NOT IN (…)` when that list contains such a value?'],
        verify: {
          fix: { line: 5, text: 'WHERE id NOT IN (SELECT merged_into FROM ticket_m WHERE merged_into IS NOT NULL)' },
          intended: { output: '3\n4' },
        },
      },
      {
        key: 'd',
        type: 'fill_blank',
        prompt: `Fill both blanks so the query reports the total number of tickets, the number that have an assignee, and the number of different assignees.\n\n${F(`${nullData}\nSELECT count(*) AS total,\n       count(___) AS assigned,\n       count(DISTINCT ___) AS people\nFROM support_ticket;`)}`,
        answerKey: { blanks: [['assignee'], ['assignee']] },
        difficulty: 4,
        hints: [],
        verify: { output: '5|3|2' },
      },
    ],
  },
  {
    concept: 'sql-expressions',
    lesson: {
      mentalModel:
        'An expression computes one value per row, and the operand types decide the behavior: int / int truncates, while numeric / int keeps decimals. CASE returns the result of the first WHEN whose condition is true, and NULL when none matches and there is no ELSE. `::` converts a value to another type explicitly, and all branches of a CASE must be coercible to one result type.',
      snippet: `CREATE TABLE account (id int PRIMARY KEY, balance int NOT NULL);
INSERT INTO account VALUES (1, 7), (2, 0);
SELECT id,
       balance / 2 AS half_int,
       balance::numeric / 2 AS half,
       CASE WHEN balance > 0 THEN 'open' END AS status
FROM account
ORDER BY id;
-- → 1|3|3.5000000000000000|open and 2|0|0.00000000000000000000|∅`,
      gotcha: 'Dividing two integers truncates, and a CASE with no ELSE silently yields NULL when no WHEN matches.',
      verify: { output: '1|3|3.5000000000000000|open\n2|0|0.00000000000000000000|∅' },
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `What does the \`result\` column hold for Ada, Ben and Cy, in that order?\n\n${F(exA)}`,
        choices: ['honors, pass, fail', 'pass, pass, NULL', 'pass, pass, fail', 'honors, pass, pass'],
        answerKey: { correct: 2 },
        difficulty: 2,
        hints: [],
        verify: {
          setup: exA.split('\nSELECT')[0],
          checks: [
            ok(exA.slice(exA.indexOf('SELECT')), 'Ada|pass\nBen|pass\nCy|fail'),
            ok("SELECT student, CASE WHEN score >= 90 THEN 'honors' WHEN score >= 60 THEN 'pass' ELSE 'fail' END FROM exam ORDER BY student;", 'Ada|honors\nBen|pass\nCy|fail'),
            ok("SELECT student, CASE WHEN score >= 60 THEN 'pass' WHEN score >= 90 THEN 'honors' END FROM exam ORDER BY student;", 'Ada|pass\nBen|pass\nCy|∅'),
          ],
        },
      },
      {
        key: 'b',
        type: 'multi_select',
        prompt: `Select every expression that evaluates to a value equal to 2.5.\n\n${F(exBdata)}`,
        choices: [
          '`SELECT items::numeric / boxes FROM pack;`',
          '`SELECT (items / boxes)::numeric FROM pack;`',
          '`SELECT items / boxes::numeric FROM pack;`',
          '`SELECT items / boxes * 1.0 FROM pack;`',
          '`SELECT items * 1.0 / boxes FROM pack;`',
          '`SELECT round(items / boxes, 1) FROM pack;`',
        ],
        answerKey: { correct: [0, 2, 4] },
        difficulty: 2,
        hints: [],
        verify: {
          setup: exBdata,
          checks: [
            ok('SELECT items::numeric / boxes = 2.5 FROM pack;', 't'),
            ok('SELECT (items / boxes)::numeric = 2.5 FROM pack;', 'f'),
            ok('SELECT items / boxes::numeric = 2.5 FROM pack;', 't'),
            ok('SELECT items / boxes * 1.0 = 2.5 FROM pack;', 'f'),
            ok('SELECT items * 1.0 / boxes = 2.5 FROM pack;', 't'),
            ok('SELECT round(items / boxes, 1) = 2.5 FROM pack;', 'f'),
          ],
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: `The warehouse report should list the lots in numeric order: 9, 10, 11, 100. The query returns 10, 100, 11, 9 instead. Click the line responsible.\n\n${F(exC)}`,
        answerKey: { lines: [5] },
        difficulty: 3,
        hints: ['Compare how the strings \'9\' and \'10\' sort, character by character.'],
        verify: {
          fix: { line: 5, text: 'ORDER BY lot::int;' },
          intended: { output: '9\n10\n11\n100' },
        },
      },
      {
        key: 'd',
        type: 'fill_blank',
        prompt: `Fill the blank so that \`paid_count\` is the number of paid invoices per customer (Ada 1, Ben 2).\n\n${F(exD)}`,
        answerKey: { blanks: [['1', 'id', 'status']] },
        difficulty: 4,
        hints: ['`count(x)` skips NULLs. What does this CASE produce for a row that is not paid?'],
        verify: { output: 'Ada|1\nBen|2' },
      },
    ],
  },
  {
    concept: 'sql-time',
    lesson: {
      mentalModel:
        'numeric stores exact decimal digits, so 0.10 + 0.20 is exactly 0.30, whereas real and double precision keep binary approximations. A timestamptz stores one instant and is displayed in the session TimeZone; `value AT TIME ZONE zone` converts between a timestamptz and that zone\'s wall-clock timestamp. Interval arithmetic is calendar-aware: adding a month to January 31 lands on the last day of February.',
      snippet: `CREATE TABLE payment (id int PRIMARY KEY, amount numeric(8,2) NOT NULL, paid_at timestamptz NOT NULL);
INSERT INTO payment VALUES (1, 0.10, '2024-03-10 12:00:00+00'), (2, 0.20, '2024-03-10 12:00:00+00');
SELECT sum(amount) = 0.30 AS exact,
       paid_at AT TIME ZONE 'Asia/Tokyo' AS tokyo_wall_clock
FROM payment
GROUP BY paid_at;
-- → t|2024-03-10 21:00:00 (exact sum; the same instant read on Tokyo's clock)`,
      gotcha:
        'A timestamp without time zone carries no zone: casting it to timestamptz silently assumes the session zone, so the same text can mean different instants.',
      verify: { output: 't|2024-03-10 21:00:00' },
    },
    questions: [
      {
        key: 'a',
        type: 'short_answer',
        prompt: `Does the final query return \`t\` or \`f\`?\n\n${F(tmA)}`,
        answerKey: { accept: ['f', 'false'], match: 'text' },
        difficulty: 1,
        hints: [],
        verify: { checks: [ok(tmA, 'f'), ok('SELECT 0.1::numeric + 0.2::numeric = 0.3;', 't')] },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: `Which date does \`renews\` show?\n\n${F(`${tmBdata}\nSELECT (started + interval '1 month')::date AS renews\nFROM subscription;`)}`,
        choices: ['2024-03-02', '2024-03-01', '2024-02-29', '2024-02-28'],
        answerKey: { correct: 2 },
        difficulty: 2,
        hints: [],
        verify: {
          setup: tmBdata,
          checks: [
            ok("SELECT (started + interval '1 month')::date FROM subscription;", '2024-02-29'),
            ok("SELECT (started + interval '30 days')::date FROM subscription;", '2024-03-01'),
          ],
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: `The session time zone is UTC. The report must count payments per calendar day in Tokyo (UTC+9), which gives one payment on 2024-03-01 and one on 2024-03-02. The query reports both payments on 2024-03-01. Click the line responsible.\n\n${F(tmC)}`,
        answerKey: { lines: [3] },
        difficulty: 3,
        hints: ["Which clock decides where 'day' starts when `date_trunc` receives a timestamptz?"],
        verify: {
          fix: { line: 3, text: "SELECT date_trunc('day', paid_at AT TIME ZONE 'Asia/Tokyo') AS tokyo_day, count(*)" },
          intended: { output: '2024-03-01 00:00:00|1\n2024-03-02 00:00:00|1' },
        },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: `\`starts_local\` holds 08:00 wall-clock time in New York on 1 July 2024 (daylight saving time is in force, UTC-4). The session TimeZone is UTC. Select every expression that evaluates to that meeting's real instant, 12:00 UTC.\n\n${F(tmDdata)}`,
        choices: [
          '`starts_local::timestamptz`',
          "`starts_local AT TIME ZONE 'America/New_York'`",
          "`starts_local AT TIME ZONE 'EST'`",
          "`(starts_local::text || '-04')::timestamptz`",
          "`starts_local AT TIME ZONE 'UTC'`",
        ],
        answerKey: { correct: [1, 3] },
        difficulty: 4,
        hints: [],
        verify: {
          setup: tmDdata,
          checks: [
            ok("SELECT starts_local::timestamptz = timestamptz '2024-07-01 12:00:00+00' FROM meeting;", 'f'),
            ok("SELECT starts_local AT TIME ZONE 'America/New_York' = timestamptz '2024-07-01 12:00:00+00' FROM meeting;", 't'),
            ok("SELECT starts_local AT TIME ZONE 'EST' = timestamptz '2024-07-01 12:00:00+00' FROM meeting;", 'f'),
            ok("SELECT (starts_local::text || '-04')::timestamptz = timestamptz '2024-07-01 12:00:00+00' FROM meeting;", 't'),
            ok("SELECT starts_local AT TIME ZONE 'UTC' = timestamptz '2024-07-01 12:00:00+00' FROM meeting;", 'f'),
          ],
        },
      },
    ],
  },
  {
    concept: 'sql-aggregate',
    lesson: {
      mentalModel:
        'GROUP BY puts rows with equal grouping values into one group (all NULLs form a single group), and each aggregate returns one value per group. WHERE removes input rows before grouping; HAVING keeps or drops whole groups using aggregate results. Aggregates such as sum and count(col) skip NULL inputs, while count(*) counts rows.',
      snippet: `CREATE TABLE ledger (id int PRIMARY KEY, account text NOT NULL, amount numeric(8,2) NOT NULL);
INSERT INTO ledger VALUES (1, 'food', 12), (2, 'food', 30), (3, 'food', -5), (4, 'rent', 900), (5, 'fun', 20);
SELECT account, count(*) AS n, sum(amount) AS total
FROM ledger
WHERE amount > 0
GROUP BY account
HAVING count(*) >= 2;
-- → food|2|42.00 (the -5 row is removed by WHERE before counting)`,
      gotcha:
        'An aggregate is not allowed in WHERE (use HAVING), and every selected column that is not aggregated must appear in GROUP BY.',
      verify: { output: 'food|2|42.00' },
    },
    questions: [
      {
        key: 'a',
        type: 'fill_blank',
        prompt: `Fill the blank so the query returns only the regions whose total exceeds 100 (north and west).\n\n${F(agA)}`,
        answerKey: { blanks: [['HAVING', 'having']] },
        difficulty: 1,
        hints: [],
        verify: { output: 'north|200.00\nwest|500.00' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: `Which rows does the final query return?\n\n${F(`${agBdata}\nSELECT customer, sum(amount)\nFROM invoice\nWHERE status = 'paid'\nGROUP BY customer\nHAVING sum(amount) > 80\nORDER BY customer;`)}`,
        choices: ['Ben 90, Cy 120', 'Ada 160, Ben 90, Cy 120', 'Ada 70, Ben 90, Cy 120', 'Ada 160, Cy 120'],
        answerKey: { correct: 0 },
        difficulty: 2,
        hints: [],
        verify: {
          setup: agBdata,
          checks: [
            ok("SELECT customer, sum(amount) FROM invoice WHERE status = 'paid' GROUP BY customer HAVING sum(amount) > 80 ORDER BY customer;", 'Ben|90\nCy|120'),
            ok('SELECT customer, sum(amount) FROM invoice GROUP BY customer HAVING sum(amount) > 80 ORDER BY customer;', 'Ada|160\nBen|90\nCy|120'),
          ],
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: `The report should show how many visits each clinic had (east 2, west 2), but it prints east 1 and west 0. Click the line responsible.\n\n${F(agC)}`,
        answerKey: { lines: [3] },
        difficulty: 3,
        hints: ['Look at the `referral` values of the west visits. What does `count(x)` do with a NULL `x`?'],
        verify: {
          fix: { line: 3, text: 'SELECT clinic, count(*) AS visits' },
          intended: { output: 'east|2\nwest|2' },
        },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: `How many rows does the query return?\n\n${F(`${agDdata}\n${agDq}`)}`,
        answerKey: { accept: ['2'], match: 'number' },
        difficulty: 4,
        hints: ['Which group do the parcels with no carrier fall into, and how many of them are there?'],
        verify: {
          setup: agDdata,
          checks: [
            ok(agDq, 'dhl|2\n∅|3'),
            ok(`SELECT count(*) FROM (${agDq.replace(/;$/, '')}) q;`, '2'),
          ],
        },
      },
    ],
  },
  {
    concept: 'sql-joins',
    lesson: {
      mentalModel:
        'A join pairs rows from two tables for which the ON condition is true, so one left row with k matches appears k times. An INNER JOIN drops left rows that have no match, while a LEFT JOIN keeps them once, with NULL in every right-hand column. ON decides what matches and WHERE filters the joined result afterwards, so a condition on the right table belongs in ON when unmatched left rows must survive.',
      snippet: `CREATE TABLE team (team_id int PRIMARY KEY, name text NOT NULL);
CREATE TABLE player (player_id int PRIMARY KEY, team_id int NOT NULL REFERENCES team, name text NOT NULL);
INSERT INTO team VALUES (1, 'Reds'), (2, 'Blues'), (3, 'Greens');
INSERT INTO player VALUES (10, 1, 'Ana'), (11, 1, 'Bo'), (12, 3, 'Cy');
SELECT t.name, p.name AS player
FROM team t
LEFT JOIN player p ON p.team_id = t.team_id
ORDER BY t.name, p.name;
-- → Blues|∅, Greens|Cy, Reds|Ana, Reds|Bo (Blues kept, with NULL player)`,
      verify: { output: 'Blues|∅\nGreens|Cy\nReds|Ana\nReds|Bo' },
    },
    questions: [
      {
        key: 'a',
        type: 'fill_blank',
        prompt: `Fill the blank so every product appears in the result, including the ones that were never sold.\n\n${F(jnA)}`,
        answerKey: { blanks: [['LEFT', 'LEFT OUTER']] },
        difficulty: 1,
        hints: [],
        verify: { output: 'desk|∅\nlamp|1\nlamp|2\npen|5' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: `Which query returns the guests who have never made a booking (only Ben)?\n\n${F(jnBdata)}`,
        choices: [
          '`SELECT g.name FROM guest g JOIN booking b ON b.guest_id = g.guest_id WHERE b.booking_id IS NULL ORDER BY g.name;`',
          '`SELECT g.name FROM guest g LEFT JOIN booking b ON b.guest_id = g.guest_id WHERE b.booking_id IS NULL ORDER BY g.name;`',
          '`SELECT g.name FROM guest g LEFT JOIN booking b ON b.guest_id = g.guest_id WHERE g.guest_id IS NULL ORDER BY g.name;`',
          '`SELECT g.name FROM guest g LEFT JOIN booking b ON b.guest_id = g.guest_id AND b.booking_id IS NULL ORDER BY g.name;`',
        ],
        answerKey: { correct: 1 },
        difficulty: 2,
        hints: [],
        verify: {
          setup: jnBdata,
          checks: [
            ok('SELECT g.name FROM guest g LEFT JOIN booking b ON b.guest_id = g.guest_id WHERE b.booking_id IS NULL ORDER BY g.name;', 'Ben'),
            ok('SELECT g.name FROM guest g JOIN booking b ON b.guest_id = g.guest_id WHERE b.booking_id IS NULL ORDER BY g.name;', ''),
            ok('SELECT g.name FROM guest g LEFT JOIN booking b ON b.guest_id = g.guest_id WHERE g.guest_id IS NULL ORDER BY g.name;', ''),
            ok('SELECT g.name FROM guest g LEFT JOIN booking b ON b.guest_id = g.guest_id AND b.booking_id IS NULL ORDER BY g.name;', 'Ada\nBen\nCy'),
          ],
        },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: `The query should list every customer with the id of their paid invoice, showing NULL for customers without one (Ada 10, Ben NULL, Cy 12). Ben is missing from the result. Click the line responsible.\n\n${F(jnC)}`,
        answerKey: { lines: [8] },
        difficulty: 3,
        hints: ["What is `i.status = 'paid'` for Ben's null-extended row, and which rows does WHERE keep?"],
        verify: {
          fix: { line: 8, text: "AND i.status = 'paid'" },
          intended: { output: 'Ada|10\nBen|∅\nCy|12' },
        },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: `Invoice 1 totals 100.00 and invoice 2 totals 50.00. What value does the query return? Give the number.\n\n${F(jnD)}`,
        answerKey: { accept: ['350', '350.00'], match: 'number' },
        difficulty: 4,
        hints: ['Count how many joined rows each invoice produces, then sum `total` over those rows.'],
        verify: {
          checks: [
            ok(jnD, '350.00'),
            { setup: jnD.split('\nSELECT')[0], sql: 'SELECT sum(total) FROM invoice;', output: '150.00' },
          ],
        },
      },
    ],
  },
];
