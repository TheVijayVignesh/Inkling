<script lang="ts">
  // Settings UI for Inkling's AI Tutor and written-answer grading: supports 1-click OpenRouter PKCE sign-in,
  // browser-direct BYOK (Gemini, Groq, OpenRouter, OpenAI, Anthropic, Ollama, LM Studio, or any OpenAI-compatible
  // endpoint), storage scope choice (browser vs tab-only), connection testing, and fallback to the local proxy.
  import { PROXY } from '../hosting';
  import { byok, isEntryReady, type ByokProviderEntry } from '../grading/llm/byok.svelte';
  import { PRESET_BY_ID, PROVIDER_PRESETS, type PresetId } from '../grading/llm/presets';
  import { pendingGrades } from '../grading/llm/pending.svelte';
  import type { StructuredMode } from '../../../shared/llm/config';
  import type { TestProviderResult } from '../../../shared/llm/providers';
  import ComicBadge from './ComicBadge.svelte';
  import InkButton from './InkButton.svelte';
  import QuotaPanel from './QuotaPanel.svelte';

  let showKeys = $state<Record<string, boolean>>({});
  let testing = $state<Record<string, boolean>>({});
  let testResults = $state<Record<string, TestProviderResult | null>>({});

  const hasOpenRouterKey = $derived(byok.entries.some((e) => e.preset === 'openrouter' && !!e.key.trim()));
  const needsEndpoint = (p: PresetId) => p === 'ollama' || p === 'lmstudio' || p === 'custom';

  function addProvider(id: PresetId) {
    byok.addPreset(id);
  }

  async function runTest(entry: ByokProviderEntry) {
    testing = { ...testing, [entry.id]: true };
    testResults = { ...testResults, [entry.id]: null };
    try {
      const res = await byok.testEntry(entry);
      testResults = { ...testResults, [entry.id]: res };
    } finally {
      testing = { ...testing, [entry.id]: false };
    }
  }

  function clearAll() {
    byok.clearAll();
    showKeys = {};
    testResults = {};
  }

  const STRUCTURED_OPTIONS: { value: StructuredMode; label: string }[] = [
    { value: 'auto', label: 'Auto (recommended)' },
    { value: 'json_schema', label: 'Strict JSON schema' },
    { value: 'json_object', label: 'JSON object mode' },
    { value: 'prompt', label: 'Prompt-only JSON' },
  ];

  // When a user finishes setting up their first key on a hosted build, start the pending-grade worker so saved
  // written answers can be graded immediately.
  $effect(() => {
    if (byok.isAvailable) pendingGrades.start();
  });
</script>

<div class="ai-setup" data-testid="ai-setup">
  <div class="status-row">
    <ComicBadge tone={byok.activeMode === 'none' ? 'plain' : 'info'}>{byok.statusSummary}</ComicBadge>
    {#if PROXY && byok.readyEntries.length > 0}
      <div class="seg" role="radiogroup" aria-label="AI connection mode">
        <label class="seg-opt" class:selected={byok.activeMode === 'byok'}>
          <input
            type="radio"
            name="ai-transport"
            value="byok"
            checked={byok.activeMode === 'byok'}
            onchange={() => byok.setTransport('auto')}
          />
          <span>Browser keys</span>
        </label>
        <label class="seg-opt" class:selected={byok.activeMode === 'proxy'}>
          <input
            type="radio"
            name="ai-transport"
            value="proxy"
            checked={byok.activeMode === 'proxy'}
            onchange={() => byok.setTransport('proxy')}
          />
          <span>Local proxy (.env)</span>
        </label>
      </div>
    {/if}
  </div>

  <p class="hint">
    Bring your own API key (or a local Ollama / LM Studio server) to enable the AI Tutor and rubric grading for written answers.
    Keys stay in this browser and go directly to your provider—never to Inkling.
  </p>

  {#if byok.oauthNotice}
    <p class="notice" role="status" data-testid="oauth-notice">{byok.oauthNotice}</p>
  {/if}

  {#if !hasOpenRouterKey}
    <div class="quick-connect">
      <InkButton variant="primary" size="sm" data-testid="connect-openrouter" onclick={() => byok.startOpenRouterConnect()}>
        Connect with OpenRouter (1-click)
      </InkButton>
      <span class="hint inline">No copy-paste needed; includes free models.</span>
    </div>
  {/if}

  <div class="presets" aria-label="Add an AI provider">
    <p class="subhead">Add a provider</p>
    <div class="preset-grid">
      {#each PROVIDER_PRESETS as p (p.id)}
        <button type="button" class="preset" data-testid="add-preset-{p.id}" onclick={() => addProvider(p.id)}>
          <span class="p-name">{p.name}</span>
          <span class="p-badge">{p.badge}</span>
        </button>
      {/each}
    </div>
  </div>

  {#if byok.entries.length > 0}
    <div class="entries" data-testid="byok-entries">
      <p class="subhead">
        Your browser providers{#if byok.entries.length > 1}{' '}<span class="muted">(tried in order; 2+ enables cross-provider re-grading)</span>{/if}
      </p>
      {#each byok.entries as entry, idx (entry.id)}
        {@const preset = PRESET_BY_ID[entry.preset]}
        {@const ready = isEntryReady(entry)}
        {@const result = testResults[entry.id]}
        <div class="card" data-testid="byok-entry-{entry.id}">
          <div class="card-head">
            <label class="enable-check">
              <input
                class="real"
                type="checkbox"
                checked={entry.enabled}
                onchange={(e) => byok.updateEntry(entry.id, { enabled: e.currentTarget.checked })}
              />
              <strong>{entry.name || preset.name}</strong>
              <span class="state-pill">{ready ? 'Ready' : entry.enabled ? 'Needs setup' : 'Paused'}</span>
            </label>
            <div class="card-tools">
              {#if preset.keyUrl}
                <a class="key-link" href={preset.keyUrl} target="_blank" rel="noopener noreferrer">Get key ↗</a>
              {/if}
              {#if byok.entries.length > 1}
                <InkButton variant="secondary" size="sm" aria-label="Move {entry.name} up" disabled={idx === 0} onclick={() => byok.moveEntry(entry.id, -1)}>↑</InkButton>
                <InkButton variant="secondary" size="sm" aria-label="Move {entry.name} down" disabled={idx === byok.entries.length - 1} onclick={() => byok.moveEntry(entry.id, 1)}>↓</InkButton>
              {/if}
              <InkButton variant="secondary" size="sm" data-testid="byok-remove-{entry.id}" onclick={() => byok.removeEntry(entry.id)}>Remove</InkButton>
            </div>
          </div>

          <div class="fields">
            {#if entry.preset === 'custom'}
              <label class="field">
                <span>Display name</span>
                <input
                  type="text"
                  value={entry.name}
                  placeholder="e.g. Cerebras or DeepSeek"
                  oninput={(e) => byok.updateEntry(entry.id, { name: e.currentTarget.value })}
                />
              </label>
            {/if}

            {#if needsEndpoint(entry.preset)}
              <label class="field">
                <span>Base URL</span>
                <input
                  type="url"
                  data-testid="byok-url-{entry.id}"
                  value={entry.baseUrl}
                  placeholder="https://api.example.com/v1"
                  oninput={(e) => byok.updateEntry(entry.id, { baseUrl: e.currentTarget.value })}
                />
              </label>
            {/if}

            {#if entry.auth !== 'none' || entry.preset === 'custom'}
              <label class="field">
                <span>API key{entry.auth === 'none' ? ' (optional)' : ''}</span>
                <div class="key-row">
                  <input
                    type={showKeys[entry.id] ? 'text' : 'password'}
                    autocomplete="off"
                    spellcheck="false"
                    data-testid="byok-key-{entry.id}"
                    value={entry.key}
                    placeholder={preset.keyPlaceholder ?? 'Paste API key'}
                    oninput={(e) => byok.updateEntry(entry.id, { key: e.currentTarget.value })}
                  />
                  <InkButton
                    variant="secondary"
                    size="sm"
                    onclick={() => (showKeys = { ...showKeys, [entry.id]: !showKeys[entry.id] })}
                  >
                    {showKeys[entry.id] ? 'Hide' : 'Show'}
                  </InkButton>
                </div>
              </label>
            {:else}
              <p class="hint tight">No API key required for {preset.name}.</p>
            {/if}

            <label class="field">
              <span>Model</span>
              <input
                type="text"
                list="models-{entry.id}"
                data-testid="byok-model-{entry.id}"
                value={entry.model}
                placeholder={preset.defaultModel || 'model-id'}
                oninput={(e) => byok.updateEntry(entry.id, { model: e.currentTarget.value })}
              />
              {#if preset.suggestedModels.length}
                <datalist id="models-{entry.id}">
                  {#each preset.suggestedModels as m (m)}<option value={m}></option>{/each}
                </datalist>
              {/if}
            </label>
          </div>

          {#if preset.corsNote}
            <p class="hint tight">{preset.corsNote}</p>
          {/if}

          <details class="advanced">
            <summary>Advanced options</summary>
            <div class="fields adv-fields">
              {#if !needsEndpoint(entry.preset)}
                <label class="field">
                  <span>Base URL</span>
                  <input
                    type="url"
                    value={entry.baseUrl}
                    oninput={(e) => byok.updateEntry(entry.id, { baseUrl: e.currentTarget.value })}
                  />
                </label>
              {/if}
              {#if entry.preset === 'custom'}
                <label class="check">
                  <input
                    class="real"
                    type="checkbox"
                    checked={entry.auth === 'none'}
                    onchange={(e) => byok.updateEntry(entry.id, { auth: e.currentTarget.checked ? 'none' : 'bearer' })}
                  />
                  <span>Keyless endpoint (no Authorization header)</span>
                </label>
              {/if}
              {#if entry.api === 'openai'}
                <label class="field">
                  <span>Structured output mode</span>
                  <select
                    value={entry.structured}
                    onchange={(e) => byok.updateEntry(entry.id, { structured: e.currentTarget.value as StructuredMode })}
                  >
                    {#each STRUCTURED_OPTIONS as opt (opt.value)}
                      <option value={opt.value}>{opt.label}</option>
                    {/each}
                  </select>
                </label>
              {/if}
              <label class="field">
                <span>Tutor leak-check model (optional)</span>
                <input
                  type="text"
                  value={entry.leakCheckModel ?? ''}
                  placeholder="Defaults to main model (e.g. a faster/smaller model)"
                  oninput={(e) => byok.updateEntry(entry.id, { leakCheckModel: e.currentTarget.value })}
                />
                <span class="hint tight">Each tutor question makes 2 calls (draft + leak check). Set a smaller model here to save quota.</span>
              </label>
            </div>
          </details>

          <div class="card-actions">
            <InkButton
              variant="secondary"
              size="sm"
              data-testid="byok-test-{entry.id}"
              disabled={!!testing[entry.id]}
              onclick={() => runTest(entry)}
            >
              {testing[entry.id] ? 'Testing…' : 'Test connection'}
            </InkButton>
            {#if result}
              <p class="test-msg" class:err={!result.ok} role="status" data-testid="byok-test-result-{entry.id}">
                {result.message}
              </p>
            {/if}
          </div>
        </div>
      {/each}

      <div class="storage-row">
        <div class="seg" role="radiogroup" aria-label="Where to store API keys">
          <label class="seg-opt" class:selected={byok.storageScope === 'local'}>
            <input
              type="radio"
              name="ai-storage"
              value="local"
              checked={byok.storageScope === 'local'}
              onchange={() => byok.setStorageScope('local')}
            />
            <span>Remember in this browser</span>
          </label>
          <label class="seg-opt" class:selected={byok.storageScope === 'session'}>
            <input
              type="radio"
              name="ai-storage"
              value="session"
              checked={byok.storageScope === 'session'}
              onchange={() => byok.setStorageScope('session')}
            />
            <span>This tab only</span>
          </label>
        </div>
        <InkButton variant="secondary" size="sm" data-testid="byok-clear-all" onclick={clearAll}>Clear all keys</InkButton>
      </div>
    </div>
  {/if}

  {#if !PROXY && byok.activeMode === 'none'}
    <label class="check">
      <input
        class="real"
        type="checkbox"
        checked={byok.hideSetupPrompts}
        onchange={(e) => byok.setHideSetupPrompts(e.currentTarget.checked)}
      />
      <span>Hide “Set up AI tutor…” buttons on questions</span>
    </label>
  {/if}

  {#if PROXY || byok.activeMode === 'byok'}
    <div class="quota-wrap">
      <p class="subhead">{byok.activeMode === 'byok' ? 'Browser provider usage & pending grades' : 'Local proxy usage & pending grades'}</p>
      <QuotaPanel />
    </div>
  {/if}
</div>

<style>
  .ai-setup {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  p {
    margin: 0;
  }
  .status-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .hint {
    font-size: 14px;
    color: var(--muted);
    font-family: var(--font-text);
    font-weight: 400;
  }
  .hint.tight {
    font-size: 13px;
  }
  .hint.inline {
    margin-left: 4px;
  }
  .notice {
    padding: 6px 10px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    background: var(--inset);
    font-size: 14px;
  }
  .quick-connect {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .subhead {
    font-size: 14px;
    margin-bottom: 6px;
  }
  .muted {
    font-weight: 400;
    color: var(--muted);
    font-size: 13px;
  }
  .preset-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(145px, 1fr));
    gap: 8px;
  }
  .preset {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    padding: 6px 8px;
    text-align: left;
    background: var(--panel);
    color: var(--ink);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    font-family: var(--font-ui);
    cursor: pointer;
  }
  .preset:hover {
    background: var(--locked);
    box-shadow: 2px 2px 0 var(--line);
  }
  .p-name {
    font-size: 14px;
    font-weight: 700;
  }
  .p-badge {
    font-size: 12px;
    font-weight: 400;
    color: var(--muted);
    font-family: var(--font-text);
  }
  .entries {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    background: var(--panel);
  }
  .card-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .enable-check {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
  }
  .state-pill {
    font-size: 12px;
    padding: 1px 6px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    background: var(--locked);
  }
  .card-tools {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .key-link {
    font-size: 13px;
    color: var(--ink);
  }
  .fields {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 13px;
  }
  .field input,
  .field select {
    width: 100%;
    padding: 6px 8px;
    font-family: var(--font-text);
    font-size: 14px;
    color: var(--ink);
    background: var(--field);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
  }
  .key-row {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .key-row input {
    flex: 1;
    min-width: 0;
  }
  .advanced {
    font-size: 13px;
  }
  .advanced summary {
    cursor: pointer;
    color: var(--ink);
  }
  .adv-fields {
    margin-top: 8px;
    padding-top: 8px;
    border-top: var(--border-thin) solid var(--line);
  }
  .card-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .test-msg {
    font-size: 13px;
    font-family: var(--font-text);
    font-weight: 400;
    padding: 3px 8px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    background: var(--inset);
  }
  .test-msg.err {
    background: var(--error-fill);
  }
  .storage-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .seg {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .seg-opt {
    position: relative;
    padding: 4px 10px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    font-size: 13px;
    cursor: pointer;
  }
  .seg-opt.selected {
    background: var(--reward);
    color: var(--on-fill);
    box-shadow: 2px 2px 0 var(--line);
  }
  .seg-opt input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    margin: 0;
  }
  .seg-opt:has(input:focus-visible) {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .check {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    cursor: pointer;
  }
  input.real {
    width: 18px;
    height: 18px;
    margin: 0;
  }
  .quota-wrap {
    padding-top: 8px;
    border-top: var(--border-thin) solid var(--line);
  }
</style>
