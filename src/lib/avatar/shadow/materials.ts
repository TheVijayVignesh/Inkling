// Shared materials for Shadow and its gear: gradients and textures defined once per character (Materials.svelte) and
// referenced by name, so every piece of a set shades the same way. The character puts its unique id in context.
import { getContext, setContext } from 'svelte';

export const MATERIALS = [
  'body',
  'steel',
  'blade',
  'azure',
  'azureDeep',
  'gold',
  'goldDeep',
  'scalesAzure',
  'membrane',
  'crimson',
  'blackLacquer',
  'leather',
  'wood',
  'eyeGlow',
  'redGlow',
  'ember',
  'horn',
  'violet',
  'tiger',
  'goldMail',
  'redSilk',
] as const;
export type Material = (typeof MATERIALS)[number];

const KEY = Symbol('shadow-materials');
export const provideMaterials = (uid: string) => setContext(KEY, uid);
/** `m('gold')` → `url(#<uid>-gold)` for fill/stroke. */
export function useMaterials() {
  const uid = getContext<string>(KEY);
  return (name: Material) => `url(#${uid}-${name})`;
}

/** Fixed colours (never themed): Shadow and its gear look the same in every theme and mode. */
export const C = {
  body: '#121117',
  bodyEdge: '#4a4560',
  line: '#07060a',
  gold: '#e3b341',
  goldLight: '#fff1b8',
  goldDark: '#8a5a12',
  azure: '#2f7fd6',
  azureLight: '#9fd4ff',
  azureDark: '#0f3463',
  steel: '#c9d1dc',
  steelDark: '#5b6675',
  eye: '#dff6ff',
} as const;
