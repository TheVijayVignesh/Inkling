// One-shot Worker that runs a compiled wasm32-wasip1 program under @bjorn3/browser_wasi_shim and reports once. The program
// cannot stop itself, so the page terminates this Worker at the run limit (an infinite loop is only ever stopped that way).
// A program sees stdin, stdout, stderr, argv, and one preopened directory /work (in memory) for fopen of lesson data files.
// Output over `capBytes` ends the program (the stdout write throws out of fd_write).
//   in : { wasm, stdin, args, files, capBytes } -> out: { exit, trap, capped, stdout, stderr, ms }
import { ConsoleStdout, Directory, File, OpenFile, PreopenDirectory, WASI, type Inode } from '@bjorn3/browser_wasi_shim';

class Cap extends Error {}

const scope = self as unknown as { postMessage(m: unknown): void; onmessage: ((e: MessageEvent) => void) | null };

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

scope.onmessage = async (ev) => {
  const { wasm, stdin, args, files, capBytes } = ev.data as { wasm: Uint8Array; stdin: string; args: string[]; files: Record<string, string>; capBytes: number };
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const out: Uint8Array[] = [];
  const err: Uint8Array[] = [];
  let total = 0;
  const sink = (parts: Uint8Array[]) =>
    new ConsoleStdout((b) => {
      total += b.length;
      parts.push(b.slice());
      if (total > capBytes) throw new Cap('output cap');
    });
  const root = new Map<string, Inode>();
  for (const [k, v] of Object.entries(files)) {
    const parts = k.split('/').filter(Boolean);
    if (!parts.length) continue;
    let cur = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const existing = cur.get(parts[i]);
      let sub: Directory;
      if (existing instanceof Directory) sub = existing;
      else {
        sub = new Directory(new Map());
        cur.set(parts[i], sub);
      }
      cur = sub.contents;
    }
    cur.set(parts[parts.length - 1], new File(enc.encode(v)));
  }
  const dir = new PreopenDirectory('/work', root);
  // `debug: false`: with the default the shim logs every path_open to the console.
  const wasi = new WASI(['main', ...args], [], [new OpenFile(new File(enc.encode(stdin))), sink(out), sink(err), dir], { debug: false });
  const t0 = performance.now();
  let exit: number | null = null;
  let trap: string | null = null;
  let capped = false;
  try {
    const mod = await WebAssembly.compile(wasm as BufferSource);
    const inst = await WebAssembly.instantiate(mod, { wasi_snapshot_preview1: wasi.wasiImport });
    exit = wasi.start(inst as never);
  } catch (e) {
    exit = null;
    if (e instanceof Cap) capped = true;
    else trap = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
  }
  scope.postMessage({ exit, trap, capped, stdout: dec.decode(concat(out)), stderr: dec.decode(concat(err)), ms: performance.now() - t0 });
};
