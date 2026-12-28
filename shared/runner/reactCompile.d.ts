export const REACT_MODULE: RegExp;
export const SPEC: RegExp;
export class ReactTransformError extends Error {
  constructor(message: string, file: string, line?: number);
  readonly file: string;
  readonly line?: number;
}
export function transformsFor(path: string): ('jsx' | 'typescript')[];
export function transformReact(code: string, path: string): string;
export function resolvePath(from: string, spec: string): string;
export function findFile(files: Record<string, string>, path: string): string | undefined;
export function isStyleImport(spec: string): boolean;
export function cleanReactMessage(text: string): string;
export const REACT_SPECIFIERS: string[];
export function placeholderSource(name: string): string;
