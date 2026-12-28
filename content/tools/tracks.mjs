// Build-specific views over the same registry the app uses.
import { LANGUAGES, TRACK_META, isNative, isPython, isReact, isRust, hasRuntime, codeLineLimit } from '../../shared/tracks.ts';

export { isNative, isPython, isReact, isRust, hasRuntime, codeLineLimit };
export const TRACKS = LANGUAGES;
export const NATIVE_TRACKS = TRACKS.filter(isNative);
export const PY_TRACKS = TRACKS.filter(isPython);
export const REACT_TRACKS = TRACKS.filter(isReact);
export const RUST_TRACKS = TRACKS.filter(isRust);
export const TOOLED_TRACKS = TRACKS.filter((track) => !hasRuntime(track));
export const STAGE1_TRACKS = TRACKS;
export const FENCE = Object.fromEntries(TRACKS.map((track) => [track, TRACK_META[track].fence]));
export const REACT_FENCES = ['jsx', 'tsx'];
export const EXTENSIONS = Object.fromEntries(TRACKS.map((track) => [track, TRACK_META[track].exts]));
export const usageTracks = (list = TOOLED_TRACKS) => list.join('|');
