// Worker thread behind crun.mjs. Two modes (workerData.mode):
//   compile  long-lived: receives { id, args, files } messages, runs @yowasp/clang (compile + link in one call) and answers
//            { id, ok, wasm, stderr, ms }. clang has no abort option, so a compile that hangs is stopped by terminating this worker.
//   run      one-shot: runs a wasm32-wasip1 command under @bjorn3/browser_wasi_shim (the browser runner's WASI layer) and posts the
//            result. The program has no way to stop itself, so crun.mjs terminates the worker at the timeout.
import { parentPort, workerData } from 'node:worker_threads';

const dec = new TextDecoder();

if (workerData.mode === 'compile') {
  const { runClang, Exit } = await import('@yowasp/clang');
  // Prefetch the resources quietly (clang's internal `-###` pass drops options, so the default progress lines would print).
  await runClang(null, {}, { fetchProgress: () => {} });
  parentPort.on('message', async ({ id, args, files }) => {
    let stderr = '';
    const t0 = performance.now();
    try {
      const out = await runClang(args, files, {
        stderr: (b) => {
          if (b) stderr += dec.decode(b, { stream: true });
        },
        fetchProgress: () => {},
      });
      parentPort.postMessage({ id, ok: true, wasm: out['a.out'], stderr, ms: performance.now() - t0 });
    } catch (e) {
      if (e instanceof Exit) parentPort.postMessage({ id, ok: false, stderr, ms: performance.now() - t0 });
      else parentPort.postMessage({ id, ok: false, crashed: String(e?.stack ?? e), stderr, ms: performance.now() - t0 });
    }
  });
  parentPort.postMessage({ ready: true });
} else {
  const { WASI, File, OpenFile, ConsoleStdout, PreopenDirectory } = await import('@bjorn3/browser_wasi_shim');
  const { wasm, stdin, args, files, capBytes } = workerData;
  const enc = new TextEncoder();
  class Cap extends Error {}
  const bufs = { out: [], err: [] };
  let total = 0;
  const sink = (arr) =>
    new ConsoleStdout((b) => {
      total += b.length;
      arr.push(b.slice());
      if (total > capBytes) throw new Cap('output cap');
    });
  const dir = new PreopenDirectory('/work', new Map(Object.entries(files).map(([k, v]) => [k, new File(enc.encode(v))])));
  const wasi = new WASI(['main', ...args], [], [new OpenFile(new File(enc.encode(stdin))), sink(bufs.out), sink(bufs.err), dir], { debug: false });
  const t0 = performance.now();
  let exit = null;
  let trap = null;
  let capped = false;
  try {
    const mod = await WebAssembly.compile(wasm);
    const inst = await WebAssembly.instantiate(mod, { wasi_snapshot_preview1: wasi.wasiImport });
    exit = wasi.start(inst);
  } catch (e) {
    exit = null;
    if (e instanceof Cap) capped = true;
    else trap = String(e?.message ?? e);
  }
  const text = (arr) => dec.decode(Buffer.concat(arr));
  parentPort.postMessage({ exit, trap, capped, stdout: text(bufs.out), stderr: text(bufs.err), ms: performance.now() - t0 });
}
