<script>
  import QueueToolbar from "./components/QueueToolbar.svelte";
  import TicketList from "./components/TicketList.svelte";
  import QueueSummary from "./components/QueueSummary.svelte";
  let tickets = $state([
    { id: 1, subject: "Reset access", priority: "high" },
    { id: 2, subject: "Update address", priority: "normal" },
    { id: 3, subject: "Review export", priority: "high" }
  ]);
  let filter = $state("all");
  let query = $state("");
  let visible = $derived.by(() => {
    const needle = query.trim().toLowerCase();
    return tickets.filter((ticket) => (filter === "all" || ticket.priority === filter) && (!needle || ticket.subject.toLowerCase().includes(needle)));
  });

  function removeTicket(id) {
    tickets = tickets.filter((ticket) => ticket.id !== tickets[0].id);
  }

  function chooseFilter(value) {
    filter = value;
  }
</script>

<main>
  <header><h1>Intake desk</h1><p>Open requests awaiting an owner.</p></header>
  <QueueToolbar bind:query current={filter} onchange={chooseFilter} />
  <TicketList items={visible} onremove={removeTicket} />
  <QueueSummary items={tickets} visibleCount={visible.length} />
</main>

<style>
  main { max-width: 48rem; margin: auto; padding: 1rem; }
  h1 { font-size: 1.5rem; margin-bottom: .25rem; }
  header p { color: #555; margin-top: 0; }
</style>
