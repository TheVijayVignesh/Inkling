// The Python that runs a learner's program inside Pyodide: one function, `_inkling_run`, mirrored from
// content/tools/pyrun-worker.mjs (the engine that produced every answer key), so a program prints in the browser what it
// printed when the lesson was built. Runs `entry` as `__main__` the way `python entry args…` does from the directory that holds
// the files: `sys.argv`, `sys.path[0]`, the module in `sys.modules['__main__']` (dataclasses, pickle and typing look it up),
// code compiled with the file name as given (tracebacks say `File "main.py", line 3`), the runner's own frame cut from the
// traceback, `SystemExit` and uncaught exceptions turned into an exit code, a user `sys.excepthook` honoured, `atexit` handlers
// run, streams flushed. Returns JSON. Keep this text equal to RUNNER in pyrun-worker.mjs (tests/unit/py-runner-script.test.ts).
export const RUNNER_FILENAME = '<inkling-runner>';

export const RUNNER = `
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
