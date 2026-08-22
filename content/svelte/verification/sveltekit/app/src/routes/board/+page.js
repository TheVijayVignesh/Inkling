let loads = 0;
export async function load({ fetch, depends }) {
  depends('app:board');
  loads += 1;
  const cards = await (await fetch('/api/cards')).json();
  return { cards, loads };
}
