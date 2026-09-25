<script lang="ts">
  // Ask the AI tutor a free-form question about the current question or boss fight. It never gives the answer:
  // requests for it are refused (free). A conceptual reply is free; other replies show their cost and what they would
  // cover first, and are only shown (and charged) if you accept. Earlier clarifications stay listed here.
  import type { Language } from '../types';
  import { tick } from 'svelte';
  import { InkButton } from '../ui';
  import { trackOf } from '../track.svelte';
  import type { Clarification, ClarifyResponse, ClarifyTarget } from '../grading/llm/types';
  import { confirmClarify, declineClarify, requestClarify, unitsText } from '../grading/llm/client';

  interface Props {
    target: ClarifyTarget;
    history: Clarification[];
    /** What paying `units` would mean here, e.g. "your score on this question is capped at 50% (now 75%)". */
    costEffect: (units: number) => string;
    /** Records a delivered clarification (and its cost). */
    ondelivered: (c: Clarification) => Promise<void> | void;
    disabled?: boolean;
    lang?: Language;
  }
  let { target, history, costEffect, ondelivered, disabled = false, lang = trackOf(target.kind === 'question' ? target.id : target.issueId) }: Props = $props();

  const uid = $props.id();
  let open = $state(false);
  let text = $state('');
  let busy = $state(false);
  let offer = $state<Extract<ClarifyResponse, { status: 'offer' }> | null>(null);
  let message = $state<string | null>(null);
  let field = $state<HTMLTextAreaElement>();
  let offerEl = $state<HTMLElement>();
  // The buttons that had focus (Ask the tutor…, Ask) are replaced by the form or the offer: follow them.
  async function openForm() {
    open = true;
    await tick();
    field?.focus();
  }
  const MAX = 600;
  const LEVEL = ['A general explanation', 'An explanation of the code you asked about', 'Guidance on what to check', 'Specific guidance'];

  async function deliver(r: Extract<ClarifyResponse, { status: 'delivered' }>, question: string) {
    await ondelivered({ ts: Date.now(), question, text: r.text, level: r.level, units: r.units });
    text = '';
    message = r.units === 0 ? 'Free: a conceptual clarification.' : `Charged ${unitsText(r.units)}.`;
  }

  async function ask() {
    const question = text.trim();
    if (!question || busy) return;
    busy = true;
    message = null;
    offer = null;
    try {
      const r = await requestClarify({ lang, target, question });
      if (r.status === 'delivered') await deliver(r, question);
      else if (r.status === 'offer') {
        offer = r;
        await tick();
        offerEl?.focus();
      }
      else message = r.reason;
    } finally {
      busy = false;
    }
  }

  async function accept() {
    if (!offer || busy) return;
    busy = true;
    const question = text.trim();
    try {
      const r = await confirmClarify(offer.id);
      offer = null;
      if (r.status === 'delivered') await deliver(r, question);
      else message = r.status === 'refused' || r.status === 'unavailable' ? r.reason : null;
    } finally {
      busy = false;
    }
  }

  function decline() {
    if (offer) declineClarify(offer.id);
    offer = null;
    message = 'No problem: nothing was charged.';
  }
</script>

<div class="ask" data-testid="ask-clarify">
  {#if history.length}
    <div>
      <p class="label">Your clarifications</p>
      <ol class="history">
        {#each history as c (c.ts)}
          <li>
            <p class="q"><span class="visually-hidden">You asked: </span>“{c.question}”</p>
            <p class="prose a">{c.text}</p>
            <p class="cost">{c.units === 0 ? 'Free' : `Cost ${unitsText(c.units)}`}</p>
          </li>
        {/each}
      </ol>
    </div>
  {/if}

  {#if !open}
    <InkButton variant="secondary" size="sm" class="toggle" {disabled} onclick={openForm} aria-expanded="false">Ask the tutor a question…</InkButton>
  {:else}
    <form
      class="form"
      onsubmit={(e) => {
        e.preventDefault();
        ask();
      }}
    >
      <label class="label" for="{uid}-q">Ask about a concept, or what some code does</label>
      <textarea id="{uid}-q" bind:this={field} rows="2" maxlength={MAX} bind:value={text} disabled={busy || !!offer || disabled}></textarea>
      <p class="note">The tutor never gives the answer. Conceptual questions are free; more specific help costs part of a hint, shown before you decide.</p>
      {#if !offer}
        <div class="row">
          <InkButton type="submit" variant="primary" size="sm" disabled={busy || disabled || !text.trim()}>{busy ? 'Checking…' : 'Ask'}</InkButton>
          <InkButton variant="secondary" size="sm" onclick={() => (open = false)}>Close</InkButton>
        </div>
      {/if}
    </form>
  {/if}

  {#if offer}
    <div class="offer" bind:this={offerEl} tabindex="-1" role="group" aria-label="Clarification offer" data-testid="clarify-offer">
      <p><strong>{offer.summary || LEVEL[offer.level]}</strong> ({LEVEL[offer.level].toLowerCase()}).</p>
      <p>Costs {unitsText(offer.units)}: {costEffect(offer.units)}.</p>
      <div class="row">
        <InkButton variant="primary" size="sm" disabled={busy} onclick={accept}>{busy ? 'Getting it…' : `Show it (${unitsText(offer.units)})`}</InkButton>
        <InkButton variant="secondary" size="sm" disabled={busy} onclick={decline}>No thanks</InkButton>
      </div>
    </div>
  {/if}
  {#if message}<p class="message" role="status" data-testid="clarify-message">{message}</p>{/if}
</div>

<style>
  .ask {
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: stretch;
  }
  p {
    margin: 0;
  }
  .label {
    font-family: var(--font-ui);
    font-weight: 700;
    font-size: 14px;
  }
  .history {
    margin: 4px 0 0;
    padding-left: 22px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 14px;
  }
  .q {
    font-style: italic;
  }
  .a {
    border-left: var(--border) solid var(--ink);
    padding-left: 8px;
    margin-top: 2px;
  }
  .cost,
  .note {
    font-size: 13px;
  }
  .form {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  textarea {
    font-family: var(--font-text);
    font-size: 15px;
    padding: 6px 8px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    color: var(--ink);
    background: var(--field);
    resize: vertical;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .offer {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px 10px;
    border: var(--border-thin) dashed var(--ink);
    border-radius: var(--radius);
    font-size: 14px;
  }
  .message {
    font-size: 14px;
  }
  /* InkButton's own class prop lands on the button, outside this component's scope. */
  .ask :global(.toggle) {
    align-self: flex-start;
  }
</style>
