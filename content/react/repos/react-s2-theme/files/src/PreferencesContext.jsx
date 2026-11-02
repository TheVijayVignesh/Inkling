import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DENSITIES, PALETTES } from './palettes';

const PreferencesContext = createContext(null);

export function usePreferences() {
  const value = useContext(PreferencesContext);
  if (value === null) throw new Error('usePreferences must be used inside <PreferencesProvider>');
  return value;
}

/** Holds the settings, shows a short "saved" notice after each change and shares both with the page. */
export function PreferencesProvider({ children, savedMs = 1500 }) {
  const [prefs, setPrefs] = useState({ theme: 'light', density: 'comfortable' });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) return undefined;
    const id = setTimeout(() => setSaved(false), savedMs);
    return () => clearTimeout(id);
  }, [saved, savedMs]);

  const update = useCallback((changes) => {
    setPrefs((current) => ({ ...current, ...changes }));
    setSaved(true);
  }, []);

  const style = useMemo(() => ({ ...PALETTES[prefs.theme], padding: DENSITIES[prefs.density] }), [prefs]);
  const value = { prefs, update };

  return (
    <PreferencesContext value={value}>
      <div className="app" style={style} data-theme={prefs.theme}>
        {children}
        {saved && <p role="status">Preferences saved.</p>}
      </div>
    </PreferencesContext>
  );
}
