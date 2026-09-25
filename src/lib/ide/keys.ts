// Platform-aware key hints: the modifier is Cmd on Apple devices and Ctrl elsewhere. Shared by every hint and shortcut.

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** The prefix to show before a key: '⌘' or 'Ctrl+'. */
export function modPrefix(mac: boolean): string {
  return mac ? '⌘' : 'Ctrl+';
}

export const mod = modPrefix(isMac);
/** Run shortcut as shown in hints, e.g. "Ctrl+Enter". */
export const modEnter = `${mod}Enter`;
