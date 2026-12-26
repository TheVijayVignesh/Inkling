// A static build (VITE_INKLING_PROXY=off, the hosted /inkling site) never calls /api: grading stays pending, the tutor is
// unavailable, quota is null and server backups are off, without a single fetch.
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('a build without the grading proxy', () => {
  it('makes no /api calls and degrades every proxy feature', async () => {
    vi.stubEnv('VITE_INKLING_PROXY', 'off');
    vi.resetModules();
    const { PROXY, NO_PROXY_REASON } = await import('../../src/lib/hosting');
    const client = await import('../../src/lib/grading/llm/client');
    const { backupEnabled } = await import('../../src/lib/store/backup');
    const fetchSpy = vi.fn<typeof fetch>();
    expect(PROXY).toBe(false);
    const g = await client.requestGrade({ lang: 'js', target: { kind: 'question', id: 'q' }, answer: 'an answer' } as never, 'explain-function' as never, fetchSpy);
    expect(g.status).toBe('pending');
    expect(g.reason).toBe(NO_PROXY_REASON);
    expect(await client.fetchQuota(fetchSpy)).toBeNull();
    expect((await client.requestClarify({} as never, fetchSpy)).status).toBe('unavailable');
    expect((await client.confirmClarify('x', fetchSpy)).status).toBe('unavailable');
    client.declineClarify('x', fetchSpy);
    expect(backupEnabled()).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('is on by default (pnpm dev)', async () => {
    vi.resetModules();
    const { PROXY } = await import('../../src/lib/hosting');
    expect(PROXY).toBe(true);
  });
});
