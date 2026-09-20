const F = (code) => '```sql\n' + code + '\n```';
const ok = (sql, output) => ({ sql, output });

// ---------- sql-relations ----------
const relA = `CREATE TABLE author (author_id int PRIMARY KEY, email text NOT NULL UNIQUE);
CREATE TABLE book (book_id int PRIMARY KEY, author_id int NOT NULL REFERENCES author, title text NOT NULL);
INSERT INTO author VALUES (1, 'ann@x.io'), (2, 'bo@x.io');
INSERT INTO book VALUES (10, 1, 'Tides');`;
const relB = `CREATE TABLE album (album_id int PRIMARY KEY, title text NOT NULL);
CREATE TABLE track (track_id int PRIMARY KEY, album_id int REFERENCES album ON DELETE CASCADE, secs int NOT NULL);
INSERT INTO album VALUES (1, 'Tides'), (2, 'Dunes'), (3, 'Reefs');
INSERT INTO track VALUES (1, 1, 200), (2, 1, 180), (3, 2, 240), (4, 3, 150), (5, NULL, 90), (6, 3, 120);
DELETE FROM album WHERE album_id <= 2;
SELECT count(*) FROM track;`;
const relC = `CREATE TABLE booking (guest_id int, room_id int, PRIMARY KEY (guest_id));
INSERT INTO booking VALUES (1, 101), (1, 102), (2, 101);
SELECT count(*) FROM booking;`;
const relEBase = `CREATE TABLE playlist (playlist_id int PRIMARY KEY, name text NOT NULL);
CREATE TABLE song (song_id int PRIMARY KEY, title text NOT NULL);`;
const relEDesign = {
  junction: 'CREATE TABLE playlist_song (playlist_id int REFERENCES playlist, song_id int REFERENCES song, PRIMARY KEY (playlist_id, song_id));',
  textList: 'ALTER TABLE playlist ADD COLUMN song_ids text;',
  onePk: 'CREATE TABLE playlist_song (playlist_id int REFERENCES playlist, song_id int REFERENCES song, PRIMARY KEY (playlist_id));',
  surrogate: 'CREATE TABLE playlist_song (entry_id int PRIMARY KEY, playlist_id int NOT NULL REFERENCES playlist, song_id int NOT NULL REFERENCES song, UNIQUE (playlist_id, song_id));',
  songFk: 'ALTER TABLE song ADD COLUMN playlist_id int REFERENCES playlist;',
};
const relEFill = `INSERT INTO playlist VALUES (1, 'Run'), (2, 'Calm');
INSERT INTO song VALUES (1, 'Tides'), (2, 'Dunes');`;
const relF = `CREATE TABLE team (team_id int PRIMARY KEY, name text);
CREATE TABLE player (player_id int PRIMARY KEY, team_id int REFERENCES team, nick text);
INSERT INTO team VALUES (1, 'Reds');
INSERT INTO player VALUES (10, 1, 'Ace');

SELECT * FROM player JOIN team USING (team_id);`;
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

const selE = `CREATE TABLE trip (city text, nights int, rate int);
INSERT INTO trip VALUES ('Oslo', 3, 120), ('Rome', 2, 90), ('Bern', 5, 80), ('Kyiv', 4, 60);
SELECT city
FROM (SELECT city, ___ AS cost FROM trip) AS t
WHERE ___ >= 300
ORDER BY city;`;
const selF = `CREATE TABLE menu_item (item text, price numeric(6,2));
INSERT INTO menu_item VALUES ('soup', 4.50), ('stew', 7.00), ('tea', 2.00);
SELECT item
       price
FROM menu_item
ORDER BY item;`;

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

const fltE = `CREATE TABLE invoice (id int PRIMARY KEY, status text NOT NULL, amount int NOT NULL);
INSERT INTO invoice VALUES (1, 'open', 50), (2, 'open', 300), (3, 'late', 40), (4, 'late', 250), (5, 'paid', 20);
SELECT id
FROM invoice
WHERE status = 'open' OR status = 'late' AND amount > 100
ORDER BY id;`;
const fltFdata = `CREATE TABLE player (id int PRIMARY KEY, name text NOT NULL, score int NOT NULL);
INSERT INTO player VALUES (1, 'Ali', 50), (2, 'Bo', 70), (3, 'Ali', 70), (4, 'Ali', 50), (5, 'Di', 70), (6, 'Ed', 40);`;
const fltG = `CREATE TABLE shift (id int PRIMARY KEY, person text NOT NULL, confirmed boolean NOT NULL);
INSERT INTO shift VALUES (1, 'Kai', true), (2, 'Lin', true), (3, 'Mo', false), (4, 'Ng', false);
SELECT person
FROM shift
ORDER BY confirmed, id
LIMIT 1;`;
const fltH = `CREATE TABLE post (id int PRIMARY KEY, posted date NOT NULL, title text NOT NULL);
INSERT INTO post VALUES (4, '2024-05-01', 'intro'), (7, '2024-05-02', 'recap'), (5, '2024-05-02', 'tips'),
  (9, '2024-05-02', 'news'), (6, '2024-05-03', 'faq'), (8, '2024-05-04', 'end');
SELECT id, title
FROM post
WHERE (posted, id) ___ ('2024-05-02', 7)
ORDER BY posted, id
LIMIT 2;`;

// ---------- sql-null ----------
const nullData = `CREATE TABLE support_ticket (id int PRIMARY KEY, title text NOT NULL, assignee text, priority int);
INSERT INTO support_ticket VALUES (1, 'login bug', 'ana', 3), (2, 'typo', NULL, 1), (3, 'crash', 'ben', 3), (4, 'slow page', NULL, 3), (5, 'refund', 'ana', NULL);`;
const nullC = `CREATE TABLE ticket_m (id int PRIMARY KEY, merged_into int);
INSERT INTO ticket_m VALUES (1, NULL), (2, 1), (3, NULL), (4, 2);
SELECT id
FROM ticket_m
WHERE id NOT IN (SELECT merged_into FROM ticket_m)
ORDER BY id;`;

const nullE = `CREATE TABLE order_line (id int PRIMARY KEY, price int NOT NULL, discount int);
INSERT INTO order_line VALUES (1, 80, 10), (2, 50, NULL), (3, 30, 5);
SELECT id, price - ___(discount, 0) AS net
FROM order_line
ORDER BY id;`;
const nullF = `CREATE TABLE stock (item text PRIMARY KEY, qty int NOT NULL);
INSERT INTO stock VALUES ('bolt', 40), ('nut', 5);
SELECT coalesce(max(qty), 7) + count(*)
FROM stock
WHERE item = 'gear';`;
const nullH = `CREATE TABLE batch (id int PRIMARY KEY, cost int NOT NULL, units int NOT NULL);
INSERT INTO batch VALUES (1, 90, 30), (2, 40, 0), (3, 66, 11);
SELECT id, cost / units AS per_unit
FROM batch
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

const exF = `CREATE TABLE ticket (id bigint PRIMARY KEY, title text NOT NULL);
INSERT INTO ticket VALUES (1700000001, 'login'), (3000000007, 'crash');
SELECT id::int AS legacy_id, title
FROM ticket
ORDER BY id;`;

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

const tmF = `CREATE TABLE plan_period (id int PRIMARY KEY, plan text NOT NULL, starts date NOT NULL, ends date NOT NULL);
INSERT INTO plan_period VALUES (1, 'basic', '2024-01-01', '2024-02-01'), (2, 'pro', '2024-02-01', '2024-03-01');
SELECT plan
FROM plan_period
WHERE starts <= date '2024-02-01'
  AND ends >= date '2024-02-01';`;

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
const agEdata = `CREATE TABLE emp (id int PRIMARY KEY, name text NOT NULL, dept text NOT NULL, pay int NOT NULL);
INSERT INTO emp VALUES (1, 'Ada', 'ops', 50), (2, 'Ben', 'ops', 70), (3, 'Cy', 'dev', 90), (4, 'Dee', 'dev', 60), (5, 'Eve', 'dev', 90), (6, 'Fay', 'hr', 40);`;
const agEq = `SELECT dept, pay, count(*)
FROM emp
GROUP BY dept, pay
ORDER BY dept, pay;`;
const agFdata = `CREATE TABLE sale (id int PRIMARY KEY, region text NOT NULL, amount int NOT NULL);
INSERT INTO sale VALUES (1, 'north', 60), (2, 'north', 150), (3, 'south', 50), (4, 'west', 200);`;
const agFq = `SELECT region, sum(amount) FILTER (WHERE amount > 100) AS big
FROM sale
GROUP BY region
ORDER BY region;`;
const agG = `CREATE TABLE sale (id int PRIMARY KEY, region text NOT NULL, amount int NOT NULL);
INSERT INTO sale VALUES (1, 'north', 60), (2, 'north', 70), (3, 'south', 50), (4, 'west', 200);
SELECT region, sum(amount) AS total
FROM sale
GROUP BY region
HAVING total > 100
ORDER BY region;`;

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
const jnC = `CREATE TABLE room (id int PRIMARY KEY, name text NOT NULL);
CREATE TABLE booking (id int PRIMARY KEY, room_id int NOT NULL, guest text NOT NULL, day int NOT NULL);
INSERT INTO room VALUES (1, 'Attic'), (2, 'Barn'), (3, 'Cellar');
INSERT INTO booking VALUES (10, 1, 'Ola', 3), (11, 2, 'Pia', 4), (12, 3, 'Raj', 3);
SELECT r.name, b.guest
FROM room r
LEFT JOIN booking b ON b.room_id = r.id
WHERE b.day = 3
ORDER BY r.name;`;
const jnD = `CREATE TABLE ord (id int PRIMARY KEY, total int NOT NULL);
CREATE TABLE line (id int PRIMARY KEY, ord_id int NOT NULL REFERENCES ord, sku text NOT NULL);
INSERT INTO ord VALUES (1, 30), (2, 20), (3, 10);
INSERT INTO line VALUES (1, 1, 'a'), (2, 1, 'b'), (3, 3, 'a'), (4, 3, 'b'), (5, 3, 'c');
SELECT sum(o.total)
FROM ord o
JOIN line l ON l.ord_id = o.id;`;
const jnEdata = `CREATE TABLE customer (id int PRIMARY KEY, name text NOT NULL);
CREATE TABLE invoice (id int PRIMARY KEY, customer_id int NOT NULL, status text NOT NULL);
INSERT INTO customer VALUES (1, 'Ada'), (2, 'Ben'), (3, 'Cy'), (4, 'Di');
INSERT INTO invoice VALUES (10, 1, 'open'), (11, 1, 'paid'), (12, 2, 'paid'), (13, 3, 'open'), (14, 3, 'open');`;
const jnQ = {
  inner: `SELECT c.name, count(*) FROM customer c JOIN invoice i ON i.customer_id = c.id WHERE i.status = 'open' GROUP BY c.id, c.name ORDER BY c.name;`,
  star: `SELECT c.name, count(*) FROM customer c LEFT JOIN invoice i ON i.customer_id = c.id AND i.status = 'open' GROUP BY c.id, c.name ORDER BY c.name;`,
  ok: `SELECT c.name, count(i.id) FROM customer c LEFT JOIN invoice i ON i.customer_id = c.id AND i.status = 'open' GROUP BY c.id, c.name ORDER BY c.name;`,
  where: `SELECT c.name, count(i.id) FROM customer c LEFT JOIN invoice i ON i.customer_id = c.id WHERE i.status = 'open' GROUP BY c.id, c.name ORDER BY c.name;`,
};
const jnF = `CREATE TABLE student (student_id int, name text);
CREATE TABLE grade (student_id int, mark int);
INSERT INTO student VALUES (1, 'Ana'), (2, 'Bo');
INSERT INTO grade VALUES (1, 80), (3, 55);
SELECT student_id, name, mark
FROM student ___ JOIN grade ___ (student_id)
ORDER BY student_id;`;
const jnGdata = `CREATE TABLE customer (id int PRIMARY KEY, name text NOT NULL, city text NOT NULL);
CREATE TABLE ord (id int PRIMARY KEY, customer_id int NOT NULL, total int NOT NULL);
INSERT INTO customer VALUES (1, 'Ada', 'Oslo'), (2, 'Ben', 'Rome'), (3, 'Cy', 'Oslo');
INSERT INTO ord VALUES (10, 1, 30), (11, 1, 20), (12, 3, 50);`;
const jnGq = {
  pk: `SELECT c.name, sum(o.total) FROM customer c JOIN ord o ON o.customer_id = c.id GROUP BY c.id ORDER BY c.name;`,
  city: `SELECT c.name, sum(o.total) FROM customer c JOIN ord o ON o.customer_id = c.id GROUP BY c.city ORDER BY c.name;`,
  pkMore: `SELECT c.name, c.city, count(*) FROM customer c JOIN ord o ON o.customer_id = c.id GROUP BY c.id, c.name ORDER BY c.name;`,
  fk: `SELECT c.name, sum(o.total) FROM customer c JOIN ord o ON o.customer_id = c.id GROUP BY o.customer_id ORDER BY c.name;`,
  own: `SELECT o.id, o.total, c.name FROM ord o JOIN customer c ON c.id = o.customer_id GROUP BY o.id, c.name ORDER BY o.id;`,
};
const jnH = `CREATE TABLE ord (id int PRIMARY KEY, cust text NOT NULL, total int NOT NULL);
CREATE TABLE pay (id int PRIMARY KEY, ord_id int NOT NULL, amount int NOT NULL);
INSERT INTO ord VALUES (1, 'Ada', 100), (2, 'Ada', 50);
INSERT INTO pay VALUES (1, 1, 60), (2, 1, 40), (3, 2, 50);
SELECT o.cust, sum(o.total) AS billed, sum(p.amount) AS paid
FROM ord o JOIN pay p ON p.ord_id = o.id
GROUP BY o.cust;`;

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
        prompt: `How many rows does track contain once the script finishes?\n\n${F(relB)}`,
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 2,
        hints: ['A cascade follows references. Which `track` rows actually reference albums 1 or 2, and which reference nothing?'],
        verify: { checks: [ok(relB, '3'), ok(relB.replace('album_id <= 2', 'album_id = 2'), '5')] },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: `A guest may book many rooms, but must not book the same room twice. Instead of returning 3, the script fails with a duplicate key error on the INSERT. Click the line whose definition has to change.\n\n${F(relC)}`,
        answerKey: { lines: [1] },
        difficulty: 3,
        hints: ['Guest 1 appears in two rows. Which combination of columns should identify one booking?'],
        verify: {
          fix: { line: 1, text: 'CREATE TABLE booking (guest_id int, room_id int, PRIMARY KEY (guest_id, room_id));' },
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
      {
        key: 'e',
        type: 'multi_select',
        prompt: `Songs go on many playlists, and a playlist holds many songs. Starting from these two tables, select every change that stores such links correctly: any pair can be stored once, the same pair is refused a second time, and both sides must exist.\n\n${F(relEBase)}`,
        choices: [
          `\`${relEDesign.junction}\``,
          `\`${relEDesign.textList}\` and store ids like '1,2'`,
          `\`${relEDesign.onePk}\``,
          `\`${relEDesign.surrogate}\``,
          `\`${relEDesign.songFk}\``,
        ],
        answerKey: { correct: [0, 3] },
        difficulty: 4,
        hints: [],
        verify: {
          setup: `${relEBase}\n${relEFill}`,
          checks: [
            // 0 and 3: songs on two playlists and playlists with two songs work; a repeated pair is refused.
            ok(`${relEDesign.junction}\nINSERT INTO playlist_song VALUES (1, 1), (1, 2), (2, 1);\nSELECT count(*) FROM playlist_song;`, '3'),
            { sql: `${relEDesign.junction}\nINSERT INTO playlist_song VALUES (1, 1), (1, 1);`, error: 'duplicate key' },
            ok(`${relEDesign.surrogate}\nINSERT INTO playlist_song VALUES (1, 1, 1), (2, 1, 2), (3, 2, 1);\nSELECT count(*) FROM playlist_song;`, '3'),
            { sql: `${relEDesign.surrogate}\nINSERT INTO playlist_song VALUES (1, 1, 1), (2, 1, 1);`, error: 'duplicate key' },
            // 1: nothing checks the ids, so a song that does not exist is accepted.
            ok(`${relEDesign.textList}\nINSERT INTO playlist (playlist_id, name, song_ids) VALUES (3, 'Ghost', '1,99');\nSELECT song_ids FROM playlist WHERE playlist_id = 3;`, '1,99'),
            // 2: the primary key on playlist_id alone allows one song per playlist.
            { sql: `${relEDesign.onePk}\nINSERT INTO playlist_song VALUES (1, 1), (1, 2);`, error: 'duplicate key' },
            // 4: a song carries one playlist_id, so it cannot be on two playlists.
            { sql: `${relEDesign.songFk}\nINSERT INTO song (song_id, title, playlist_id) VALUES (3, 'Waves', 1), (3, 'Waves', 2);`, error: 'duplicate key' },
          ],
        },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: `How many columns does the final query return?\n\n${F(relF)}`,
        answerKey: { accept: ['4'], match: 'number' },
        difficulty: 4,
        hints: ['Count the columns of both tables, then ask what USING does with the column both tables share.'],
        verify: {
          checks: [
            ok(relF, '1|10|Ace|Reds'),
            // the column count itself: the keys of the row as JSON
            ok(relF.replace('SELECT * FROM player JOIN team USING (team_id);', 'SELECT count(*) FROM (SELECT row_to_json(t) AS j FROM (SELECT * FROM player JOIN team USING (team_id)) t) q, json_object_keys(q.j);'), '4'),
            ok(relF.replace('USING (team_id)', 'ON player.team_id = team.team_id'), '10|1|Ace|1|Reds'),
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
      {
        key: 'e',
        type: 'fill_blank',
        prompt: `Fill both blanks so the query lists the cities whose trip costs at least 300, where the cost is the number of nights times the nightly rate.\n\n${F(selE)}`,
        answerKey: { blanks: [['nights * rate', 'rate * nights'], ['cost', 't.cost']] },
        difficulty: 4,
        hints: ['The outer WHERE can only use a name the inner query has already given.'],
        verify: { output: 'Bern\nOslo' },
      },
      {
        key: 'f',
        type: 'spot_error',
        prompt: `The menu report should show two columns, the item and its price. It shows only one column, headed price, and it holds the item names. Click a line that needs to change.\n\n${F(selF)}`,
        answerKey: { lines: [3, 4] },
        difficulty: 4,
        hints: ['Nothing separates the two names in the select list, so how does PostgreSQL read the second one?'],
        verify: {
          fix: { line: 3, text: 'SELECT item,' },
          intended: { output: 'soup|4.50\nstew|7.00\ntea|2.00' },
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
        prompt: `The board must list the most recently completed tasks first, with unfinished tasks (NULL \`done_at\`) at the bottom, ties broken by \`id\`. Which \`ORDER BY\` clause does that? (\`x IS NULL\` is true when x has no value, and true sorts after false.)\n\n${F(fltDdata)}`,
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
      {
        key: 'e',
        type: 'spot_error',
        prompt: `The collections report should list the open or late invoices over 100, which are ids 2 and 4. It also returns id 1. Click the line responsible.\n\n${F(fltE)}`,
        answerKey: { lines: [5] },
        difficulty: 4,
        hints: ['Which of AND and OR is worked out first in this condition? Group it that way and test invoice 1.'],
        verify: {
          fix: { line: 5, text: "WHERE (status = 'open' OR status = 'late') AND amount > 100" },
          intended: { output: '2\n4' },
        },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: `A leaderboard shows 2 players per page, highest score first. Several players share a score, and two share a name. Which \`ORDER BY\` makes every player appear on exactly one page and keeps the highest score first?\n\n${F(fltFdata)}`,
        choices: ['`ORDER BY score DESC`', '`ORDER BY score DESC, id`', '`ORDER BY score DESC, name`', '`ORDER BY id, score DESC`'],
        answerKey: { correct: 1 },
        difficulty: 4,
        hints: ['A sort gives every row a fixed place only if its last column never repeats. Which column never repeats?'],
        verify: {
          setup: fltFdata,
          checks: [
            ok('SELECT id FROM player ORDER BY score DESC, id;', '2\n3\n5\n1\n4\n6'),
            ok('SELECT id FROM player ORDER BY id, score DESC;', '1\n2\n3\n4\n5\n6'),
          ],
          reasoning:
            'Options 1 and 4 give a total order (id is unique), but option 4 sorts by id first, so the scores are not highest first (run above). Option 1 is highest score first with id as the tie-break. Options 2 and 3 leave ties: players 1 and 4 are both Ali with score 50, so their order, and the page they land on, is not fixed.',
        },
      },
      {
        key: 'g',
        type: 'short_answer',
        prompt: `Which person does the query return? Type the name.\n\n${F(fltG)}`,
        answerKey: { accept: ['Mo'], match: 'text' },
        difficulty: 4,
        hints: ['In a sort, which comes first: false or true?'],
        verify: { checks: [ok(fltG, 'Mo')] },
      },
      {
        key: 'h',
        type: 'fill_blank',
        prompt: `The feed shows 2 posts per page, sorted by \`posted\` and then \`id\`. The last post on the current page is id 7. Fill the blank so the query returns the next page: ids 9 and 6.\n\n${F(fltH)}`,
        answerKey: { blanks: [['>']] },
        difficulty: 5,
        hints: ['The next page must start after post 7, not at it.'],
        verify: { output: '9|news\n6|faq' },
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
      {
        key: 'e',
        type: 'fill_blank',
        prompt: `A missing discount must count as 0. Fill the blank so every order line shows its net price (ids 1 to 3: 70, 50, 25).\n\n${F(nullE)}`,
        answerKey: { blanks: [['coalesce', 'COALESCE']] },
        difficulty: 4,
        hints: ['Which function returns the first of its arguments that is not NULL?'],
        verify: { output: '1|70\n2|50\n3|25' },
      },
      {
        key: 'f',
        type: 'short_answer',
        prompt: `No stock row matches the item 'gear'. What number does the query return?\n\n${F(nullF)}`,
        answerKey: { accept: ['7'], match: 'number' },
        difficulty: 4,
        hints: ['What do max and count give over zero rows?'],
        verify: { checks: [ok(nullF.slice(nullF.indexOf('SELECT')), '7')], setup: nullF.slice(0, nullF.indexOf('SELECT')) },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: `Tickets 2, 3 and 4 are the ones not assigned to ana (2 and 4 have no assignee). Select every WHERE condition that returns exactly those three.\n\n${F(nullData)}`,
        choices: [
          "`WHERE assignee <> 'ana'`",
          "`WHERE assignee IS DISTINCT FROM 'ana'`",
          "`WHERE NOT (assignee = 'ana')`",
          "`WHERE assignee <> 'ana' OR assignee IS NULL`",
          "`WHERE coalesce(assignee, '') <> 'ana'`",
          "`WHERE assignee IS NOT DISTINCT FROM 'ana'`",
        ],
        answerKey: { correct: [1, 3, 4] },
        difficulty: 4,
        hints: [],
        verify: {
          setup: nullData,
          checks: [
            ok("SELECT id FROM support_ticket WHERE assignee <> 'ana' ORDER BY id;", '3'),
            ok("SELECT id FROM support_ticket WHERE assignee IS DISTINCT FROM 'ana' ORDER BY id;", '2\n3\n4'),
            ok("SELECT id FROM support_ticket WHERE NOT (assignee = 'ana') ORDER BY id;", '3'),
            ok("SELECT id FROM support_ticket WHERE assignee <> 'ana' OR assignee IS NULL ORDER BY id;", '2\n3\n4'),
            ok("SELECT id FROM support_ticket WHERE coalesce(assignee, '') <> 'ana' ORDER BY id;", '2\n3\n4'),
            ok("SELECT id FROM support_ticket WHERE assignee IS NOT DISTINCT FROM 'ana' ORDER BY id;", '1\n5'),
          ],
        },
      },
      {
        key: 'h',
        type: 'spot_error',
        prompt: `The report should list every batch with its cost per unit, showing ∅ (NULL) for a batch with no units. It stops with: division by zero. Click the line to change.\n\n${F(nullH)}`,
        answerKey: { lines: [3] },
        difficulty: 5,
        hints: ['Make the divisor NULL instead of 0 when there are no units; a division by NULL is NULL.'],
        verify: {
          fix: { line: 3, text: 'SELECT id, cost / nullif(units, 0) AS per_unit' },
          intended: { output: '1|3\n2|∅\n3|6' },
        },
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
        prompt: `The warehouse report should list the lots in numeric order: 9, 10, 11, 100. The query returns 10, 100, 11, 9 instead. The table definition must stay as it is. Click the line responsible.\n\n${F(exC)}`,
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
        answerKey: { blanks: [['1', 'id', 'status', "'paid'", 'true', '0', "'x'", 'customer']] },
        difficulty: 4,
        hints: ['`count(x)` skips NULLs. What does this CASE produce for a row that is not paid?'],
        verify: { output: 'Ada|1\nBen|2' },
      },
      {
        key: 'e',
        type: 'short_answer',
        prompt: `The query below returns two numbers, the quotient and then the remainder. Type them separated by a space.\n\n${F('SELECT -17 / 5, -17 % 5;')}`,
        answerKey: { accept: ['-3 -2', '-3|-2', '-3, -2'], match: 'text' },
        difficulty: 4,
        hints: ['Integer division cuts the fraction off towards zero; the remainder takes the sign of the left number.'],
        verify: { checks: [ok('SELECT -17 / 5, -17 % 5;', '-3|-2')] },
      },
      {
        key: 'f',
        type: 'spot_error',
        prompt: `The export must keep every ticket id exactly as stored, but the query stops with: integer out of range. Click the line responsible.\n\n${F(exF)}`,
        answerKey: { lines: [3] },
        difficulty: 4,
        hints: ['Look at the ids in the INSERT. How large can an int be?'],
        verify: {
          fix: { line: 3, text: 'SELECT id AS legacy_id, title' },
          intended: { output: '1700000001|login\n3000000007|crash' },
        },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: `What does this query return?\n\n${F('SELECT greatest(4, NULL, 9) - least(NULL, 6, 3);')}`,
        choices: ['6', 'NULL', '9', '12'],
        answerKey: { correct: 0 },
        difficulty: 4,
        hints: ['Do greatest and least ignore a NULL argument, or does one NULL make the whole result NULL?'],
        verify: {
          checks: [
            ok('SELECT greatest(4, NULL, 9) - least(NULL, 6, 3);', '6'),
            ok('SELECT greatest(4, NULL, 9), least(NULL, 6, 3);', '9|3'),
          ],
        },
      },
      {
        key: 'h',
        type: 'short_answer',
        prompt: `What number does this query return? Remember which operator binds tighter, and in which direction \`^\` groups.\n\n${F('SELECT 2 * 2 ^ 3 ^ 2;')}`,
        answerKey: { accept: ['128'], match: 'number' },
        difficulty: 5,
        hints: [],
        verify: { checks: [ok('SELECT 2 * 2 ^ 3 ^ 2;', '128')] },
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
      {
        key: 'e',
        type: 'mcq',
        prompt: `A table is created with \`CREATE TABLE tip (amount numeric(3,1));\`. Exactly one of these statements fails. Which one?`,
        choices: ['`INSERT INTO tip VALUES (9.96);`', '`INSERT INTO tip VALUES (99.94);`', '`INSERT INTO tip VALUES (-9.99);`', '`INSERT INTO tip VALUES (123.4);`'],
        answerKey: { correct: 3 },
        difficulty: 4,
        hints: ['numeric(3,1) keeps 3 digits in all, 1 of them after the point. How many digits may come before it? Extra decimals are rounded first.'],
        verify: {
          setup: 'CREATE TABLE tip (amount numeric(3,1));',
          checks: [
            ok('INSERT INTO tip VALUES (9.96);\nSELECT amount FROM tip;', '10.0'),
            ok('INSERT INTO tip VALUES (99.94);\nSELECT amount FROM tip;', '99.9'),
            ok('INSERT INTO tip VALUES (-9.99);\nSELECT amount FROM tip;', '-10.0'),
            { sql: 'INSERT INTO tip VALUES (123.4);', error: 'numeric field overflow' },
          ],
        },
      },
      {
        key: 'f',
        type: 'spot_error',
        prompt: `On 1 February 2024 the customer should be on exactly one plan, pro. The query returns both plans, because the basic plan ends on the day pro starts. Click the line responsible.\n\n${F(tmF)}`,
        answerKey: { lines: [6] },
        difficulty: 4,
        hints: ['A period that ends on 1 February no longer covers 1 February.'],
        verify: {
          fix: { line: 6, text: "  AND ends > date '2024-02-01';" },
          intended: { output: 'pro' },
        },
      },
      {
        key: 'g',
        type: 'short_answer',
        prompt: `The session time zone is UTC. The query below truncates a reading taken in Paris winter time (UTC+1). Which date does it return? Type it as yyyy-mm-dd.\n\n${F("SELECT date_trunc('month', timestamptz '2024-03-01 00:30+01')::date;")}`,
        answerKey: { accept: ['2024-02-01'], match: 'text' },
        difficulty: 4,
        hints: ['A timestamptz is one instant. What is 00:30 at UTC+1 on UTC\'s clock?'],
        verify: { checks: [ok("SELECT date_trunc('month', timestamptz '2024-03-01 00:30+01')::date;", '2024-02-01')] },
      },
      {
        key: 'h',
        type: 'short_answer',
        prompt: `What does this query return? Type the result as it is printed.\n\n${F("SELECT timestamptz '2024-05-01 10:00+00' + 3 * interval '45 seconds';")}`,
        answerKey: { accept: ['2024-05-01 10:02:15+00', '2024-05-01 10:02:15', '10:02:15'], match: 'text' },
        difficulty: 5,
        hints: [],
        verify: { checks: [ok("SELECT timestamptz '2024-05-01 10:00+00' + 3 * interval '45 seconds';", '2024-05-01 10:02:15+00')] },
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
        'An aggregate is not allowed in WHERE (use HAVING, and repeat the aggregate there: an AS name is not visible yet), and every selected column must be grouped or aggregated, except the other columns of a table whose primary key is in GROUP BY.',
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
      {
        key: 'e',
        type: 'short_answer',
        prompt: `The employees are grouped by department and pay. How many rows does the query return?\n\n${F(`${agEdata}\n${agEq}`)}`,
        answerKey: { accept: ['5'], match: 'number' },
        difficulty: 4,
        hints: ['A group is one distinct (dept, pay) pair. Which pairs occur, and do Cy and Eve make one pair or two?'],
        verify: {
          setup: agEdata,
          checks: [
            ok(agEq, 'dev|60|1\ndev|90|2\nhr|40|1\nops|50|1\nops|70|1'),
            ok(`SELECT count(*) FROM (${agEq.replace(/;$/, '')}) q;`, '5'),
            ok('SELECT dept, count(*) FROM emp GROUP BY dept ORDER BY dept;', 'dev|3\nhr|1\nops|2'),
          ],
        },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: `The query lists every region. What does the big column show for south, which has no sale over 100?\n\n${F(`${agFdata}\n${agFq}`)}`,
        choices: ['0', 'south is missing from the result', 'An error: FILTER needs a HAVING clause', 'NULL (shown as ∅)'],
        answerKey: { correct: 3 },
        difficulty: 4,
        hints: [],
        verify: {
          setup: agFdata,
          checks: [
            ok(agFq, 'north|150\nsouth|∅\nwest|200'),
            ok('SELECT region, count(*) FILTER (WHERE amount > 100) AS big FROM sale GROUP BY region ORDER BY region;', 'north|1\nsouth|0\nwest|1'),
          ],
        },
      },
      {
        key: 'g',
        type: 'spot_error',
        prompt: `The report should list the regions whose total exceeds 100 (north 130, west 200), but the query fails with column "total" does not exist. Click the line responsible.\n\n${F(agG)}`,
        answerKey: { lines: [6] },
        difficulty: 4,
        hints: ['SELECT runs after HAVING. Which names exist at the time HAVING is evaluated?'],
        verify: {
          fix: { line: 6, text: 'HAVING sum(amount) > 100' },
          intended: { output: 'north|130\nwest|200' },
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
        prompt: `Fill the blank so every product appears in the result, including the ones that were never sold. (\`REFERENCES product\` makes \`sku\` a foreign key: each sale's sku must match a product's key.)\n\n${F(jnA)}`,
        answerKey: { blanks: [['LEFT', 'LEFT OUTER', 'FULL', 'FULL OUTER']] },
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
        prompt: `The query should list every room with the guest booked on day 3, showing NULL for rooms with no booking that day (Attic Ola, Barn NULL, Cellar Raj). Barn is missing from the result. Click the line responsible.\n\n${F(jnC)}`,
        answerKey: { lines: [8] },
        difficulty: 3,
        hints: ["What is `b.day = 3` for Barn's null-extended row, and which rows does WHERE keep?"],
        verify: {
          fix: { line: 8, text: 'AND b.day = 3' },
          intended: { output: 'Attic|Ola\nBarn|∅\nCellar|Raj' },
        },
      },
      {
        key: 'd',
        type: 'short_answer',
        prompt: `The three orders total 30, 20 and 10, and order 2 has no lines. What value does the query return? Give the number.\n\n${F(jnD)}`,
        answerKey: { accept: ['90'], match: 'number' },
        difficulty: 4,
        hints: ['Count how many joined rows each order produces (an order with no line produces none), then sum `total` over those rows.'],
        verify: {
          checks: [
            ok(jnD, '90'),
            { setup: jnD.split('\nSELECT')[0], sql: 'SELECT sum(total) FROM ord;', output: '60' },
          ],
        },
      },
      {
        key: 'e',
        type: 'mcq',
        prompt: `Which query lists every customer with the number of their open invoices, 0 for customers who have none (Ada 1, Ben 0, Cy 2, Di 0)?\n\n${F(jnEdata)}`,
        choices: [
          '`' + jnQ.inner + '`',
          '`' + jnQ.star + '`',
          '`' + jnQ.ok + '`',
          '`' + jnQ.where + '`',
        ],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: ['Which query keeps Ben and Di at all, and which of those counts their null-extended row as 1?'],
        verify: {
          setup: jnEdata,
          checks: [
            ok(jnQ.inner, 'Ada|1\nCy|2'),
            ok(jnQ.star, 'Ada|1\nBen|1\nCy|2\nDi|1'),
            ok(jnQ.ok, 'Ada|1\nBen|0\nCy|2\nDi|0'),
            ok(jnQ.where, 'Ada|1\nCy|2'),
          ],
        },
      },
      {
        key: 'f',
        type: 'fill_blank',
        prompt: `Fill the blanks so the result lists every student and every grade, matched on student_id, with that column shown once (1|Ana|80, 2|Bo|∅, 3|∅|55).\n\n${F(jnF)}`,
        answerKey: { blanks: [['FULL', 'FULL OUTER', 'full'], ['USING', 'using']] },
        difficulty: 4,
        hints: [],
        verify: { output: '1|Ana|80\n2|Bo|∅\n3|∅|55' },
      },
      {
        key: 'g',
        type: 'multi_select',
        prompt: `Which of these queries run without an error? (Each one is run on its own; customer.id and ord.id are primary keys.)\n\n${F(jnGdata)}`,
        choices: ['`' + jnGq.pk + '`', '`' + jnGq.city + '`', '`' + jnGq.pkMore + '`', '`' + jnGq.fk + '`', '`' + jnGq.own + '`'],
        answerKey: { correct: [0, 2, 4] },
        difficulty: 4,
        hints: ['Is every selected column grouped, aggregated, or another column of a table whose primary key is grouped?'],
        verify: {
          setup: jnGdata,
          checks: [
            ok(jnGq.pk, 'Ada|50\nCy|50'),
            { sql: jnGq.city, error: 'must appear in the GROUP BY clause' },
            ok(jnGq.pkMore, 'Ada|Oslo|2\nCy|Oslo|1'),
            { sql: jnGq.fk, error: 'must appear in the GROUP BY clause' },
            ok(jnGq.own, '10|30|Ada\n11|20|Ada\n12|50|Cy'),
          ],
        },
      },
      {
        key: 'h',
        type: 'spot_error',
        prompt: `Ada was billed 150 and has paid 150 (60 + 40 on order 1, 50 on order 2). The report should show Ada|150|150, but billed comes out too high. Click the line that makes each order count more than once.\n\n${F(jnH)}`,
        answerKey: { lines: [6] },
        difficulty: 5,
        hints: ['How many joined rows does order 1 produce, and what does sum(o.total) do with each of them?'],
        verify: {
          fix: { line: 6, text: 'FROM ord o JOIN (SELECT ord_id, sum(amount) AS amount FROM pay GROUP BY ord_id) p ON p.ord_id = o.id' },
          intended: { output: 'Ada|150|150' },
        },
      },
    ],
  },
];
