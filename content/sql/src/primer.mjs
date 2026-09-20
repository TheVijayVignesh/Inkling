// Primer (2026-10-14): reading before lesson 1 of the SQL track, for someone who has never used a database. Explain
// pages, then self-checks (never scored), then a recap; every SQL sample runs on PostgreSQL in build-stage1.mjs.
// Facts follow the PostgreSQL tutorial (links below, checked 2026-10-14).
const L = (...lines) => lines.join('\n');
const explain = (title, text, code, verify) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(verify ? { verify } : {}) });
const check = (prompt, code, choices, correct, output, reveal) => ({ kind: 'selfcheck', prompt, code, choices, correct, reveal, verify: { checks: [{ sql: code, output }] } });

const shop = L(
  'CREATE TABLE customer (id int, name text);',
  'CREATE TABLE purchase (customer_id int, item text);',
  "INSERT INTO customer VALUES (1, 'Ana'), (2, 'Ben');",
  "INSERT INTO purchase VALUES (1, 'lamp'), (1, 'pen'), (2, 'mug');",
  'SELECT * FROM purchase WHERE customer_id = 1;',
);

export default {
  id: 'sql-primer',
  title: 'What databases do',
  blurb: 'Before the first lesson: why apps keep data in a database, how tables and keys organise it, how you ask for it in SQL, and how the SQL lessons in this app work. No experience needed.',
  minutes: 15,
  steps: [
    explain(
      'Why apps need a database',
      'Almost every app remembers things: accounts, orders, messages, scores. That data must survive when the app restarts, be shared by everyone using the app at once, and stay correct when two people change it at the same moment. Keeping it in ordinary files would make all of that hard. A database is a program built for exactly this job: it stores data safely on disk, lets many users read and change it at the same time, and answers questions about it quickly, even when there are millions of records.',
    ),
    explain(
      'The database server and its clients',
      'PostgreSQL, the database this track uses, works as a server: a program that manages the database files and does the work. Other programs, called clients, connect to it and send it requests: a web app, a reporting tool, or a person typing commands. The server carries out each request and sends back the result. In this app, a complete PostgreSQL database runs inside your browser (a version called PGlite), and every example starts with a fresh, empty database, so you can experiment freely.',
    ),
    explain(
      'Data lives in tables',
      'A database keeps data in tables. A table looks like a spreadsheet: it has named columns, and each row is one record, such as one customer, with one value in each column. Unlike a spreadsheet, the rules are strict: every column has a type, such as text or whole number, and the database refuses a value of the wrong type. In the example, the table `customer` has the columns id and name and holds two rows. You will create tables yourself in Chapter 0.',
      L('CREATE TABLE customer (id int, name text);', "INSERT INTO customer VALUES (1, 'Ana'), (2, 'Ben');", 'SELECT * FROM customer;'),
      { output: '1|Ana\n2|Ben' },
    ),
    explain(
      'Tables refer to each other',
      'Real data is spread over several tables that point at each other. Rather than copying Ana\'s name into every purchase, each purchase stores her id in a column `customer_id`. The id is a key: a value that identifies exactly one row. Each fact is then stored once, and changing Ana\'s name changes it everywhere. This idea gives PostgreSQL its family name, relational database. The example asks for customer 1\'s purchases: lamp and pen. Chapter 2 shows how to combine tables in one answer.',
      shop,
      { output: '1|lamp\n1|pen' },
    ),
    explain(
      'SQL: say what you want',
      'You talk to the database in SQL. Each command is a statement, ending in a semicolon. SQL is declarative: you describe the result you want, and the database works out how to get it. `SELECT name FROM customer WHERE id = 2` says "the name of customer 2"; it doesn\'t say which rows to read first or how to search. That is why a short query can answer a big question, and why the same query keeps working when the table grows from ten rows to ten million.',
      L('CREATE TABLE customer (id int, name text);', "INSERT INTO customer VALUES (1, 'Ana'), (2, 'Ben');", 'SELECT name FROM customer WHERE id = 2;'),
      { output: 'Ben' },
    ),
    explain(
      'Kinds of statement',
      'The statements you will meet fall into a few families. Some define structure: `CREATE TABLE` makes a table and `DROP TABLE` removes one. Some change data: `INSERT` adds rows, `UPDATE` changes them and `DELETE` removes them. And `SELECT` asks a question: it reads data and never changes it. Most of your time goes into SELECT, so Chapter 0 starts with reading data and comes to creating tables at the end, even though every example already uses CREATE TABLE and INSERT to set up its data.',
    ),
    explain(
      'Reading an example',
      'Every SQL example in this course is a short script that sets up its own data and then asks a question. Read it in order: CREATE TABLE makes an empty table, INSERT puts rows in, and the SELECT at the end is the question. In "Watch it run" you run the statements one at a time and see what each reports. The first lesson explains how results are shown. In lesson text a result is written compactly, one row per line with `|` between the values, so the shop example above gives 1|lamp and 1|pen.',
    ),
    explain(
      'How SQL lessons work here',
      'SQL lessons have the same parts as all lessons: a warm-up guess that is never scored, explanations with examples you can run, Watch it run, a Watch out part with the common mistake, a recap, and then the checks, which count towards mastering the topic. Every check can be answered from what the lesson taught. In a spot-the-error check you click a line of the whole script as shown, counted from 1; where more than one line of the broken statement could be blamed, each of them is accepted. Under each lesson, the Experiment console runs your own SQL in a fresh database.',
    ),
    {
      kind: 'selfcheck',
      prompt: 'Why does a purchase store `customer_id` instead of the customer\'s name?',
      choices: ['Names are not allowed in tables', 'So each fact is stored once, and a key points at the customer\'s row', 'Numbers sort faster than names', 'SQL can\'t store text'],
      correct: 1,
      reveal: 'The id is a key that identifies one customer row. The name lives only in `customer`, so it is stored once. (Page: Tables refer to each other.)',
      verify: { reasoning: 'Relational design: rows refer to other rows by key, so each fact is stored once (PostgreSQL tutorial, Concepts and Joins).' },
    },
    check(
      'What does the final query return?',
      shop.replace('WHERE customer_id = 1', 'WHERE customer_id = 2'),
      ['lamp and pen', 'mug', 'Ben', 'Nothing'],
      1,
      '2|mug',
      'Only one purchase has customer_id 2: the mug. The query reads the purchase table, which doesn\'t hold names. (Page: Tables refer to each other.)',
    ),
    {
      kind: 'selfcheck',
      prompt: 'Which statement only reads data and never changes it?',
      choices: ['INSERT', 'SELECT', 'DELETE', 'CREATE TABLE'],
      correct: 1,
      reveal: 'SELECT asks a question. INSERT and DELETE change rows, and CREATE TABLE changes the structure. (Page: Kinds of statement.)',
      verify: { reasoning: 'PostgreSQL docs: SELECT retrieves rows; INSERT/UPDATE/DELETE modify data; CREATE TABLE defines a table.' },
    },
    {
      kind: 'selfcheck',
      prompt: 'In this app, where does the PostgreSQL database that runs your examples live?',
      choices: ['On a server shared with other learners', 'Inside your browser, fresh for each example', 'In a spreadsheet file', 'Nowhere: the answers are pre-written'],
      correct: 1,
      reveal: 'A full PostgreSQL (PGlite) runs in your browser, and each example starts with an empty database. (Page: The database server and its clients.)',
      verify: { reasoning: 'src/lib/runner/sql.worker.ts runs PGlite in the browser and builds a fresh database per run.' },
    },
    {
      kind: 'recap',
      points: [
        'A database stores data safely, shares it between users and answers questions about it.',
        'Data lives in tables of typed columns and rows; keys let rows in one table point at rows in another.',
        'SQL is declarative: you say what you want, the database works out how.',
        'CREATE makes structure, INSERT/UPDATE/DELETE change data, SELECT only reads.',
        'Each example sets up its own data in a fresh database, then asks its question.',
      ],
    },
  ],
  sources: [
    { title: 'PostgreSQL docs: Architectural Fundamentals', url: 'https://www.postgresql.org/docs/current/tutorial-arch.html' },
    { title: 'PostgreSQL docs: Concepts', url: 'https://www.postgresql.org/docs/current/tutorial-concepts.html' },
    { title: 'PostgreSQL docs: Joins Between Tables', url: 'https://www.postgresql.org/docs/current/tutorial-join.html' },
    { title: 'PostgreSQL docs: The SQL Language', url: 'https://www.postgresql.org/docs/current/tutorial-sql-intro.html' },
  ],
};
