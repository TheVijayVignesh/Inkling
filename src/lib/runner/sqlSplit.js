// Splits a SQL script into statements without parsing it: semicolons end statements except inside comments, quoted
// strings/identifiers and dollar-quoted bodies ($$ … $$, $fn$ … $fn$). Shared by the app's SQL console
// (src/lib/runner/sql.worker.ts), the symbol indexer (scripts/content-index.mjs) and content/tools/pglite-psql.mjs.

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
      out.push([start, i]);
      start = -1;
    }
  }
  if (start >= 0 && text.slice(start).trim()) out.push([start, text.length - 1]);
  return out;
}
