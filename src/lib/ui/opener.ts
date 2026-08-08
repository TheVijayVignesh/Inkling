// Which control opened a dialog, so focus can go back to it on close. Safari doesn't focus buttons on click, so
// document.activeElement is often <body>; the last pressed control is remembered as a fallback.
let lastPressed: HTMLElement | null = null;
if (typeof document !== 'undefined')
  document.addEventListener(
    'pointerdown',
    (e) => {
      lastPressed = (e.target as Element | null)?.closest?.<HTMLElement>('button, a[href], [tabindex]') ?? null;
    },
    true,
  );

export function currentOpener(): HTMLElement | null {
  const a = document.activeElement;
  return a instanceof HTMLElement && a !== document.body ? a : lastPressed;
}

export function returnFocus(el: HTMLElement | null) {
  if (el?.isConnected) queueMicrotask(() => el.focus());
}
