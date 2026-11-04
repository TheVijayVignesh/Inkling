import { useCallback, useState } from 'react';

/**
 * Lets a component be controlled (the parent passes `value` and `onChange`) or uncontrolled (it keeps its own state,
 * starting from `defaultValue`), the way a native input can be. Returns [current, set].
 */
export function useControllable({ value, defaultValue, onChange }) {
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;

  const set = useCallback(
    (next) => {
      if (!controlled) setInner(next);
      onChange?.(next);
    },
    [controlled, onChange],
  );

  return [current, set];
}
