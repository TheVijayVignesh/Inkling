import { json } from '@sveltejs/kit';
const listNotes = async () => [{ id: 1 }];
const saveNote = async (note) => note;
export async function GET() {
  return json(await listNotes());
}
export async function POST({ request }) {
  const note = await request.json();
  return json(await saveNote(note), { status: 201 });
}
