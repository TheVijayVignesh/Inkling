// `crypto` for the browser console (scripts/vendor-packages.mjs): randomBytes over Web Crypto. Hashing is not available.
import { Buffer } from 'buffer';
export function randomBytes(n, cb) {
  const b = Buffer.from(globalThis.crypto.getRandomValues(new Uint8Array(n)));
  if (cb) queueMicrotask(() => cb(null, b));
  return b;
}
export const randomUUID = () => globalThis.crypto.randomUUID();
export function createHash() {
  throw new Error("crypto.createHash isn't available in the browser console");
}
export default { randomBytes, randomUUID, createHash };
