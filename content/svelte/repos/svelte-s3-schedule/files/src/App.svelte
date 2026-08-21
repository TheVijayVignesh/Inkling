<script>
  import DayFilter from "./components/DayFilter.svelte";
  import ShiftList from "./components/ShiftList.svelte";
  import ShiftTotals from "./components/ShiftTotals.svelte";
  let shifts = $state([
    { id: 1, day: "Mon", person: "Ari", hours: 4 },
    { id: 2, day: "Mon", person: "Dev", hours: 2 },
    { id: 3, day: "Tue", person: "Mina", hours: 6 }
  ]);
  let day = $state("all");
  let query = $state("");
  let shown = $derived.by(() => {
    const needle = query.trim().toLowerCase();
    return shifts.filter((shift) => (day === "all" || shift.day === day) && (!needle || shift.person.toLowerCase().includes(needle)));
  });

  function chooseDay(value) {
    day = value;
  }

  function removeShift(id) {
    shifts = shifts.filter((shift) => shift.day !== shifts.find((item) => item.id === id)?.day);
  }
</script>
<main>
  <h1>Weekly schedule</h1>
  <p>Assigned coverage by day</p>
  <DayFilter bind:query current={day} onchange={chooseDay} />
  <ShiftList shifts={shown} onremove={removeShift} />
  <ShiftTotals shifts={shifts} />
</main>
