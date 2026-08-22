// A small POSIX `path` for the browser console (scripts/vendor-packages.mjs).
export const sep = '/';
export const delimiter = ':';
function normalizeParts(parts, absolute) {
  const out = [];
  for (const p of parts) {
    if (!p || p === '.') continue;
    if (p === '..') {
      if (out.length && out[out.length - 1] !== '..') out.pop();
      else if (!absolute) out.push('..');
    } else out.push(p);
  }
  return out;
}
export function normalize(p) {
  const abs = p.startsWith('/');
  const s = normalizeParts(p.split('/'), abs).join('/');
  return (abs ? '/' : '') + (s || (abs ? '' : '.'));
}
export const join = (...ps) => normalize(ps.filter(Boolean).join('/'));
export function resolve(...ps) {
  let r = '';
  for (let i = ps.length - 1; i >= 0 && !r.startsWith('/'); i--) r = ps[i] + (r ? '/' + r : '');
  return normalize(r.startsWith('/') ? r : '/' + r);
}
export const isAbsolute = (p) => p.startsWith('/');
export const dirname = (p) => {
  const i = p.replace(/\/+$/, '').lastIndexOf('/');
  return i < 0 ? '.' : i === 0 ? '/' : p.slice(0, i);
};
export const basename = (p, ext) => {
  const b = p.replace(/\/+$/, '').split('/').pop() ?? '';
  return ext && b.endsWith(ext) ? b.slice(0, -ext.length) : b;
};
export const extname = (p) => {
  const b = basename(p);
  const i = b.lastIndexOf('.');
  return i > 0 ? b.slice(i) : '';
};
export const relative = (from, to) => {
  const a = resolve(from).split('/').filter(Boolean);
  const b = resolve(to).split('/').filter(Boolean);
  while (a.length && b.length && a[0] === b[0]) a.shift(), b.shift();
  return [...a.map(() => '..'), ...b].join('/');
};
const path = { sep, delimiter, normalize, join, resolve, isAbsolute, dirname, basename, extname, relative };
path.posix = path;
export const posix = path;
export default path;
