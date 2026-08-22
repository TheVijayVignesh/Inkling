import { fail } from '@sveltejs/kit';
export function load() {
  return { marker: 'page-data' };
}
export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const email = String(data.get('email') ?? '');
    if (!email.includes('@')) return fail(400, { email, error: 'Invalid email' });
    return { success: true };
  }
};
