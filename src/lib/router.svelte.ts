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

/**
 * Moves focus to the page's main heading, or its main region. Returns false when the page has neither yet.
 * Route changes keep the scroll position they set (preventScroll); the skip link wants the jump.
 */
export function focusPageStart({ heading = true, scroll = false } = {}): boolean {
  const main = document.querySelector<HTMLElement>('main, [role="main"]');
  const target = (heading && main?.querySelector<HTMLElement>('h1')) || main;
  if (!target) return false;
  if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
  target.focus({ preventScroll: !scroll });
  return true;
}
