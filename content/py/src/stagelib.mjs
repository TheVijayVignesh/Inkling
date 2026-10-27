// Shared helpers for the Python track's Stage 2 and Stage 3 sources (src/stage2|stage3/*.mjs). Not a source itself: it lives
// outside the stage folders so the stage build does not load it.
import { readFileSync } from 'node:fs';

/** The text of a repo file, for building variants of it (replace one line, keep the rest). */
export const repoFile = (repoId, path) => readFileSync(new URL(`../repos/${repoId}/files/${path}`, import.meta.url), 'utf8');

/** A driver `main.py`: the import lines, then the body (statements at module level). */
export const prog = (imports, body) => `${imports.trim()}\n\n${body.trim()}\n`;

/**
 * A check spec that replaces the repo's `main.py` by a driver and expects `output` (plus any other spec fields: `error`, `exit`,
 * `stderr`, `args`, more `files`). `output` undefined means the check states no stdout.
 */
export const drv = (imports, body, output, extra = {}) => {
  const { files = {}, ...rest } = extra;
  return { ...rest, files: { 'main.py': prog(imports, body), ...files }, ...(output !== undefined && { output }) };
};

/** Run a unittest module of the repo (`tests/test_x.py`): unittest writes its report to stderr, the time varies, so state a substring. The repo's own run.args are dropped (unittest would read them as test names). */
export const unit = (entry, extra = {}) => ({ entry, args: [], stderr: 'OK', ...extra });

const indentOf = (line) => /^\s*/.exec(line)[0];

/**
 * A trace probe: after a function's opening lines (the text `defText` as it occurs once in the file, indentation included, ending
 * in the colon; one or more lines), print `@@trace name` at body level. The mark appears the first time the body runs
 * (for a generator: at the first `next`).
 */
export const probe = (file, defText, name) => ({
  file,
  from: `${defText}\n`,
  to: `${defText}\n${indentOf(defText)}    print("@@trace ${name}")\n`,
});

/** A trace probe placed before a statement (`stmt`, with its indentation, occurs once in the file). */
export const probeBefore = (file, stmt, name) => ({ file, from: `${stmt}\n`, to: `${indentOf(stmt)}print("@@trace ${name}")\n${stmt}\n` });

/** `import sys` plus the repo root on the path, for a driver that lives in tests/. */
export const ROOT_PATH = 'import sys\nfrom pathlib import Path\n\nsys.path.insert(0, str(Path(__file__).resolve().parent.parent))';

/** Like `drv`, but the driver is a new file `entry` (the repo's own main.py stays, so a driver can import from it). */
export const drvAt = (entry, imports, body, output, extra = {}) => {
  const { files = {}, ...rest } = extra;
  return { ...rest, entry, files: { [entry]: prog(imports, body), ...files }, ...(output !== undefined && { output }) };
};
