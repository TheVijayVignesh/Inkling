// Node-like, single-line console formatting for sandboxed runs. Plain JS: it is also inlined into the
// sandbox worker as text (see sandbox.ts), so it must not import anything.

const IDENT = /^[A-Za-z_$][\w$]*$/;
const MAX_DEPTH = 2;
const MAX_ITEMS = 100;

function quote(s) {
  return "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'";
}

function keyText(k) {
  return typeof k === 'symbol' ? '[' + k.toString() + ']' : IDENT.test(k) ? k : quote(k);
}

function fnText(f) {
  const src = Function.prototype.toString.call(f);
  if (/^class[\s{]/.test(src)) return '[class ' + (f.name || '(anonymous)') + ']';
  return f.name ? '[Function: ' + f.name + ']' : '[Function (anonymous)]';
}

function list(items, open, close) {
  return items.length ? open + ' ' + items.join(', ') + ' ' + close : open + close;
}

export function formatValue(v, depth = 0, seen = new Set(), top = false) {
  if (typeof v === 'string') return top ? v : quote(v);
  if (typeof v === 'number') return Object.is(v, -0) ? '-0' : String(v);
  if (typeof v === 'bigint') return v + 'n';
  if (typeof v === 'boolean' || v === undefined || v === null) return String(v);
  if (typeof v === 'symbol') return v.toString();
  if (typeof v === 'function') return fnText(v);

  if (seen.has(v)) return '[Circular]';
  if (v instanceof Error) return (v.name || 'Error') + ': ' + v.message;
  if (v instanceof Date) return isNaN(v.getTime()) ? 'Invalid Date' : v.toISOString();
  if (v instanceof RegExp) return String(v);
  if (v instanceof Promise) return 'Promise { <pending> }';

  const next = (x) => formatValue(x, depth + 1, seen);
  seen.add(v);
  try {
    if (Array.isArray(v)) {
      if (depth > MAX_DEPTH && v.length) return '[Array]';
      const items = [];
      let holes = 0;
      for (let i = 0; i < Math.min(v.length, MAX_ITEMS); i++) {
        if (!(i in v)) {
          holes++;
          continue;
        }
        if (holes) items.push('<' + holes + ' empty item' + (holes > 1 ? 's' : '') + '>'), (holes = 0);
        items.push(next(v[i]));
      }
      if (holes) items.push('<' + holes + ' empty item' + (holes > 1 ? 's' : '') + '>');
      if (v.length > MAX_ITEMS) items.push('... ' + (v.length - MAX_ITEMS) + ' more items');
      return list(items, '[', ']');
    }
    if (v instanceof Map) {
      if (depth > MAX_DEPTH && v.size) return '[Map]';
      return 'Map(' + v.size + ') ' + list([...v].slice(0, MAX_ITEMS).map(([k, x]) => next(k) + ' => ' + next(x)), '{', '}');
    }
    if (v instanceof Set) {
      if (depth > MAX_DEPTH && v.size) return '[Set]';
      return 'Set(' + v.size + ') ' + list([...v].slice(0, MAX_ITEMS).map(next), '{', '}');
    }
    const proto = Object.getPrototypeOf(v);
    const ctor = proto && proto.constructor && proto.constructor !== Object ? proto.constructor.name : proto === null ? '[Object: null prototype]' : '';
    const keys = Reflect.ownKeys(v).filter((k) => Object.prototype.propertyIsEnumerable.call(v, k));
    if (depth > MAX_DEPTH && keys.length) return ctor && ctor[0] !== '[' ? '[' + ctor + ']' : '[Object]';
    const body = list(keys.slice(0, MAX_ITEMS).map((k) => keyText(k) + ': ' + next(v[k])), '{', '}');
    return ctor ? ctor + ' ' + body : body;
  } finally {
    seen.delete(v);
  }
}

/** Format console arguments like Node: printf-style %s %d %i %f %o %O %j %% in a leading string, then the rest. */
export function formatArgs(args) {
  if (args.length === 0) return '';
  let rest = args;
  const parts = [];
  if (typeof args[0] === 'string' && args[0].includes('%') && args.length > 1) {
    let i = 1;
    const out = args[0].replace(/%[sdifoOjc%]/g, (m) => {
      if (m === '%%') return '%';
      if (i >= args.length) return m;
      const a = args[i++];
      switch (m) {
        case '%s':
          return typeof a === 'string' ? a : formatValue(a);
        case '%d':
        case '%i':
          return typeof a === 'bigint' ? a + 'n' : String(m === '%i' ? parseInt(a, 10) : Number(a));
        case '%f':
          return String(parseFloat(a));
        case '%j':
          try {
            return JSON.stringify(a);
          } catch {
            return '[Circular]';
          }
        case '%c':
          return '';
        default:
          return formatValue(a);
      }
    });
    parts.push(out);
    rest = args.slice(i);
  } else {
    parts.push(formatValue(args[0], 0, new Set(), true));
    rest = args.slice(1);
  }
  for (const a of rest) parts.push(formatValue(a, 0, new Set(), true));
  return parts.join(' ');
}
