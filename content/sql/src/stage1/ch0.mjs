// Chapter 0 · First queries (M10): SQL for someone who has never written a query. Lessons are in the step format
// (guess, explain, watch, gotcha, recap); every snippet is self-contained (CREATE + INSERT) and every guess, code sample
// and check runs on PostgreSQL through build-stage1.mjs. Each lesson holds its intro, parts and sources here (Scope A
// rework, 2026-10-14); facts checked against the PostgreSQL documentation (tutorial and reference).

const L = (...lines) => lines.join('\n');
const F = (code) => '```sql\n' + code + '\n```';
const ok = (sql, output) => ({ sql, output });
const pg = (page, title) => ({ title: `PostgreSQL docs: ${title}`, url: `https://www.postgresql.org/docs/current/${page}.html` });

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
        'Unless a query asks for an order (with `ORDER BY`, two lessons from now), the order of the rows in an answer is not guaranteed. Small tables usually come back in the order the rows were inserted, which is exactly why it is easy to rely on it by accident.',
      verify: { output: 'Rex|dog|3\nTom|cat|5\nKiwi|bird|1' },
      sources: [pg('tutorial-concepts', 'Concepts'), pg('tutorial-table', 'Creating a New Table'), pg('tutorial-populate', 'Populating a Table With Rows'), pg('tutorial-select', 'Querying a Table')],
      steps: [
        {
          kind: 'explain',
          title: 'What a database is',
          text: 'Almost every app keeps data that must survive a restart and be shared by many users: accounts, orders, messages. A database is the program that stores it safely and answers questions about it. PostgreSQL keeps data in tables, a little like spreadsheets with strict rules. SQL is the language you use to talk to it, and each command is a statement ending in a semicolon. The example has three: `CREATE TABLE` makes a table, `INSERT` puts a row in, and `SELECT` asks for data back. Keywords are written in capitals by convention; SQL doesn\'t mind the case.',
          code: L('CREATE TABLE greeting (message text);', "INSERT INTO greeting VALUES ('Hello, database!');", 'SELECT message FROM greeting;'),
          verify: { output: 'Hello, database!' },
        },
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
          text: 'A table is described by its columns. `CREATE TABLE book (...)` lists them in parentheses, each with a name and a data type, separated by commas. The type is a promise about every value the column will hold: `text` holds text of any length, `int` whole numbers, `numeric(5,2)` exact decimals with up to 5 digits, 2 of them after the point, such as 123.45. `boolean` holds true or false, and `date` a date. The database checks every value as it is stored and refuses one that doesn\'t fit: putting the text \'many\' into an `int` column is an error.',
          code: 'CREATE TABLE book (title text, pages int, price numeric(5,2), in_stock boolean);',
        },
        {
          kind: 'explain',
          title: 'Rows are the data',
          text: 'Where the columns say what is recorded, the rows are the records themselves. Each row describes one thing (one book, one pet, one order) and holds exactly one value for each column. `INSERT INTO book VALUES (...)` adds rows: each pair of parentheses is one row, its values in the order the columns were created, and several rows are separated by commas. Text goes in single quotes, numbers don\'t. Too many values, or a value of the wrong type, refuses the whole INSERT; fewer values than columns is allowed, and the rest are left empty (NULL, explained below). Here two books go in, so the table holds 2 rows of 2 values.',
          code: L('CREATE TABLE book (title text, pages int);', "INSERT INTO book VALUES ('Dune', 412), ('Emma', 474);", 'SELECT * FROM book;'),
          verify: { output: 'Dune|412\nEmma|474' },
        },
        {
          kind: 'explain',
          title: 'Every answer is a table',
          text: 'A query is a statement that asks for data; here, every query is a `SELECT`. The answer is a result: rows and columns, just like a table, even when it holds a single value. `SELECT * FROM pet` asks for every column (`*`) of every row, and `SELECT name FROM pet` for one column only, so the second answer is a one-column table of three names. Asking never changes the data. There is no "row 3" in a table either: rows have no position of their own, and you find them by their values, as the next lessons show.',
          code: L(petSnippet.split('\n')[0], petSnippet.split('\n')[1], 'SELECT * FROM pet;', 'SELECT name FROM pet;'),
          verify: { output: 'Rex|dog|3\nTom|cat|5\nKiwi|bird|1\nRex\nTom\nKiwi' },
        },
        {
          kind: 'explain',
          title: 'Reading the results',
          text: 'In this app, each statement\'s result starts with a line holding its line number, the statement and a summary. `CREATE TABLE` reports CREATE and `INSERT` reports INSERT and the number of rows added. A `SELECT` shows a table: the column names on top, one line per row, and the row count, such as 2 rows, or (no rows) when nothing matched. True and false show as t and f. In lesson text, a result is often written compactly: one row per line (or rows separated by commas) with `|` between values. This example\'s result is then Dune|t and Emma|f.',
          code: L('CREATE TABLE book (title text, in_stock boolean);', "INSERT INTO book VALUES ('Dune', true), ('Emma', false);", 'SELECT * FROM book;'),
          verify: { output: 'Dune|t\nEmma|f' },
        },
        {
          kind: 'explain',
          title: 'NULL: no value',
          text: 'Sometimes a value is missing: a pet\'s age nobody knows yet. SQL marks a missing value with NULL, which means "no value, unknown". NULL is not 0 and not empty text: it is the absence of a value, and you write it as the keyword `NULL`, without quotes. This app shows it in a result table as NULL in small italics, and lesson text writes it as ∅, so this example\'s result is written Rex|3 and Kiwi|∅. You will meet NULL again: a column that gets no value in an INSERT holds NULL, and some questions treat missing values specially.',
          code: L('CREATE TABLE pet (name text, age int);', "INSERT INTO pet VALUES ('Rex', 3), ('Kiwi', NULL);", 'SELECT * FROM pet;'),
          verify: { output: 'Rex|3\nKiwi|∅' },
        },
        {
          kind: 'watch',
          text: 'Each press of "Run the first statement" (then "Run the next statement") runs one statement in a fresh, empty database, with the next one marked in the code. The newest result appears on top. Statement 1 reports CREATE: the table exists, with no rows. Statement 2 reports INSERT 3: three rows added. Statement 3 shows them as a table, 3 rows. "Start over" empties the database again.',
        },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            'A table has named, typed columns and any number of rows; each row has one value per column.',
            '`CREATE TABLE` makes a table, `INSERT` adds rows, `SELECT` asks for data.',
            'Every answer is a table, and its rows have no order of their own.',
            'NULL means no value; lesson text writes results as `a|b` and NULL as ∅.',
          ],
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
      sources: [pg('tutorial-select', 'Querying a Table'), pg('queries-select-lists', 'Select Lists'), pg('sql-syntax-lexical', 'Lexical Structure')],
      steps: [
        {
          kind: 'explain',
          title: 'Asking questions with SELECT',
          text: 'Every query you write starts with SELECT. You say which columns you want, and FROM which table. The database goes through the table row by row and answers with a new table holding just what you asked for, so `SELECT name FROM fruit` returns one row per fruit with only its name: apple and banana. Reading never changes the data, so you can try out SELECT queries as often as you like. This lesson covers choosing columns, calculating new ones and naming them.',
          code: L('CREATE TABLE fruit (name text, color text);', "INSERT INTO fruit VALUES ('apple', 'red'), ('banana', 'yellow');", 'SELECT name FROM fruit;'),
          verify: { output: 'apple\nbanana' },
        },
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
          text: 'The list after SELECT, called the select list, names the columns you want, separated by commas, in the order they should appear in the result; FROM names the table. `SELECT dish FROM menu` returns one row per dish, with only the dish. `SELECT *` means every column, in the table\'s own order: handy for a quick look, but naming the columns you need is clearer. A misspelt name stops the query with an error such as `column "colour" does not exist`, and a comma with nothing after it, as in `SELECT model, FROM car`, is a syntax error.',
          code: L(menuSnippet.split('\n')[0], menuSnippet.split('\n')[1], 'SELECT dish FROM menu;', 'SELECT * FROM menu;'),
          verify: { output: 'Soup\nBurger\nSalad\nSoup|4.50|t\nBurger|9.00|f\nSalad|6.00|t' },
        },
        {
          kind: 'explain',
          title: 'Compute per row',
          text: 'An entry in the select list can be an expression, a calculation such as `price * 2` or `price + 1`, instead of a plain column. The database works it out separately for every row, using that row\'s own values, so each dish gets its own doubled price. The operators are `+ - * /`. Dividing two whole numbers drops the remainder, so `7 / 2` gives 3; write `7 / 2.0` to get 3.5. A SELECT without FROM works out its expressions once and returns a single row, which is handy for trying things out, as the last line shows.',
          code: L(menuSnippet.split('\n')[0], menuSnippet.split('\n')[1], 'SELECT dish, price * 2, price + 1 FROM menu;', 'SELECT 7 / 2, 7 / 2.0;'),
          verify: { output: 'Soup|9.00|5.50\nBurger|18.00|10.00\nSalad|12.00|7.00\n3|3.5000000000000000' },
        },
        {
          kind: 'explain',
          title: 'Naming results with AS',
          text: 'A calculated column gets a made-up name: PostgreSQL calls `price * 2` ?column?. Give it a proper name with `AS`: `price * 2 AS for_two`. Use plain lower-case names with underscores. The word AS is optional, so `price * 2 for_two` means the same. That makes a missing comma dangerous: `SELECT model price FROM car` is not two columns but one, the model, named price, and it runs without an error. In the example the result columns are named dish and line_total.',
          code: L('CREATE TABLE item (dish text, price int, qty int);', "INSERT INTO item VALUES ('pie', 3, 4);", 'SELECT dish, price * qty AS line_total FROM item;'),
          verify: { output: 'pie|12' },
        },
        {
          kind: 'explain',
          title: 'Quotes: values and names',
          text: 'SQL uses two kinds of quotes for two different jobs. Single quotes make a text value: `\'Soup\'` is the text Soup. Double quotes make a name, such as a column or table name: `"price"` is the column price. You rarely need double quotes, because plain lower-case names work without them. Mixing them up gives a confusing error: `"Soup"` is read as the name of a column, so PostgreSQL looks for a column called Soup and fails. In the example, the select list asks for the value \'Soup\' and the column "price".',
          code: L('CREATE TABLE menu (dish text, price int);', "INSERT INTO menu VALUES ('Soup', 4);", 'SELECT \'Soup\' AS label, "price" FROM menu;'),
          verify: { output: 'Soup|4' },
        },
        {
          kind: 'watch',
          text: 'Run the statements one at a time. CREATE TABLE and INSERT report as in the first lesson (CREATE, then INSERT 3). Both SELECTs then read the same three rows: the first returns dish and price as they are, and the second computes `for_two` for each row: 9.00, 18.00 and 12.00. The vegan column is never asked for, so it doesn\'t appear.',
        },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            '`SELECT a, b FROM t` returns those columns, in that order; `*` means every column.',
            'Expressions are worked out per row; `AS` (optional) names the result.',
            'Text values go in single quotes; double quotes are for names.',
          ],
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
      sources: [pg('tutorial-select', 'Querying a Table'), pg('functions-comparison', 'Comparison Functions and Operators'), pg('functions-matching', 'Pattern Matching (LIKE)')],
      steps: [
        {
          kind: 'explain',
          title: 'Picking the rows you want',
          text: 'Real tables hold thousands of rows, and most questions are about a few of them: orders from today, products under 10 EUR. A WHERE clause (a clause is one part of a statement, such as FROM or WHERE) adds a condition to a query. The database tests the condition on every row and keeps only the rows where it is true. Conditions are built from comparisons: `=` equal, `<>` not equal, `<`, `>`, `<=` and `>=`. In the example, only the mug and the pen cost less than 10, so the result is mug and pen.',
          code: L('CREATE TABLE product (name text, price int);', "INSERT INTO product VALUES ('mug', 8), ('lamp', 40), ('pen', 2);", 'SELECT name FROM product WHERE price < 10;'),
          verify: { output: 'mug\npen' },
        },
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
          text: 'WHERE comes after FROM and holds a condition: an expression that is true or false for each row. Rows where it is true go into the result; the others are skipped. Nothing is deleted: WHERE only filters what this query returns. You can test a column you don\'t show, so the example filters by country and shows only the city: Paris and Lyon. `<>` means not equal, so `days <> 4` keeps every trip that isn\'t exactly 4 days. If a value in the condition is NULL, the comparison is unknown rather than true, so that row is left out as well.',
          code: L(tripData, "SELECT city FROM trip WHERE country = 'FR';", 'SELECT city FROM trip WHERE days <> 4;'),
          verify: { output: 'Paris\nLyon\nPorto\nParis\nLyon' },
        },
        {
          kind: 'explain',
          title: 'Equals is a single =',
          text: 'In SQL, a single `=` compares two values; there is no `==` or `===`. Text values go in single quotes and comparisons are case sensitive: `\'Oslo\' = \'oslo\'` is false. When case shouldn\'t matter, use `lower(...)`, a function that gives the text in lower case. (A function takes values in parentheses and gives back a new value.) The example compares without a table and shows the three answers as t, f and t: same, case_matters and folded.',
          code: L("SELECT 'Oslo' = 'Oslo' AS same, 'Oslo' = 'oslo' AS case_matters, lower('Oslo') = 'oslo' AS folded;"),
          verify: { output: 't|f|t' },
        },
        {
          kind: 'explain',
          title: 'AND, OR and parentheses',
          text: 'Combine conditions with AND (both must be true) and OR (at least one must be true); NOT flips a condition. AND is worked out before OR, the way `*` comes before `+`, so `a OR b AND c` means `a OR (b AND c)`. That is often not what you meant. "Trips to Portugal or France lasting more than 3 days" needs parentheses: `(country = \'PT\' OR country = \'FR\') AND days > 3`, which gives Lisbon and Lyon. Without them, every Portuguese trip would be kept whatever its length, Porto included. Whenever you mix AND and OR, add parentheses.',
          code: L(tripData, "SELECT city FROM trip WHERE (country = 'PT' OR country = 'FR') AND days > 3;"),
          verify: { output: 'Lisbon\nLyon' },
        },
        {
          kind: 'explain',
          title: 'IN and LIKE',
          text: '`x IN (a, b, c)` is true when `x` equals any value in the list, a shorter way to write `x = a OR x = b OR x = c`. `LIKE` compares text with a pattern that has two wildcards: `%` matches any number of characters, even none, and `_` matches exactly one. So `\'L%\'` means starts with L, `\'%on\'` ends with on, and `\'_yon\'` is any one character followed by yon. LIKE is case sensitive. In the example, the first query returns Lisbon and Porto, and the second returns Lyon.',
          code: L(tripData, "SELECT city FROM trip WHERE country IN ('PT', 'ES');", "SELECT city FROM trip WHERE city LIKE '_yon';"),
          verify: { output: 'Lisbon\nPorto\nLyon' },
        },
        {
          kind: 'explain',
          title: 'Ranges with BETWEEN',
          text: '`x BETWEEN a AND b` is short for `x >= a AND x <= b`, so both ends are included: prices 8, 9 and 10 all match `BETWEEN 8 AND 10`. It works on anything with an order: numbers, dates and text. The smaller value must come first; `BETWEEN 10 AND 8` matches nothing. `NOT BETWEEN` keeps everything outside the range. In the example the mug (8) and the cup (10) match, while the lamp and the pen don\'t.',
          code: L('CREATE TABLE product (name text, price int);', "INSERT INTO product VALUES ('mug', 8), ('lamp', 40), ('pen', 2), ('cup', 10);", 'SELECT name FROM product WHERE price BETWEEN 8 AND 10;'),
          verify: { output: 'mug\ncup' },
        },
        {
          kind: 'watch',
          text: 'Run the statements one at a time. After CREATE and INSERT 4, each SELECT returns only the cities whose row passed its condition. Check each kept row against its WHERE: the first keeps trips of 4 days or more (Lisbon, Lyon), the second Portuguese trips under 3 days (Porto), the third French or Spanish trips, or cities starting with L.',
        },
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
      sources: [pg('queries-order', 'Sorting Rows (ORDER BY)'), pg('queries-limit', 'LIMIT and OFFSET'), pg('sql-select', 'SELECT (reference)')],
      steps: [
        {
          kind: 'explain',
          title: 'Rows come back in no particular order',
          text: 'A table is a collection of rows with no order of its own. Unless you ask for one, the database returns rows in whatever order is quickest for it, and that can change as the data changes. Whenever order matters, such as newest first or cheapest first, say so with ORDER BY. When you only want the first few rows of that order, add LIMIT. In the example, `ORDER BY points DESC` lists the highest score first: bo (12), cy (9), ann (7).',
          code: L('CREATE TABLE score (player text, points int);', "INSERT INTO score VALUES ('ann', 7), ('bo', 12), ('cy', 9);", 'SELECT player, points FROM score ORDER BY points DESC;'),
          verify: { output: 'bo|12\ncy|9\nann|7' },
        },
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
          text: '`ORDER BY column` sorts the result by that column. Smallest first is called ascending (`ASC`) and is the default; add `DESC`, descending, for largest first. Numbers sort by size and dates from earliest to latest. Text sorts by its characters, following the database\'s collation, its rules for comparing text, so the order of capitals and lower case depends on the database: this app\'s database puts every capital letter before every lower-case one. You can sort by a column you don\'t show, or by an expression such as `-minutes`. The example lists the names backwards: Dev, Cleo, Ben, Ana.',
          code: L(runnerSnippet.split('\n')[0], runnerSnippet.split('\n')[1], 'SELECT name FROM runner ORDER BY name DESC;'),
          verify: { output: 'Dev\nCleo\nBen\nAna' },
        },
        {
          kind: 'explain',
          title: 'Breaking ties',
          text: 'When two rows have the same value in the sort column, ORDER BY alone doesn\'t decide which comes first, and the database may return them either way, even differently from one run to the next. Ben and Cleo both ran 38 minutes. List more columns to break ties: `ORDER BY minutes, name` sorts by minutes, and only rows with equal minutes are then sorted by name, so Ben comes before Cleo. Each column can have its own direction, as in `ORDER BY minutes DESC, name`.',
          code: L(runnerSnippet.split('\n')[0], runnerSnippet.split('\n')[1], 'SELECT name, minutes FROM runner ORDER BY minutes, name;'),
          verify: { output: 'Ben|38\nCleo|38\nAna|42\nDev|51' },
        },
        {
          kind: 'explain',
          title: 'LIMIT keeps the first rows',
          text: '`LIMIT n` keeps only the first n rows of the result. After ORDER BY, the first rows are the top of the list, so `ORDER BY minutes LIMIT 1` gives the fastest runner. Without ORDER BY, LIMIT still returns n rows, but which ones is up to the database, so they are some rows, not the top ones. LIMIT is always written last. The example adds a WHERE as well, and answers "who was the fastest runner in team red?": Cleo.',
          code: L(runnerSnippet.split('\n')[0], runnerSnippet.split('\n')[1], "SELECT name FROM runner WHERE team = 'red' ORDER BY minutes LIMIT 1;"),
          verify: { output: 'Cleo' },
        },
        {
          kind: 'explain',
          title: 'The order a query runs in',
          text: 'You write the clauses in a fixed order: SELECT, FROM, WHERE, ORDER BY, LIMIT. The database works as if in a different order: FROM picks the table, WHERE keeps the rows that pass, SELECT works out the select list for each of them, ORDER BY sorts, and LIMIT cuts. Here: 4 runners, WHERE keeps Ana and Cleo, SELECT computes their seconds, ORDER BY puts Cleo (2280) first, LIMIT keeps her. That is why ORDER BY can use the name `secs`, but WHERE can\'t: WHERE runs before SELECT has named it, so `WHERE secs > 0` fails with column "secs" does not exist.',
          code: L(runnerSnippet.split('\n')[0], runnerSnippet.split('\n')[1], 'SELECT name, minutes * 60 AS secs', 'FROM runner', "WHERE team = 'red'", 'ORDER BY secs', 'LIMIT 1;'),
          verify: { output: 'Cleo|2280' },
        },
        {
          kind: 'explain',
          title: 'Pages of results',
          text: '`OFFSET k` skips the first k rows of the sorted result, and LIMIT then keeps the next n. Together they show one page of results: with pages of 3 rows, page 2 is `LIMIT 3 OFFSET 3`, rows 4 to 6. In the example the numbers 1 to 7 are sorted, the first 3 are skipped, and 4, 5 and 6 are kept. Paging only gives every row exactly once when the order has no ties; otherwise a tied row can appear on two pages, or on none.',
          code: L('CREATE TABLE n (x int);', 'INSERT INTO n VALUES (1), (2), (3), (4), (5), (6), (7);', 'SELECT x FROM n ORDER BY x LIMIT 3 OFFSET 3;'),
          verify: { output: '4\n5\n6' },
        },
        {
          kind: 'watch',
          text: 'Run the statements one at a time. The first SELECT sorts every runner by minutes, with Ben before Cleo because their tie on 38 is broken by name. The second sorts slowest first and keeps two rows: Dev, then Ana.',
        },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            '`ORDER BY col` sorts smallest first; `DESC` reverses; extra columns break ties.',
            '`LIMIT n` keeps the first n rows, which are the top n only after ORDER BY.',
            'Written: SELECT, FROM, WHERE, ORDER BY, LIMIT.',
            'Worked out: FROM, WHERE, SELECT, ORDER BY, LIMIT.',
          ],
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
      sources: [pg('tutorial-agg', 'Aggregate Functions (tutorial)'), pg('functions-aggregate', 'Aggregate Functions (reference)')],
      steps: [
        {
          kind: 'explain',
          title: 'Summaries instead of rows',
          text: 'Many questions want one number, not a list: how many orders came in today, what was the total, what is the average rating? Aggregate functions answer them. An aggregate reads a whole column, or all the rows a WHERE kept, and returns a single summary value. The five you will use most are COUNT, SUM, AVG (average), MIN (smallest) and MAX (largest). In the example, three ratings give ratings 3 and an average of 4.0000000000000000; the Rounding part shows how to tidy those decimals.',
          code: L('CREATE TABLE rating (stars int);', 'INSERT INTO rating VALUES (5), (3), (4);', 'SELECT COUNT(*) AS ratings, AVG(stars) AS average FROM rating;'),
          verify: { output: '3|4.0000000000000000' },
        },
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
          text: '`COUNT(*)` counts the rows; `SUM(col)` adds a column\'s values up; `AVG(col)` gives their average; `MIN(col)` and `MAX(col)` find the smallest and largest. However many rows go in, an aggregate query returns exactly one row (until you learn to group rows in a later chapter). Several aggregates can share one select list, and you can calculate with their results: `MAX(qty) - MIN(qty)` is the gap between the largest and smallest quantity. Here: 3 rows, smallest 1, largest 3, total 6, gap 2.',
          code: L(saleData, 'SELECT COUNT(*), MIN(qty), MAX(qty), SUM(qty), MAX(qty) - MIN(qty) FROM sale;'),
          verify: { output: '3|1|3|6|2' },
        },
        {
          kind: 'explain',
          title: 'WHERE comes first',
          text: 'Remember the order a query is worked out in, from the ORDER BY and LIMIT lesson: FROM, then WHERE, then SELECT. Aggregates are worked out at the SELECT step, so they only see the rows WHERE kept. `SELECT COUNT(*) FROM sale WHERE item = \'tea\'` counts tea sales only: 2. This is how one function answers many different questions. If no row passes, COUNT gives 0, while SUM, AVG, MIN and MAX give NULL, because there is nothing to add up or compare.',
          code: L(saleData, "SELECT COUNT(*) FROM sale WHERE item = 'tea';", "SELECT COUNT(*), SUM(qty) FROM sale WHERE item = 'jam';"),
          verify: { output: '2\n0|∅' },
        },
        {
          kind: 'explain',
          title: 'Aggregating a calculation',
          text: 'What goes inside an aggregate\'s parentheses can be any expression, worked out for each row first. `SUM(qty * price)` multiplies quantity by price in every row, then adds those line totals together, which gives the revenue: 2 × 3.00 + 1 × 4.50 + 3 × 3.00 = 19.50. `AS` gives the result a readable name. Note the difference from `SUM(qty) * SUM(price)`, which multiplies two totals and gives a meaningless number.',
          code: L(saleData, 'SELECT SUM(qty * price) AS revenue FROM sale;'),
          verify: { output: '19.50' },
        },
        {
          kind: 'explain',
          title: 'Missing values',
          text: 'Aggregates on a column skip NULLs, the missing values. `COUNT(*)` counts rows, whatever they hold, but `COUNT(col)` counts only the rows where that column has a value. SUM, AVG, MIN and MAX also look only at the values that are there. In the example one review has no stars yet: COUNT(*) is 3, COUNT(stars) is 2, and AVG(stars) is the average of 4 and 2, which is 3, not 2. Pick COUNT(*) to count rows and COUNT(col) to count filled-in values.',
          code: L('CREATE TABLE review (author text, stars int);', "INSERT INTO review VALUES ('Ann', 4), ('Bo', NULL), ('Cy', 2);", 'SELECT COUNT(*), COUNT(stars), AVG(stars) FROM review;'),
          verify: { output: '3|2|3.0000000000000000' },
        },
        {
          kind: 'explain',
          title: 'Rounding an average',
          text: 'AVG of whole numbers gives an exact decimal with many places, such as 4.0000000000000000. `round(value, 1)` rounds a number to one place after the point, which is usually what you want to show; `round(value)` rounds to a whole number. In the example the ratings 5, 3, 4 and 4 average 4.0000000000000000, which `round(AVG(stars), 1)` turns into 4.0.',
          code: L('CREATE TABLE rating (stars int);', 'INSERT INTO rating VALUES (5), (3), (4), (4);', 'SELECT AVG(stars), round(AVG(stars), 1) FROM rating;'),
          verify: { output: '4.0000000000000000|4.0' },
        },
        {
          kind: 'watch',
          text: 'Run the statements one at a time. After CREATE and INSERT 3, each SELECT turns the sale rows into one result row: the first counts 3 rows; the second gives a total quantity of 6 and a highest price of 4.50; the third adds up `qty * price` for tea only: 6.00 + 9.00 = 15.00.',
        },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            'COUNT, SUM, AVG, MIN and MAX turn many rows into one value.',
            'WHERE runs first, so aggregates only see the rows it kept.',
            '`COUNT(*)` counts rows; `COUNT(col)` and the others skip NULLs.',
          ],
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
        'Without a column list, values are matched to columns purely by position, so the INSERT silently depends on the table\'s column order. Into a table with text columns first_name and last_name, `VALUES (\'Smith\', \'Ada\')` stores Smith as the first name, and nothing complains, because both are text. Naming the columns makes each value say where it goes.',
      verify: { output: 'Write report|f|60\nCall Sam|f|15\nWater plants|f|∅' },
      sources: [pg('tutorial-table', 'Creating a New Table'), pg('dml-insert', 'Inserting Data'), pg('ddl-default', 'Default Values'), pg('ddl-constraints', 'Constraints')],
      steps: [
        {
          kind: 'explain',
          title: 'Designing a table',
          text: 'Before data can be stored, it needs a table to live in. Start by deciding what one row stands for (one task, one book, one customer) and which facts about it you need; each fact becomes a column with a type. CREATE TABLE writes that design down, and INSERT then adds rows. Together they are the write side of SQL, and SELECT is the read side. You have used both in every example so far; this lesson covers the parts you haven\'t seen yet: defaults, choosing which columns to fill, and rules.',
          code: L('CREATE TABLE book (title text, author text, pages int);', "INSERT INTO book VALUES ('Dune', 'Frank Herbert', 412);", 'SELECT * FROM book;'),
          verify: { output: 'Dune|Frank Herbert|412' },
        },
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
          text: '`CREATE TABLE task (...)` gives the table name and then, in parentheses, one entry per column: a name and a type, separated by commas. A column can also have a default, the value used whenever an INSERT doesn\'t give one: `done boolean DEFAULT false` means new tasks start not done. A column without a DEFAULT gets NULL, no value, when an INSERT leaves it out. Creating a table that already exists is an error, which is why every lesson example starts in a fresh, empty database. The statement reports CREATE.',
          code: 'CREATE TABLE task (title text, done boolean DEFAULT false, minutes int);',
        },
        {
          kind: 'explain',
          title: 'Add rows',
          text: '`INSERT INTO task VALUES (...)` adds rows. Each pair of parentheses after VALUES is one row, with one value per column in the order the columns were created; one INSERT can add several rows, separated by commas. Text goes in single quotes, numbers don\'t. If a row has too many values, or a value has the wrong type, the whole INSERT is refused and no row is added; with fewer values than columns, the rest get their default or NULL. Otherwise it reports INSERT and the number of rows added: here INSERT 2.',
          code: L('CREATE TABLE task (title text, minutes int);', "INSERT INTO task VALUES ('Shop', 30), ('Cook', 45);", 'SELECT * FROM task;'),
          verify: { output: 'Shop|30\nCook|45' },
        },
        {
          kind: 'explain',
          title: 'Name the columns',
          text: 'Listing columns after the table name, as in `INSERT INTO task (minutes, title)`, changes how values are matched: they go to those columns in that order, whatever the table\'s own order is. Any column you leave out gets its default, or NULL if it has none, which is how `done` becomes false (shown as f) here. Naming the columns makes an INSERT easier to read and keeps it working if someone later adds a column to the table, so it is the habit to build.',
          code: L('CREATE TABLE task (title text, done boolean DEFAULT false, minutes int);', "INSERT INTO task (minutes, title) VALUES (15, 'Call Sam');", 'SELECT * FROM task;'),
          verify: { output: 'Call Sam|f|15' },
        },
        {
          kind: 'explain',
          title: 'Rules on columns',
          text: 'A column can carry rules, called constraints, that the database enforces on every INSERT. `NOT NULL` means a value is required, so NULL is refused. `PRIMARY KEY` marks the column that identifies each row: its values must be unique and never NULL, so two members can\'t share id 1. A rule turns bad data into an error instead of storing it. In the example, the member gets id 1, the email given, and active true from its default.',
          code: L('CREATE TABLE member (id int PRIMARY KEY, email text NOT NULL, active boolean DEFAULT true);', "INSERT INTO member (id, email) VALUES (1, 'ada@example.com');", 'SELECT * FROM member;'),
          verify: { output: '1|ada@example.com|t' },
        },
        {
          kind: 'explain',
          title: 'Changing your mind',
          text: '`DROP TABLE name` deletes a table and all its rows, and there is no undo; it reports DROP. While you are learning, deleting a table and creating it again with different columns is fine, as the example does with `scratch`. With real data you would change the table in place instead, which a later chapter covers. The final SELECT shows the new, empty table: it has two columns now, n and note, and (no rows).',
          code: L('CREATE TABLE scratch (n int);', 'DROP TABLE scratch;', 'CREATE TABLE scratch (n int, note text);', 'SELECT * FROM scratch;'),
          verify: { output: '' },
        },
        {
          kind: 'watch',
          text: 'Run the statements one at a time and watch the table grow: CREATE, then INSERT 1 three times, then the table. The third row was inserted with only a title, so `done` got its default (f) and `minutes`, which has no default, shows NULL.',
        },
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

export default entries;
