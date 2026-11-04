import { createContext, useContext, useMemo, useReducer } from 'react';
import { parseUrl } from './match';

const RouterContext = createContext(null);

const start = (url) => ({ stack: [url], index: 0 });

/** The history is a list of visited URLs and a pointer into it, as in a browser. */
function historyReducer(history, action) {
  switch (action.type) {
    case 'push':
      // Visiting a new page drops whatever lay ahead of the pointer.
      return { stack: [...history.stack.slice(0, history.index + 1), action.url], index: history.index + 1 };
    case 'replace':
      return { ...history, stack: history.stack.map((url, i) => (i === history.index ? action.url : url)) };
    case 'go': {
      const index = history.index + action.delta;
      return index < 0 || index >= history.stack.length ? history : { ...history, index };
    }
    default:
      throw new Error(`Unknown history action: ${action.type}`);
  }
}

export function RouterProvider({ initialUrl = '/', children }) {
  const [history, dispatch] = useReducer(historyReducer, initialUrl, start);
  const url = history.stack[history.index];
  const location = useMemo(() => parseUrl(url), [url]);

  const router = useMemo(
    () => ({
      location,
      navigate: (to, { replace = false } = {}) => dispatch({ type: replace ? 'replace' : 'push', url: to }),
      go: (delta) => dispatch({ type: 'go', delta }),
      canGoBack: history.index > 0,
      canGoForward: history.index < history.stack.length - 1,
    }),
    [location, history],
  );

  return <RouterContext value={router}>{children}</RouterContext>;
}

export function useRouter() {
  const router = useContext(RouterContext);
  if (router === null) throw new Error('useRouter must be used inside <RouterProvider>');
  return router;
}
