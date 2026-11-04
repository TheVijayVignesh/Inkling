// Type-checks React track TypeScript for content keys: the files (paths as in a check) are compiled in memory by the TypeScript
// compiler the repo already uses (devDependency `typescript`) against @types/react 19.3 and @types/react-dom 19.3, with the
// settings of a Vite React + TS project (strict, jsx: react-jsx, moduleResolution bundler). Running code never type-checks
// (sucrase only strips types, as Vite's esbuild does), so a claim like "this does not compile" is verified here.
//   typeErrors(files) → [{ file, line, code: 'TS2322', message }]   (an empty array: the files type-check)
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OPTIONS = {
  strict: true,
  noEmit: true,
  jsx: ts.JsxEmit.ReactJSX,
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ['lib.es2023.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
  types: ['react', 'react-dom'],
  typeRoots: [join(ROOT, 'node_modules', '@types')],
  skipLibCheck: true,
  allowImportingTsExtensions: true,
  noUnusedLocals: false,
  isolatedModules: true,
};

export function typeErrors(files) {
  const base = join(ROOT, 'content', 'tools', '.tmp-types');
  const virtual = new Map(Object.entries(files).map(([p, text]) => [join(base, p), text]));
  const host = ts.createCompilerHost(OPTIONS);
  const getSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (name, lang, ...rest) => (virtual.has(name) ? ts.createSourceFile(name, virtual.get(name), lang, true) : getSourceFile(name, lang, ...rest));
  const fileExists = host.fileExists.bind(host);
  host.fileExists = (name) => virtual.has(name) || fileExists(name);
  const readFile = host.readFile.bind(host);
  host.readFile = (name) => virtual.get(name) ?? readFile(name);
  host.getCurrentDirectory = () => ROOT;
  const roots = [...virtual.keys()].filter((p) => /\.(tsx?|jsx?)$/.test(p));
  const program = ts.createProgram(roots, { ...OPTIONS, allowJs: true }, host);
  return ts
    .getPreEmitDiagnostics(program)
    .filter((d) => d.file && virtual.has(d.file.fileName))
    .map((d) => ({
      file: d.file.fileName.slice(base.length + 1),
      line: d.file.getLineAndCharacterOfPosition(d.start ?? 0).line + 1,
      code: `TS${d.code}`,
      message: ts.flattenDiagnosticMessageText(d.messageText, ' '),
    }));
}
