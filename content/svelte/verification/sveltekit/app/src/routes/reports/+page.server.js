import { db } from '#lib/server/db.js';
import { INKLING_SECRET } from '$app/env/private';
export function load() {
  console.log('[server-load] window=' + typeof window);
  return { db, privateEnv: INKLING_SECRET };
}
