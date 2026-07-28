// Settings dialog open state, shared by the header gear and any other entry point.
let open = $state(false);

export const settingsDialog = {
  get open() {
    return open;
  },
  set open(v: boolean) {
    open = v;
  },
};
