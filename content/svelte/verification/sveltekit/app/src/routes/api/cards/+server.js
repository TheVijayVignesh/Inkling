import { json } from '@sveltejs/kit';
const cards = [];
export function GET() {
  return json(cards);
}
export async function POST({ request }) {
  // The write is slow, as a real database round trip can be.
  await new Promise((r) => setTimeout(r, 500));
  const body = await request.json();
  cards.push(body.title);
  return json({ ok: true });
}
