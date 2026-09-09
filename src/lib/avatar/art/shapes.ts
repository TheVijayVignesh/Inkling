// Shared outlines in slot-local coordinates (see rig.ts), so item variants keep the base silhouette.

/** Glove: palm centre at 0,0, fingers up, thumb toward +x. */
export const GLOVE_HAND = 'M-10 4 C-14 -8 -7 -15 0 -15 C7 -15 13 -8 10 4 Z';
export const GLOVE_THUMB = 'M8 -3 C14 -8 19 -2 13 3 L10 4 Z';
export const GLOVE_FINGERS = 'M-3.5 -14 V-7 M2.5 -14 V-7';
/** Flared cuff below the wrist. */
export const GLOVE_CUFF = 'M-7 3 L-9.5 11 Q0 14 9.5 11 L7 3 Z';

/** Kerchief: top edge centre at 0,0, point downward, knot on the viewer's left. */
export const KERCHIEF = 'M-20 0 Q0 7 20 0 L3 20 Q0 23 -3 20 Z';
export const KERCHIEF_TAILS = 'M-19 5 L-25 13 L-17 10 Z';
export const KERCHIEF_KNOT = { cx: -17, cy: 3, rx: 4.5, ry: 4 };

/** Shoe: centre at 0,0, toe toward +x. */
export const SHOE = { cx: 2, cy: 0, rx: 14, ry: 7.5 };
