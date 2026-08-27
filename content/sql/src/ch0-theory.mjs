// Chapter 0 theory (M10 follow-up) for SQL: an introduction before each warm-up guess, deeper explanation parts before
// "Watch it run", and further reading. Written against the PostgreSQL documentation (tutorial and reference, links
// checked 2026-10-14); every code sample runs on PostgreSQL in the build.
const L = (...lines) => lines.join('\n');
const pg = (page, title) => ({ title: `PostgreSQL docs: ${title}`, url: `https://www.postgresql.org/docs/current/${page}.html` });

export default {
  'sql-tables': {
    intro: {
      title: 'What a database is',
      text: 'Almost every app keeps data that must survive a restart and be shared by many users: accounts, orders, messages. A database is the program that stores it safely and answers questions about it. PostgreSQL is a relational database: it keeps data in tables, much like spreadsheets with strict rules. SQL (Structured Query Language) is the language you use to create tables, put data in and ask questions; each command you send is called a statement.',
      code: L('CREATE TABLE greeting (message text);', "INSERT INTO greeting VALUES ('Hello, database!');", 'SELECT message FROM greeting;'),
    },
    more: [
      {
        title: 'Reading a statement',
        text: 'SQL keywords such as SELECT and FROM are not case sensitive; by convention they are written in capitals so they stand out from table and column names. Every statement ends with a semicolon. Line breaks and spaces don\'t matter, so long statements are split over several lines to stay readable.',
        code: L('select * from pg_catalog.pg_tables', 'where schemaname = \'pg_catalog\'', 'limit 0;'),
      },
      {
        title: 'Types keep data honest',
        text: 'Unlike a spreadsheet cell, a column only accepts values of its type. Common types: `text` for words, `int` for whole numbers, `numeric(p, s)` for exact decimals such as prices, `boolean` for true/false, `date` and `timestamptz` for dates and times. Putting text into an `int` column is refused with an error.',
        code: L('CREATE TABLE event (title text, seats int, price numeric(6,2), online boolean, starts date);', "INSERT INTO event VALUES ('Workshop', 20, 15.50, true, '2026-11-02');", 'SELECT * FROM event;'),
      },
    ],
    sources: [pg('tutorial-concepts', 'Concepts'), pg('tutorial-table', 'Creating a New Table')],
  },
  'sql-first-select': {
    intro: {
      title: 'Asking questions with SELECT',
      text: 'A query is a question you ask the database, and SELECT is how every query starts. You say which columns you want and FROM which table; the database reads the table row by row and answers with a new table holding just what you asked for. Reading never changes the data, so you can experiment with SELECT freely.',
      code: L('CREATE TABLE fruit (name text, color text);', "INSERT INTO fruit VALUES ('apple', 'red'), ('banana', 'yellow');", 'SELECT name FROM fruit;'),
    },
    more: [
      {
        title: 'The parts of a SELECT',
        text: 'Read `SELECT name, price FROM menu` as: from the table `menu`, for each row, give me `name` and `price`. The list after SELECT is the select list; each entry is a column name or an expression. FROM names where the rows come from. Later lessons add WHERE (which rows), ORDER BY (in what order) and LIMIT (how many).',
      },
      {
        title: 'Naming results with AS',
        text: 'A computed column gets a made-up name such as `?column?`. Give it a proper one with `AS name`. Use plain lower-case names without spaces; a name with spaces needs double quotes every time you use it.',
        code: L('CREATE TABLE item (name text, price int, qty int);', "INSERT INTO item VALUES ('pen', 2, 5);", 'SELECT name, price * qty AS line_total FROM item;'),
      },
    ],
    sources: [pg('tutorial-select', 'Querying a Table'), pg('queries-select-lists', 'Select Lists')],
  },
  'sql-where': {
    intro: {
      title: 'Picking the rows you want',
      text: 'Real tables hold thousands of rows, and most questions are about a few of them: orders from today, users in Oslo, products under 10 EUR. WHERE adds a condition to a query. The database tests the condition on every row and keeps only the rows where it is true. Conditions are built from comparisons (`=`, `<>`, `<`, `>`, `<=`, `>=`) joined with AND, OR and NOT.',
      code: L('CREATE TABLE product (name text, price int);', "INSERT INTO product VALUES ('mug', 8), ('lamp', 40), ('pen', 2);", 'SELECT name FROM product WHERE price < 10;'),
    },
    more: [
      {
        title: 'Equals is a single =',
        text: 'In SQL, `=` compares (unlike JavaScript\'s `===`), and `<>` means not equal (`!=` also works). Text values go in single quotes and comparisons are case sensitive: `\'Oslo\' = \'oslo\'` is false. Use `lower(city) = \'oslo\'` when case shouldn\'t matter.',
        code: L("SELECT 'Oslo' = 'Oslo' AS same, 'Oslo' = 'oslo' AS case_matters, lower('Oslo') = 'oslo' AS folded;"),
      },
      {
        title: 'Ranges with BETWEEN',
        text: '`x BETWEEN a AND b` is short for `x >= a AND x <= b`: both ends are included. It works for numbers, text and dates.',
        code: L('CREATE TABLE product (name text, price int);', "INSERT INTO product VALUES ('mug', 8), ('lamp', 40), ('pen', 2), ('cup', 10);", 'SELECT name FROM product WHERE price BETWEEN 8 AND 10;'),
      },
    ],
    sources: [pg('functions-comparison', 'Comparison Functions and Operators'), pg('functions-matching', 'Pattern Matching (LIKE)')],
  },
  'sql-order-limit': {
    intro: {
      title: 'Rows come back in no particular order',
      text: 'A table is a set of rows, not a list, so unless you ask for an order, the database returns rows in whatever order is quickest for it, which can change as data changes. Whenever order matters, such as "newest first" or "cheapest first", say so with ORDER BY. When you only want the first few rows of that order, add LIMIT.',
      code: L('CREATE TABLE score (player text, points int);', "INSERT INTO score VALUES ('ann', 7), ('bo', 12), ('cy', 9);", 'SELECT player, points FROM score ORDER BY points DESC;'),
    },
    more: [
      {
        title: 'How values sort',
        text: 'Numbers sort by size, dates from earliest to latest, and text by its characters, where upper-case letters may sort before lower-case ones depending on the database\'s collation. ASC (the default) means smallest first and DESC largest first; each sort column can have its own direction.',
        code: L('CREATE TABLE task (title text, due date, priority int);', "INSERT INTO task VALUES ('b', '2026-01-02', 1), ('a', '2026-01-02', 2), ('c', '2026-01-01', 1);", 'SELECT title FROM task ORDER BY due ASC, priority DESC;'),
      },
      {
        title: 'Pages of results',
        text: 'LIMIT n keeps n rows; OFFSET k skips k rows first. Together they show a page of results: page 2 of 10-row pages is `LIMIT 10 OFFSET 10`. Paging only works reliably when the order has no ties.',
        code: L('CREATE TABLE n (x int);', 'INSERT INTO n SELECT generate_series(1, 7);', 'SELECT x FROM n ORDER BY x LIMIT 3 OFFSET 3;'),
      },
    ],
    sources: [pg('queries-order', 'Sorting Rows (ORDER BY)'), pg('queries-limit', 'LIMIT and OFFSET')],
  },
  'sql-counting': {
    intro: {
      title: 'Summaries instead of rows',
      text: 'Many questions want one number, not a list: how many orders came in today, what was the total, what is the average rating? Aggregate functions answer them. They read a whole column, or all the rows a WHERE kept, and return a single summary value. The five you will use most are COUNT, SUM, AVG, MIN and MAX.',
      code: L('CREATE TABLE rating (stars int);', 'INSERT INTO rating VALUES (5), (3), (4);', 'SELECT COUNT(*) AS ratings, AVG(stars) AS average FROM rating;'),
    },
    more: [
      {
        title: 'Rounding an average',
        text: 'AVG of whole numbers keeps many decimal places. `round(value, 1)` rounds to one decimal place, which is usually what you want to show.',
        code: L('CREATE TABLE rating (stars int);', 'INSERT INTO rating VALUES (5), (3), (4), (4);', 'SELECT AVG(stars), round(AVG(stars), 1) FROM rating;'),
      },
      {
        title: 'Counting distinct values',
        text: '`COUNT(DISTINCT column)` counts how many different values a column has, ignoring repeats: how many different customers ordered, not how many orders there were.',
        code: L('CREATE TABLE orders (customer text);', "INSERT INTO orders VALUES ('ann'), ('bo'), ('ann');", 'SELECT COUNT(*) AS orders, COUNT(DISTINCT customer) AS customers FROM orders;'),
      },
    ],
    sources: [pg('tutorial-agg', 'Aggregate Functions (tutorial)'), pg('functions-aggregate', 'Aggregate Functions (reference)')],
  },
  'sql-create-insert': {
    intro: {
      title: 'Designing a table',
      text: 'Before data can be stored, it needs a table to live in. CREATE TABLE describes the table: its name, and for each column a name and a type. Think about what one row represents (one task, one book, one customer) and which facts about it you need. INSERT then adds rows. Together they are the "write" side of SQL; SELECT is the "read" side.',
      code: L('CREATE TABLE book (title text, author text, pages int);', "INSERT INTO book VALUES ('Dune', 'Frank Herbert', 412);", 'SELECT * FROM book;'),
    },
    more: [
      {
        title: 'Rules on columns',
        text: 'A column can carry rules called constraints. `NOT NULL` means a value is required. `DEFAULT x` gives a value when an INSERT leaves the column out. `PRIMARY KEY` marks the column that identifies each row: it must be unique and not empty. Rules let the database refuse bad data instead of storing it.',
        code: L('CREATE TABLE member (id int PRIMARY KEY, email text NOT NULL, active boolean DEFAULT true);', "INSERT INTO member (id, email) VALUES (1, 'ada@example.com');", 'SELECT * FROM member;'),
      },
      {
        title: 'Changing your mind',
        text: '`DROP TABLE name` deletes a table and all its rows, and there is no undo. While learning, recreating a table is fine; with real data, you would change it with ALTER TABLE instead (Chapter 3).',
        code: L('CREATE TABLE scratch (n int);', 'DROP TABLE scratch;', 'CREATE TABLE scratch (n int, note text);', 'SELECT * FROM scratch;'),
      },
    ],
    sources: [pg('tutorial-table', 'Creating a New Table'), pg('tutorial-populate', 'Populating a Table With Rows'), pg('dml-insert', 'Inserting Data')],
  },
};
