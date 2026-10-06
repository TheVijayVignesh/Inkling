import { mount } from 'svelte';
import './styles/fonts';
import './styles/tokens.css';
import { theme } from './lib/theme/theme.svelte';
import App from './App.svelte';
import { registerWasmRunner } from './lib/runner/cWasm';

theme.init();
// C and C++: the in-browser clang runner. Registering downloads nothing; the toolchain is fetched on the first Run on a C or C++ page.
// __INKLING_CLANG__ is null when the build has no toolchain (scripts/vite-clang-assets.mjs), and the stub runner stays.
registerWasmRunner(__INKLING_CLANG__);

export default mount(App, { target: document.getElementById('app')! });
