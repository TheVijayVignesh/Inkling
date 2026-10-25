import { mount } from 'svelte';
import './styles/fonts';
import './styles/tokens.css';
import { theme } from './lib/theme/theme.svelte';
import App from './App.svelte';
import { registerWasmRunner } from './lib/runner/cWasm';
import { registerPyWasmRunner } from './lib/runner/pyWasm';
import { restoreOnStart, rememberRestore, takeRestoreMessage } from './lib/store/backup';
import { backup } from './lib/store/backup.svelte';
import { progress } from './lib/progress/progress.svelte';

// C and C++: the in-browser clang runner. Registering downloads nothing; the toolchain is fetched on the first Run on a C or C++ page.
// __INKLING_CLANG__ is null when the build has no toolchain (scripts/vite-clang-assets.mjs), and the stub runner stays.
registerWasmRunner(__INKLING_CLANG__);
// Python: the in-browser Pyodide runner, the same way (scripts/vite-pyodide-assets.mjs; null keeps the stub runner).
registerPyWasmRunner(__INKLING_PYODIDE__);

// A browser with no progress (new port, cleared site data) restores the latest backup first, then reloads so the theme,
// track and every screen start from it. Without a backup server the app opens as it is.
const restored = await restoreOnStart();
if (restored) {
  rememberRestore(restored);
  location.reload();
} else {
  theme.init();
  mount(App, { target: document.getElementById('app')! });
  const message = takeRestoreMessage();
  if (message) progress.toast(message);
  backup.start();
}
