// Which layout a step lesson uses, chosen by the viewport alone (not the measured width, so the entry route, the mount
// timing and the scroll position cannot change it). From 1400px wide (a 16:10 MacBook, 16:9 and 21:9 screens) the
// lesson reads one part at a time: the outline in a rail on the left, the part in the middle, what comes next and the
// next lesson on the right. Narrower screens keep the one-column page with every part on it.
export const FOCUS_QUERY = '(min-width: 1400px) and (min-height: 640px)';

class FocusLayout {
  on = $state(false);
  constructor() {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia(FOCUS_QUERY);
    this.on = mq.matches;
    mq.addEventListener('change', () => (this.on = mq.matches));
  }
}

export const focusLayout = new FocusLayout();
