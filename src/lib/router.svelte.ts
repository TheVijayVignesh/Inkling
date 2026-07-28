// Minimal hash router: '#/ide?repo=x' -> path '/ide', query { repo: 'x' }.

function read(): { path: string; query: Record<string, string> } {
  const raw = location.hash.replace(/^#/, '');
  const [p, q = ''] = raw.split('?');
  return { path: p.startsWith('/') ? p : '/', query: Object.fromEntries(new URLSearchParams(q)) };
}

let current = $state(read());

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => {
    current = read();
  });
}

export const router = {
  get path() {
    return current.path;
  },
  get query() {
    return current.query;
  },
};
