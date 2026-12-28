// The React track's source transform and module resolution, shared by the browser runner (src/lib/runner/react.ts) and the
// content tools' Node runner (content/tools/react-client.mjs), so a lesson runs the same code in both places.
// JSX and TypeScript go through sucrase (jsxRuntime 'automatic', development mode: React's jsxDEV, as `vite dev` does).
// sucrase keeps every line where it was, so an error's line in the transformed module is its line in the source.
import { transform } from 'sucrase';

/** Files the React runner transforms and links: components and modules (.jsx .tsx .js .ts .mjs). */
export const REACT_MODULE = /\.(?:jsx|tsx|js|ts|mjs)$/;
/** Import specifiers in module text: static `import … from 'x'`, bare `import 'x'`, `export … from 'x'`, dynamic `import('x')`. */
export const SPEC = /(\bimport\s*\(\s*|\bfrom\s*|\bimport\s+)(['"])([^'"\n]+)\2/g;

/** A transform error with the source line it names (1-based), when sucrase gives one. */
export class ReactTransformError extends Error {
  constructor(message, file, line) {
    super(message);
    this.name = 'ReactTransformError';
    this.file = file;
    this.line = line;
  }
}

/** sucrase transforms for a file: TypeScript for .ts/.tsx, JSX for .jsx/.tsx/.js (a .ts file has no JSX: `<T>x` is a cast there). */
export function transformsFor(path) {
  if (/\.tsx$/.test(path)) return ['jsx', 'typescript'];
  if (/\.ts$/.test(path)) return ['typescript'];
  return ['jsx'];
}

/** JSX/TSX/TS → plain ES module text (imports kept), or a ReactTransformError. */
export function transformReact(code, path) {
  try {
    return transform(code, {
      transforms: transformsFor(path),
      jsxRuntime: 'automatic',
      production: false,
      filePath: path,
      disableESTransforms: true,
    }).code;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const line = e && typeof e === 'object' && e.loc && typeof e.loc.line === 'number' ? e.loc.line : undefined;
    throw new ReactTransformError(msg.replace(/^Error transforming [^:]+: /, '').replace(/ \(\d+:\d+\)$/, ''), path, line);
  }
}

/** `spec` relative to the file `from` ('src/App.jsx' + '../lib/x' → 'lib/x'). */
export function resolvePath(from, spec) {
  const parts = from.split('/').slice(0, -1);
  for (const seg of spec.split('/')) {
    if (seg === '..') parts.pop();
    else if (seg !== '.' && seg !== '') parts.push(seg);
  }
  return parts.join('/');
}

/** The repo file an import path means, Vite-style: as written, then with an extension, then an index file. */
export function findFile(files, path) {
  const has = (p) => Object.prototype.hasOwnProperty.call(files, p);
  const exts = ['.jsx', '.tsx', '.js', '.ts', '.mjs'];
  const noJs = path.replace(/\.js$/, '');
  return [path, ...exts.map((e) => path + e), ...(noJs !== path ? ['.ts', '.tsx', '.jsx'].map((e) => noJs + e) : []), ...exts.map((e) => `${path}/index${e}`)].find(has);
}

/** Every bare specifier the React runner provides (scripts/build-react-runtime.mjs bundles these for the browser frame). */
export const REACT_SPECIFIERS = [
  'react',
  'react/jsx-runtime',
  'react/jsx-dev-runtime',
  'react-dom',
  'react-dom/client',
  'react-dom/server',
  '@testing-library/react',
  '@testing-library/dom',
  '@testing-library/user-event',
];

/** A lesson snippet's missing child component (`./Avatar`): a labelled stand-in, so the snippet still renders. */
export const placeholderSource = (name) => `export default function ${name}({ children, ...rest }) {
  const props = Object.keys(rest).length ? ' · props: ' + JSON.stringify(rest) : '';
  return <div data-placeholder=${JSON.stringify(name)} style={{ border: '2px dashed currentColor', borderRadius: 6, padding: '4px 8px', margin: '2px 0', display: 'inline-block' }}>
    <small style={{ fontStyle: 'italic' }}>${name} (placeholder: not part of the lesson){props}</small>
    {children ? <div>{children}</div> : null}
  </div>;
}
`;

/** A CSS import ('./App.css') is accepted and ignored: the runner applies no stylesheets from files (inline styles work). */
export const isStyleImport = (spec) => /\.(?:css|scss|sass|less)$/.test(spec);

/** React's development warnings end with a component stack ("    at li", "    at App (blob:…)"): keep the message only. */
export function cleanReactMessage(text) {
  const lines = String(text).split('\n');
  const at = lines.findIndex((l, i) => i > 0 && /^\s+at\s/.test(l));
  return (at < 0 ? lines : lines.slice(0, at)).join('\n').replace(/\s+$/, '');
}
