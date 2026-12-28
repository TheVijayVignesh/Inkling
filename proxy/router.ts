// The provider chain, shared by every grading task: tries providers in the configured order, skipping those without
// a key, cooling down, or at a configured limit; falls through on 429, 402, timeouts, network errors and replies that
// are not valid JSON or fail the task's validation. At most `maxAttempts` calls per grade, never two on one provider.
import type { CallTask, ProxyConfig } from './config.ts';
import { callProvider, readRateHeaders, type ChatMessage, type Fetch } from './providers.ts';
import type { Usage } from './usage.ts';

export interface Attempt {
  provider: string;
  outcome: 'ok' | 'skipped' | 'rate-limit' | 'payment' | 'timeout' | 'http' | 'network' | 'invalid-json' | 'invalid-output';
  detail?: string;
}

export type RouteResult<T> =
  | { ok: true; value: T; provider: string; model: string; attempts: Attempt[] }
  | { ok: false; attempts: Attempt[] };

export interface RouteInput<T> {
  task: CallTask;
  messages: ChatMessage[];
  schema: { name: string; schema: object };
  /** Turns the model's JSON into a result, or throws to reject it (the next provider is tried). */
  accept: (json: unknown) => T;
  /** Providers not to use (a re-grade must use a different one). */
  exclude?: string[];
}

const DEFAULT_COOLDOWN_MS = 60_000;

// Plain words for the learner (provider error bodies stay in the proxy's last-error record, never in a grade).
const FAILURE = {
  'rate-limit': 'rate limited',
  payment: 'quota used up',
  timeout: 'timed out',
  http: 'unavailable',
  network: 'unreachable',
  'invalid-json': 'reply was not valid JSON',
} as const;

/** Rough token count for limit checks before a call: ~4 characters per token plus the reply budget. */
export const estimateTokens = (messages: ChatMessage[], maxTokens: number) =>
  Math.ceil(messages.reduce((t, m) => t + m.content.length, 0) / 4) + maxTokens;

export class Router {
  private config: ProxyConfig;
  private env: Record<string, string | undefined>;
  private usage: Usage;
  private fetchImpl: Fetch;
  private now: () => number;

  constructor(config: ProxyConfig, env: Record<string, string | undefined>, usage: Usage, fetchImpl: Fetch, now: () => number = Date.now) {
    this.config = config;
    this.env = env;
    this.usage = usage;
    this.fetchImpl = fetchImpl;
    this.now = now;
  }

  name(id: string) {
    return this.config.providers[id]?.name ?? id;
  }

  hasKey(id: string) {
    const p = this.config.providers[id];
    return !!p && !!this.env[p.keyEnv]?.trim();
  }

  async route<T>(input: RouteInput<T>): Promise<RouteResult<T>> {
    const attempts: Attempt[] = [];
    const taskCfg = this.config.tasks[input.task];
    let calls = 0;
    for (const id of this.config.router.order) {
      const p = this.config.providers[id];
      if (input.exclude?.includes(id)) continue;
      if (!this.hasKey(id)) {
        attempts.push({ provider: id, outcome: 'skipped', detail: 'no key' });
        continue;
      }
      if (calls >= this.config.router.maxAttempts) break;
      const estimate = estimateTokens(input.messages, taskCfg.maxTokens);
      const over = this.usage.wouldExceed(id, p.dayResetTz, p.limits, estimate);
      if (over) {
        attempts.push({ provider: id, outcome: 'skipped', detail: over });
        continue;
      }
      calls++;
      const model = taskCfg.models?.[id] ?? p.model;
      const entry = this.usage.begin(id, p.dayResetTz, estimate);
      const r = await callProvider({ provider: p, key: this.env[p.keyEnv]!.trim(), model, task: taskCfg, messages: input.messages, schema: input.schema }, this.fetchImpl, estimate);
      this.usage.settle(id, p.dayResetTz, entry, r.tokens);
      const now = this.now();
      const rate = readRateHeaders(r.headers, now);
      if (rate && (rate.remainingRequests !== undefined || rate.remainingTokens !== undefined))
        this.usage.live(id, p.dayResetTz, { remainingRequests: rate.remainingRequests, remainingTokens: rate.remainingTokens, at: now });
      const retryAfterMs = rate?.retryAfterMs && rate.retryAfterMs > 0 ? rate.retryAfterMs : null;
      if (retryAfterMs && (rate?.remainingRequests === 0 || (!r.ok && r.kind === 'rate-limit'))) this.usage.block(id, p.dayResetTz, now + retryAfterMs);

      if (!r.ok) {
        if (r.kind === 'rate-limit' || r.kind === 'payment') {
          if (!retryAfterMs) this.usage.block(id, p.dayResetTz, now + DEFAULT_COOLDOWN_MS);
        }
        this.usage.error(id, p.dayResetTz, r.kind, r.status ? `HTTP ${r.status}: ${r.message}` : r.message);
        attempts.push({ provider: id, outcome: r.kind, detail: FAILURE[r.kind] + (r.kind === 'http' && r.status ? ` (HTTP ${r.status})` : '') });
        continue;
      }
      try {
        const value = input.accept(r.json);
        attempts.push({ provider: id, outcome: 'ok' });
        return { ok: true, value, provider: id, model, attempts };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        this.usage.error(id, p.dayResetTz, 'invalid-output', msg);
        attempts.push({ provider: id, outcome: 'invalid-output', detail: 'reply failed validation' });
      }
    }
    return { ok: false, attempts };
  }
}
