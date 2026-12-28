import type { FileSymbols } from '../../src/lib/types';
export const NATIVE_FILE: RegExp;
export function isNativeFile(file: string): boolean;
/** Same-length copies of the source: comments blanked (`noComments`), and string/char literal insides too (`code`). */
export function maskSource(text: string): { noComments: string; code: string };
export function indexNativeFile(file: string, text: string, ctx?: { classes?: Set<string>; namespaces?: Set<string> }): FileSymbols & { decls: Set<string>; codeAll: string };
/** Index every C/C++ file among `files` (includes, `A::f` definitions and references look at the whole set). */
export function indexNativeFiles(files: Record<string, string>): Record<string, FileSymbols>;
