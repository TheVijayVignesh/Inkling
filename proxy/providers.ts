// One call to an OpenAI-compatible chat endpoint (Groq, NVIDIA NIM, Gemini's OpenAI layer and OpenRouter all speak
// it). Returns the parsed JSON reply or a classified failure; never retries (the router decides what happens next).
import type { ProviderConfig, TaskConfig } from './config.ts';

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
  | { ok: true; json: unknown; tokens: number; headers: Headers }
  | { ok: false; kind: CallFailure; status?: number; message: string; headers?: Headers; tokens: number };

export function requestBody(c: CallInput): Record<string, unknown> {
  const body: Record<string, unknown> = {
    model: c.model,
    messages: c.messages,
    temperature: c.task.temperature,
    max_tokens: c.task.maxTokens,
    response_format:
      c.provider.structured === 'json_schema'
        ? { type: 'json_schema', json_schema: { name: c.schema.name, strict: true, schema: c.schema.schema } }
        : { type: 'json_object' },
  };
  if (c.task.reasoningEffort && c.provider.reasoning === 'reasoning_effort') body.reasoning_effort = c.task.reasoningEffort;
  if (c.task.reasoningEffort && c.provider.reasoning === 'openrouter') body.reasoning = { effort: c.task.reasoningEffort, exclude: true };
  return body;
}

/** The JSON object in a reply, tolerating a ```json fence around it. */
export function parseReply(content: unknown): unknown {
  if (typeof content !== 'string') throw new Error('reply has no text content');
  const t = content
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```$/, '')
    .trim();
  return JSON.parse(t);
}

export async function callProvider(c: CallInput, fetchImpl: Fetch, estimate: number): Promise<CallResult> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), c.provider.timeoutMs);
  let res: Response;
  try {
    res = await fetchImpl(`${c.provider.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${c.key}`, ...(c.provider.headers ?? {}) },
      body: JSON.stringify(requestBody(c)),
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
      return { ok: true, json: parseReply(data.choices?.[0]?.message?.content), tokens, headers: res.headers };
    } catch (e) {
      return { ok: false, kind: 'invalid-json', status: res.status, message: `model output: ${String(e)}`, headers: res.headers, tokens };
    }
  } catch (e) {
    clearTimeout(timer);
    const aborted = ctrl.signal.aborted;
    return { ok: false, kind: aborted ? 'timeout' : 'network', message: String(e), tokens: 0 };
  }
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

/** Rate-limit headers, in the forms Groq/OpenAI (x-ratelimit-*-requests) and OpenRouter (x-ratelimit-*) send. */
export function readRateHeaders(h: Headers | undefined, now: number) {
  if (!h) return null;
  const num = (k: string) => (h.get(k) !== null && h.get(k) !== '' && !Number.isNaN(Number(h.get(k))) ? Number(h.get(k)) : undefined);
  const remainingRequests = num('x-ratelimit-remaining-requests') ?? num('x-ratelimit-remaining');
  const remainingTokens = num('x-ratelimit-remaining-tokens');
  let retryAfter = parseDuration(h.get('retry-after'));
  const resetReq = h.get('x-ratelimit-reset-requests');
  const resetRaw = h.get('x-ratelimit-reset');
  // OpenRouter's reset is an epoch in ms; Groq's is a duration.
  const reset = resetReq ? parseDuration(resetReq) : resetRaw && /^\d{12,}$/.test(resetRaw) ? Number(resetRaw) - now : parseDuration(resetRaw);
  if (retryAfter === null && remainingRequests === 0 && reset !== null) retryAfter = reset;
  if (remainingRequests === undefined && remainingTokens === undefined && retryAfter === null) return null;
  return { remainingRequests, remainingTokens, retryAfterMs: retryAfter };
}
