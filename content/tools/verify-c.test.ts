// How a c / cpp check spec is compared (verify.mjs): output, error {line, contains}, exit, stderr, trap, warnings, standards.
import { afterAll, describe, expect, it } from 'vitest';
import { appNormalize, check, mismatch, withCode } from './verify.mjs';
import { stopC } from './crun.mjs';

afterAll(() => stopC());
const T = 120_000;
const ok = '#include <stdio.h>\nint main(void) {\n  printf("a  b\\n\\n\\nc\\n");\n  return 0;\n}\n';

describe('c checks', () => {
  it('output is compared like the app compares a prediction (spacing and blank lines do not matter)', async () => {
    expect((await check('c', { code: ok, output: 'a b\nc' })).ok).toBe(true);
    expect((await check('c', { code: ok, output: 'a b\nd' })).why).toMatch(/output .* ≠ /);
    expect(appNormalize('a  b\r\n\n c \n')).toBe('a b\nc');
  }, T);

  it('exit defaults to 0; a different exit code must be stated', async () => {
    const code = 'int main(void) {\n  return 3;\n}\n';
    expect((await check('c', { code, output: '' })).why).toMatch(/exit code 3, expected 0/);
    expect((await check('c', { code, exit: 3 })).ok).toBe(true);
  }, T);

  it('a compile error is a mismatch unless the check expects one at that line', async () => {
    const code = 'int main(void) {\n  return y;\n}\n';
    expect((await check('c', { code, exit: 0 })).why).toMatch(/does not compile: main\.c:2/);
    expect((await check('c', { code, error: { line: 2, contains: 'undeclared' } })).ok).toBe(true);
    expect((await check('c', { code, error: { line: 1 } })).why).toMatch(/on line 2/);
    expect((await check('c', { code, error: { line: 2, contains: 'banana' } })).why).toMatch(/lacks/);
    expect((await check('c', { code: ok, error: true })).why).toMatch(/but it compiled/);
  }, T);

  it('warnings fail a check unless allowWarnings', async () => {
    const code = 'int main(void) {\n  int unused = 1;\n  return 0;\n}\n';
    expect((await check('c', { code, exit: 0 })).why).toMatch(/compiles with warnings/);
    expect((await check('c', { code, exit: 0, allowWarnings: true })).ok).toBe(true);
  }, T);

  it('a timeout, a trap and an unexpected stderr are reported', async () => {
    expect((await check('c', { code: 'int main(void) {\n  for (;;) {\n  }\n}\n', exit: 0, timeoutMs: 600 })).why).toMatch(/timed out/);
    const abort = '#include <stdlib.h>\nint main(void) {\n  abort();\n}\n';
    expect((await check('c', { code: abort, exit: 0 })).why).toMatch(/trapped \(unreachable\)/);
    expect((await check('c', { code: abort, trap: 'unreachable' })).ok).toBe(true);
    const err = '#include <stdio.h>\nint main(void) {\n  fputs("oops\\n", stderr);\n  return 0;\n}\n';
    expect((await check('c', { code: err, stderr: 'oops' })).ok).toBe(true);
    expect((await check('c', { code: err, stderr: 'nope' })).why).toMatch(/stderr/);
  }, T);

  it('C code behaving differently under c17 and c23 fails unless it pins a standard', async () => {
    const code = 'int main(void) {\n  int bool = 1;\n  return bool - 1;\n}\n';
    expect((await check('c', { code, exit: 0 })).why).toMatch(/under -std=c23/);
    expect((await check('c', withCode('c', { exit: 0 }, '// std=c17\n' + code))).ok).toBe(true);
    expect((await check('c', { code, exit: 0, std: 'c17' })).ok).toBe(true);
  }, T);

  it('a spec with no expectation is rejected; a docs-verified spec is accepted unrun', async () => {
    expect((await check('c', { code: ok })).why).toMatch(/no expectation/);
    expect(mismatch('c', { engine: 'docs' }, { docs: true })).toBeNull();
    expect((await check('c', { engine: 'docs', docs: 'https://x.example', claim: 'long enough claim', exit: 0 })).ok).toBe(true);
  }, T);
});

describe('cpp checks', () => {
  it('output, and a throw that must not compile', async () => {
    expect((await check('cpp', { code: '#include <iostream>\nint main() {\n  std::cout << 6 * 7 << \'\\n\';\n}\n', output: '42' })).ok).toBe(true);
    expect((await check('cpp', { code: 'int main() {\n  throw 1;\n}\n', error: { line: 2, contains: 'exceptions' } })).ok).toBe(true);
    expect((await check('cpp', { code: 'int main() {\n  throw 1;\n}\n', exit: 0 })).why).toMatch(/does not compile/);
  }, T);
});
