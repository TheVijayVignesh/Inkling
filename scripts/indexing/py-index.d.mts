import type { FileSymbols } from '../../src/lib/types';
export const isPythonFile: (file: string) => boolean;
/** Indexes the `.py` files of a repo together (imports resolve between them); other files are ignored. Synchronous: it waits for a Pyodide worker. */
export function indexPythonFiles(files: Record<string, string>): Record<string, FileSymbols>;
