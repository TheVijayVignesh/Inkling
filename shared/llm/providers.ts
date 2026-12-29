// One call to an LLM endpoint: OpenAI-compatible chat completions (Groq, NVIDIA NIM, Gemini, OpenRouter, OpenAI,
// Ollama, LM Studio, custom endpoints) or Anthropic Messages API. Portable between Node and browser.
import type { ProviderConfig, StructuredMode, TaskConfig } from './config.ts';

export type Fetch = typeof fetch;

export interface ChatMessage {
  role: 'system' | 'user';
  content: string;
}

export interface CallInput {
  provider: ProviderConfig;
  key: string;
  model: string;
  task: TaskConfig;
  messages: ChatMessage[];
  schema: { name: string; schema: object };
}

export type CallFailure = 'rate-limit' | 'payment' | 'timeout' | 'http' | 'network' | 'invalid-json';

export type CallResult =
  | { ok: true; json: unknown; tokens: number; headers: Headers; usedStructured?: Exclude<StructuredMode, 'auto'> }
  | { ok: false; kind: CallFailure; status?: number; message: string; headers?: Headers; tokens: number };

const isOpenAiReasoningModel = (model: string, baseUrl: string) =>
  /api\.openai\.com/i.test(baseUrl) && /^(o[134](?:$|[-.])|gpt-5(?:$|[-.]))/i.test(model.trim());

/** Builds an OpenAI-compatible /chat/completions request body. */
export function requestBody(
  c: CallInput,
  modeOverride?: Exclude<StructuredMode, 'auto'>,
  dropReasoning = false,
): Record<string, unknown> {
  const effectiveMode: Exclude<StructuredMode, 'auto'> =
    modeOverride ?? (c.provider.structured === 'auto' ? 'json_schema' : c.provider.structured);
  const openAiReasoning = isOpenAiReasoningModel(c.model, c.provider.baseUrl);
  const maxParam = c.provider.maxTokensParam ?? (openAiReasoning ? 'max_completion_tokens' : 'max_tokens');

  let messages = c.messages;
  if (effectiveMode === 'prompt') {
    const schemaNote = `\n\nRespond with a single valid JSON object matching this JSON Schema (no markdown or extra text):\n${JSON.stringify(c.schema.schema)}`;
    messages = c.messages.map((m, i) => (i === 0 && m.role === 'system' ? { ...m, content: m.content + schemaNote } : m));
    if (!messages.some((m) => m.role === 'system')) messages = [{ role: 'system', content: schemaNote.trim() }, ...messages];
  }

  const body: Record<string, unknown> = {
    model: c.model,
    messages,
    [maxParam]: c.task.maxTokens,
  };
  if (!openAiReasoning) body.temperature = c.task.temperature;
  if (effectiveMode === 'json_schema') {
    body.response_format = { type: 'json_schema', json_schema: { name: c.schema.name, strict: true, schema: c.schema.schema } };
  } else if (effectiveMode === 'json_object') {
    body.response_format = { type: 'json_object' };
  }
  if (!dropReasoning && c.task.reasoningEffort && c.provider.reasoning === 'reasoning_effort') body.reasoning_effort = c.task.reasoningEffort;
  if (!dropReasoning && c.task.reasoningEffort && c.provider.reasoning === 'openrouter') body.reasoning = { effort: c.task.reasoningEffort, exclude: true };
  return body;
}

/** Builds an Anthropic /v1/messages request body using forced tool_use for strict schema conformance. */
export function anthropicRequestBody(c: CallInput): Record<string, unknown> {
  const system = c.messages
    .filter((m) => m.role === 'system')
    .map((m) => m.content)
    .join('\n\n');
  const messages = c.messages.filter((m) => m.role !== 'system').map((m) => ({ role: m.role, content: m.content }));
  return {
    model: c.model,
    max_tokens: c.task.maxTokens,
    temperature: c.task.temperature,
    ...(system ? { system } : {}),
    messages,
    tools: [
      {
        name: c.schema.name,
        description: 'Return the structured JSON result.',
        input_schema: c.schema.schema,
      },
    ],
    tool_choice: { type: 'tool', name: c.schema.name },
  };
}

/** The JSON object in a reply, tolerating <think> blocks and ```json fences around it. */
export function parseReply(content: unknown): unknown {
  if (typeof content !== 'string') throw new Error('reply has no text content');
  const stripped = content
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```$/, '')
    .trim();
  try {
    return JSON.parse(stripped);
  } catch (e) {
    // Some local/open-weight models add brief prose before/after the JSON object: extract an outer { ... } block.
    const start = stripped.indexOf('{');
    const end = stripped.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(stripped.slice(start, end + 1));
      } catch {
        /* fall through to original error */
      }
    }
    throw e;
  }
}

async function callAnthropic(c: CallInput, fetchImpl: Fetch, estimate: number): Promise<CallResult> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), c.provider.timeoutMs);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'anthropic-version': '2023-06-01',
    ...(c.provider.headers ?? {}),
  };
  if (c.key) headers['x-api-key'] = c.key;
  if (c.provider.browserDirect) headers['anthropic-dangerous-direct-browser-access'] = 'true';

  let res: Response;
  try {
    res = await fetchImpl(`${c.provider.baseUrl.replace(/\/$/, '')}/messages`, {
      method: 'POST',
      headers,
      body: JSON.stringify(anthropicRequestBody(c)),
      signal: ctrl.signal,
    });
  } catch (e) {
    clearTimeout(timer);
    const aborted = ctrl.signal.aborted;
    return { ok: false, kind: aborted ? 'timeout' : 'network', message: aborted ? `no reply within ${c.provider.timeoutMs} ms` : String(e), tokens: 0 };
  }
  try {
    const text = await res.text();
    clearTimeout(timer);
    if (res.status === 429) return { ok: false, kind: 'rate-limit', status: 429, message: brief(text), headers: res.headers, tokens: 0 };
    if (res.status === 402) return { ok: false, kind: 'payment', status: 402, message: brief(text), headers: res.headers, tokens: 0 };
    if (!res.ok) return { ok: false, kind: 'http', status: res.status, message: brief(text), headers: res.headers, tokens: 0 };
    let data: {
      content?: { type?: string; name?: string; input?: unknown; text?: string }[];
      usage?: { input_tokens?: number; output_tokens?: number };
    };
    try {
      data = JSON.parse(text);
    } catch {
      return { ok: false, kind: 'invalid-json', status: res.status, message: 'reply was not JSON', headers: res.headers, tokens: estimate };
    }
    const tokens = (Number(data.usage?.input_tokens) || 0) + (Number(data.usage?.output_tokens) || 0) || estimate;
    const tool = data.content?.find((b) => b.type === 'tool_use' && b.name === c.schema.name);
    if (tool && tool.input && typeof tool.input === 'object') {
      return { ok: true, json: tool.input, tokens, headers: res.headers, usedStructured: 'json_schema' };
    }
    const textBlock = data.content?.find((b) => b.type === 'text' && typeof b.text === 'string');
    try {
      return { ok: true, json: parseReply(textBlock?.text), tokens, headers: res.headers, usedStructured: 'prompt' };
    } catch (e) {
      return { ok: false, kind: 'invalid-json', status: res.status, message: `model output: ${String(e)}`, headers: res.headers, tokens };
    }
  } catch (e) {
    clearTimeout(timer);
    const aborted = ctrl.signal.aborted;
    return { ok: false, kind: aborted ? 'timeout' : 'network', message: String(e), tokens: 0 };
  }
}

async function callOpenAiOnce(
  c: CallInput,
  fetchImpl: Fetch,
  estimate: number,
  mode: Exclude<StructuredMode, 'auto'>,
  dropReasoning: boolean,
): Promise<CallResult> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), c.provider.timeoutMs);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(c.provider.headers ?? {}),
  };
  if (c.provider.auth !== 'none' || c.key) {
    if (c.key) headers.Authorization = `Bearer ${c.key}`;
  }
  let res: Response;
  try {
    res = await fetchImpl(`${c.provider.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody(c, mode, dropReasoning)),
      signal: ctrl.signal,
    });
  } catch (e) {
    clearTimeout(timer);
    const aborted = ctrl.signal.aborted;
    return { ok: false, kind: aborted ? 'timeout' : 'network', message: aborted ? `no reply within ${c.provider.timeoutMs} ms` : String(e), tokens: 0 };
  }
  try {
    const text = await res.text();
    clearTimeout(timer);
    if (res.status === 429) return { ok: false, kind: 'rate-limit', status: 429, message: brief(text), headers: res.headers, tokens: 0 };
    if (res.status === 402) return { ok: false, kind: 'payment', status: 402, message: brief(text), headers: res.headers, tokens: 0 };
    if (!res.ok) return { ok: false, kind: 'http', status: res.status, message: brief(text), headers: res.headers, tokens: 0 };
    let data: { choices?: { message?: { content?: unknown } }[]; usage?: { total_tokens?: number } };
    try {
      data = JSON.parse(text);
    } catch {
      return { ok: false, kind: 'invalid-json', status: res.status, message: 'reply was not JSON', headers: res.headers, tokens: estimate };
    }
    const tokens = Number(data.usage?.total_tokens) || estimate;
    try {
      return { ok: true, json: parseReply(data.choices?.[0]?.message?.content), tokens, headers: res.headers, usedStructured: mode };
    } catch (e) {
      return { ok: false, kind: 'invalid-json', status: res.status, message: `model output: ${String(e)}`, headers: res.headers, tokens };
    }
  } catch (e) {
    clearTimeout(timer);
    const aborted = ctrl.signal.aborted;
    return { ok: false, kind: aborted ? 'timeout' : 'network', message: String(e), tokens: 0 };
  }
}

export async function callProvider(c: CallInput, fetchImpl: Fetch, estimate: number): Promise<CallResult> {
  if (c.provider.api === 'anthropic') return callAnthropic(c, fetchImpl, estimate);
  if (c.provider.structured !== 'auto') return callOpenAiOnce(c, fetchImpl, estimate, c.provider.structured, false);

  // Auto mode: try strict json_schema first, then downgrade cleanly on HTTP 400 (unsupported schema / reasoning param).
  const first = await callOpenAiOnce(c, fetchImpl, estimate, 'json_schema', false);
  if (first.ok || first.kind !== 'http' || first.status !== 400) return first;
  const second = await callOpenAiOnce(c, fetchImpl, estimate, 'json_object', true);
  if (second.ok || second.kind !== 'http' || second.status !== 400) return second;
  return callOpenAiOnce(c, fetchImpl, estimate, 'prompt', true);
}

export interface TestProviderResult {
  ok: boolean;
  ms: number;
  usedStructured?: Exclude<StructuredMode, 'auto'>;
  message: string;
}

const PING_SCHEMA = {
  name: 'ping',
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['ok'],
    properties: { ok: { type: 'boolean' } },
  },
};

/** Small structured-JSON connectivity test for the Settings UI. */
export async function testProvider(
  provider: ProviderConfig,
  key: string,
  fetchImpl: Fetch = fetch,
): Promise<TestProviderResult> {
  const started = Date.now();
  const r = await callProvider(
    {
      provider: { ...provider, timeoutMs: Math.min(provider.timeoutMs, 20_000) },
      key,
      model: provider.model,
      task: { maxTokens: 120, temperature: 0 },
      messages: [
        { role: 'system', content: 'Reply with JSON: {"ok": true}.' },
        { role: 'user', content: 'ping' },
      ],
      schema: PING_SCHEMA,
    },
    fetchImpl,
    60,
  );
  const ms = Date.now() - started;
  if (r.ok && r.json && typeof r.json === 'object' && (r.json as Record<string, unknown>).ok === true) {
    const modeLabel =
      r.usedStructured === 'json_schema' ? 'strict JSON' : r.usedStructured === 'json_object' ? 'JSON mode' : 'prompt JSON';
    return { ok: true, ms, usedStructured: r.usedStructured, message: `Connected in ${ms} ms (${modeLabel}).` };
  }
  if (r.ok) {
    return { ok: false, ms, message: 'Connected, but the model did not return the expected JSON shape.' };
  }
  if (r.kind === 'http' && (r.status === 401 || r.status === 403)) {
    return { ok: false, ms, message: `Authentication failed (HTTP ${r.status}). Check your API key.` };
  }
  if (r.kind === 'http' && r.status === 404) {
    return { ok: false, ms, message: `Model or endpoint not found (HTTP 404). Check the model name and base URL.` };
  }
  if (r.kind === 'rate-limit') {
    return { ok: false, ms, message: 'Rate limited (HTTP 429). Your key works, but you hit a rate limit right now.' };
  }
  if (r.kind === 'payment') {
    return { ok: false, ms, message: 'Insufficient credits or quota (HTTP 402) on this provider account.' };
  }
  if (r.kind === 'timeout') {
    return { ok: false, ms, message: `Timed out after ${ms} ms. Check the endpoint URL or try a faster model.` };
  }
  if (r.kind === 'network') {
    const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::|\/|$)/i.test(provider.baseUrl);
    const hint = isLocal
      ? 'Make sure your local server is running and allows browser CORS (e.g. OLLAMA_ORIGINS=* for Ollama).'
      : 'Network error or blocked by browser CORS. Check the URL, or use a CORS-enabled provider / the local proxy.';
    return { ok: false, ms, message: hint };
  }
  return { ok: false, ms, message: r.status ? `HTTP ${r.status}: ${r.message}` : r.message };
}

// Error bodies can echo request details; keep only a short, single-line summary.
const brief = (s: string) => s.replace(/\s+/g, ' ').slice(0, 160);

/** "1m30.5s", "2.5s", "250ms" or plain seconds → milliseconds. */
export function parseDuration(v: string | null): number | null {
  if (!v) return null;
  if (/^\d+(\.\d+)?$/.test(v)) return Number(v) * 1000;
  let ms = 0;
  let matched = false;
  for (const [, n, unit] of v.matchAll(/(\d+(?:\.\d+)?)(ms|h|m|s)/g)) {
    matched = true;
    ms += Number(n) * (unit === 'h' ? 3_600_000 : unit === 'm' ? 60_000 : unit === 's' ? 1000 : 1);
  }
  return matched ? ms : null;
}

/** Rate-limit headers, in OpenAI/Groq, OpenRouter and Anthropic forms. */
export function readRateHeaders(h: Headers | undefined, now: number) {
  if (!h) return null;
  const num = (k: string) => (h.get(k) !== null && h.get(k) !== '' && !Number.isNaN(Number(h.get(k))) ? Number(h.get(k)) : undefined);
  const remainingRequests =
    num('x-ratelimit-remaining-requests') ?? num('x-ratelimit-remaining') ?? num('anthropic-ratelimit-requests-remaining');
  const remainingTokens = num('x-ratelimit-remaining-tokens') ?? num('anthropic-ratelimit-tokens-remaining');
  let retryAfter = parseDuration(h.get('retry-after'));
  const resetReq = h.get('x-ratelimit-reset-requests');
  const resetRaw = h.get('x-ratelimit-reset');
  // OpenRouter's reset is an epoch in ms; Groq's is a duration.
  const reset = resetReq ? parseDuration(resetReq) : resetRaw && /^\d{12,}$/.test(resetRaw) ? Number(resetRaw) - now : parseDuration(resetRaw);
  if (retryAfter === null && remainingRequests === 0 && reset !== null) retryAfter = reset;
  if (remainingRequests === undefined && remainingTokens === undefined && retryAfter === null) return null;
  return { remainingRequests, remainingTokens, retryAfterMs: retryAfter };
}
