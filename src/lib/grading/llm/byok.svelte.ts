// Browser BYOK configuration store: manages user-supplied API keys / local endpoints, storage scope (localStorage vs
// sessionStorage), OpenRouter OAuth PKCE sign-in, and active transport selection (browser BYOK vs local proxy).
import { PROXY } from '../../hosting';
import { sha256Bytes } from '../../../../shared/llm/hash';
import type { ProviderConfig, StructuredMode } from '../../../../shared/llm/config';
import { testProvider, type Fetch, type TestProviderResult } from '../../../../shared/llm/providers';
import { PRESET_BY_ID, type PresetId } from './presets';

export type StorageScope = 'local' | 'session';
export type TransportPref = 'auto' | 'byok' | 'proxy';
export type ActiveAiMode = 'byok' | 'proxy' | 'none';

export interface ByokProviderEntry {
  id: string;
  preset: PresetId;
  name: string;
  baseUrl: string;
  api: 'openai' | 'anthropic';
  auth: 'bearer' | 'none';
  key: string;
  model: string;
  leakCheckModel?: string;
  structured: StructuredMode;
  reasoning?: 'reasoning_effort' | 'openrouter' | 'none';
  enabled: boolean;
}

interface AiPrefs {
  storageScope: StorageScope;
  transport: TransportPref;
  hideSetupPrompts: boolean;
}

const PREFS_KEY = 'inkling.ai.prefs.v1';
const PROVIDERS_KEY = 'inkling.ai.providers.v1';
const PKCE_KEY = 'inkling.ai.openrouter.pkce';

const DEFAULT_PREFS: AiPrefs = {
  storageScope: 'local',
  transport: 'auto',
  hideSetupPrompts: false,
};

function safeStorage(kind: 'local' | 'session'): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    const s = kind === 'local' ? window.localStorage : window.sessionStorage;
    if (!s || typeof s.getItem !== 'function') return null;
    return s;
  } catch {
    return null;
  }
}

function readJson<T>(s: Storage | null, key: string): T | null {
  if (!s) return null;
  try {
    const raw = s.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(s: Storage | null, key: string, value: unknown) {
  if (!s) return;
  try {
    s.setItem(key, JSON.stringify(value));
  } catch {
    // Private browsing or quota exceeded: keep state in memory.
  }
}

function removeKey(s: Storage | null, key: string) {
  if (!s) return;
  try {
    s.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** Converts a browser BYOK entry into the shared ProviderConfig shape. */
export function entryToProviderConfig(entry: ByokProviderEntry): ProviderConfig {
  const preset = PRESET_BY_ID[entry.preset] ?? PRESET_BY_ID.custom;
  return {
    name: entry.name.trim() || preset.name,
    baseUrl: entry.baseUrl.trim(),
    api: entry.api,
    auth: entry.auth,
    model: entry.model.trim(),
    ...(entry.leakCheckModel?.trim() ? { leakCheckModel: entry.leakCheckModel.trim() } : {}),
    structured: entry.structured,
    reasoning: entry.reasoning ?? preset.reasoning,
    browserDirect: entry.api === 'anthropic',
    limits: preset.limits,
    dayResetTz: preset.dayResetTz,
    timeoutMs: preset.timeoutMs,
    headers: entry.preset === 'openrouter' ? { 'X-Title': 'Inkling' } : undefined,
  };
}

export function isEntryReady(e: ByokProviderEntry): boolean {
  if (!e.enabled) return false;
  if (!e.baseUrl.trim() || !e.model.trim()) return false;
  if (e.auth === 'none') return true;
  return !!e.key.trim();
}

export function createEntryFromPreset(presetId: PresetId, existingIds: string[] = []): ByokProviderEntry {
  const p = PRESET_BY_ID[presetId];
  let id: string = presetId;
  let n = 2;
  while (existingIds.includes(id)) id = `${presetId}-${n++}`;
  return {
    id,
    preset: presetId,
    name: p.name,
    baseUrl: p.baseUrl,
    api: p.api,
    auth: p.auth,
    key: '',
    model: p.defaultModel,
    structured: p.structured,
    reasoning: p.reasoning,
    enabled: true,
  };
}

// ---- OpenRouter OAuth PKCE helpers ----

function base64Url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function createPkcePair(): { verifier: string; challenge: string } {
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  const verifier = base64Url(bytes);
  const challenge = base64Url(sha256Bytes(verifier));
  return { verifier, challenge };
}

export function buildOpenRouterAuthUrl(
  callbackUrl: string,
  storage: Storage | null = safeStorage('session'),
  returnHash = typeof location !== 'undefined' ? location.hash : '',
): string {
  const { verifier, challenge } = createPkcePair();
  writeJson(storage, PKCE_KEY, { verifier, returnHash, ts: Date.now() });
  const params = new URLSearchParams({
    callback_url: callbackUrl,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  });
  return `https://openrouter.ai/auth?${params.toString()}`;
}

export async function exchangeOpenRouterCode(
  code: string,
  storage: Storage | null = safeStorage('session'),
  fetchImpl: Fetch = fetch,
): Promise<{ ok: true; key: string; returnHash: string } | { ok: false; error: string }> {
  const saved = readJson<{ verifier: string; returnHash?: string; ts?: number }>(storage, PKCE_KEY);
  removeKey(storage, PKCE_KEY);
  if (!saved?.verifier) return { ok: false, error: 'OpenRouter sign-in session expired. Please try connecting again.' };
  try {
    const res = await fetchImpl('https://openrouter.ai/api/v1/auth/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, code_verifier: saved.verifier, code_challenge_method: 'S256' }),
    });
    const body = (await res.json().catch(() => ({}))) as { key?: string; error?: string; message?: string };
    if (!res.ok || !body.key) {
      return { ok: false, error: body.error ?? body.message ?? `OpenRouter returned HTTP ${res.status}.` };
    }
    return { ok: true, key: body.key, returnHash: saved.returnHash ?? '' };
  } catch (e) {
    return { ok: false, error: `Could not reach OpenRouter to finish sign-in: ${e instanceof Error ? e.message : String(e)}` };
  }
}

// ---- Reactive Store ----

type Listener = () => void;

class ByokStore {
  entries = $state<ByokProviderEntry[]>([]);
  storageScope = $state<StorageScope>('local');
  transport = $state<TransportPref>('auto');
  hideSetupPrompts = $state(false);
  oauthNotice = $state<string | null>(null);
  private listeners = new Set<Listener>();

  constructor() {
    this.hydrate();
  }

  hydrate() {
    const prefs = readJson<Partial<AiPrefs>>(safeStorage('local'), PREFS_KEY);
    this.storageScope = prefs?.storageScope === 'session' ? 'session' : 'local';
    this.transport = prefs?.transport === 'byok' || prefs?.transport === 'proxy' ? prefs.transport : 'auto';
    this.hideSetupPrompts = !!prefs?.hideSetupPrompts;

    // Prefer the configured scope, but fall back to checking the other store in case a session exists.
    const primary = safeStorage(this.storageScope);
    const other = safeStorage(this.storageScope === 'local' ? 'session' : 'local');
    const loaded = readJson<ByokProviderEntry[]>(primary, PROVIDERS_KEY) ?? readJson<ByokProviderEntry[]>(other, PROVIDERS_KEY) ?? [];
    this.entries = Array.isArray(loaded) ? loaded.filter((e) => e && typeof e.id === 'string' && typeof e.preset === 'string') : [];
  }

  private emit() {
    for (const fn of this.listeners) fn();
  }

  onChange(fn: Listener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private persistPrefs() {
    writeJson(safeStorage('local'), PREFS_KEY, {
      storageScope: this.storageScope,
      transport: this.transport,
      hideSetupPrompts: this.hideSetupPrompts,
    } satisfies AiPrefs);
  }

  private persistEntries() {
    const target = safeStorage(this.storageScope);
    const other = safeStorage(this.storageScope === 'local' ? 'session' : 'local');
    removeKey(other, PROVIDERS_KEY);
    if (this.entries.length) writeJson(target, PROVIDERS_KEY, this.entries);
    else removeKey(target, PROVIDERS_KEY);
    this.emit();
  }

  get readyEntries(): ByokProviderEntry[] {
    return this.entries.filter(isEntryReady);
  }

  get activeMode(): ActiveAiMode {
    const hasByok = this.readyEntries.length > 0;
    if (!PROXY) return hasByok ? 'byok' : 'none';
    if (this.transport === 'proxy') return 'proxy';
    if (this.transport === 'byok') return hasByok ? 'byok' : 'none';
    return hasByok ? 'byok' : 'proxy';
  }

  get isAvailable(): boolean {
    return this.activeMode !== 'none';
  }

  /** Summary label for the UI, e.g. "Browser BYOK · Google Gemini" or "Local proxy". */
  get statusSummary(): string {
    if (this.activeMode === 'byok') {
      const names = this.readyEntries.map((e) => e.name);
      return `Browser BYOK · ${names.join(' → ')}`;
    }
    if (this.activeMode === 'proxy') return 'Local proxy';
    return 'Not configured';
  }

  setStorageScope(scope: StorageScope) {
    if (this.storageScope === scope) return;
    this.storageScope = scope;
    this.persistPrefs();
    this.persistEntries();
  }

  setTransport(t: TransportPref) {
    this.transport = t;
    this.persistPrefs();
    this.emit();
  }

  setHideSetupPrompts(hide: boolean) {
    this.hideSetupPrompts = hide;
    this.persistPrefs();
  }

  addPreset(presetId: PresetId): ByokProviderEntry {
    const entry = createEntryFromPreset(
      presetId,
      this.entries.map((e) => e.id),
    );
    this.entries = [...this.entries, entry];
    if (this.transport === 'proxy') {
      this.transport = 'auto';
      this.persistPrefs();
    }
    this.persistEntries();
    return entry;
  }

  upsertEntry(entry: ByokProviderEntry) {
    const idx = this.entries.findIndex((e) => e.id === entry.id);
    if (idx >= 0) {
      const next = [...this.entries];
      next[idx] = { ...entry };
      this.entries = next;
    } else {
      this.entries = [...this.entries, { ...entry }];
    }
    if (this.transport === 'proxy' && isEntryReady(entry)) {
      this.transport = 'auto';
      this.persistPrefs();
    }
    this.persistEntries();
  }

  updateEntry(id: string, patch: Partial<ByokProviderEntry>) {
    const idx = this.entries.findIndex((e) => e.id === id);
    if (idx < 0) return;
    const next = [...this.entries];
    next[idx] = { ...next[idx], ...patch };
    this.entries = next;
    this.persistEntries();
  }

  removeEntry(id: string) {
    this.entries = this.entries.filter((e) => e.id !== id);
    this.persistEntries();
  }

  moveEntry(id: string, dir: -1 | 1) {
    const idx = this.entries.findIndex((e) => e.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= this.entries.length) return;
    const next = [...this.entries];
    [next[idx], next[target]] = [next[target], next[idx]];
    this.entries = next;
    this.persistEntries();
  }

  clearAll() {
    this.entries = [];
    this.oauthNotice = null;
    removeKey(safeStorage('local'), PROVIDERS_KEY);
    removeKey(safeStorage('session'), PROVIDERS_KEY);
    removeKey(safeStorage('session'), PKCE_KEY);
    this.emit();
  }

  async testEntry(entry: ByokProviderEntry, fetchImpl: Fetch = fetch): Promise<TestProviderResult> {
    if (!entry.baseUrl.trim()) return { ok: false, ms: 0, message: 'Enter an endpoint base URL first.' };
    if (!entry.model.trim()) return { ok: false, ms: 0, message: 'Enter a model name first.' };
    if (entry.auth !== 'none' && !entry.key.trim()) return { ok: false, ms: 0, message: 'Enter an API key first.' };
    return testProvider(entryToProviderConfig(entry), entry.key.trim(), fetchImpl);
  }

  /** Starts the OpenRouter OAuth PKCE redirect from the current page. */
  startOpenRouterConnect() {
    if (typeof window === 'undefined') return;
    const callbackUrl = `${window.location.origin}${window.location.pathname}`;
    const authUrl = buildOpenRouterAuthUrl(callbackUrl);
    window.location.assign(authUrl);
  }

  /** Completes OpenRouter OAuth PKCE if the current URL contains `?code=...` from OpenRouter. */
  async completeOpenRouterCallback(fetchImpl: Fetch = fetch): Promise<{ handled: boolean; ok?: boolean; message?: string }> {
    if (typeof window === 'undefined') return { handled: false };
    const url = new URL(window.location.href);
    const code = url.searchParams.get('code');
    if (!code) return { handled: false };
    const session = safeStorage('session');
    if (!readJson(session, PKCE_KEY)) return { handled: false };

    const res = await exchangeOpenRouterCode(code, session, fetchImpl);
    url.searchParams.delete('code');
    const cleanHash = res.ok && res.returnHash ? res.returnHash : url.hash;
    window.history.replaceState(null, '', `${url.pathname}${url.search}${cleanHash}`);

    if (!res.ok) {
      this.oauthNotice = `OpenRouter sign-in failed: ${res.error}`;
      return { handled: true, ok: false, message: this.oauthNotice };
    }
    const existing = this.entries.find((e) => e.preset === 'openrouter');
    if (existing) {
      this.updateEntry(existing.id, { key: res.key, enabled: true });
    } else {
      const created = createEntryFromPreset('openrouter', this.entries.map((e) => e.id));
      created.key = res.key;
      this.upsertEntry(created);
    }
    if (this.transport === 'proxy') {
      this.transport = 'auto';
      this.persistPrefs();
    }
    this.oauthNotice = 'Connected to OpenRouter! The AI Tutor and written-answer grading are ready.';
    return { handled: true, ok: true, message: this.oauthNotice };
  }
}

export const byok = new ByokStore();
