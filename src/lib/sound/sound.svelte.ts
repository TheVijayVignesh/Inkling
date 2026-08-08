// Sound effects (Kenney CC0, converted to MP3 for Safari). Off until turned on in Settings; saved on this device.
// Playback failures (autoplay rules, missing audio) are ignored: sound is never required.
const KEY = 'inkling.sound.v1';
export type SoundName = 'correct' | 'wrong' | 'levelup' | 'hit' | 'stamina' | 'fight-end';

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;
function storage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

export function loadSoundOn(s: Storage | undefined = storage()): boolean {
  try {
    return s?.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}
export function saveSoundOn(on: boolean, s: Storage | undefined = storage()) {
  try {
    s?.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // Not persisting is acceptable.
  }
}

let on = $state(loadSoundOn());
const cache = new Map<SoundName, HTMLAudioElement>();

export const sound = {
  get on() {
    return on;
  },
  set(next: boolean) {
    on = next;
    saveSoundOn(next);
  },
  play(name: SoundName) {
    if (!on || typeof Audio === 'undefined') return;
    try {
      let a = cache.get(name);
      if (!a) {
        a = new Audio(`${import.meta.env.BASE_URL}sounds/${name}.mp3`);
        a.dataset.sound = name;
        a.volume = 0.6;
        cache.set(name, a);
      }
      a.currentTime = 0;
      void a.play().catch(() => {});
    } catch {
      // Ignore.
    }
  },
};
