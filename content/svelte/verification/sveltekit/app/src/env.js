import { defineEnvVars } from '@sveltejs/kit/env';
// SvelteKit 3 declares environment variables here; private ones are read through $app/env/private.
export const variables = defineEnvVars({
  INKLING_SECRET: { schema: (value) => value ?? 'unset' },
});
