// The runner shipped until the WASM toolchain exists (step E11): it compiles nothing and says so, clearly.
import type { CRunner, CRunResult } from './c';
import { makeResult, UNAVAILABLE_MESSAGE } from './cSupport';

/** What a run returns when no toolchain is installed. UIs show the code plus this message and still count the step as read. */
export function unavailableResult(): CRunResult {
  return makeResult({ stderr: UNAVAILABLE_MESSAGE, unavailable: true });
}

export function createStubRunner(): CRunner {
  return {
    status: () => 'unavailable',
    prepare: async () => {},
    compileAndRun: async () => unavailableResult(),
    dispose: () => {},
  };
}
