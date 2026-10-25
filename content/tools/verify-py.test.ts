// How a py check spec is compared (verify.mjs): output, error { type, contains }, exit, stderr, stderr noise, timeouts, docs.
import { afterAll, describe, expect, it } from 'vitest';
import { check, mismatch, withCode } from './verify.mjs';
import { stopPy } from './pyrun.mjs';

afterAll(() => stopPy());
const T = 120_000;

describe('py checks', () => {
  it('output is exact apart from the trailing newline (spacing and blank lines matter)', async () => {
    const code = 'print("a  b")\nprint()\nprint("c")\n';
    expect((await check('py', { code, output: 'a  b\n\nc' })).ok).toBe(true);
    expect((await check('py', { code, output: 'a  b\n\nc\n' })).ok).toBe(true);
    expect((await check('py', { code, output: 'a b\n\nc' })).why).toMatch(/output .* ≠ /);
    expect((await check('py', { code, output: 'a  b\nc' })).why).toMatch(/output .* ≠ /);
  }, T);

  it('exit defaults to 0; a different exit code must be stated; sys.exit works', async () => {
    const code = 'import sys\nsys.exit(3)\n';
    expect((await check('py', { code, output: '' })).why).toMatch(/exit code 3, expected 0/);
    expect((await check('py', { code, exit: 3 })).ok).toBe(true);
  }, T);

  it('an uncaught exception is a mismatch unless the check expects that type; contains looks at the message', async () => {
    const code = 'print("before")\nint("x")\n';
    expect((await check('py', { code, exit: 0 })).why).toMatch(/uncaught ValueError: .*invalid literal.*say error: \{ type: 'ValueError' \}/);
    expect((await check('py', { code, error: { type: 'ValueError' }, output: 'before' })).ok).toBe(true);
    expect((await check('py', { code, error: 'ValueError' })).ok).toBe(true);
    expect((await check('py', { code, error: true })).ok).toBe(true);
    expect((await check('py', { code, error: { type: 'ValueError', contains: 'invalid literal' } })).ok).toBe(true);
    expect((await check('py', { code, error: { type: 'TypeError' } })).why).toMatch(/uncaught ValueError.*expected TypeError/);
    expect((await check('py', { code, error: { type: 'ValueError', contains: 'banana' } })).why).toMatch(/lacks "banana"/);
    expect((await check('py', { code: 'print(1)\n', error: true })).why).toMatch(/expected an uncaught exception, the program ended with exit 0/);
    expect((await check('py', { code, error: 'ValueError', exit: 0 })).why).toMatch(/exit code 1, expected 0/);
  }, T);

  it('a syntax error is an uncaught SyntaxError naming main.py', async () => {
    const r = await check('py', { code: 'print("a"\n', error: { type: 'SyntaxError', contains: 'never closed' } });
    expect(r.ok, r.why ?? '').toBe(true);
    expect(r.got.stderr).toContain('File "main.py", line 1');
  }, T);

  it('stderr: noise nobody asked for fails (warnings, stray prints), a stated substring passes, allowWarnings tolerates it', async () => {
    const warn = 'import warnings\nwarnings.warn("careful", DeprecationWarning, stacklevel=1)\nprint("ok")\n';
    expect((await check('py', { code: warn, output: 'ok' })).why).toMatch(/writes to stderr: .*DeprecationWarning/s);
    expect((await check('py', { code: warn, output: 'ok', stderr: 'careful' })).ok).toBe(true);
    expect((await check('py', { code: warn, output: 'ok', allowWarnings: true })).ok).toBe(true);
    expect((await check('py', { code: warn, output: 'ok', stderr: 'nope' })).why).toMatch(/lacks "nope"/);
    const esc = 'print("\\d")\n'; // an invalid escape sequence is a SyntaxWarning in 3.12+
    expect((await check('py', { code: esc, exit: 0 })).why).toMatch(/SyntaxWarning/);
  }, T);

  it('stdin and args reach the program; files and a nested entry are supported through withCode', async () => {
    const code = 'import sys\nprint(input().upper(), sys.argv[1:])\n';
    expect((await check('py', { code, stdin: 'ab\n', args: ['x', 'y'], output: "AB ['x', 'y']" })).ok).toBe(true);
    const spec = withCode('py', { files: { 'util.py': 'N = 5\n' }, output: '5' }, 'import util\nprint(util.N)\n');
    expect(spec).toMatchObject({ code: expect.any(String), files: { 'util.py': 'N = 5\n' } });
    expect((await check('py', spec)).ok).toBe(true);
  }, T);

  it('a timeout is reported with the limit; a spec naming a missing entry is a failed check, not a crash', async () => {
    expect((await check('py', { code: 'while True:\n    pass\n', exit: 0, timeoutMs: 600 })).why).toMatch(/timed out after 0\.[6-9] s|timed out after 1\.\d s/);
    expect((await check('py', { files: { 'a.py': 'x = 1' }, entry: 'b.py', exit: 0 })).why).toMatch(/runner crashed: py check: entry b\.py/);
  }, T);

  it('output cut at 64 KB is reported', async () => {
    expect((await check('py', { code: 'while True:\n    print("x" * 200)\n', exit: 0 })).why).toMatch(/longer than the runner shows/);
  }, T);

  it('a spec with no expectation is rejected; a docs-verified spec is accepted unrun', async () => {
    expect((await check('py', { code: 'print(1)\n' })).why).toMatch(/no expectation/);
    expect(mismatch('py', { engine: 'docs' }, { docs: true })).toBeNull();
    expect((await check('py', { engine: 'docs', docs: 'https://x.example', claim: 'long enough claim', exit: 0 })).ok).toBe(true);
  }, T);
});
