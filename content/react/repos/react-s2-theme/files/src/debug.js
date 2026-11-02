const DEBUG = true;

/** Prints one line per render while we hunt for needless re-renders. Set DEBUG to false to silence it. */
export function logRender(label) {
  if (DEBUG) console.log(`render ${label}`);
}
