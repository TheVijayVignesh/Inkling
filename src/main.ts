import { mount } from 'svelte';
import './styles/fonts';
import './styles/tokens.css';
import { theme } from './lib/theme/theme.svelte';
import App from './App.svelte';

theme.init();

export default mount(App, { target: document.getElementById('app')! });
