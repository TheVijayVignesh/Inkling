let runs = 0;
export async function load({ fetch }) {
  runs += 1;
  const res = await fetch('/api/tasks?status=open');
  return { tasks: await res.json(), runs };
}
