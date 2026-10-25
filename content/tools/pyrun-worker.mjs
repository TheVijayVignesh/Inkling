// Worker thread behind pyrun.mjs (workerData.mode):
//   snapshot  loads Pyodide (CPython 3.14 on WebAssembly, the engine the learner's browser runs) with a fixed PYTHONHASHSEED,
//             posts its memory snapshot `{ snapshot }` and ends. A snapshot restores a freshly started interpreter in about
//             80 ms instead of 1.5 s (Pyodide's makeMemorySnapshot / _loadSnapshot), and pins the hash seed.
//   run       restores a snapshot (or, without one, loads Pyodide normally with the seed), runs ONE job
//             { files, entry, args, stdin, runFiles, capBytes } from workerData and posts `{ done: true, ... }`.
//             Output chunks are streamed as `{ out | err: text }` while the program runs so the parent still has them when it
//             has to terminate an infinite loop. The parent terminates the worker after the result; a program has no way to
//             stop itself from inside.
import { parentPort, workerData } from 'node:worker_threads';
import { loadPyodide } from 'pyodide';

const env = { PYTHONHASHSEED: String(workerData.seed) };

if (workerData.mode === 'snapshot') {
  const py = await loadPyodide({ _makeSnapshot: true, env });
  const snap = py.makeMemorySnapshot();
  const shared = new SharedArrayBuffer(snap.byteLength);
  new Uint8Array(shared).set(snap);
  parentPort.postMessage({ snapshot: shared }); // the parent ends this worker
  await new Promise(() => {});
}

const t0 = performance.now();
const py = await loadPyodide(workerData.snapshot ? { _loadSnapshot: new Uint8Array(workerData.snapshot) } : { env });
const loadMs = performance.now() - t0;
parentPort.postMessage({ ready: true, loadMs });

// Runs `entry` as `__main__` (like `python entry args…` from the directory that holds the files): the module object is
// installed in sys.modules (dataclasses, pickle and typing look it up), tracebacks name the file as it was given, the runner's
// own frame is cut from the traceback, sys.exit and uncaught exceptions become an exit code, atexit handlers run. Returns JSON.
const RUNNER = `
import sys, os, types, json, traceback, builtins

def _inkling_run(entry, argv):
    status = {"exit": 0, "kind": "ok"}
    here = os.path.dirname(os.path.abspath(entry))
    sys.path.insert(0, here)
    sys.argv = [entry] + list(argv)
    rnd = sys.modules.get("random")
    if rnd is not None:
        rnd.seed()  # the snapshot froze random's state: seed it from the OS again, as a fresh start does
    main = types.ModuleType("__main__")
    main.__dict__.update({"__file__": os.path.abspath(entry), "__builtins__": builtins, "__cached__": None})
    sys.modules["__main__"] = main
    hook0 = sys.excepthook
    try:
        with open(entry, "rb") as f:
            code = compile(f.read(), entry, "exec")
        exec(code, main.__dict__)
    except SystemExit as e:
        c = e.code
        if c is None:
            status["exit"] = 0
        elif isinstance(c, int):
            status["exit"] = c % 256
        else:
            print(c, file=sys.stderr)
            status["exit"] = 1
        status["kind"] = "exit"
    except BaseException as e:
        tb = e.__traceback__
        while tb is not None and tb.tb_frame.f_code.co_filename == "<inkling-runner>":
            tb = tb.tb_next
        e = e.with_traceback(tb)
        text = "".join(traceback.format_exception(e)).replace('File "' + os.path.abspath(".") + "/", 'File "')
        hook = sys.excepthook
        if hook is not hook0:
            try:
                hook(type(e), e, tb)
            except BaseException:
                pass
        else:
            sys.stderr.write(text)
        status.update(exit=1, kind="exception", type=type(e).__name__, message=str(e), traceback=text)
    try:
        import atexit
        atexit._run_exitfuncs()
    except BaseException:
        pass
    for s in (sys.stdout, sys.stderr):
        try:
            s.flush()
        except BaseException:
            pass
    return json.dumps(status)
`;

{
  const { files, entry, args = [], stdin = '', runFiles = {}, capBytes } = workerData.job;
  const enc = new TextEncoder();
  const decoders = { out: new TextDecoder(), err: new TextDecoder() }; // streaming: a UTF-8 sequence may be split between two writes
  let total = 0;
  let capped = false;
  const sink = (key) => ({
    write(buf) {
      if (capped) return buf.length;
      total += buf.length;
      if (total > capBytes) {
        capped = true;
        parentPort.postMessage({ capped: true });
        process.exit(0); // an endless printer cannot be stopped by the parent in time: end this worker thread
      }
      parentPort.postMessage({ [key]: decoders[key].decode(buf, { stream: true }) });
      return buf.length;
    },
    isatty: false,
  });
  py.setStdout(sink('out'));
  py.setStderr(sink('err'));
  const input = enc.encode(stdin);
  let pos = 0;
  py.setStdin({
    read(buf) {
      const n = Math.min(buf.length, input.length - pos);
      buf.set(input.subarray(pos, pos + n));
      pos += n;
      return n; // 0 is end of file
    },
    isatty: false,
  });
  const put = (path, text) => {
    const full = '/work/' + path;
    const dir = full.slice(0, full.lastIndexOf('/'));
    py.FS.mkdirTree(dir);
    py.FS.writeFile(full, text);
  };
  py.FS.mkdirTree('/work');
  for (const [p, t] of Object.entries({ ...runFiles, ...files })) put(p, t);
  py.FS.chdir('/work');
  py.runPython(RUNNER, { filename: '<inkling-runner>' });
  const t1 = performance.now();
  let status;
  let crashed;
  try {
    const run = py.globals.get('_inkling_run');
    status = JSON.parse(await run.callPromising(entry, args));
  } catch (e) {
    // os._exit(n) / emscripten exit(n) ends the runtime with an ExitStatus: that is the program's exit code, not a crash
    const m = /Program terminated with exit\((\d+)\)/.exec(String(e?.message ?? e));
    if (m) status = { exit: Number(m[1]) % 256, kind: 'exit' };
    else crashed = String(e?.message ?? e).split('\n').slice(-4).join('\n');
  }
  for (const key of ['out', 'err']) {
    const rest = decoders[key].decode();
    if (rest) parentPort.postMessage({ [key]: rest });
  }
  parentPort.postMessage({ done: true, status, crashed, loadMs, runMs: performance.now() - t1 });
}
