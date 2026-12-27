// Whether a runtime (Python, the C tools) is already saved in this browser, so a Run button that would start it says
// "Run" instead of "Download … and run". Checked once per page from Cache Storage (runtimeCache.ts); set after a
// successful start and cleared when Settings empties the caches. Until the check answers, the runtime counts as not stored.
import { isRuntimeStored, type RuntimeId } from './runtimeCache';

class RuntimeStored {
  private known = $state<Record<RuntimeId, boolean>>({ python: false, clang: false });
  private checked = new Set<RuntimeId>();

  /** Reactive: true once the runtime is known to be stored. The first read starts the check. */
  has(id: RuntimeId): boolean {
    if (!this.checked.has(id)) {
      this.checked.add(id);
      void isRuntimeStored(id).then((stored) => {
        if (stored) this.known[id] = true;
      });
    }
    return this.known[id];
  }

  set(id: RuntimeId, stored: boolean) {
    this.checked.add(id);
    this.known[id] = stored;
  }
}

export const runtimeStored = new RuntimeStored();
