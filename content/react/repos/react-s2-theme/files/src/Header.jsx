import { logRender } from './debug';
import { usePreferences } from './PreferencesContext';

export default function Header() {
  const { prefs, update } = usePreferences();
  logRender('Header');

  const dark = prefs.theme === 'dark';
  return (
    <header>
      <h1>Reading list</h1>
      <button aria-pressed={dark} onClick={() => update({ theme: dark ? 'light' : 'dark' })}>
        Dark theme
      </button>
    </header>
  );
}
