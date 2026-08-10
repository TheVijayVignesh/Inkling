// `pnpm dev`: the grading proxy and Vite together. Extra arguments go to Vite (e.g. `pnpm dev --port 5180`).
// Ctrl+C (or either process exiting) stops both.
import { spawn } from 'node:child_process';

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
