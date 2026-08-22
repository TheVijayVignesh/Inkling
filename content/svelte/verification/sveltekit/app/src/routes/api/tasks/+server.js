import { json } from '@sveltejs/kit';
export function GET() {
  return json([{ id: 1, status: 'open' }]);
}
