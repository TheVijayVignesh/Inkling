// Settings dialog open state and optional target section, shared by the header gear and AI setup CTAs.
export type SettingsSection = 'ai' | null;

let open = $state(false);
let section = $state<SettingsSection>(null);

export const settingsDialog = {
  get open() {
    return open;
  },
  set open(v: boolean) {
    open = v;
    if (!v) section = null;
  },
  get section() {
    return section;
  },
  openTo(target: SettingsSection) {
    section = target;
    open = true;
  },
  clearSection() {
    section = null;
  },
};
