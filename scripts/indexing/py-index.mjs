// The symbol index (SymbolIndex in src/lib/types.ts) for Python files, built with Python's own `ast` module on Pyodide
// (the runtime the learner runs, already a dependency), so it is exact: no regex scanner to drift from the language.
//
//   symbols   function   module-level `def` / `async def`
//             class      `class` (nested in a class or a function: with `parent`)
//             method     a def directly inside a class (`parent` = the class)
//             function   a def inside another def (`parent` = the enclosing def)
//             variable   a module-level assignment (`x = …`, `x: int = …`, tuple targets) and a class attribute (`parent` = the class,
//                        annotation-only dataclass fields included); not locals of a function
//             typedef    `type X = …` (PEP 695)
//             range      first decorator line (else the `def`/`class` line) to `end_lineno`
//             exported   the name does not start with `_`, or is listed in `__all__`; false inside a function
//   imports   { source, names, resolvedFile? } one entry per module (merged); `source` as written (`.mod`, `..pkg.x`, `pkg.mod`);
//             `names` are the names the import binds (`from m import a as b` gives ['a', 'b'], `import a.b` gives ['a']);
//             resolvedFile: relative imports and package imports resolved to repo files (`pkg/mod.py`, `pkg/__init__.py`), looking
//             next to the importer, in each parent directory up to the root, then by a unique path suffix (`src/pkg/mod.py`)
//   refs      every `Name` in load context and every `Attribute` load whose name is an indexed symbol or an imported name, with the
//             line and 1-based column (characters, not UTF-8 bytes) of the name; the declaring tokens are not references
// Files with a syntax error get an empty entry. Hand-listed repo.json symbols still win (scripts/indexing/content-index.mjs).
//
// buildContentIndex() is synchronous, Pyodide is not: the index runs in a worker thread that is waited for with Atomics.wait
// (the first call loads Pyodide, about 1.5 s; later calls reuse the worker). The worker never keeps the process alive.
import { MessageChannel, Worker, receiveMessageOnPort } from 'node:worker_threads';

const PY_FILE = /\.py$/;
export const isPythonFile = (file) => PY_FILE.test(file);

let worker = null;
const WAIT_MS = 120_000;

function call(files) {
  if (!worker) {
    worker = new Worker(new URL('./py-index-worker.mjs', import.meta.url));
    worker.unref();
    worker.on('error', () => {
      worker = null;
    });
    worker.on('exit', () => {
      worker = null;
    });
  }
  const sab = new SharedArrayBuffer(4);
  const flag = new Int32Array(sab);
  const { port1, port2 } = new MessageChannel();
  worker.postMessage({ files, port: port2, sab }, [port2]);
  const waited = Atomics.wait(flag, 0, 0, WAIT_MS);
  const msg = receiveMessageOnPort(port1)?.message;
  port1.close();
  if (waited === 'timed-out' || !msg) throw new Error(`the Python indexer did not answer within ${WAIT_MS / 1000} s`);
  if (msg.error) throw new Error(`Python indexer: ${msg.error}`);
  return msg.result;
}

/**
 * Indexes the `.py` files of a repo together (imports resolve between them).
 * @param {Record<string, string>} files path → source (other files are ignored)
 * @returns {Record<string, { symbols: any[], imports: any[], refs: any[] }>}
 */
export function indexPythonFiles(files) {
  const py = Object.fromEntries(Object.entries(files).filter(([f]) => isPythonFile(f)));
  return Object.keys(py).length ? call(py) : {};
}
