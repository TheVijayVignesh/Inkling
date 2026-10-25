// The Python that runs a program in the browser is the one the content build ran: pyRunnerScript.ts must stay equal to RUNNER in
// content/tools/pyrun-worker.mjs (otherwise a key could differ from what the learner sees).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RUNNER, RUNNER_FILENAME } from '../../src/lib/runner/pyRunnerScript';

describe('the runner script', () => {
  it('equals the content tools\' RUNNER', () => {
    const src = readFileSync('content/tools/pyrun-worker.mjs', 'utf8');
    const m = /const RUNNER = `\n([\s\S]*?)`;\n/.exec(src);
    expect(m, 'RUNNER in pyrun-worker.mjs').not.toBeNull();
    expect(RUNNER.replace(/^\n/, '')).toBe(m![1]);
  });
  it('names its own frame the way the traceback filter does', () => {
    expect(RUNNER_FILENAME).toBe('<inkling-runner>');
    expect(RUNNER).toContain('co_filename == "<inkling-runner>"');
  });
});
