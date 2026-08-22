// `util` for the browser console (scripts/vendor-packages.mjs): the parts npm packages commonly use.
export function inherits(ctor, superCtor) {
  ctor.super_ = superCtor;
  Object.setPrototypeOf(ctor.prototype, superCtor.prototype);
  Object.setPrototypeOf(ctor, superCtor);
}
export const deprecate = (fn) => fn;
export const inspect = (v) => {
  try {
    return typeof v === 'string' ? v : JSON.stringify(v);
  } catch {
    return String(v);
  }
};
export const format = (f, ...args) =>
  typeof f === 'string' ? f.replace(/%[sdifjoO%]/g, (m) => (m === '%%' ? '%' : args.length ? inspect(args.shift()) : m)) + (args.length ? ' ' + args.map(inspect).join(' ') : '') : [f, ...args].map(inspect).join(' ');
export const promisify = (fn) => (...args) => new Promise((res, rej) => fn(...args, (err, v) => (err ? rej(err) : res(v))));
export const debuglog = () => () => {};
export const isDeepStrictEqual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const types = { isUint8Array: (v) => v instanceof Uint8Array };
export const TextDecoder = globalThis.TextDecoder;
export const TextEncoder = globalThis.TextEncoder;
export default { inherits, deprecate, inspect, format, promisify, debuglog, isDeepStrictEqual, types, TextDecoder, TextEncoder };
