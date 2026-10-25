// The runner shipped when the build has no Pyodide (`__INKLING_PYODIDE__` null, or INKLING_NO_PYODIDE=1): it runs nothing and says so.
import type { PyRunner, PyRunResult } from './py';
import { makePyResult, PY_UNAVAILABLE_MESSAGE } from './pySupport';

/** What a run returns when no runtime is installed. UIs show the code plus this message and still count the step as read. */
export const unavailablePyResult = (): PyRunResult => makePyResult({ stderr: PY_UNAVAILABLE_MESSAGE, unavailable: true });

export function createPyStub(): PyRunner {
  return {
    status: () => 'unavailable',
    prepare: async () => {},
    run: async () => unavailablePyResult(),
    dispose: () => {},
  };
}
