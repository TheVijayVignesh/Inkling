// Loads and checks proxy/config.json (or the file named by INKLING_PROXY_CONFIG). Models and limits live there.
import { readFileSync } from 'node:fs';
import type { GradingTask, LimitSet } from '../src/lib/grading/llm/types.ts';

/** Every kind of model call: the rubric-grading tasks plus the clarification tutor and its leak check. */
export type CallTask = GradingTask | 'clarify' | 'clarify-leak-check';

export interface ProviderConfig {
  name: string;
  baseUrl: string;
  /** Environment variable holding the key; the provider is skipped when it is empty. */
  keyEnv: string;
  model: string;
  /** How strict JSON is requested: a JSON schema (strict) or plain JSON mode. */
  structured: 'json_schema' | 'json_object';
  /** How reasoning effort is passed: OpenAI-style `reasoning_effort`, OpenRouter's `reasoning`, or not at all. */
  reasoning?: 'reasoning_effort' | 'openrouter' | 'none';
  limits: LimitSet;
  /** Midnight in this zone resets the daily counters (Gemini resets at midnight Pacific). */
  dayResetTz: string;
  timeoutMs: number;
  headers?: Record<string, string>;
}

export interface TaskConfig {
  maxTokens: number;
  temperature: number;
  reasoningEffort?: 'low' | 'medium' | 'high';
  /** Per-provider model overrides for this task. */
  models?: Record<string, string>;
}

export interface ProxyConfig {
  port: number;
  router: { maxAttempts: number; order: string[] };
  providers: Record<string, ProviderConfig>;
  tasks: Record<CallTask, TaskConfig>;
}

export function loadConfig(path: string): ProxyConfig {
  const c = JSON.parse(readFileSync(path, 'utf8')) as ProxyConfig;
  const problems: string[] = [];
  if (!Number.isInteger(c.port)) problems.push('port must be an integer');
  if (!(c.router?.maxAttempts >= 1)) problems.push('router.maxAttempts must be >= 1');
  for (const id of c.router?.order ?? []) {
    const p = c.providers?.[id];
    if (!p) problems.push(`router.order names unknown provider ${id}`);
    else if (!p.baseUrl || !p.keyEnv || !p.model) problems.push(`provider ${id} needs baseUrl, keyEnv and model`);
  }
  if (problems.length) throw new Error(`proxy config ${path}: ${problems.join('; ')}`);
  return c;
}
