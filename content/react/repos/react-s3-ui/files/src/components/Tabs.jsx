import { createContext, useContext, useId, useMemo } from 'react';
import { useControllable } from '../hooks/useControllable';

const TabsContext = createContext(null);

function useTabs() {
  const context = useContext(TabsContext);
  if (context === null) throw new Error('Tab, TabList and TabPanel must be used inside <Tabs>');
  return context;
}

/** Tabs share which one is active through context; pass `value` and `onChange` to control it. */
export function Tabs({ value, defaultValue, onChange, children }) {
  const [active, setActive] = useControllable({ value, defaultValue, onChange });
  const baseId = useId();
  const context = useMemo(() => ({ active, setActive, baseId }), [active, setActive, baseId]);

  return <TabsContext value={context}>{children}</TabsContext>;
}

/** The row of tabs. The arrow keys move to the previous or next enabled tab and select it. */
export function TabList({ label, children }) {
  function handleKeyDown(event) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const tabs = [...event.currentTarget.querySelectorAll('[role="tab"]:not([disabled])')];
    const index = tabs.indexOf(document.activeElement);
    if (step === undefined || index === -1) return;
    event.preventDefault();
    const next = tabs[(index + step + tabs.length) % tabs.length];
    next.focus();
    next.click();
  }

  return (
    <div role="tablist" aria-label={label} onKeyDown={handleKeyDown}>
      {children}
    </div>
  );
}

export function Tab({ value, disabled = false, children }) {
  const { active, setActive, baseId } = useTabs();
  const selected = active === value;

  return (
    <button
      role="tab"
      id={`${baseId}-tab-${value}`}
      aria-selected={selected}
      aria-controls={`${baseId}-panel-${value}`}
      tabIndex={selected ? 0 : -1}
      disabled={disabled}
      onClick={() => setActive(value)}
    >
      {children}
    </button>
  );
}

export function TabPanel({ value, children }) {
  const { active, baseId } = useTabs();
  if (active !== value) return null;

  return (
    <div role="tabpanel" id={`${baseId}-panel-${value}`} aria-labelledby={`${baseId}-tab-${value}`}>
      {children}
    </div>
  );
}
