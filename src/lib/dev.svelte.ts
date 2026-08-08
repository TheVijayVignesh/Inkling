// Developer tools. The unlock switch lifts stage, concept and boss gates for playtesting; normal progression is
// untouched when it's off. The switch shows in Settings in `pnpm dev` builds; it's stored on this device.
const KEY = 'inkling.dev.unlockAll.v1';

function read(): boolean {
  try {
    return globalThis.localStorage?.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}

let unlockAll = $state(read());

export const devTools = {
  /** Settings shows the Developer section only in development builds. */
  available: import.meta.env.DEV,
  get unlockAll() {
    return unlockAll;
  },
  setUnlockAll(on: boolean) {
    unlockAll = on;
    try {
      if (on) globalThis.localStorage?.setItem(KEY, 'on');
      else globalThis.localStorage?.removeItem(KEY);
    } catch {
      // Session only.
    }
  },
};
