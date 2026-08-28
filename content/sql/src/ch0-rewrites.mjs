// Fuller explanations for the Chapter 0 parts (M10 follow-up). Keyed by concept, then by the part's title; the code
// samples stay as they are. Facts follow the PostgreSQL documentation (tutorial and reference).
export default {
  'sql-tables': {
    'Columns have names and types':
      'Creating a table means deciding its columns. Each column gets a name and a data type, and the type is a promise about every value that column will ever hold. `text` holds text of any length; `int` holds whole numbers; `numeric(5,2)` holds exact decimals with up to 5 digits, 2 of them after the point, so prices like 123.45. Names are usually lower case with underscores (`unit_price`). The database checks every value against its column type when it is stored and refuses ones that don\'t fit.',
    'Rows are the data':
      'Where columns describe what kind of facts the table records, rows are the facts themselves. Each row describes one thing (one book, one pet, one order) and holds exactly one value for each column. A row has no meaning on its own position: there is no "row 3" in SQL, only rows you find by their values. A table can hold a handful of rows or many millions; the same queries work either way, which is a large part of why databases are useful.',
    'Every answer is a table':
      'Every query returns a result set: rows and columns, just like a table, even when the answer is a single value (one row, one column). The example asks two questions. The first returns a one-column table of names, and the second a one-row, one-column table holding the count. Because results are tables, queries can be combined: later you will feed the result of one query into another. The original tables are never changed by asking questions.',
  },
  'sql-first-select': {
    'Pick columns':
      'The list after SELECT says which columns you want, separated by commas, in the order they should appear in the result. FROM says which table to read. The database goes through every row of the table and, for each one, picks out just those columns, so `SELECT dish FROM menu` returns one row per dish. `SELECT *` means "all columns, in the table\'s order"; it is handy for a quick look, but naming the columns you need is clearer and keeps working if columns are added later.',
    'Compute per row':
      'A SELECT list entry can be an expression instead of a plain column: `price * 2`, `price + 1`, even text functions such as `upper(dish)`. The database evaluates the expression separately for every row, using that row\'s own values, so each dish gets its own doubled price. The arithmetic operators are the familiar `+ - * /`; dividing two whole numbers drops the remainder (`7 / 2` is 3), so use a decimal (`7 / 2.0`) when you need one. `AS` names the computed column.',
  },
  'sql-where': {
    'Keep the rows that pass':
      'WHERE comes after FROM and holds a condition: an expression that is true or false for each row. The database checks every row of the table; rows where it is true go into the result, the others are skipped. Nothing is deleted: WHERE only filters what this query returns. Columns you test in WHERE don\'t have to be in the SELECT list, so you can filter by country and still show only the city. `<>` means "not equal", so `days <> 4` keeps every trip that isn\'t exactly 4 days.',
    'AND, OR and parentheses':
      'Combine conditions with AND (both must be true) and OR (at least one must be true); NOT flips a condition. AND binds more tightly than OR, so `a OR b AND c` means `a OR (b AND c)`. That often isn\'t what you meant: "trips to Portugal or France lasting more than 3 days" needs parentheses, `(country = \'PT\' OR country = \'FR\') AND days > 3`. Without them, every Portuguese trip would be included regardless of length. Whenever you mix AND and OR, add parentheses.',
    'IN and LIKE':
      '`x IN (a, b, c)` is true when `x` equals any value in the list: a shorter way to write `x = a OR x = b OR x = c`. `LIKE` compares text against a pattern with two wildcards: `%` matches any number of characters (including none) and `_` matches exactly one. So `\'L%\'` is "starts with L", `\'%on\'` is "ends with on" and `\'_yon\'` is four letters ending in yon. LIKE is case sensitive in PostgreSQL; `ILIKE` ignores case.',
    'Ranges with BETWEEN':
      '`x BETWEEN a AND b` is shorthand for `x >= a AND x <= b`, so both ends are included: prices 8, 9 and 10 all match `BETWEEN 8 AND 10`. It works on anything that can be ordered: numbers, dates (`created BETWEEN \'2026-01-01\' AND \'2026-01-31\'`) and text (alphabetical order). The smaller value must come first; `BETWEEN 10 AND 8` matches nothing. `NOT BETWEEN` selects everything outside the range.',
  },
  'sql-order-limit': {
    Sorting:
      '`ORDER BY column` sorts the result by that column: numbers from small to large, dates from earliest to latest, text alphabetically. That direction is called ascending (`ASC`, the default); add `DESC` for descending, largest or latest first. ORDER BY comes after WHERE, so you sort only the rows that passed the filter. You can sort by a column you don\'t show, or by an expression such as `price * qty`.',
    'Breaking ties':
      'When two rows have the same value in the sort column, ORDER BY alone doesn\'t decide which comes first, and the database may return them in either order, even differently from one run to the next. List more columns to break ties: `ORDER BY minutes, name` sorts by minutes, and only rows with equal minutes are then sorted by name. Each column can have its own direction, as in `ORDER BY minutes DESC, name`. For a fully predictable order, end with a column that is unique, such as an id.',
    'LIMIT keeps the first rows':
      '`LIMIT n` keeps only the first n rows of the result and is always the last clause. The database applies the clauses in a fixed order: FROM picks the table, WHERE filters rows, ORDER BY sorts them, and LIMIT cuts the list. So `WHERE team = \'red\' ORDER BY minutes LIMIT 1` means: of the red team, sorted fastest first, keep one row, which answers "who was the fastest red runner?". Writing the clauses in a different order is a syntax error.',
  },
  'sql-counting': {
    'Many rows, one value':
      'An aggregate function turns a column of many values into one. `COUNT(*)` counts the rows; `SUM(col)` adds the values up; `AVG(col)` gives their average; `MIN(col)` and `MAX(col)` find the smallest and largest. Without GROUP BY (Chapter 2), an aggregate query always returns exactly one row, however many rows the table has. You can put several aggregates in one SELECT, separated by commas, and get them all in that single row.',
    'WHERE comes first':
      'The database applies WHERE before the aggregates: first it keeps only the rows that pass the condition, then the aggregate summarises what is left. So `SELECT COUNT(*) FROM sale WHERE item = \'tea\'` counts tea sales only, and `SUM(qty) ... WHERE price < 4` adds up only the cheaper items. This is how one function answers many different questions. If no row passes, COUNT gives 0, while SUM, AVG, MIN and MAX give NULL (no value).',
    'Aggregating a calculation':
      'The argument of an aggregate can be any expression, worked out per row first. `SUM(qty * price)` multiplies quantity by price for each sale and then adds those line totals together, which gives the revenue. The same pattern answers many business questions: total weight, total time, average order value. `AS` gives the summary a readable name. Note the difference from `SUM(qty) * SUM(price)`, which multiplies two totals and gives a meaningless number.',
  },
  'sql-create-insert': {
    'Make the table':
      'The statement has the table name and then, in parentheses, one entry per column: a name and a type, separated by commas. A column can also have a default, the value used whenever an INSERT doesn\'t provide one: `done boolean DEFAULT false` means new tasks start not done. Without a DEFAULT, a missing value is stored as NULL, meaning "unknown". Creating a table that already exists is an error, so scripts often start by creating everything in a fresh database.',
    'Add rows':
      '`INSERT INTO table VALUES (...)` adds rows. Each pair of parentheses is one row, with one value per column in the order the columns were created, and one INSERT can add several rows separated by commas. Text values go in single quotes, numbers don\'t. If the number of values doesn\'t match the number of columns, or a value has the wrong type, the whole INSERT is rejected and no rows are added. The database then reports how many rows were added.',
    'Name the columns':
      'Listing the columns after the table name, `INSERT INTO task (minutes, title)`, changes how values are matched: they now go to those columns in that order, whatever the table\'s own order is. Any column you leave out of the list gets its default, or NULL if it has none, which is how `done` becomes false here. Naming the columns makes an INSERT easier to read and keeps it working if someone later adds a column to the table, so it is the recommended habit.',
  },
};
