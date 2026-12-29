<script lang="ts">
  // Grading provider usage from the local proxy: per provider, requests and tokens this minute and today against the
  // configured limits (RPM/RPD/TPM/TPD where set), key present or not, cool-downs and the last error; plus answers
  // pending grading. Compact on the homepage, the full table in Settings. Refreshes every 15 s while shown.
  import { fetchQuota, PROXY_HINT } from '../grading/llm/client';
  import { byok } from '../grading/llm/byok.svelte';
  import type { ProviderQuota, QuotaReport } from '../grading/llm/types';
  import { pendingGrades } from '../grading/llm/pending.svelte';
  import InkButton from './InkButton.svelte';

  let { compact = false }: { compact?: boolean } = $props();
  let report = $state<QuotaReport | null>(null);
  let loaded = $state(false);

  async function load() {
    report = await fetchQuota();
    loaded = true;
  }
  $effect(() => {
    void byok.activeMode;
    void byok.entries;
    void load();
    void pendingGrades.recount();
    const id = setInterval(load, 15_000);
    return () => clearInterval(id);
  });

  const num = (n: number) => (n >= 10_000 ? `${Math.round(n / 1000)}k` : n.toLocaleString());
  const of = (used: number, limit?: number) => (limit === undefined ? num(used) : `${num(used)} / ${num(limit)}`);
  const atLimit = (p: ProviderQuota) =>
    (p.limits.rpd !== undefined && p.used.rpd >= p.limits.rpd) || (p.limits.tpd !== undefined && p.used.tpd >= p.limits.tpd);
  function statusOf(p: ProviderQuota): string {
    if (!p.hasKey) return 'No key: skipped';
    if (p.blockedUntil) return `Rate-limited until ${new Date(p.blockedUntil).toLocaleTimeString(undefined, { timeStyle: 'short' })}`;
    if (atLimit(p)) return 'Daily limit reached';
    return 'Ready';
  }
  const tz = (p: ProviderQuota) => (p.dayResetTz === 'UTC' ? 'UTC' : p.dayResetTz.replace(/^.*\//, '').replace(/_/g, ' ') + ' time');

  async function gradeNow() {
    await pendingGrades.run();
    await load();
  }
</script>

<div class="quota" data-testid="quota-panel">
  {#if !loaded}
    <p class="note">Checking the grading proxy…</p>
  {:else if !report}
    <p class="note" data-testid="quota-offline">The grading proxy isn't running, so written answers are saved as pending. {PROXY_HINT}</p>
  {:else if compact}
    <ul class="compact">
      {#each report.providers as p (p.id)}
        <li data-testid="quota-{p.id}">
          <strong>{p.name}</strong>
          <span>{statusOf(p)}</span>
          {#if p.hasKey}<span class="nums">today {of(p.used.rpd, p.limits.rpd)} requests</span>{/if}
        </li>
      {/each}
    </ul>
  {:else}
    <div class="scroll">
      <table>
        <caption class="visually-hidden">Grading providers in fallback order, with usage against configured limits</caption>
        <thead>
          <tr><th scope="col">Provider</th><th scope="col">This minute</th><th scope="col">Today</th><th scope="col">Status</th></tr>
        </thead>
        <tbody>
          {#each report.providers as p (p.id)}
            <tr data-testid="quota-{p.id}">
              <th scope="row"><span class="name">{p.name}</span><span class="model">{p.model}</span></th>
              <td>
                {of(p.used.rpm, p.limits.rpm)} req<br />{of(p.used.tpm, p.limits.tpm)} tokens
              </td>
              <td>
                {of(p.used.rpd, p.limits.rpd)} req<br />{of(p.used.tpd, p.limits.tpd)} tokens<br /><span class="model">resets midnight {tz(p)}</span>
              </td>
              <td>
                {statusOf(p)}
                {#if p.live?.remainingRequests !== undefined}<br /><span class="model">provider says {num(p.live.remainingRequests)} requests left</span>{/if}
                {#if p.lastError}<br /><span class="model">last problem: {p.lastError.kind} ({new Date(p.lastError.at).toLocaleTimeString(undefined, { timeStyle: 'short' })})</span>{/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p class="note">
      {#if byok.activeMode === 'byok'}
        Tried in this order; keys stay in this browser and go directly to each provider.
      {:else}
        Tried in this order; a provider without a key, at a limit or rate-limited is skipped. Limits are the providers' published free tiers (proxy/config.json).
      {/if}
    </p>
  {/if}
  <p class="pending" data-testid="pending-count">
    {pendingGrades.count === 0 ? 'No answers waiting for a grade.' : `${pendingGrades.count} answer${pendingGrades.count === 1 ? '' : 's'} pending grading.`}
    {#if pendingGrades.count > 0}
      <InkButton variant="secondary" size="sm" onclick={gradeNow} disabled={pendingGrades.running}>{pendingGrades.running ? 'Grading…' : 'Grade pending now'}</InkButton>
    {/if}
  </p>
  {#if pendingGrades.last}<p class="note" role="status">{pendingGrades.last}</p>{/if}
</div>

<style>
  .quota {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  p {
    margin: 0;
  }
  .note {
    font-size: 13px;
  }
  .compact {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 14px;
  }
  .compact li {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 10px;
  }
  .nums,
  .model {
    font-size: 13px;
  }
  .scroll {
    overflow-x: auto;
  }
  table {
    border-collapse: collapse;
    font-size: 14px;
    width: 100%;
  }
  th,
  td {
    text-align: left;
    vertical-align: top;
    padding: 4px 10px 4px 0;
    border-bottom: var(--border-thin) solid var(--ink);
  }
  thead th {
    font-size: 13px;
  }
  .name {
    display: block;
  }
  .model {
    font-weight: 400;
  }
  .pending {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    font-size: 14px;
  }
</style>
