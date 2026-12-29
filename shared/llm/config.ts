// Shared configuration types for both the Node proxy (proxy/config.ts) and the browser BYOK engine.
import type { GradingTask, LimitSet } from '../../src/lib/grading/llm/types.ts';

/** Every kind of model call: the rubric-grading tasks plus the clarification tutor and its leak check. */
export type CallTask = GradingTask | 'clarify' | 'clarify-leak-check';

/** How strict JSON is requested: strict JSON schema, JSON object mode, prompt-only JSON, or auto-downgrade on 400. */
export type StructuredMode = 'json_schema' | 'json_object' | 'prompt' | 'auto';

export interface ProviderConfig {
  name: string;
  baseUrl: string;
  /** API dialect: OpenAI Chat Completions (default) or Anthropic Messages API. */
  api?: 'openai' | 'anthropic';
  /** Authentication scheme: Bearer / x-api-key (default) or 'none' for keyless local servers (Ollama, LM Studio). */
  auth?: 'bearer' | 'none';
  /** Environment variable holding the key (Node proxy); optional when auth === 'none' or in browser BYOK. */
  keyEnv?: string;
  model: string;
  /** Optional faster/cheaper model override for the tutor leak-check call. */
  leakCheckModel?: string;
  /** How strict JSON is requested: a JSON schema (strict), JSON object, prompt-only, or auto-downgrade. */
  structured: StructuredMode;
  /** How reasoning effort is passed: OpenAI-style `reasoning_effort`, OpenRouter's `reasoning`, or not at all. */
  reasoning?: 'reasoning_effort' | 'openrouter' | 'none';
  /** Override token limit parameter name (OpenAI reasoning models use `max_completion_tokens`). */
  maxTokensParam?: 'max_tokens' | 'max_completion_tokens';
  /** Sends `anthropic-dangerous-direct-browser-access: true` for direct browser calls to Anthropic. */
  browserDirect?: boolean;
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

export interface LlmConfig {
  router: { maxAttempts: number; order: string[] };
  providers: Record<string, ProviderConfig>;
  tasks: Record<CallTask, TaskConfig>;
}

export const DEFAULT_TASKS: Record<CallTask, TaskConfig> = {
  'explain-function': { maxTokens: 3000, temperature: 0, reasoningEffort: 'medium' },
  'explain-file': { maxTokens: 3500, temperature: 0, reasoningEffort: 'medium' },
  'codebase-summary': { maxTokens: 4000, temperature: 0, reasoningEffort: 'medium' },
  'data-flow': { maxTokens: 4000, temperature: 0, reasoningEffort: 'medium' },
  'boss-root-cause': { maxTokens: 3500, temperature: 0, reasoningEffort: 'medium' },
  'boss-fix-plan': { maxTokens: 3500, temperature: 0, reasoningEffort: 'medium' },
  'boss-regression-test': { maxTokens: 3500, temperature: 0, reasoningEffort: 'medium' },
  clarify: { maxTokens: 2500, temperature: 0, reasoningEffort: 'medium' },
  'clarify-leak-check': { maxTokens: 1500, temperature: 0, reasoningEffort: 'low' },
};
