import { useEffect } from 'react';

/**
 * Calls `callback` every `delay` milliseconds while the component is mounted.
 * Pass `null` as the delay to pause.
 */
export function useInterval(callback, delay) {
  useEffect(() => {
    if (delay === null) return undefined;
    const id = setInterval(callback, delay);
    return () => clearInterval(id);
  }, [delay]);
}
