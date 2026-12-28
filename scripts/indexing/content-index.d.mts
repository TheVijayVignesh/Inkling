import type { SymbolIndex } from '../../src/lib/types';
export interface HandSymbol {
  file: string;
  name: string;
  kind: string;
  range: [number, number];
  parent?: string;
  exported?: boolean;
}
export function buildContentIndex(files: Record<string, string>, hand?: HandSymbol[]): SymbolIndex & Record<string, any>;
export function innermostAt(index: SymbolIndex, file: string, line: number): string | undefined;
