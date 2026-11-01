// The React track's content tools: the jsdom runner (reactrun.mjs) behaves like the browser frame, and build-stage1,
// build-stages and publish-content run end to end on the fixtures in content/tools/fixtures/react-root (never content/react),
// with the app's own validators, and catch the failures they must.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { validatePack, validateRepo } from '../../src/lib/content/validate';
// @ts-expect-error plain .mjs tool
import { mountRun, ssr, toolchain } from './reactrun.mjs';
// @ts-expect-error plain .mjs tool
import { check } from './verify.mjs';
// @ts-expect-error plain .mjs fixture generator
import { writeBossFixtures } from './fixtures/boss-fixture.mjs';

const HERE = resolve(__dirname);
const REPO = resolve(HERE, '..', '..');
const T = 240_000;
const dirs: string[] = [];
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

function sandbox() {
  const root = mkdtempSync(join(tmpdir(), 'inkling-react-'));
  dirs.push(root);
  cpSync(join(HERE, 'fixtures', 'react-root', 'react'), join(root, 'react'), { recursive: true });
  return root;
}
function node(args: string[], root: string, env: Record<string, string> = {}) {
  const r = spawnSync(process.execPath, args, { cwd: REPO, encoding: 'utf8', env: { ...process.env, INKLING_CONTENT_ROOT: root, ...env }, timeout: 200_000 });
  return { status: r.status, out: `${r.stdout}${r.stderr}` };
}
const tool = (name: string) => join(HERE, name);
const stage1 = (root: string, extra: string[] = []) => node([tool('build-stage1.mjs'), 'react', ...extra], root);
const stages = (root: string, extra: string[] = []) => node([tool('build-stages.mjs'), 'react', ...extra], root);
const publish = (root: string, pub: string) => node([join(REPO, 'scripts', 'publish-content.mjs'), 'react'], root, { INKLING_PUBLIC_ROOT: pub });
const edit = (root: string, file: string, fn: (t: string) => string) => {
  const p = join(root, 'react', file);
  const before = readFileSync(p, 'utf8');
  const after = fn(before);
  if (after === before) throw new Error(`edit of ${file} changed nothing`);
  writeFileSync(p, after);
};
const json = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const L = (...l: string[]) => l.join('\n');

describe('reactrun (React 19 development build in jsdom)', () => {
  it('names its toolchain', () => {
    expect(toolchain.label).toMatch(/^react@19\.3\.1 \(development build\) \+ sucrase@3\.35\.1 on jsdom$/);
  });

  it('logs render, layout effect, effect and cleanup in React’s order, and a click re-renders', async () => {
    const app = L(
      "import { useState, useEffect, useLayoutEffect } from 'react';",
      'export default function App() {',
      '  const [n, setN] = useState(0);',
      "  console.log('render', n);",
      "  useLayoutEffect(() => { console.log('layout', n); });",
      "  useEffect(() => { console.log('effect', n); return () => console.log('cleanup', n); }, [n]);",
      '  return <button onClick={() => setN(n + 1)}>Count {n}</button>;',
      '}',
    );
    const r = await mountRun({ 'App.jsx': app }, 'App.jsx', { actions: [{ click: 'button' }] });
    expect(r.texts).toEqual(['Count 0', 'Count 1']);
    expect(r.output).toBe('render 0\nlayout 0\neffect 0\nrender 1\nlayout 1\ncleanup 0\neffect 1');
  }, T);

  it('batches updates in one handler, types into a controlled input, and reports React warnings without their stack', async () => {
    const app = L(
      "import { useState } from 'react';",
      'export default function App() {',
      "  const [text, setText] = useState('');",
      '  const [n, setN] = useState(0);',
      "  console.log('render');",
      '  return <div><input value={text} onChange={(e) => setText(e.target.value)} />',
      '    <button onClick={() => { setN(n + 1); setN(n + 1); }}>{n}</button><p>{text}</p>',
      '    <ul>{[1, 2].map((x) => <li>{x}</li>)}</ul></div>;',
      '}',
    );
    const r = await mountRun({ 'App.jsx': app }, 'App.jsx', { actions: [{ click: 'button' }, { input: 'input', value: 'hi' }] });
    expect(r.texts).toEqual(['012', '112', '1hi12']);
    expect(r.output).toBe('render\nrender\nrender');
    expect(r.warnings).toHaveLength(1);
    expect(r.warnings[0]).toMatch(/^Each child in a list should have a unique "key" prop\./);
    expect(r.warnings[0]).not.toMatch(/\n\s+at /);
  }, T);

  it('reports an uncaught render error, and an error boundary’s catch as a warning', async () => {
    const boom = 'function Bomb() { throw new Error("boom"); }\nexport default function App() { return <Bomb />; }\n';
    expect((await mountRun({ 'App.jsx': boom }, 'App.jsx')).error).toBe('Uncaught Error: boom');
    const caught = L(
      "import { Component } from 'react';",
      'class Boundary extends Component {',
      '  state = { failed: false };',
      '  static getDerivedStateFromError() { return { failed: true }; }',
      "  render() { return this.state.failed ? <p>Sorry</p> : this.props.children; }",
      '}',
      'function Bomb() { throw new Error("boom"); }',
      'export default function App() { return <Boundary><Bomb /></Boundary>; }',
    );
    const r = await mountRun({ 'App.jsx': caught }, 'App.jsx');
    expect([r.text, r.error, r.warnings]).toEqual(['Sorry', undefined, ['Caught by an error boundary: Error: boom']]);
  }, T);

  it('waits for Suspense, runs a script without a default export, the Testing Library, and server rendering', async () => {
    const suspense = L(
      "import { Suspense, use } from 'react';",
      "const p = new Promise((r) => setTimeout(() => r('ready'), 30));",
      'function Data() { return <p>{use(p)}</p>; }',
      "export default function App() { return <Suspense fallback={<p>Loading</p>}><Data /></Suspense>; }",
    );
    expect((await mountRun({ 'App.jsx': suspense }, 'App.jsx')).text).toBe('ready');
    const script = L("import { createRoot } from 'react-dom/client';", "import App from './App';", "createRoot(document.getElementById('root')).render(<App />);");
    expect((await mountRun({ 'main.jsx': script, 'App.tsx': 'export default function App(): JSX.Element { return <h1>Hi</h1>; }' }, 'main.jsx')).html).toBe('<div id="root"><h1>Hi</h1></div>');
    const rtl = L("import { render, screen } from '@testing-library/react';", 'render(<button aria-label="Save draft">S</button>);', "console.log(screen.getByRole('button', { name: 'Save draft' }).textContent);");
    expect((await mountRun({ 'App.jsx': rtl }, 'App.jsx')).output).toBe('S');
    expect(await ssr({ 'App.tsx': 'export default function A({ n }: { n: number }) { return <p>n is {n}</p>; }' }, 'App.tsx', { n: 3 })).toBe('<p>n is 3</p>'); // React's text separators (<!-- -->) are dropped
  }, T);

  it('runs a form action: React builds the FormData with the window’s FormData (jsdom), not Node’s', async () => {
    const files = { 'App.jsx': "export default function App() { return <form action={(fd) => console.log('got', fd.get('name'))}><input name=\"name\" defaultValue=\"Ada\" /><button>Go</button></form>; }" };
    const r = await mountRun(files, 'App.jsx', { actions: [{ submit: 'form' }] });
    expect(r.error).toBeUndefined();
    expect(r.output).toBe('got Ada');
  });

  it('type-checks TSX against @types/react: a wrong prop type renders fine but fails `types: true` and matches its TS code', async () => {
    const files = { 'App.tsx': "function Row({ n }: { n: number }) { return <li>{n}</li>; }\nexport default function App() { return <ul><Row n='3' /></ul>; }\n" };
    expect((await check('react', { files, entry: 'App.tsx', text: '3' })).ok).toBe(true);
    expect((await check('react', { files, entry: 'App.tsx', types: true })).why).toMatch(/does not type-check: App\.tsx:2 TS2322/);
    expect((await check('react', { files, entry: 'App.tsx', types: 'TS2322', text: '3' })).ok).toBe(true);
    const fixed = { 'App.tsx': files['App.tsx'].replace("n='3'", 'n={3}') };
    expect((await check('react', { files: fixed, entry: 'App.tsx', types: true })).ok).toBe(true);
  }, T);

  it('verify.mjs fails an unexpected warning or error and accepts one the spec names', async () => {
    const keys = { 'App.jsx': 'export default () => <ul>{[1, 2].map((n) => <li>{n}</li>)}</ul>;\n' };
    expect((await check('react', { files: keys, text: '12' })).why).toMatch(/React warns: "Each child in a list/);
    expect((await check('react', { files: keys, text: '12', warns: '"key" prop' })).ok).toBe(true);
    expect((await check('react', { files: { 'App.jsx': 'export default () => { throw new Error("x"); };\n' }, text: '' })).why).toMatch(/unexpected error: Uncaught Error: x/);
  }, T);
});

describe('the React content pipeline on fixtures', () => {
  it('builds Stage 1 and Stage 2, publishes, and the app’s validators accept the result', () => {
    const root = sandbox();
    const pub = join(root, 'pub');
    const s1 = stage1(root);
    expect(s1.out).toMatch(/react: 2 concepts, 8 questions, 8 verified, 2 lessons with steps, 0 problem\(s\)/);
    expect(s1.status).toBe(0);
    const s2 = stages(root);
    expect(s2.out).toMatch(/react: 1 repos, 2 questions verified, 0 problem\(s\)/);
    expect(publish(root, pub).status).toBe(0);
    const pack = validatePack(json(join(pub, 'content', 'react', 'pack.json')));
    expect(pack.language).toBe('react');
    expect(pack.questions.filter((q) => q.type === 'predict_output').every((q) => q.answerKey === null)).toBe(true);
    const repo = validateRepo(json(join(pub, 'content', 'react', 'repos', 'react-s2-tally.json')), 'react-s2-tally');
    expect(repo.symbolIndex.files['src/Tally.jsx'].imports.find((i) => i.source === './total')?.resolvedFile).toBe('src/total.js');
    expect(readFileSync(join(root, 'react', 'VERIFICATION.stage1.md'), 'utf8')).toMatch(/react@19\.3\.1 \(development build\)/);
  }, T);

  it('fails a wrong predicted output, an undeclared React warning in a lesson part, and nondeterministic predict code', () => {
    const root = sandbox();
    edit(root, 'src/stage1/basics.mjs', (t) => t.replace("verify: { output: 'render 0\\neffect 0' }", "verify: { output: 'render 0' }"));
    edit(root, 'src/steps/basics.mjs', (t) => t.replace("verify: { warns: '\"key\" prop', text: '12' }", "verify: { text: '12' }"));
    edit(root, 'src/stage1/basics.mjs', (t) => t.replace("'  return null;',", "'  return Math.random() > 2 ? null : null;',"));
    const r = stage1(root, ['--dry-run']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/react-s1-fx-state-a .*predicted output: output "render 0\\neffect 0" ≠ "render 0"/);
    expect(r.out).toMatch(/react-fx-state steps\[3\] gotcha: code: React warns: "Each child in a list/);
    expect(r.out).toMatch(/react-s1-fx-state-d .*must be deterministic: no Math\.random/);
  }, T);

  it('fails a Stage 2 repo that does not render, and a fix that does not remove the symptom', () => {
    const root = sandbox();
    expect(stage1(root).status).toBe(0);
    edit(root, 'src/stage2/tally.mjs', (t) => t.replace("text: 'Total: 3More'", "text: 'Total: 4More'"));
    expect(stages(root, ['--dry-run']).out).toMatch(/react-s2-tally: the repo does not render from src\/main\.jsx: it shows "Total: 3More"/);
    edit(root, 'src/stage2/tally.mjs', (t) => t.replace("text: 'Total: 4More'", "text: 'Total: 3More'").replace('setItems([...items, items.length + 1]); return;', 'setItems(items); return;'));
    expect(stages(root, ['--dry-run']).out).toMatch(/react-s2-tally-q1: fixed src\/Tally\.jsx:7: texts/);
  }, T);

  it('verifies three bosses by rendering the driver before and after the reference diff, and fails one that shows no bug', () => {
    const root = sandbox();
    const pub = join(root, 'pub');
    expect(stage1(root).status).toBe(0);
    writeBossFixtures(root, 'react');
    const r = node([tool('build-bosses.mjs'), 'react'], root);
    expect(r.out).not.toMatch(/FAIL|problem/i);
    expect(r.status).toBe(0);
    const log = readFileSync(join(root, 'react', 'bosses', 'react-boss-mini-a-01', 'verification', 'log.txt'), 'utf8');
    expect(log).toMatch(/engine: react@19\.3\.1/);
    expect(log).toMatch(/--- before [^\n]*\ntexts: \["sum=7"\]/);
    expect(log).toMatch(/--- after [^\n]*\ntexts: \["sum=12"\]/);
    expect(publish(root, pub).status).toBe(0);
    const boss = validateRepo(json(join(pub, 'content', 'react', 'repos', 'react-boss-mini-a.json')), 'react-boss-mini-a');
    expect(boss.symbolIndex.files['mini.jsx'].symbols.filter((s) => !s.parent).map((s) => s.name)).toEqual(['load', 'addUp', 'Sum']);
    writeBossFixtures(root, 'react', (_issue: unknown, b: { after: { text: string } }) => (b.after = { text: 'sum=7' }));
    const bad = node([tool('build-bosses.mjs'), 'react'], root);
    expect(bad.status).toBe(1);
    expect(bad.out).toMatch(/react-boss-mini-a-01: after: text "sum=12" ≠ "sum=7"|react-boss-mini-a-01: after: .*sum=12/);
  }, T);

  it('new-track.mjs scaffolds an empty react track that publishes nothing', () => {
    const empty = mkdtempSync(join(tmpdir(), 'inkling-react-new-'));
    dirs.push(empty);
    expect(spawnSync(process.execPath, [tool('new-track.mjs'), 'react'], { encoding: 'utf8', env: { ...process.env, INKLING_CONTENT_ROOT: empty } }).status).toBe(0);
    expect(() => validatePack(json(join(empty, 'react', 'pack.json')))).not.toThrow();
    expect(existsSync(join(empty, 'react', 'src', 'keys.json'))).toBe(false);
    expect(readFileSync(join(empty, 'react', 'src', 'chapters.mjs'), 'utf8')).toMatch(/```jsx/);
    const pub = join(empty, 'pub');
    expect(publish(empty, pub).out).toMatch(/nothing published/);
  }, T);
});
