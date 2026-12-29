// Curated BYOK provider presets for Inkling's AI Tutor and written-answer grader.
import type { LimitSet } from './types';
import type { StructuredMode } from '../../../../shared/llm/config';

export type PresetId = 'openrouter' | 'gemini' | 'groq' | 'openai' | 'anthropic' | 'ollama' | 'lmstudio' | 'custom';

export interface ProviderPreset {
  id: PresetId;
  name: string;
  badge: string;
  summary: string;
  baseUrl: string;
  api: 'openai' | 'anthropic';
  auth: 'bearer' | 'none';
  defaultModel: string;
  suggestedModels: string[];
  structured: StructuredMode;
  reasoning: 'reasoning_effort' | 'openrouter' | 'none';
  limits: LimitSet;
  dayResetTz: string;
  timeoutMs: number;
  keyUrl?: string;
  keyPlaceholder?: string;
  supportsOAuth?: boolean;
  local?: boolean;
  corsNote?: string;
}

export const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: 'openrouter',
    name: 'OpenRouter',
    badge: '1-click or key · Free models',
    summary: 'Sign in with OpenRouter in two clicks (no copy-paste) or paste a key. Includes free models and hundreds of paid models.',
    baseUrl: 'https://openrouter.ai/api/v1',
    api: 'openai',
    auth: 'bearer',
    defaultModel: 'nvidia/nemotron-3-super-120b-a12b:free',
    suggestedModels: [
      'nvidia/nemotron-3-super-120b-a12b:free',
      'google/gemini-2.5-flash',
      'openai/gpt-4.1-mini',
      'anthropic/claude-haiku-4.5',
    ],
    structured: 'auto',
    reasoning: 'openrouter',
    limits: { rpm: 20, rpd: 50 },
    dayResetTz: 'UTC',
    timeoutMs: 90_000,
    keyUrl: 'https://openrouter.ai/keys',
    keyPlaceholder: 'sk-or-v1-…',
    supportsOAuth: true,
  },
  {
    id: 'gemini',
    name: 'Gemini',
    badge: 'Google · Free tier',
    summary: 'Generous free tier from Google AI Studio. Fast, reliable structured output, works directly from the browser.',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    api: 'openai',
    auth: 'bearer',
    defaultModel: 'gemini-2.5-flash',
    suggestedModels: ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro'],
    structured: 'json_schema',
    reasoning: 'reasoning_effort',
    limits: { rpm: 10, rpd: 250, tpm: 250_000 },
    dayResetTz: 'America/Los_Angeles',
    timeoutMs: 60_000,
    keyUrl: 'https://aistudio.google.com/apikey',
    keyPlaceholder: 'AIza…',
  },
  {
    id: 'groq',
    name: 'Groq',
    badge: 'Free tier · Fast',
    summary: 'Very fast inference with a free developer tier. Works directly from the browser.',
    baseUrl: 'https://api.groq.com/openai/v1',
    api: 'openai',
    auth: 'bearer',
    defaultModel: 'openai/gpt-oss-120b',
    suggestedModels: ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile'],
    structured: 'json_schema',
    reasoning: 'reasoning_effort',
    limits: { rpm: 30, rpd: 1000, tpm: 8000, tpd: 200_000 },
    dayResetTz: 'UTC',
    timeoutMs: 60_000,
    keyUrl: 'https://console.groq.com/keys',
    keyPlaceholder: 'gsk_…',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    badge: 'Paid',
    summary: 'Use your OpenAI API key directly from the browser. Supports GPT-4.1, GPT-4o, and o-series models.',
    baseUrl: 'https://api.openai.com/v1',
    api: 'openai',
    auth: 'bearer',
    defaultModel: 'gpt-4.1-mini',
    suggestedModels: ['gpt-4.1-mini', 'gpt-4o-mini', 'o4-mini', 'gpt-5-mini'],
    structured: 'auto',
    reasoning: 'none',
    limits: {},
    dayResetTz: 'UTC',
    timeoutMs: 60_000,
    keyUrl: 'https://platform.openai.com/api-keys',
    keyPlaceholder: 'sk-…',
  },
  {
    id: 'anthropic',
    name: 'Anthropic (Claude)',
    badge: 'Paid',
    summary: 'Calls Anthropic Messages API directly from the browser using strict tool schemas.',
    baseUrl: 'https://api.anthropic.com/v1',
    api: 'anthropic',
    auth: 'bearer',
    defaultModel: 'claude-haiku-4-5',
    suggestedModels: ['claude-haiku-4-5', 'claude-sonnet-4-5'],
    structured: 'json_schema',
    reasoning: 'none',
    limits: {},
    dayResetTz: 'UTC',
    timeoutMs: 60_000,
    keyUrl: 'https://console.anthropic.com/settings/keys',
    keyPlaceholder: 'sk-ant-…',
  },
  {
    id: 'ollama',
    name: 'Ollama (Local)',
    badge: 'Local · Free',
    summary: 'Run open models privately on your own computer with no API key.',
    baseUrl: 'http://localhost:11434/v1',
    api: 'openai',
    auth: 'none',
    defaultModel: 'qwen2.5-coder:7b',
    suggestedModels: ['qwen2.5-coder:7b', 'llama3.1:8b', 'gemma3:12b'],
    structured: 'auto',
    reasoning: 'none',
    limits: {},
    dayResetTz: 'UTC',
    timeoutMs: 120_000,
    local: true,
    corsNote: 'If using the hosted website, start Ollama with OLLAMA_ORIGINS=* (or run Inkling locally).',
  },
  {
    id: 'lmstudio',
    name: 'LM Studio (Local)',
    badge: 'Local · Free',
    summary: 'Connect to LM Studio’s local OpenAI-compatible server with no API key.',
    baseUrl: 'http://localhost:1234/v1',
    api: 'openai',
    auth: 'none',
    defaultModel: 'local-model',
    suggestedModels: ['local-model'],
    structured: 'auto',
    reasoning: 'none',
    limits: {},
    dayResetTz: 'UTC',
    timeoutMs: 120_000,
    local: true,
    corsNote: 'Enable CORS in LM Studio’s Local Server settings to connect from the browser.',
  },
  {
    id: 'custom',
    name: 'Custom endpoint',
    badge: 'OpenAI-compatible',
    summary: 'Any OpenAI-compatible API: Cerebras, Mistral, DeepSeek, Together, Fireworks, LiteLLM, vLLM, or your own proxy.',
    baseUrl: '',
    api: 'openai',
    auth: 'bearer',
    defaultModel: '',
    suggestedModels: [],
    structured: 'auto',
    reasoning: 'none',
    limits: {},
    dayResetTz: 'UTC',
    timeoutMs: 90_000,
    keyPlaceholder: 'Optional for keyless servers',
  },
];

export const PRESET_BY_ID: Record<PresetId, ProviderPreset> = Object.fromEntries(
  PROVIDER_PRESETS.map((p) => [p.id, p]),
) as Record<PresetId, ProviderPreset>;

export const PROVIDER_NAMES: Record<string, string> = {
  nvidia: 'NVIDIA NIM',
  ...Object.fromEntries(PROVIDER_PRESETS.map((p) => [p.id, p.name])),
};
