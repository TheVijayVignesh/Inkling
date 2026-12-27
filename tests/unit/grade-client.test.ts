// The grading client gives up after its time limit and keeps the answer as pending, with a message that says so.
import { describe, expect, it } from 'vitest';
import { GRADE_TIMEOUT_REASON, requestGrade } from '../../src/lib/grading/llm/client';
import type { GradeRequest } from '../../src/lib/grading/llm/types';

const req: GradeRequest = { lang: 'js', target: { kind: 'boss', issueId: 'js-boss-marked-01', objective: 'rootCause' }, answer: 'the lexer drops the footnote' };

/** A fetch that never answers until its signal aborts. */
const hanging = ((_url: string, init: RequestInit) =>
  new Promise((_resolve, reject) => {
    init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
  })) as unknown as typeof fetch;

describe('requestGrade time limit', () => {
  it('turns a request that hangs into a pending grade', async () => {
    const g = await requestGrade(req, 'boss-root-cause', hanging, 20);
    expect(g.status).toBe('pending');
    expect(g.reason).toBe(GRADE_TIMEOUT_REASON);
  });

  it('still says the proxy is unreachable when fetch fails at once', async () => {
    const failing = (async () => {
      throw new TypeError('fetch failed');
    }) as unknown as typeof fetch;
    const g = await requestGrade(req, 'boss-root-cause', failing, 1000);
    expect(g.status).toBe('pending');
    expect(g.reason).toMatch(/isn't reachable/);
  });

  it('returns a grade that arrives in time', async () => {
    const grade = { status: 'final', task: 'boss-root-cause', promptVersion: 'v1', score: 0.8, items: [], errors: [], notes: '', flags: [] };
    const ok = (async () => new Response(JSON.stringify(grade), { headers: { 'content-type': 'application/json' } })) as unknown as typeof fetch;
    const g = await requestGrade(req, 'boss-root-cause', ok, 1000);
    expect(g.status).toBe('final');
    expect(g.score).toBe(0.8);
  });
});
