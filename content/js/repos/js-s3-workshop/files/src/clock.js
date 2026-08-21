export function createClock(initial) {
  let current = new Date(initial);

  function now() {
    return new Date(current.getTime());
  }

  function set(value) {
    current = new Date(value);
  }

  return { now, set };
}

export function isoNow(clock) {
  return clock.now().toISOString();
}
