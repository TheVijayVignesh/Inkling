// Splits a SQL script into statements without parsing it: semicolons end statements except inside comments, quoted
// strings/identifiers and dollar-quoted bodies ($$ … $$, $fn$ … $fn$). Shared by the app's SQL console
// (src/lib/runner/sql.worker.ts), the symbol indexer (scripts/indexing/content-index.mjs) and content/tools/pglite-psql.mjs.
// Also tells pg_dump-style restore scripts apart (isRestoreScript).

/**
 * [startOffset, endOffset] (inclusive, end at the ';' or the last character) of each statement.
 * @param {string} text
 * @returns {[number, number][]}
 */
export function sqlStatements(text) {
  const out = [];
  let start = -1;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '-' && text[i + 1] === '-') {
      i = text.indexOf('\n', i);
      if (i < 0) break;
      continue;
    }
    if (c === '/' && text[i + 1] === '*') {
      i = text.indexOf('*/', i + 2) + 1;
      if (i <= 0) break;
      continue;
    }
    if (start < 0 && !/\s/.test(c)) start = i;
    if (c === "'" || c === '"') {
      const j = text.indexOf(c, i + 1);
      i = j < 0 ? text.length : j;
      continue;
    }
    if (c === '$') {
      const tag = /^\$[A-Za-z_]*\$/.exec(text.slice(i));
      if (tag) {
        const j = text.indexOf(tag[0], i + tag[0].length);
        i = j < 0 ? text.length : j + tag[0].length - 1;
        continue;
      }
    }
    if (c === ';' && start >= 0) {
      let end = i;
      if (copyFromStdin(text.slice(start, i + 1))) {
        // psql reads the rows that follow up to a line holding only \. as part of the statement.
        const m = /\n\\\.[ \t]*(?:\r?\n|$)/.exec(text.slice(i));
        end = m ? i + m.index + 2 : text.length - 1;
        i = end;
      }
      out.push([start, end]);
      start = -1;
    }
  }
  if (start >= 0 && text.slice(start).trim()) out.push([start, text.length - 1]);
  return out;
}

/**
 * Whether a script is a pg_dump-style restore: its search_path is emptied with set_config, as pg_dump's plain output
 * does. A dump creates a function before the tables its body reads, and pg_dump relies on the `SET
 * check_function_bodies = false` it prints in the header (psql runs that line); a copy without the header, like the
 * graphile-worker schema in the tests of sql-boss-worker-611, only runs with function bodies left unchecked.
 * @param {string} text
 */
export function isRestoreScript(text) {
  return /pg_catalog\.set_config\(\s*'search_path'\s*,\s*''\s*,\s*false\s*\)/i.test(text);
}

/**
 * A `COPY … FROM stdin;` statement with its rows (as sqlStatements returns it, ending at the `\.` line) as the SQL to send,
 * reading from PGlite's blob device, and the rows to give it; null for any other statement.
 * @param {string} statement
 * @returns {{ sql: string, data: string } | null}
 */
export function copyFromStdin(statement) {
  const semi = statement.indexOf(';');
  const head = semi < 0 ? statement : statement.slice(0, semi);
  if (!/^\s*COPY\b/i.test(head) || !/\bFROM\s+STDIN\b/i.test(head)) return null;
  const rest = semi < 0 ? '' : statement.slice(semi + 1).replace(/^[ \t]*\r?\n/, '');
  const end = /(^|\n)\\\.[ \t]*$/.exec(rest);
  return { sql: `${head.replace(/\bFROM\s+STDIN\b/i, "FROM '/dev/blob'")};`, data: end ? rest.slice(0, end.index + end[1].length) : rest };
}
