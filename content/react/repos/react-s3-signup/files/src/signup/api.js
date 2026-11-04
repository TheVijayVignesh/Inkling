const LATENCY_MS = 15;
let nextId = 101;

/** A stand-in for POST /accounts: answers after a short delay, and refuses an address that is already registered. */
export function createAccount({ email, displayName }) {
  console.log(`POST /accounts ${email}`);
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (email.trim().toLowerCase() === 'taken@example.com') {
        reject(new Error('That email is already registered.'));
      } else {
        resolve({ id: nextId++, displayName: displayName.trim() });
      }
    }, LATENCY_MS);
  });
}
