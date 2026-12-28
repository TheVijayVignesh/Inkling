import type { FileSymbols } from '../../src/lib/types';
export const isRustFile: (file: string) => boolean;
/** Indexes the `.rs` files of a repo together (`mod` declarations and `use` paths resolve between them); other files are ignored. Synchronous (the Lezer Rust grammar). */
export function indexRustFiles(files: Record<string, string>): Record<string, FileSymbols>;
