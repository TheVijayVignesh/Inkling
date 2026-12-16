// Scenes and frames drawn by portrait/Scene.svelte and portrait/Frame.svelte (ids only, for tests).
export const SCENES = ['scene-burst', 'scene-newsroom', 'scene-library', 'scene-beach', 'scene-night', 'scene-city', 'scene-circuit', 'scene-lair'] as const;
export const FRAMES = ['frame-comic', 'frame-stamp', 'frame-film', 'frame-gold', 'frame-newsprint', 'frame-casefile', 'frame-laurel'] as const;
/** Shadow-only scenes and frames (in the Shadow catalogue, worn by Shadow alone). */
export const SHADOW_SCENES = ['scene-bamboo', 'scene-rooftops'] as const;
export const SHADOW_FRAMES = ['frame-scroll', 'frame-iron'] as const;
