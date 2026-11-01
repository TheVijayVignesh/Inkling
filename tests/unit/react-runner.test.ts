// The React track's runner, without a browser: the bundled runtime matches the installed packages, and compileReactApp
// transforms JSX/TSX and links every import the way the sandbox frame needs (content/tools/react-client.mjs does the same in Node).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import runtime from '../../src/lib/runner/generated/react-runtime.json';
import { compileReactApp, ReactCompileError, reactOutput } from '../../src/lib/runner/react';
import { cleanReactMessage, findFile, REACT_SPECIFIERS, transformReact, transformsFor } from '../../src/lib/runner/reactCompile.js';

const version = (p: string) => (JSON.parse(readFileSync(`node_modules/${p}/package.json`, 'utf8')) as { version: string }).version;

describe('react runtime bundle', () => {
  it('is built from the installed React (re-run scripts/build-react-runtime.mjs after an upgrade)', () => {
    expect(runtime.version).toBe(version('react'));
    for (const [p, v] of Object.entries(runtime.versions)) expect(v, p).toBe(version(p));
    expect(runtime.version).toBe('19.3.1');
  });
  it('provides every specifier the runner allows, with React’s development build', () => {
    for (const s of REACT_SPECIFIERS) expect(Object.keys(runtime.modules), s).toContain(s);
    expect(Object.values(runtime.modules).join('\n')).toContain('Each child in a list should have a unique');
  });
  it('the CommonJS packages export their names, not only a default (import { useState } from "react" must link in the frame)', () => {
    const exported = (spec: string) => /export\s*\{([^}]*)\}\s*;?\s*$/.exec(runtime.modules[spec as keyof typeof runtime.modules])?.[1] ?? '';
    for (const [spec, names] of [['react', ['useState', 'useEffect', 'Suspense', 'act']], ['react/jsx-dev-runtime', ['jsxDEV', 'Fragment']], ['react/jsx-runtime', ['jsx', 'jsxs']], ['react-dom/client', ['createRoot', 'hydrateRoot']], ['react-dom', ['createPortal', 'flushSync']], ['react-dom/server', ['renderToString']]] as const)
      for (const n of names) expect(exported(spec), `${spec} ${n}`).toMatch(new RegExp(`\\bas ${n}\\b|\\b${n}\\b`));
  });
});

describe('transformReact', () => {
  it('turns JSX into jsxDEV calls and keeps every line where it was', () => {
    const src = "import { useState } from 'react';\n\nexport default function A() {\n  const [n] = useState(1);\n  return <p>{n}</p>;\n}\n";
    const out = transformReact(src, 'App.jsx');
    expect(out).toContain('react/jsx-dev-runtime');
    expect(out.split('\n').length).toBe(src.split('\n').length);
    expect(out.split('\n')[4]).toContain("_jsxDEV('p'");
  });
  it('strips TypeScript in .tsx and .ts files, and .ts files get no JSX', () => {
    expect(transformReact('const n: number = 1;\nexport default () => <b>{n}</b>;', 'A.tsx')).not.toContain(': number');
    expect(transformsFor('a.ts')).toEqual(['typescript']);
    expect(transformsFor('a.js')).toEqual(['jsx']);
  });
  it('reports a syntax error with its line', () => {
    try {
      transformReact('const a = 1;\nconst b = <div>;\n', 'App.jsx');
      expect.unreachable();
    } catch (e) {
      expect((e as { line?: number }).line).toBe(2);
    }
  });
  it('cleanReactMessage drops the component stack from a warning', () => {
    expect(cleanReactMessage('Each child …\n\nCheck the render method.\n    at li\n    at App (blob:x:1:2)')).toBe('Each child …\n\nCheck the render method.');
  });
});

describe('compileReactApp', () => {
  const files = {
    'src/App.jsx': "import Row from './Row';\nimport { fmt } from '../lib/fmt';\nimport './App.css';\nexport default function App() { return <Row v={fmt(1)} />; }\n",
    'src/Row.tsx': 'export default function Row({ v }: { v: string }) { return <li>{v}</li>; }\n',
    'lib/fmt.ts': 'export const fmt = (n: number): string => `#${n}`;\n',
    'src/App.css': 'li { color: red }',
  };
  it('resolves extensionless imports Vite-style and links them as @repo/ modules', async () => {
    expect(findFile(files, 'src/Row')).toBe('src/Row.tsx');
    const app = await compileReactApp({ files, entry: { path: '__console__.jsx', source: "import App from './src/App';\nexport default App;\n" } });
    expect(app.entry).toBe('@repo/__console__.jsx');
    expect(Object.keys(app.modules).filter((k) => k.startsWith('@repo/')).sort()).toEqual(['@repo/__console__.jsx', '@repo/lib/fmt.ts', '@repo/src/App.jsx', '@repo/src/Row.tsx']);
    expect(app.modules['@repo/src/App.jsx']).toContain('"@repo/src/Row.tsx"'.replace(/"/g, "'"));
    expect(app.modules['@repo/src/App.jsx']).toContain("'@react-runner/empty'");
    expect(app.modules['@repo/lib/fmt.ts']).not.toContain(': number');
  });
  it('turns an unknown npm package or a missing file into a stub that explains itself', async () => {
    const app = await compileReactApp({ files: {}, entry: { path: 'App.jsx', source: "import x from 'lodash';\nimport { y } from './util';\nexport default () => <p>{x(y)}</p>;\n" } });
    const why = Object.values(app.missing);
    expect(why.some((w) => /"lodash".*not other npm packages/.test(w))).toBe(true);
    expect(why.some((w) => /"\.\/util".*isn't part of this repo/.test(w))).toBe(true);
  });
  it('gives a lesson snippet a labelled placeholder for a component it does not show', async () => {
    const app = await compileReactApp({ files: {}, entry: { path: 'App.jsx', source: "import Avatar from './Avatar';\nexport default () => <Avatar size={2} />;\n" }, placeholders: true });
    expect(app.placeholders).toEqual(['Avatar']);
    expect(app.modules['@repo/Avatar.jsx']).toContain('placeholder: not part of the lesson');
  });
  it('reads a snippet as TSX, and a syntax error becomes a ReactCompileError with its line', async () => {
    await expect(compileReactApp({ files: {}, entry: { path: 'App.jsx', source: 'const n: number = 2;\nexport default () => <p>{n}</p>;\n' } })).resolves.toBeTruthy();
    await expect(compileReactApp({ files: {}, entry: { path: 'App.jsx', source: 'export default () => (\n  <p>\n);\n' } })).rejects.toBeInstanceOf(ReactCompileError);
  });
  it('a predict run grades the console.log lines only (warnings and errors are shown, not graded)', () => {
    expect(reactOutput([{ level: 'log', text: 'a' }, { level: 'error', text: 'Each child…' }, { level: 'info', text: 'b' }, { level: 'warn', text: 'w' }])).toBe('a\nb');
  });
});
