// `pnpm dev`: the grading proxy and Vite together. Extra arguments go to Vite (e.g. `pnpm dev --port 5180`).
// Ctrl+C (or either process exiting) stops both.
import { spawn } from 'node:child_process';

// A different proxy port (INKLING_PROXY_PORT) also points Vite's /api forwarding at it.
if (process.env.INKLING_PROXY_PORT && !process.env.INKLING_PROXY_URL) process.env.INKLING_PROXY_URL = `http://127.0.0.1:${process.env.INKLING_PROXY_PORT}`;

const procs = [
  spawn(process.execPath, ['proxy/server.ts'], { stdio: 'inherit' }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js', ...process.argv.slice(2)], { stdio: 'inherit' }),
];
let stopping = false;
const stop = (code = 0) => {
  if (stopping) return;
  stopping = true;
  for (const p of procs) p.kill('SIGTERM');
  process.exitCode = code;
};
for (const p of procs) p.on('exit', (code) => stop(code ?? 0));
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => stop(0));
