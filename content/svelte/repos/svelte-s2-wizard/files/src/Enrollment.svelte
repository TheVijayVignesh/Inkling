<script>
  let { initialName = "", oncomplete = () => {} } = $props();
  let draft = $state({ name: initialName, email: "", topics: [], consent: false });
  let step = $state(0);
  let steps = ["Profile", "Topics", "Review"];
  let ready = $derived(draft.name.trim().length > 1 && draft.email.includes("@") && draft.consent);
  let topicLabel = $derived(draft.topics.length ? draft.topics.join(", ") : "No topics selected");

  function next() {
    if (step < steps.length - 1) step += 1;
  }
  function back() {
    if (step > 0) step -= 1;
  }
  function complete() {
    if (ready) oncomplete({ ...draft, topics: [...draft.topics] });
  }
  function toggleTopic(topic) {
    draft.topics = draft.topics.includes(topic)
      ? draft.topics.filter((item) => item !== topic)
      : [...draft.topics, topic];
  }
</script>

<section aria-label="Enrollment">
  <h1>Join the program</h1>
  <p>Your progress stays in this draft until you finish.</p>
  <p>Step {step + 1} of {steps.length}: {steps[step]}</p>
  {#if step === 0}
    <label>Name <input aria-label="Name" bind:value={draft.name} /></label>
    <label>Email <input aria-label="Email" bind:value={draft.email} /></label>
  {:else if step === 1}
    <label><input type="checkbox" aria-label="Design" checked={draft.topics.includes("Design")} onchange={() => toggleTopic("Design")} /> Design</label>
    <label><input type="checkbox" aria-label="Research" checked={draft.topics.includes("Research")} onchange={() => toggleTopic("Research")} /> Research</label>
    <label><input type="checkbox" aria-label="Consent" bind:checked={draft.consent} /> I agree to updates</label>
    <p>{topicLabel}</p>
  {:else}
    <p>{draft.name || "Name missing"} · {draft.email || "Email missing"}</p>
    <p>{topicLabel}</p>
    <button onclick={complete} disabled={!ready}>Finish</button>
  {/if}
  <button onclick={back} disabled={step === 0}>Back</button>
  <button onclick={next} disabled={step === steps.length - 1}>Continue</button>
</section>

<style>
  section { max-width: 36rem; margin: 2rem auto; }
  h1 { margin-bottom: .25rem; }
  input { padding: .35rem; }
  input[type="checkbox"] { margin-right: .4rem; }
  button:disabled { opacity: .55; }
  label { display: block; margin: .75rem 0; }
  button { margin-right: .5rem; }
  input { max-width: 22rem; }
  p { line-height: 1.4; }

  @media (max-width: 34rem) {
    section { margin: 1rem; }
    input { max-width: 100%; }
  }
</style>
