// Pure helpers of the in-browser clang runner (no Worker, no WASM): the exact clang command line, the nested file tree
// @yowasp/clang takes, and the mapping from a browser's WebAssembly error text to a `CTrap`. The command line is the one
// content/tools/crun.mjs uses under Node, so a program prints the same thing at build time and in the learner's browser.
import type { CRunRequest, CTrap } from './c';
import { buildArgs, entriesOf, isCppStd } from './cSupport';

/** Link limits (the spike's): 512 KiB of stack, 64 MiB of memory. Without them the defaults are 64 KiB and 4 GiB. */
export const LINK = { stackBytes: 524288, maxMemoryBytes: 67108864 } as const;

/** The full argument list for one `runClang` call: compile and link every entry into `a.out`. */
export function clangCommand(req: Pick<CRunRequest, 'std' | 'opt' | 'defines' | 'files' | 'entries'>): string[] {
  const { compiler, args } = buildArgs(req);
  return [
    compiler,
    '--target=wasm32-wasip1',
    ...args,
    `-Wl,-z,stack-size=${LINK.stackBytes}`,
    `-Wl,--max-memory=${LINK.maxMemoryBytes}`,
    ...entriesOf(req),
    '-o',
    'a.out',
    ...(isCppStd(req.std) ? [] : ['-lm']),
  ];
}

export type FileTree = { [name: string]: FileTree | string };

/** Flat `{ 'a/b.h': text }` -> nested `{ a: { 'b.h': text } }` (clang's file system wants directories as objects). */
export function fileTree(files: Record<string, string>): FileTree {
  const root: FileTree = {};
  for (const [path, text] of Object.entries(files)) {
    const parts = path.split('/');
    let node = root;
    for (const p of parts.slice(0, -1)) node = (node[p] ??= {}) as FileTree;
    node[parts[parts.length - 1]] = text;
  }
  return root;
}

/**
 * The trap a WebAssembly error message means. Chrome says "unreachable", "divide by zero" / "remainder by zero", "divide
 * result unrepresentable", "memory access out of bounds"; Safari says "Unreachable code should not be executed",
 * "Division by zero" (for % too), "Integer overflow", "Out of bounds memory access", each with an "(evaluating ...)" tail;
 * a runaway recursion is a RangeError ("Maximum call stack size exceeded" / "Out of stack space"). Anything else comes
 * back as its first line.
 */
export function trapOf(message: string | null | undefined): CTrap | string | undefined {
  if (!message) return undefined;
  if (/unreachable/i.test(message)) return 'unreachable';
  if (/(divide|division|remainder|modulo) by zero/i.test(message)) return 'integer divide by zero';
  if (/unrepresentable|integer overflow/i.test(message)) return 'integer overflow';
  if (/call stack|stack overflow|out of stack/i.test(message)) return 'stack overflow';
  if (/call_indirect|function signature mismatch|null function|table index/i.test(message)) return 'invalid indirect call';
  if (/out of bounds/i.test(message)) return 'out of bounds memory access';
  if (/memory/i.test(message)) return 'out of memory';
  return message.split('\n')[0];
}
