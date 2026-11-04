import { cleanup } from '@testing-library/react';

// A tiny stand-in for a test runner: describe and it collect tests, runAll runs them one by one and prints a line each.
const tests = [];
let group = '';

export function describe(name, define) {
  const outer = group;
  group = outer ? `${outer} > ${name}` : name;
  define();
  group = outer;
}

export function it(name, run) {
  tests.push({ name: `${group} > ${name}`, run });
}

const show = (value) => JSON.stringify(value);

export function expect(actual) {
  return {
    toBe(expected) {
      if (!Object.is(actual, expected)) throw new Error(`expected ${show(expected)} but got ${show(actual)}`);
    },
    toBeNull() {
      if (actual !== null) throw new Error(`expected null but got ${show(actual)}`);
    },
    toBeTruthy() {
      if (!actual) throw new Error(`expected a truthy value but got ${show(actual)}`);
    },
  };
}

export async function runAll() {
  let passed = 0;
  let failed = 0;
  for (const test of tests) {
    cleanup();
    try {
      await test.run();
      console.log(`ok - ${test.name}`);
      passed += 1;
    } catch (error) {
      console.log(`not ok - ${test.name}: ${error.message}`);
      failed += 1;
    }
  }
  cleanup();
  console.log(`${passed} passed, ${failed} failed`);
}
