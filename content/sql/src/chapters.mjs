// Stage 1 chapters (M10) and the concept order; see content/js/src/chapters.mjs for the format.
export const chapters = [
  { n: 0, title: 'First queries', blurb: 'Read data before you design it: your first SELECT to your first table.' },
  { n: 1, title: 'Querying well', blurb: 'The precise version of Chapter 0: NULL, types, time.' },
  { n: 2, title: 'Combining data', blurb: 'Many tables and many rows, one answer.' },
  { n: 3, title: 'Designing data', blurb: 'Keys, constraints and changing data, now that the queries make sense.' },
  { n: 4, title: 'PostgreSQL in production', blurb: 'Correct and fast with real traffic and real applications.' },
];

export const concepts = [
  { id: 'sql-tables', chapter: 0, new: true, title: 'Tables, rows, and columns', prerequisites: [] },
  { id: 'sql-first-select', chapter: 0, new: true, title: 'Your first SELECT … FROM', prerequisites: ['sql-tables'] },
  { id: 'sql-where', chapter: 0, new: true, title: 'WHERE with AND, OR, IN, and LIKE', prerequisites: ['sql-first-select'] },
  { id: 'sql-order-limit', chapter: 0, new: true, title: 'ORDER BY and LIMIT', prerequisites: ['sql-first-select'] },
  { id: 'sql-counting', chapter: 0, new: true, title: 'Counting with COUNT, SUM, and AVG', prerequisites: ['sql-where'] },
  { id: 'sql-create-insert', chapter: 0, new: true, title: 'Make a table: CREATE TABLE and INSERT', prerequisites: ['sql-tables'] },

  { id: 'sql-select', chapter: 1, prerequisites: [], buildsOn: ['sql-first-select'] },
  { id: 'sql-filter', chapter: 1, buildsOn: ['sql-where', 'sql-order-limit'] },
  { id: 'sql-null', chapter: 1 },
  { id: 'sql-expressions', chapter: 1 },
  { id: 'sql-time', chapter: 1 },

  { id: 'sql-aggregate', chapter: 2, buildsOn: ['sql-counting'] },
  { id: 'sql-joins', chapter: 2, prerequisites: ['sql-select'] },
  { id: 'sql-join-patterns', chapter: 2 },
  { id: 'sql-subqueries', chapter: 2 },
  { id: 'sql-set-ops', chapter: 2 },
  { id: 'sql-cte', chapter: 2 },
  { id: 'sql-windows', chapter: 2 },

  { id: 'sql-relations', chapter: 3, prerequisites: ['sql-joins'], buildsOn: ['sql-tables'] },
  { id: 'sql-constraints', chapter: 3, buildsOn: ['sql-create-insert'] },
  { id: 'sql-dml', chapter: 3 },
  { id: 'sql-views', chapter: 3 },
  { id: 'sql-jsonb', chapter: 3 },
  { id: 'sql-migrations', chapter: 3 },

  { id: 'sql-transactions', chapter: 4 },
  { id: 'sql-locks', chapter: 4 },
  { id: 'sql-indexes', chapter: 4 },
  { id: 'sql-routines', chapter: 4 },
  { id: 'sql-rls', chapter: 4 },
  { id: 'sql-app', chapter: 4 },
  { id: 'sql-internals', chapter: 4, new: true, title: 'Under the hood: planner, row versions, WAL, locks', prerequisites: ['sql-indexes', 'sql-locks'], buildsOn: ['sql-transactions'] },
  { id: 'sql-internals-2', chapter: 4, new: true, title: 'Under the hood II: index types, plan caching, partitions, search, collation, definer functions', prerequisites: ['sql-internals', 'sql-indexes'], buildsOn: ['sql-routines'] },
];
