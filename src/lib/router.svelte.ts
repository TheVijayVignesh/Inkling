// Minimal hash router: '#/ide' -> '/ide'. No params needed yet.

function read(): string {
  const path = location.hash.replace(/^#/, '');
  return path.startsWith('/') ? path : '/';
}

let current = $state(read());

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => {
    current = read();
  });
}

export const router = {
  get path() {
    return current;
  },
};
