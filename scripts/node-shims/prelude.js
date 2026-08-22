// Node globals for npm packages in the browser console (scripts/vendor-packages.mjs): Buffer, process, global.
import { Buffer } from 'buffer';

// Node's own Buffer has per-encoding slice/write methods that some packages call directly (busboy: latin1Slice).
for (const enc of ['latin1', 'utf8', 'ascii', 'ucs2', 'hex', 'base64']) {
  Buffer.prototype[enc + 'Slice'] ??= function (start, end) {
    return this.toString(enc, start, end);
  };
  Buffer.prototype[enc + 'Write'] ??= function (str, offset, length) {
    return this.write(str, offset, length, enc);
  };
}

const g = globalThis;
g.global ??= g;
g.Buffer ??= Buffer;
g.process ??= {
  env: {},
  argv: [],
  platform: 'browser',
  version: 'v22.0.0',
  versions: {},
  browser: true,
  cwd: () => '/',
  nextTick: (fn, ...args) => queueMicrotask(() => fn(...args)),
  emitWarning: () => {},
};
g.setImmediate ??= (fn, ...args) => setTimeout(fn, 0, ...args);
g.clearImmediate ??= (id) => clearTimeout(id);
export default g;
