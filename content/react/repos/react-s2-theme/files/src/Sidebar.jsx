import { logRender } from './debug';
import { usePreferences } from './PreferencesContext';

const DENSITY_NAMES = ['comfortable', 'compact'];

export default function Sidebar() {
  const { prefs, update } = usePreferences();
  logRender('Sidebar');

  return (
    <aside>
      <h2>Layout</h2>
      <div role="group" aria-label="Density">
        {DENSITY_NAMES.map((name) => (
          <button key={name} aria-pressed={prefs.density === name} onClick={() => update({ density: name })}>
            {name}
          </button>
        ))}
      </div>
    </aside>
  );
}
