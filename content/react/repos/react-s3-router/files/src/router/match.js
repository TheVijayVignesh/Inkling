const escapeText = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** "/projects/:id" becomes a regular expression and the names of its parameters. */
function compile(pattern) {
  const keys = [];
  const source = pattern
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      if (!segment.startsWith(':')) return escapeText(segment);
      keys.push(segment.slice(1));
      return '([^/]+)';
    })
    .join('/');
  return { regex: new RegExp(`^/${source}/?$`), keys };
}

/** The parameters of `pathname` if it fits `pattern`, otherwise null. */
export function matchPath(pattern, pathname) {
  const { regex, keys } = compile(pattern);
  const match = regex.exec(pathname);
  if (!match) return null;
  return Object.fromEntries(keys.map((key, index) => [key, decodeURIComponent(match[index + 1])]));
}

/** "/projects?archived=1" becomes { pathname: "/projects", query: { archived: "1" } }. */
export function parseUrl(url) {
  const [pathname, search = ''] = url.split('?');
  return { pathname: pathname || '/', query: Object.fromEntries(new URLSearchParams(search)) };
}
