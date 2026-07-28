import { mount } from 'svelte';
import './styles/fonts';
import './styles/tokens.css';
import App from './App.svelte';

export default mount(App, { target: document.getElementById('app')! });
