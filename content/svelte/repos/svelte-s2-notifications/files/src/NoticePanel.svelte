<script>
  let { initial = [], ondismiss = () => {} } = $props();
  let notices = $state(initial.map((notice) => ({ ...notice })));
  let filter = $state("all");
  let unreadOnly = $state(false);
  let visible = $derived.by(() => notices.filter((notice) =>
    (filter === "all" || notice.kind === filter) && (!unreadOnly || !notice.read)
  ));
  let unreadCount = $derived(visible.length);

  function dismiss(id) {
    notices = notices.filter((notice) => notice.id !== id);
    ondismiss(id);
  }
  function markRead(id) {
    const notice = notices.find((item) => item.id === id);
    if (notice) notice.read = true;
  }

  $effect(() => {
    const previous = document.title;
    document.title = `Inbox (${notices.length})`;
    return () => {
      document.title = previous;
    };
  });
</script>

<section aria-label="Notifications">
  <h1>Notifications <span>({unreadCount} unread)</span></h1>
  <p>Recent activity for the current workspace.</p>
  <label>Kind
    <select aria-label="Kind" bind:value={filter}>
      <option value="all">All</option><option value="task">Task</option><option value="message">Message</option>
    </select>
  </label>
  <label><input type="checkbox" aria-label="Unread only" bind:checked={unreadOnly} /> Unread only</label>
  {#if visible.length}
    <ul>
      {#each visible as notice (notice.id)}
        <li data-notice={notice.id}>
          <strong>{notice.title}</strong><span>{notice.read ? "Read" : "Unread"}</span>
          {#if !notice.read}<button aria-label="Mark {notice.title} read" onclick={() => markRead(notice.id)}>Mark read</button>{/if}
          <button aria-label="Dismiss {notice.title}" onclick={() => dismiss(notice.id)}>Dismiss</button>
        </li>
      {/each}
    </ul>
  {:else}
    <p>No notifications match.</p>
  {/if}
</section>

<style>
  section { max-width: 40rem; margin: auto; }
  h1 { margin-bottom: .25rem; }
  p { color: #444; }
  select { padding: .25rem; }
  ul { padding: 0; list-style: none; }
  li { display: flex; gap: 1rem; padding: .75rem; border-bottom: 1px solid #ccc; }
  strong { flex: 1; }
  button { white-space: nowrap; }
  label { margin-right: 1rem; }

  @media (max-width: 38rem) {
    li { flex-wrap: wrap; }
    strong { flex-basis: 100%; }
  }
</style>
