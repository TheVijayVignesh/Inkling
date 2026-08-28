// Chapter 0 · First queries (M10): SQL for someone who has never written a query. Lessons are in the step format
// (guess, explain, watch, gotcha, recap); every snippet is self-contained (CREATE + INSERT) and every guess, code sample
// and check runs on PostgreSQL through build-stage1.mjs.
import theory from '../ch0-theory.mjs';
import rewrites from '../ch0-rewrites.mjs';
import { withTheory } from '../../../tools/theory.mjs';

const L = (...lines) => lines.join('\n');
const F = (code) => '```sql\n' + code + '\n```';
const ok = (sql, output) => ({ sql, output });

// ---- sql-tables
const petSnippet = L(
  'CREATE TABLE pet (name text, species text, age int);',
  "INSERT INTO pet VALUES ('Rex', 'dog', 3), ('Tom', 'cat', 5), ('Kiwi', 'bird', 1);",
  'SELECT * FROM pet;',
);
const tabA = L(
  'CREATE TABLE city (name text, country text, population int);',
  "INSERT INTO city VALUES ('Lyon', 'FR', 516000), ('Porto', 'PT', 232000);",
  "INSERT INTO city VALUES ('Graz', 'AT', 291000);",
  'SELECT * FROM city;',
);
const tabB = L('CREATE TABLE lake (name text, country text, depth_m int);', "INSERT INTO lake VALUES ('Bled', 'SI', 30), ('Garda', 'IT', 346);");
const tabC = L('CREATE TABLE product (name text, stock int, price numeric(6,2));', "INSERT INTO product VALUES ('lamp', 'many', 19.99);");
const tabD = L('CREATE TABLE guest (name text, nights int);', "INSERT INTO guest VALUES ('Ana', 2), ('Raj', 3, 1);", 'SELECT * FROM guest;');

// ---- sql-first-select
const menuSnippet = L(
  'CREATE TABLE menu (dish text, price numeric(5,2), vegan boolean);',
  "INSERT INTO menu VALUES ('Soup', 4.50, true), ('Burger', 9.00, false), ('Salad', 6.00, true);",
  'SELECT dish, price FROM menu;',
  'SELECT dish, price * 2 AS for_two FROM menu;',
);
const selGuess = L('CREATE TABLE t (a int, b int);', 'INSERT INTO t VALUES (1, 2), (3, 4);', 'SELECT b, a FROM t;');
const selA = L('CREATE TABLE film (title text, year int, minutes int);', "INSERT INTO film VALUES ('Up', 2009, 96);", 'SELECT minutes, title FROM film;');
const selB = L('CREATE TABLE item (name text, price int, qty int);', "INSERT INTO item VALUES ('tape', 3, 4);", 'SELECT price * qty AS total FROM item;');
const selC = L('CREATE TABLE menu (dish text, price int);', `INSERT INTO menu VALUES ("Soup", 4), ('Pie', 5);`, 'SELECT dish FROM menu;');
const carTable = 'CREATE TABLE car (model text, seats int, price int);';

// ---- sql-where
const tripData = L(
  'CREATE TABLE trip (city text, country text, days int);',
  "INSERT INTO trip VALUES ('Lisbon', 'PT', 4), ('Porto', 'PT', 2), ('Paris', 'FR', 3), ('Lyon', 'FR', 5);",
);
const whereSnippet = L(
  tripData,
  'SELECT city FROM trip WHERE days >= 4;',
  "SELECT city FROM trip WHERE country = 'PT' AND days < 3;",
  "SELECT city FROM trip WHERE country IN ('FR', 'ES') OR city LIKE 'L%';",
);
const whereGuess = L('CREATE TABLE n (x int);', 'INSERT INTO n VALUES (1), (2), (3), (4), (5);', 'SELECT x FROM n WHERE x > 2 AND x < 5;');
const whereA = L(tripData, "SELECT city FROM trip WHERE days > 2 AND country = 'FR';");
const whereB = L(
  'CREATE TABLE book (title text);',
  "INSERT INTO book VALUES ('The Hobbit'), ('Dune'), ('The Road'), ('Emma');",
  'SELECT title FROM book WHERE title LIKE ___;',
);
const whereC = L(tripData, "SELECT city FROM trip WHERE country = 'PT' OR country = 'FR' AND days > 4;");
const whereD = L(
  'CREATE TABLE orders (id int, city text, status text);',
  "INSERT INTO orders VALUES (1, 'Oslo', 'shipped'), (2, 'Bergen', 'open'), (3, 'Oslo', 'shipped');",
  'SELECT id',
  'FROM orders',
  "WHERE city = 'Oslo' OR city = 'Bergen' AND status = 'open';",
);

// ---- sql-order-limit
const runnerSnippet = L(
  'CREATE TABLE runner (name text, team text, minutes int);',
  "INSERT INTO runner VALUES ('Ana', 'red', 42), ('Ben', 'blue', 38), ('Cleo', 'red', 38), ('Dev', 'blue', 51);",
  'SELECT name, minutes FROM runner ORDER BY minutes, name;',
  'SELECT name FROM runner ORDER BY minutes DESC LIMIT 2;',
);
const orderGuess = L('CREATE TABLE p (name text, price int);', "INSERT INTO p VALUES ('a', 30), ('b', 10), ('c', 20);", 'SELECT name FROM p ORDER BY price DESC LIMIT 1;');
const orderA = L('CREATE TABLE fruit (name text, kcal int);', "INSERT INTO fruit VALUES ('apple', 52), ('banana', 89), ('cherry', 50);", 'SELECT name FROM fruit ORDER BY kcal DESC;');
const orderB = L(
  'CREATE TABLE player (name text, team text, goals int);',
  "INSERT INTO player VALUES ('Ola', 'A', 7), ('Ines', 'B', 9), ('Kai', 'A', 12), ('Mo', 'B', 4);",
  "SELECT name FROM player WHERE team = 'B' ORDER BY goals DESC LIMIT 1;",
);
const orderC = L(
  'CREATE TABLE hotel (name text, price int);',
  "INSERT INTO hotel VALUES ('Sol', 80), ('Mar', 120), ('Rio', 65), ('Luz', 95);",
  'SELECT name',
  'FROM hotel',
  'LIMIT 3 ORDER BY price;',
);
const filmData = L('CREATE TABLE film (title text, minutes int);', "INSERT INTO film VALUES ('Short', 80), ('Epic', 190), ('Saga', 170), ('Mid', 120);");

// ---- sql-counting
const saleData = L(
  'CREATE TABLE sale (item text, qty int, price numeric(5,2));',
  "INSERT INTO sale VALUES ('tea', 2, 3.00), ('cake', 1, 4.50), ('tea', 3, 3.00);",
);
const countSnippet = L(saleData, 'SELECT COUNT(*) FROM sale;', 'SELECT SUM(qty), MAX(price) FROM sale;', "SELECT SUM(qty * price) AS revenue FROM sale WHERE item = 'tea';");
const countGuess = L('CREATE TABLE t (n int);', 'INSERT INTO t VALUES (4), (6), (8);', 'SELECT COUNT(*), SUM(n) FROM t;');
const countA = L('CREATE TABLE walk (day text, steps int);', "INSERT INTO walk VALUES ('mon', 4000), ('tue', 6000), ('wed', 5000);", 'SELECT MAX(steps) - MIN(steps) FROM walk;');
const countB = L(saleData, 'SELECT SUM(qty) FROM sale WHERE price < 4;');
const countC = L(
  'CREATE TABLE member (name text, city text);',
  "INSERT INTO member VALUES ('Ann', 'Oslo'), ('Bo', 'Rome'), ('Cy', 'Oslo');",
  "SELECT ___ FROM member WHERE city = 'Oslo';",
);
const countD = L('CREATE TABLE payment (id int, amount int);', 'INSERT INTO payment VALUES (1, 10), (2, 20), (3, 30);', 'SELECT COUNT(amount)', 'FROM payment;');

// ---- sql-create-insert
const taskSnippet = L(
  'CREATE TABLE task (title text, done boolean DEFAULT false, minutes int);',
  "INSERT INTO task VALUES ('Write report', false, 60);",
  "INSERT INTO task (minutes, title) VALUES (15, 'Call Sam');",
  "INSERT INTO task (title) VALUES ('Water plants');",
  'SELECT * FROM task;',
);
const insGuess = L('CREATE TABLE note (body text, pinned boolean DEFAULT true);', "INSERT INTO note (body) VALUES ('hi');", 'SELECT pinned FROM note;');
const insA = L('CREATE TABLE seat (row_no int, seat text);', "INSERT INTO seat VALUES (1, 'A'), (1, 'B');", "INSERT INTO seat VALUES (2, 'A');", 'SELECT COUNT(*) FROM seat;');
const insB = L('CREATE TABLE person (name text, age int);', "INSERT INTO person ___ ('Ada', 36);", 'SELECT name, age FROM person;');
const insC = L('CREATE TABLE product (name text, stock int DEFAULT 0, note text);', "INSERT INTO product (name) VALUES ('lamp');", 'SELECT stock FROM product;');
const insD = L(
  'CREATE TABLE city (name text, population_m numeric(4,1));',
  'INSERT INTO city (population_m, name)',
  "VALUES ('Lima', 9.7);",
  'SELECT name, population_m FROM city;',
);

const entries = [
  {
    concept: 'sql-tables',
    lesson: {
      mentalModel:
        'A database keeps its data in tables. A table has named columns, each with a type such as `text`, `int` or `numeric`, and any number of rows; each row has one value per column. A table has no built-in row order: it is a set of rows, not a list. You ask for data with queries, and the answer to every query is itself a small table.',
      snippet: petSnippet,
      gotcha:
        'Without `ORDER BY`, the order of the rows in an answer is not guaranteed. Small tables usually come back in the order they were inserted, which is exactly why it is easy to rely on it by accident.',
      verify: { output: 'Rex|dog|3\nTom|cat|5\nKiwi|bird|1' },
      steps: [
        {
          kind: 'guess',
          prompt: 'A table has 3 columns and 4 rows. How many values does it hold?',
          choices: ['7', '12', '4'],
          correct: 1,
          reveal: 'Every row has exactly one value for every column, so 4 rows of 3 values make 12.',
          verify: {
            checks: [ok(L('CREATE TABLE s (a int, b int, c int);', 'INSERT INTO s VALUES (1, 2, 3), (4, 5, 6), (7, 8, 9), (1, 1, 1);', 'SELECT COUNT(*) * 3 FROM s;'), '12')],
            reasoning: 'Rows × columns: each row holds one value per column.',
          },
        },
        {
          kind: 'explain',
          title: 'Columns have names and types',
          text: 'Creating a table names its columns and says what kind of value each holds: `text` for words, `int` for whole numbers, `numeric(5,2)` for numbers with two decimals.',
          code: 'CREATE TABLE book (title text, pages int, price numeric(5,2));',
        },
        {
          kind: 'explain',
          title: 'Rows are the data',
          text: 'Each row is one thing: one book, one pet, one order. It has a value for every column, in the order the columns were created.',
          code: L('CREATE TABLE book (title text, pages int);', "INSERT INTO book VALUES ('Dune', 412), ('Emma', 474);", 'SELECT * FROM book;'),
        },
        {
          kind: 'explain',
          title: 'Every answer is a table',
          text: 'A query reads tables and answers with a new table of its own, even when the answer is a single number.',
          code: L(petSnippet.split('\n')[0], petSnippet.split('\n')[1], 'SELECT name FROM pet;', 'SELECT COUNT(*) FROM pet;'),
        },
        { kind: 'watch', text: 'Step through the statements: `CREATE TABLE` makes an empty table, `INSERT` adds three rows, and `SELECT` shows them as a table.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: ['A table has named, typed columns and any number of rows.', 'Each row has one value per column.', 'Rows have no order of their own.', 'Every query answers with a table.'],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `How many rows does the final query return?\n\n${F(tabA)}`,
        choices: ['1', '2', '3', '9'],
        answerKey: { correct: 2 },
        difficulty: 1,
        hints: ['Count the rows added by both INSERT statements.'],
        verify: { checks: [ok(tabA, 'Lyon|FR|516000\nPorto|PT|232000\nGraz|AT|291000')] },
      },
      {
        key: 'b',
        type: 'multi_select',
        prompt: `Select every true sentence about the \`lake\` table after these statements.\n\n${F(tabB)}`,
        choices: ['It has 3 columns', 'It has 3 rows', '`depth_m` holds whole numbers', 'Every row has a value for `country`', 'Its rows are kept sorted by `name`'],
        answerKey: { correct: [0, 2, 3] },
        difficulty: 2,
        hints: ['Columns are named in CREATE TABLE; rows are added by INSERT.'],
        verify: {
          setup: tabB,
          checks: [
            ok("SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'lake';", '3'),
            ok('SELECT COUNT(*) FROM lake;', '2'),
            ok("SELECT data_type FROM information_schema.columns WHERE table_name = 'lake' AND column_name = 'depth_m';", 'integer'),
            ok('SELECT COUNT(country) FROM lake;', '2'),
          ],
          reasoning: 'A table has no stored row order; only ORDER BY sorts an answer.',
        },
      },
      {
        key: 'c',
        type: 'short_answer',
        prompt: `The INSERT fails. Type the name of the column whose value has the wrong type.\n\n${F(tabC)}`,
        answerKey: { accept: ['stock'], match: 'text' },
        difficulty: 2,
        hints: ["Compare each value with its column's type: which one is text where a whole number belongs?"],
        verify: {
          checks: [{ sql: tabC, error: 'invalid input syntax for type integer: "many"' }],
          reasoning: "'many' is the second value, so it goes into the second column, stock, which is int.",
        },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: `The script should create a table and add two guests, but it fails with: VALUES lists must all be the same length. Click the line responsible.\n\n${F(tabD)}`,
        answerKey: { lines: [2] },
        difficulty: 2,
        hints: ['Count the values in each parenthesised row and compare with the columns.'],
        verify: { fix: { line: 2, text: "INSERT INTO guest VALUES ('Ana', 2), ('Raj', 3);" }, intended: 'Ana|2\nRaj|3' },
      },
    ],
  },
  {
    concept: 'sql-first-select',
    lesson: {
      mentalModel:
        '`SELECT columns FROM table` reads the rows of a table and returns the columns you name, in the order you name them; `*` means every column. You can also compute a value for each row, such as `price * 2`, and name the result with `AS`. A query only reads: it never changes the table.',
      snippet: menuSnippet,
      gotcha:
        "Text values go in single quotes: `'Soup'`. Double quotes mean a name, so `\"Soup\"` makes PostgreSQL look for a column called Soup and fail with: column \"Soup\" does not exist.",
      verify: { output: 'Soup|4.50\nBurger|9.00\nSalad|6.00\nSoup|9.00\nBurger|18.00\nSalad|12.00' },
      steps: [
        {
          kind: 'guess',
          prompt: 'What rows does the last query return?',
          code: selGuess,
          choices: ['`1, 2` and `3, 4`', '`2, 1` and `4, 3`', '`2, 4` and `1, 3`'],
          correct: 1,
          reveal: 'SELECT returns the columns in the order you list them: `b` first, then `a`, for every row.',
          verify: { checks: [ok(selGuess, '2|1\n4|3')] },
        },
        {
          kind: 'explain',
          title: 'Pick columns',
          text: 'List the columns you want after SELECT, separated by commas, and the table after FROM. `SELECT *` returns every column.',
          code: L(menuSnippet.split('\n')[0], menuSnippet.split('\n')[1], 'SELECT dish FROM menu;', 'SELECT * FROM menu;'),
        },
        {
          kind: 'explain',
          title: 'Compute per row',
          text: 'A column in SELECT can be a calculation. It is worked out once for each row, using that row\'s values. `AS` gives the new column a name.',
          code: L(menuSnippet.split('\n')[0], menuSnippet.split('\n')[1], 'SELECT dish, price * 2 AS for_two, price + 1 AS with_tip FROM menu;'),
        },
        { kind: 'watch', text: 'Step through the statements: both SELECTs read the same three rows; the second one computes a new column.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: ['`SELECT a, b FROM t` returns those columns, in that order.', '`*` means every column.', 'Calculations run per row; `AS` names them.', "Text in single quotes; double quotes are for names."],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `Which columns does the result have, in order?\n\n${F(selA)}`,
        choices: ['title, year, minutes', 'minutes, title', 'title, minutes', 'minutes, year, title'],
        answerKey: { correct: 1 },
        difficulty: 1,
        hints: ['SELECT decides both which columns come back and their order.'],
        verify: { checks: [ok(selA, '96|Up')] },
      },
      {
        key: 'b',
        type: 'short_answer',
        prompt: `What number does the query return in its \`total\` column?\n\n${F(selB)}`,
        answerKey: { accept: ['12'], match: 'number' },
        difficulty: 2,
        hints: ['The calculation uses the row\'s own price and qty.'],
        verify: { checks: [ok(selB, '12')] },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: `This script should list the two dishes, but it fails with: column "Soup" does not exist. Click the line responsible.\n\n${F(selC)}`,
        answerKey: { lines: [2] },
        difficulty: 2,
        hints: ['Which kind of quotes makes a text value?'],
        verify: { fix: { line: 2, text: "INSERT INTO menu VALUES ('Soup', 4), ('Pie', 5);" }, intended: 'Soup\nPie' },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: `Select every query that runs without an error on this table.\n\n${F(carTable)}`,
        choices: [
          '`SELECT * FROM car;`',
          '`SELECT model, seats FROM car;`',
          '`SELECT model price FROM car;`',
          '`SELECT model, FROM car;`',
          '`SELECT seats * 2 AS legroom FROM car;`',
          '`SELECT colour FROM car;`',
        ],
        answerKey: { correct: [0, 1, 2, 4] },
        difficulty: 3,
        hints: ['A name right after an expression, without a comma, is read as an output name (an alias).'],
        verify: {
          setup: carTable,
          checks: [
            ok('SELECT * FROM car;', ''),
            ok('SELECT model, seats FROM car;', ''),
            ok('SELECT model price FROM car;', ''),
            { sql: 'SELECT model, FROM car;', error: 'syntax error' },
            ok('SELECT seats * 2 AS legroom FROM car;', ''),
            { sql: 'SELECT colour FROM car;', error: 'column "colour" does not exist' },
          ],
        },
      },
    ],
  },
  {
    concept: 'sql-where',
    lesson: {
      mentalModel:
        "`WHERE condition` keeps only the rows for which the condition is true. Compare with `=`, `<>` (not equal), `<`, `>=` and so on, and combine conditions with `AND` (both must hold) and `OR` (either may). `IN ('FR', 'ES')` is short for several `=` joined by OR. `LIKE 'L%'` matches text patterns: `%` stands for any run of characters, `_` for exactly one.",
      snippet: whereSnippet,
      gotcha:
        "`AND` is worked out before `OR`, just as `*` comes before `+`. `WHERE country = 'PT' OR country = 'FR' AND days > 4` means: PT, or (FR and more than 4 days). Add parentheses whenever you mix the two.",
      verify: { output: 'Lisbon\nLyon\nPorto\nLisbon\nParis\nLyon' },
      steps: [
        {
          kind: 'guess',
          prompt: 'Which values does the query return?',
          code: whereGuess,
          choices: ['3 and 4', '1, 2 and 5', '3, 4 and 5'],
          correct: 0,
          reveal: 'With AND, a row must pass both tests: more than 2 and less than 5 leaves 3 and 4.',
          verify: { checks: [ok(whereGuess, '3\n4')] },
        },
        {
          kind: 'explain',
          title: 'Keep the rows that pass',
          text: 'WHERE tests each row. Rows where the condition is true are kept; the rest are left out of the answer (the table itself is unchanged).',
          code: L(tripData, "SELECT city FROM trip WHERE country = 'FR';", 'SELECT city FROM trip WHERE days <> 4;'),
        },
        {
          kind: 'explain',
          title: 'AND, OR and parentheses',
          text: 'AND needs both sides to be true, OR needs at least one. When you use both, put parentheses around the part that belongs together.',
          code: L(tripData, "SELECT city FROM trip WHERE (country = 'PT' OR country = 'FR') AND days > 3;"),
        },
        {
          kind: 'explain',
          title: 'IN and LIKE',
          text: "`IN` checks a value against a list. `LIKE` matches text with wildcards: `'P%'` is anything starting with P, `'_yon'` is any one character followed by yon.",
          code: L(tripData, "SELECT city FROM trip WHERE country IN ('PT', 'ES');", "SELECT city FROM trip WHERE city LIKE '_yon';"),
        },
        { kind: 'watch', text: 'Step through the three SELECTs and check each kept row against its condition.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: ['WHERE keeps the rows whose condition is true.', 'AND: both; OR: either. AND goes first, so use parentheses.', "`IN (…)` checks a list; `LIKE` matches `%` (any run) and `_` (one character)."],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `Which cities does the final query return?\n\n${F(whereA)}`,
        choices: ['Lisbon, Paris and Lyon', 'Paris and Lyon', 'Lyon only', 'Lisbon and Lyon'],
        answerKey: { correct: 1 },
        difficulty: 1,
        hints: ['A row is kept only when both conditions hold.'],
        verify: { checks: [ok(whereA, 'Paris\nLyon')] },
      },
      {
        key: 'b',
        type: 'fill_blank',
        prompt: `Fill the blank so the query returns exactly the books whose title starts with \`The\`.\n\n${F(whereB)}`,
        answerKey: { blanks: [["'The%'", "'The %'"]] },
        difficulty: 2,
        hints: ['A pattern is text in single quotes; `%` stands for whatever follows.'],
        verify: { output: 'The Hobbit\nThe Road' },
      },
      {
        key: 'c',
        type: 'short_answer',
        prompt: `How many cities does the final query return? Type the number.\n\n${F(whereC)}`,
        answerKey: { accept: ['3'], match: 'number' },
        difficulty: 3,
        hints: ['Put in the parentheses that AND-before-OR implies, then check each row.'],
        verify: { checks: [ok(whereC, 'Lisbon\nPorto\nLyon')] },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: `The query should list the open orders from Oslo or Bergen (only order 2), but it returns all three orders. Click the line responsible.\n\n${F(whereD)}`,
        answerKey: { lines: [5] },
        difficulty: 3,
        hints: ['Which of AND and OR is applied first?'],
        verify: { fix: { line: 5, text: "WHERE (city = 'Oslo' OR city = 'Bergen') AND status = 'open';" }, intended: '2' },
      },
    ],
  },
  {
    concept: 'sql-order-limit',
    lesson: {
      mentalModel:
        '`ORDER BY column` sorts the answer, smallest first; add `DESC` for largest first. List several columns to break ties: the second one only matters where the first is equal. `LIMIT n` then keeps the first n rows, which only means "the top n" after an ORDER BY. The clauses always come in this order: SELECT, FROM, WHERE, ORDER BY, LIMIT.',
      snippet: runnerSnippet,
      gotcha:
        '`LIMIT` without `ORDER BY` returns some rows, not the top ones: the database may hand back whichever rows it likes. And when rows tie on the sort column, their order is not defined unless you add another column to sort by.',
      verify: { output: 'Ben|38\nCleo|38\nAna|42\nDev|51\nDev\nAna' },
      steps: [
        {
          kind: 'guess',
          prompt: 'Which name does the query return?',
          code: orderGuess,
          choices: ['a', 'b', 'c'],
          correct: 0,
          reveal: 'DESC sorts the highest price first (a, 30), and LIMIT 1 keeps only that row.',
          verify: { checks: [ok(orderGuess, 'a')] },
        },
        {
          kind: 'explain',
          title: 'Sorting',
          text: 'ORDER BY sorts numbers from small to large and text alphabetically. DESC reverses it.',
          code: L(runnerSnippet.split('\n')[0], runnerSnippet.split('\n')[1], 'SELECT name FROM runner ORDER BY name DESC;'),
        },
        {
          kind: 'explain',
          title: 'Breaking ties',
          text: 'Ben and Cleo both ran 38 minutes. Adding `name` as a second sort column decides their order; without it, either could come first.',
          code: L(runnerSnippet.split('\n')[0], runnerSnippet.split('\n')[1], 'SELECT name, minutes FROM runner ORDER BY minutes, name;'),
        },
        {
          kind: 'explain',
          title: 'LIMIT keeps the first rows',
          text: 'LIMIT goes last. Combined with WHERE and ORDER BY it answers questions such as "the fastest runner in team red".',
          code: L(runnerSnippet.split('\n')[0], runnerSnippet.split('\n')[1], "SELECT name FROM runner WHERE team = 'red' ORDER BY minutes LIMIT 1;"),
        },
        { kind: 'watch', text: 'Step through both SELECTs: the first sorts every runner, the second keeps the two slowest.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: ['`ORDER BY col` sorts small to large; `DESC` reverses.', 'Extra sort columns break ties.', '`LIMIT n` keeps the first n rows: use it after ORDER BY.', 'Order of clauses: SELECT, FROM, WHERE, ORDER BY, LIMIT.'],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `In which order are the fruit names returned?\n\n${F(orderA)}`,
        choices: ['cherry, apple, banana', 'apple, banana, cherry', 'banana, cherry, apple', 'banana, apple, cherry'],
        answerKey: { correct: 3 },
        difficulty: 1,
        hints: ['DESC puts the largest kcal first.'],
        verify: { checks: [ok(orderA, 'banana\napple\ncherry')] },
      },
      {
        key: 'b',
        type: 'short_answer',
        prompt: `Which player's name does the query return? Type it.\n\n${F(orderB)}`,
        answerKey: { accept: ['Ines'], match: 'text' },
        difficulty: 2,
        hints: ['WHERE first keeps team B; then sort by goals, highest first, and keep one.'],
        verify: { checks: [ok(orderB, 'Ines')] },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: `This query should return the three cheapest hotels, cheapest first, but it fails with a syntax error. Click the line responsible.\n\n${F(orderC)}`,
        answerKey: { lines: [5] },
        difficulty: 2,
        hints: ['Clauses have a fixed order. Which comes last?'],
        verify: { fix: { line: 5, text: 'ORDER BY price LIMIT 3;' }, intended: 'Rio\nSol\nLuz' },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: `Select every query that returns exactly the two longest films, \`Epic\` and then \`Saga\`.\n\n${F(filmData)}`,
        choices: [
          '`SELECT title FROM film ORDER BY minutes DESC LIMIT 2;`',
          '`SELECT title FROM film ORDER BY minutes LIMIT 2;`',
          '`SELECT title FROM film WHERE minutes > 150 ORDER BY minutes DESC;`',
          '`SELECT title FROM film LIMIT 2;`',
          '`SELECT title FROM film ORDER BY -minutes LIMIT 2;`',
        ],
        answerKey: { correct: [0, 2, 4] },
        difficulty: 3,
        hints: ['Sorting by `-minutes` from small to large is the same as sorting by `minutes` from large to small.'],
        verify: {
          setup: filmData,
          checks: [
            ok('SELECT title FROM film ORDER BY minutes DESC LIMIT 2;', 'Epic\nSaga'),
            ok('SELECT title FROM film ORDER BY minutes LIMIT 2;', 'Short\nMid'),
            ok('SELECT title FROM film WHERE minutes > 150 ORDER BY minutes DESC;', 'Epic\nSaga'),
            ok('SELECT title FROM film ORDER BY -minutes LIMIT 2;', 'Epic\nSaga'),
          ],
          reasoning: 'Without ORDER BY, LIMIT 2 returns two arbitrary rows; it is not guaranteed to be Epic then Saga.',
        },
      },
    ],
  },
  {
    concept: 'sql-counting',
    lesson: {
      mentalModel:
        'Aggregate functions turn many rows into one value. `COUNT(*)` counts rows, `SUM(col)` adds a column up, `AVG(col)` gives the average, and `MIN` and `MAX` the smallest and largest. With a WHERE, they only see the rows that pass it. However many rows go in, the answer is a single row.',
      snippet: countSnippet,
      gotcha:
        '`COUNT(*)` counts rows, but `COUNT(column)` counts only the rows where that column has a value (is not NULL). On a column with missing values the two give different answers.',
      verify: { output: '3\n6|4.50\n15.00' },
      steps: [
        {
          kind: 'guess',
          prompt: 'What does the query return?',
          code: countGuess,
          choices: ['3 and 18', '18 and 3', 'Three rows: 4, 6 and 8'],
          correct: 0,
          reveal: 'COUNT(*) counts the three rows and SUM(n) adds 4 + 6 + 8. Both fit in a single answer row.',
          verify: { checks: [ok(countGuess, '3|18')] },
        },
        {
          kind: 'explain',
          title: 'Many rows, one value',
          text: 'An aggregate reads a whole column (or all the rows) and returns one number. Several aggregates can share one SELECT.',
          code: L(saleData, 'SELECT COUNT(*), MIN(qty), MAX(qty), SUM(qty) FROM sale;'),
        },
        {
          kind: 'explain',
          title: 'WHERE comes first',
          text: 'WHERE removes rows before the aggregate sees them, so the same function answers a narrower question.',
          code: L(saleData, "SELECT COUNT(*) FROM sale WHERE item = 'tea';"),
        },
        {
          kind: 'explain',
          title: 'Aggregating a calculation',
          text: 'The value inside the parentheses can be a calculation per row, such as `qty * price`, which is how you total up an order.',
          code: L(saleData, 'SELECT SUM(qty * price) AS revenue FROM sale;'),
        },
        { kind: 'watch', text: 'Step through the three queries: each turns all (or some) of the rows into a single answer row.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: ['COUNT, SUM, AVG, MIN and MAX turn many rows into one value.', 'WHERE filters the rows first.', '`COUNT(*)` counts rows; `COUNT(col)` skips empty values.'],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `What is the gap between the busiest and the quietest day, as returned by the query?\n\n${F(countA)}`,
        choices: ['6000', '2000', '15000', 'Three numbers, one per day'],
        answerKey: { correct: 1 },
        difficulty: 1,
        hints: ['Find the largest and the smallest step count, then subtract.'],
        verify: { checks: [ok(countA, '2000')] },
      },
      {
        key: 'b',
        type: 'short_answer',
        prompt: `What number does the SUM query return?\n\n${F(countB)}`,
        answerKey: { accept: ['5'], match: 'number' },
        difficulty: 2,
        hints: ['Only the rows with a price under 4 are added.'],
        verify: { checks: [ok(countB, '5')] },
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: `Fill the blank so the query returns how many members live in Oslo (2).\n\n${F(countC)}`,
        answerKey: { blanks: [['COUNT(*)', 'count(*)', 'COUNT(name)', 'count(name)', 'COUNT(city)', 'count(city)']] },
        difficulty: 2,
        hints: ['You want the number of rows that pass the WHERE.'],
        verify: { output: '2' },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: `The query should return the total of all payments (60), but it returns 3. Click the line responsible.\n\n${F(countD)}`,
        answerKey: { lines: [3] },
        difficulty: 2,
        hints: ['Which aggregate adds values up rather than counting rows?'],
        verify: { fix: { line: 3, text: 'SELECT SUM(amount)' }, intended: '60' },
      },
    ],
  },
  {
    concept: 'sql-create-insert',
    lesson: {
      mentalModel:
        '`CREATE TABLE name (column type, …)` makes an empty table with those columns. `INSERT INTO name VALUES (…), (…)` adds rows, one parenthesised list per row, with the values in column order. To give values in another order, or leave some out, name the columns: `INSERT INTO name (b, a) VALUES (…)`. A column you leave out gets its default: NULL (no value) unless the table declared one with `DEFAULT`.',
      snippet: taskSnippet,
      gotcha:
        'Without a column list, INSERT needs a value for every column, in the table\'s column order. Add a column to the table later and every such INSERT breaks, so naming the columns is the safer habit.',
      verify: { output: 'Write report|f|60\nCall Sam|f|15\nWater plants|f|∅' },
      steps: [
        {
          kind: 'guess',
          prompt: 'What does the last query return for `pinned`?',
          code: insGuess,
          choices: ['true', 'false', 'Nothing: it is empty (NULL)'],
          correct: 0,
          reveal: 'The INSERT leaves `pinned` out, so it gets the column\'s DEFAULT, which is true.',
          verify: { checks: [ok(insGuess, 't')] },
        },
        {
          kind: 'explain',
          title: 'Make the table',
          text: 'CREATE TABLE lists each column with its type, and optionally a DEFAULT to use when an INSERT gives no value.',
          code: 'CREATE TABLE task (title text, done boolean DEFAULT false, minutes int);',
        },
        {
          kind: 'explain',
          title: 'Add rows',
          text: 'Each parenthesised list after VALUES is one row. One INSERT can add several rows, separated by commas.',
          code: L('CREATE TABLE task (title text, minutes int);', "INSERT INTO task VALUES ('Shop', 30), ('Cook', 45);", 'SELECT * FROM task;'),
        },
        {
          kind: 'explain',
          title: 'Name the columns',
          text: 'With a column list, the values match those columns instead of the table\'s order, and any column not listed gets its default.',
          code: L('CREATE TABLE task (title text, done boolean DEFAULT false, minutes int);', "INSERT INTO task (minutes, title) VALUES (15, 'Call Sam');", 'SELECT * FROM task;'),
        },
        { kind: 'watch', text: 'Step through the statements and watch the table grow: the third row has no minutes, so that column shows ∅ (NULL).' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: ['CREATE TABLE names the columns and their types.', 'INSERT … VALUES adds one row per parenthesised list.', 'Name the columns to choose the order or skip some.', 'Skipped columns get their DEFAULT, or NULL.'],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        prompt: `How many rows does the \`seat\` table hold at the end?\n\n${F(insA)}`,
        choices: ['2', '1', '3', '6'],
        answerKey: { correct: 2 },
        difficulty: 1,
        hints: ['The first INSERT adds two rows at once.'],
        verify: { checks: [ok(insA, '3')] },
      },
      {
        key: 'b',
        type: 'fill_blank',
        prompt: `Fill the blank with one keyword so the INSERT adds a row for Ada, aged 36.\n\n${F(insB)}`,
        answerKey: { blanks: [['VALUES', 'values']] },
        difficulty: 2,
        hints: ['It is the word that introduces the parenthesised row.'],
        verify: { output: 'Ada|36' },
      },
      {
        key: 'c',
        type: 'short_answer',
        prompt: `What value does the last query return for \`stock\`?\n\n${F(insC)}`,
        answerKey: { accept: ['0'], match: 'number' },
        difficulty: 2,
        hints: ['Look at how the `stock` column was declared.'],
        verify: { checks: [ok(insC, '0')] },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: `The script should store one city (Lima, 9.7 million people), but the INSERT fails with: invalid input syntax for type numeric: "Lima". Click the line responsible.\n\n${F(insD)}`,
        answerKey: { lines: [2, 3] },
        difficulty: 3,
        hints: ['Compare the order of the named columns with the order of the values.'],
        verify: { fix: { line: 2, text: 'INSERT INTO city (name, population_m)' }, intended: 'Lima|9.7' },
      },
    ],
  },
];

export default withTheory(entries, theory, rewrites);
