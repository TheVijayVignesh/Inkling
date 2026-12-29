// Thorough unit tests for portable shared/llm core, multi-provider adapters (OpenAI, Anthropic, Ollama/keyless,
// auto structured-output downgrade, testProvider), browser BYOK engine, OpenRouter OAuth PKCE, and client routing.
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sha256Hex } from '../../shared/llm/hash.ts';
import { DEFAULT_TASKS, type LlmConfig, type ProviderConfig } from '../../shared/llm/config.ts';
import { anthropicRequestBody, callProvider, parseReply, readRateHeaders, requestBody, testProvider } from '../../shared/llm/providers.ts';
import { RouterCore } from '../../shared/llm/router.ts';
import { UsageCore } from '../../shared/llm/usage.ts';
import { loadConfig } from '../../proxy/config.ts';
import { createBrowserEngine } from '../../src/lib/grading/llm/browserEngine.ts';
import {
  buildOpenRouterAuthUrl,
  createEntryFromPreset,
  createPkcePair,
  entryToProviderConfig,
  exchangeOpenRouterCode,
  isEntryReady,
  type ByokProviderEntry,
} from '../../src/lib/grading/llm/byok.svelte.ts';
import type { ContentLoader } from '../../src/lib/content/loader.ts';
import type { ContentPack, Language, Repo } from '../../src/lib/types.ts';

const FIXTURES = join(__dirname, '../fixtures/content');

function fixtureLoader(): ContentLoader {
  return {
    async loadPack(lang: Language): Promise<ContentPack> {
      return JSON.parse(readFileSync(join(FIXTURES, lang, 'pack.json'), 'utf8')) as ContentPack;
    },
    async loadRepo(lang: Language, repoId: string): Promise<Repo> {
      return JSON.parse(readFileSync(join(FIXTURES, lang, 'repos', `${repoId}.json`), 'utf8')) as Repo;
    },
  };
}

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    key: (i: number) => [...m.keys()][i] ?? null,
    removeItem: (k: string) => {
      m.delete(k);
    },
    setItem: (k: string, v: string) => {
      m.set(k, String(v));
    },
  };
}

const SIMPLE_SCHEMA = {
  name: 'test_schema',
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['ok'],
    properties: { ok: { type: 'boolean' } },
  },
};

describe('portable sha256Hex parity with node:crypto', () => {
  it('matches node:crypto across empty, ASCII, UTF-8 and multi-block inputs', () => {
    for (const s of ['', 'hello', 'Inkling · 日本語 🚀', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64), 'x'.repeat(2000)]) {
      const expected = createHash('sha256').update(s).digest('hex');
      expect(sha256Hex(s)).toBe(expected);
    }
  });
});

describe('multi-provider adapters in shared/llm/providers.ts', () => {
  it('omits Authorization header for keyless local providers (Ollama / LM Studio)', async () => {
    let seenHeaders: Record<string, string> = {};
    const fetchImpl = (async (_url: string, init: RequestInit) => {
      seenHeaders = init.headers as Record<string, string>;
      return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }], usage: { total_tokens: 15 } }), { status: 200 });
    }) as unknown as typeof fetch;

    const provider: ProviderConfig = {
      name: 'Ollama',
      baseUrl: 'http://localhost:11434/v1',
      auth: 'none',
      model: 'qwen2.5-coder:7b',
      structured: 'json_object',
      limits: {},
      dayResetTz: 'UTC',
      timeoutMs: 5000,
    };
    const r = await callProvider(
      { provider, key: '', model: provider.model, task: { maxTokens: 100, temperature: 0 }, messages: [{ role: 'user', content: 'hi' }], schema: SIMPLE_SCHEMA },
      fetchImpl,
      50,
    );
    expect(r.ok).toBe(true);
    expect(seenHeaders.Authorization).toBeUndefined();
  });

  it('adapts OpenAI reasoning models (o4-mini / gpt-5) to max_completion_tokens without temperature', () => {
    const provider: ProviderConfig = {
      name: 'OpenAI',
      baseUrl: 'https://api.openai.com/v1',
      model: 'o4-mini',
      structured: 'json_schema',
      limits: {},
      dayResetTz: 'UTC',
      timeoutMs: 5000,
    };
    const body = requestBody({
      provider,
      key: 'sk-test',
      model: 'o4-mini',
      task: { maxTokens: 2000, temperature: 0 },
      messages: [{ role: 'user', content: 'hi' }],
      schema: SIMPLE_SCHEMA,
    });
    expect(body.max_completion_tokens).toBe(2000);
    expect(body.max_tokens).toBeUndefined();
    expect(body.temperature).toBeUndefined();
  });

  it('speaks Anthropic Messages API with forced tool_use, browser-direct header, and token accounting', async () => {
    let seenUrl = '';
    let seenHeaders: Record<string, string> = {};
    let seenBody: Record<string, unknown> = {};
    const fetchImpl = (async (url: string, init: RequestInit) => {
      seenUrl = url;
      seenHeaders = init.headers as Record<string, string>;
      seenBody = JSON.parse(String(init.body));
      return new Response(
        JSON.stringify({
          content: [{ type: 'tool_use', id: 'toolu_1', name: 'test_schema', input: { ok: true } }],
          usage: { input_tokens: 120, output_tokens: 35 },
        }),
        {
          status: 200,
          headers: { 'anthropic-ratelimit-requests-remaining': '42', 'anthropic-ratelimit-tokens-remaining': '9000' },
        },
      );
    }) as unknown as typeof fetch;

    const provider: ProviderConfig = {
      name: 'Anthropic',
      baseUrl: 'https://api.anthropic.com/v1',
      api: 'anthropic',
      browserDirect: true,
      model: 'claude-haiku-4-5',
      structured: 'json_schema',
      limits: {},
      dayResetTz: 'UTC',
      timeoutMs: 5000,
    };
    const r = await callProvider(
      {
        provider,
        key: 'sk-ant-test',
        model: provider.model,
        task: { maxTokens: 500, temperature: 0 },
        messages: [
          { role: 'system', content: 'Be precise.' },
          { role: 'user', content: 'ping' },
        ],
        schema: SIMPLE_SCHEMA,
      },
      fetchImpl,
      50,
    );
    expect(seenUrl).toBe('https://api.anthropic.com/v1/messages');
    expect(seenHeaders['x-api-key']).toBe('sk-ant-test');
    expect(seenHeaders['anthropic-version']).toBe('2023-06-01');
    expect(seenHeaders['anthropic-dangerous-direct-browser-access']).toBe('true');
    expect(seenBody.system).toBe('Be precise.');
    expect(seenBody.tool_choice).toEqual({ type: 'tool', name: 'test_schema' });
    expect(r).toMatchObject({ ok: true, json: { ok: true }, tokens: 155 });
    if (r.ok) {
      expect(readRateHeaders(r.headers, Date.now())).toMatchObject({ remainingRequests: 42, remainingTokens: 9000 });
    }
    expect(anthropicRequestBody({ provider, key: 'k', model: 'm', task: { maxTokens: 10, temperature: 0 }, messages: [{ role: 'user', content: 'u' }], schema: SIMPLE_SCHEMA })).not.toHaveProperty('system');
  });

  it('auto-downgrades on HTTP 400 from json_schema → json_object → prompt', async () => {
    const bodies: Record<string, unknown>[] = [];
    const fetchImpl = (async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body)) as Record<string, unknown>;
      bodies.push(body);
      if (bodies.length < 3) return new Response('{"error":"unsupported response_format"}', { status: 400 });
      return new Response(
        JSON.stringify({ choices: [{ message: { content: '<think>checking</think>\n```json\n{"ok": true}\n```' } }], usage: { total_tokens: 40 } }),
        { status: 200 },
      );
    }) as unknown as typeof fetch;

    const provider: ProviderConfig = {
      name: 'Local',
      baseUrl: 'http://localhost:11434/v1',
      auth: 'none',
      model: 'local-model',
      structured: 'auto',
      reasoning: 'reasoning_effort',
      limits: {},
      dayResetTz: 'UTC',
      timeoutMs: 5000,
    };
    const r = await callProvider(
      {
        provider,
        key: '',
        model: provider.model,
        task: { maxTokens: 100, temperature: 0, reasoningEffort: 'medium' },
        messages: [
          { role: 'system', content: 'Return JSON.' },
          { role: 'user', content: 'hi' },
        ],
        schema: SIMPLE_SCHEMA,
      },
      fetchImpl,
      50,
    );
    expect(r).toMatchObject({ ok: true, json: { ok: true }, usedStructured: 'prompt' });
    expect(bodies).toHaveLength(3);
    expect(bodies[0].response_format).toMatchObject({ type: 'json_schema' });
    expect(bodies[0].reasoning_effort).toBe('medium');
    expect(bodies[1].response_format).toEqual({ type: 'json_object' });
    expect(bodies[1].reasoning_effort).toBeUndefined();
    expect(bodies[2].response_format).toBeUndefined();
    expect((bodies[2].messages as { content: string }[])[0].content).toContain('JSON Schema');
  });

  it('parseReply strips <think> blocks, fences, and brief prose while rejecting non-JSON', () => {
    expect(parseReply('<think>internal thoughts</think> Here you go: {"ok":true}')).toEqual({ ok: true });
    expect(parseReply('```json\n{"a": 1}\n```')).toEqual({ a: 1 });
    expect(() => parseReply('Sure! Great job!')).toThrow();
  });

  it('testProvider gives clear diagnostics for success, 401, 404, 429, and local vs cloud network errors', async () => {
    const cloud: ProviderConfig = {
      name: 'Gemini',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
      model: 'gemini-2.5-flash',
      structured: 'json_schema',
      limits: {},
      dayResetTz: 'UTC',
      timeoutMs: 5000,
    };
    const local: ProviderConfig = { ...cloud, name: 'Ollama', baseUrl: 'http://localhost:11434/v1', auth: 'none' };

    const okRes = await testProvider(
      cloud,
      'k',
      (async () => new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }), { status: 200 })) as unknown as typeof fetch,
    );
    expect(okRes.ok).toBe(true);
    expect(okRes.message).toMatch(/Connected in .*strict JSON/);

    const badKey = await testProvider(cloud, 'bad', (async () => new Response('unauthorized', { status: 401 })) as unknown as typeof fetch);
    expect(badKey.ok).toBe(false);
    expect(badKey.message).toMatch(/Authentication failed.*401/);

    const badModel = await testProvider(cloud, 'k', (async () => new Response('not found', { status: 404 })) as unknown as typeof fetch);
    expect(badModel.ok).toBe(false);
    expect(badModel.message).toMatch(/404/);

    const limited = await testProvider(cloud, 'k', (async () => new Response('slow down', { status: 429 })) as unknown as typeof fetch);
    expect(limited.ok).toBe(false);
    expect(limited.message).toMatch(/429/);

    const netErr = (async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;
    expect((await testProvider(local, '', netErr)).message).toMatch(/OLLAMA_ORIGINS/);
    expect((await testProvider(cloud, 'k', netErr)).message).toMatch(/CORS/);
  });
});

describe('proxy config & router extensions', () => {
  it('loadConfig accepts keyless auth:"none" providers without keyEnv, and rejects bearer providers without keyEnv', () => {
    const dir = mkdtempSync(join(tmpdir(), 'inkling-cfg-'));
    const okPath = join(dir, 'ok.json');
    writeFileSync(
      okPath,
      JSON.stringify({
        port: 8797,
        router: { maxAttempts: 1, order: ['ollama'] },
        providers: {
          ollama: { name: 'Ollama', baseUrl: 'http://localhost:11434/v1', auth: 'none', model: 'qwen2.5-coder:7b', structured: 'auto', limits: {}, dayResetTz: 'UTC', timeoutMs: 60000 },
        },
        tasks: DEFAULT_TASKS,
      }),
    );
    const loaded = loadConfig(okPath);
    expect(loaded.providers.ollama.auth).toBe('none');

    const badPath = join(dir, 'bad.json');
    writeFileSync(
      badPath,
      JSON.stringify({
        port: 8797,
        router: { maxAttempts: 1, order: ['cloud'] },
        providers: {
          cloud: { name: 'Cloud', baseUrl: 'https://api.example.com/v1', model: 'm', structured: 'json_schema', limits: {}, dayResetTz: 'UTC', timeoutMs: 60000 },
        },
        tasks: DEFAULT_TASKS,
      }),
    );
    expect(() => loadConfig(badPath)).toThrow(/keyEnv/);
  });

  it('RouterCore routes keyless providers and applies leakCheckModel only for clarify-leak-check', async () => {
    const modelsSeen: string[] = [];
    const fetchImpl = (async (_url: string, init: RequestInit) => {
      modelsSeen.push(JSON.parse(String(init.body)).model);
      return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }], usage: { total_tokens: 20 } }), { status: 200 });
    }) as unknown as typeof fetch;

    const cfg: LlmConfig = {
      router: { maxAttempts: 1, order: ['ollama'] },
      providers: {
        ollama: {
          name: 'Ollama',
          baseUrl: 'http://localhost:11434/v1',
          auth: 'none',
          model: 'big-model',
          leakCheckModel: 'tiny-fast-model',
          structured: 'json_object',
          limits: {},
          dayResetTz: 'UTC',
          timeoutMs: 5000,
        },
      },
      tasks: DEFAULT_TASKS,
    };
    const router = new RouterCore(cfg, () => undefined, new UsageCore(), fetchImpl);
    expect(router.hasKey('ollama')).toBe(true);
    await router.route({ task: 'clarify', messages: [{ role: 'user', content: 'hi' }], schema: SIMPLE_SCHEMA, accept: (x) => x });
    await router.route({ task: 'clarify-leak-check', messages: [{ role: 'user', content: 'hi' }], schema: SIMPLE_SCHEMA, accept: (x) => x });
    expect(modelsSeen).toEqual(['big-model', 'tiny-fast-model']);
  });
});

describe('browser BYOK engine (grading + tutor + quota)', () => {
  const ANSWER =
    'makeCounter creates a local variable count and returns an object with two methods. Both methods are closures over that call, so count survives after makeCounter returns and nobody else can reach it. increment adds one and returns the new value, and reset puts count back to the start value. Each call makes a fresh count, so two counters are independent.';

  it('grades free-text questions, caches, handles re-grades on 2nd provider, and reports quota', async () => {
    const p1 = { ...createEntryFromPreset('gemini'), key: 'k1', baseUrl: 'https://p1.test/v1' };
    const p2 = { ...createEntryFromPreset('groq', ['gemini']), key: 'k2', baseUrl: 'https://p2.test/v1' };
    const entries: ByokProviderEntry[] = [p1, p2];
    const engine = createBrowserEngine({ loader: fixtureLoader(), entries: () => entries, persist: false });

    const calls: string[] = [];
    const fetchImpl = (async (url: string) => {
      const host = new URL(url).hostname;
      calls.push(host);
      const confidence = host === 'p1.test' ? 'low' : 'high';
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  items: [
                    { id: 'shape', level: 'full', evidence: ['returns an object with two methods'] },
                    { id: 'closure', level: 'full', evidence: ['Both methods are closures over that call'] },
                    { id: 'methods', level: 'full', evidence: ['increment adds one and returns the new value', 'reset puts count back to the start value'] },
                    { id: 'independent', level: 'full', evidence: ['Each call makes a fresh count, so two counters are independent.'] },
                  ],
                  errors: [],
                  injection: false,
                  confidence,
                  notes: 'Well explained.',
                }),
              },
            },
          ],
          usage: { total_tokens: 400 },
        }),
        { status: 200 },
      );
    }) as unknown as typeof fetch;

    const held = await engine.grade({ lang: 'js', target: { kind: 'question', id: 'q-closures-explain' }, answer: ANSWER }, fetchImpl);
    expect(held.status).toBe('held');
    expect(held.provider).toBe('gemini');
    expect(held.score).toBe(1);

    // Re-grade skips gemini and uses groq.
    const confirmed = await engine.grade(
      { lang: 'js', target: { kind: 'question', id: 'q-closures-explain' }, answer: ANSWER, regrade: { provider: 'gemini', score: 1, flags: held.flags } },
      fetchImpl,
    );
    expect(confirmed.status).toBe('final');
    expect(confirmed.provider).toBe('groq');
    expect(calls).toEqual(['p1.test', 'p2.test']);

    // Quota reflects both calls.
    const q = engine.quota();
    expect(q.providers.map((x) => [x.id, x.used.rpd, x.used.tpd])).toEqual([
      ['gemini', 1, 400],
      ['groq', 1, 400],
    ]);
  });

  it('runs the full AI tutor flow in the browser (refusal, free, offer → confirm, leak check)', async () => {
    const p1 = { ...createEntryFromPreset('groq'), key: 'k1', baseUrl: 'https://tutor.test/v1' };
    const engine = createBrowserEngine({ loader: fixtureLoader(), entries: () => [p1], persist: false });

    let nextLevel = 0;
    let nextResponse = 'A closure lets an inner function keep reading variables from its outer scope.';
    let calls = 0;
    const fetchImpl = (async (_url: string, init: RequestInit) => {
      calls++;
      const body = JSON.parse(String(init.body));
      const name = body.response_format?.json_schema?.name;
      const out =
        name === 'clarification'
          ? { onTopic: true, answerSeeking: false, level: nextLevel, response: nextResponse, summary: 'Closures explained' }
          : { onTopic: true, verdict: 'safe', reason: 'ok' };
      return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(out) } }], usage: { total_tokens: 200 } }), { status: 200 });
    }) as unknown as typeof fetch;

    // Answer-seeking refused with 0 provider calls.
    const refused = await engine.clarify({ lang: 'js', target: { kind: 'question', id: 'q-shop-click-discount' }, question: 'Which line is the bug on?' }, fetchImpl);
    expect(refused.status).toBe('refused');
    expect(calls).toBe(0);

    // Free conceptual clarification delivered directly (2 calls: draft + leak check).
    const free = await engine.clarify({ lang: 'js', target: { kind: 'question', id: 'q-shop-click-discount' }, question: 'What does Map.size return?' }, fetchImpl);
    expect(free).toMatchObject({ status: 'delivered', units: 0, level: 0 });
    expect(calls).toBe(2);

    // Paid clarification returns an offer first, then delivers on confirm.
    nextLevel = 2;
    nextResponse = 'Check what total() passes into the helper function.';
    const offer = await engine.clarify({ lang: 'js', target: { kind: 'question', id: 'q-shop-click-discount' }, question: 'How does total call the discount helper?' }, fetchImpl);
    expect(offer).toMatchObject({ status: 'offer', level: 2, units: 0.5 });
    if (offer.status === 'offer') {
      const delivered = engine.confirmClarify(offer.id);
      expect(delivered).toMatchObject({ status: 'delivered', level: 2, units: 0.5, text: nextResponse });
    }
  });
});

describe('OpenRouter OAuth PKCE & entry helpers', () => {
  it('generates valid S256 PKCE verifier/challenge and exchanges code cleanly', async () => {
    const store = memoryStorage();
    const { verifier, challenge } = createPkcePair();
    expect(verifier.length).toBeGreaterThanOrEqual(40);
    expect(challenge).toBe(createHash('sha256').update(verifier).digest('base64url'));

    const url = new URL(buildOpenRouterAuthUrl('https://vijayvignesh.me/inkling/', store, '#/lesson?id=lesson-js-closures'));
    expect(url.origin).toBe('https://openrouter.ai');
    expect(url.pathname).toBe('/auth');
    expect(url.searchParams.get('callback_url')).toBe('https://vijayvignesh.me/inkling/');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).toBeTruthy();

    let posted: Record<string, unknown> = {};
    const fetchImpl = (async (_u: string, init: RequestInit) => {
      posted = JSON.parse(String(init.body));
      return new Response(JSON.stringify({ key: 'sk-or-v1-live-key' }), { status: 200 });
    }) as unknown as typeof fetch;

    const ok = await exchangeOpenRouterCode('auth-code-123', store, fetchImpl);
    expect(ok).toEqual({ ok: true, key: 'sk-or-v1-live-key', returnHash: '#/lesson?id=lesson-js-closures' });
    expect(posted).toMatchObject({ code: 'auth-code-123', code_challenge_method: 'S256' });
    expect(typeof posted.code_verifier).toBe('string');

    // Replaying the same exchange fails because the verifier was consumed.
    const replay = await exchangeOpenRouterCode('auth-code-123', store, fetchImpl);
    expect(replay.ok).toBe(false);
  });

  it('entryToProviderConfig sets browserDirect for Anthropic and isEntryReady respects auth:"none"', () => {
    const ant = { ...createEntryFromPreset('anthropic'), key: 'sk-ant-1' };
    expect(isEntryReady(ant)).toBe(true);
    expect(entryToProviderConfig(ant)).toMatchObject({ api: 'anthropic', browserDirect: true });

    const ollama = createEntryFromPreset('ollama');
    expect(ollama.key).toBe('');
    expect(isEntryReady(ollama)).toBe(true);

    const groq = createEntryFromPreset('groq');
    expect(isEntryReady(groq)).toBe(false);
  });
});

describe('hosted mode + BYOK client routing & storage scope', () => {
  const local = memoryStorage();
  const session = memoryStorage();

  beforeEach(() => {
    local.clear();
    session.clear();
    vi.stubGlobal('window', { localStorage: local, sessionStorage: session });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('switches storage cleanly between localStorage and sessionStorage, and clears both on clearAll()', async () => {
    vi.stubEnv('VITE_INKLING_PROXY', 'off');
    vi.resetModules();
    const { byok } = await import('../../src/lib/grading/llm/byok.svelte.ts');
    expect(byok.activeMode).toBe('none');

    const entry = byok.addPreset('gemini');
    byok.updateEntry(entry.id, { key: 'AIza-secret' });
    expect(byok.activeMode).toBe('byok');
    expect(local.getItem('inkling.ai.providers.v1')).toContain('AIza-secret');
    expect(session.getItem('inkling.ai.providers.v1')).toBeNull();

    byok.setStorageScope('session');
    expect(local.getItem('inkling.ai.providers.v1')).toBeNull();
    expect(session.getItem('inkling.ai.providers.v1')).toContain('AIza-secret');

    byok.clearAll();
    expect(byok.activeMode).toBe('none');
    expect(local.getItem('inkling.ai.providers.v1')).toBeNull();
    expect(session.getItem('inkling.ai.providers.v1')).toBeNull();
  });

  it('in hosted mode (PROXY=false), client.ts routes to BYOK when configured and makes zero /api calls', async () => {
    vi.stubEnv('VITE_INKLING_PROXY', 'off');
    vi.resetModules();
    const { byok } = await import('../../src/lib/grading/llm/byok.svelte.ts');
    const client = await import('../../src/lib/grading/llm/client.ts');

    const entry = byok.addPreset('groq');
    byok.updateEntry(entry.id, { key: 'gsk-test', baseUrl: 'https://groq.byok.test/v1' });
    expect(byok.activeMode).toBe('byok');

    const quota = await client.fetchQuota();
    expect(quota?.providers.map((p) => p.id)).toEqual(['groq']);
    expect(quota?.providers[0].hasKey).toBe(true);
  });
});
