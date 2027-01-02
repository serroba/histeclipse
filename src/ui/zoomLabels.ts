import { fingersOnNames } from './fingersOnNames';

/** On a phone, give the scene back the space beside the slider and the layers between gestures. */
export function autoHideZoomLabels(
  rail: HTMLElement,
  globe: HTMLElement,
): (distance: number) => void {
  fingersOnNames(globe, rail);
  const phone = window.matchMedia('(max-width: 600px) and (pointer: coarse)');
  let timer: number | undefined;
  function reveal(): void {
    window.clearTimeout(timer);
    rail.removeAttribute('data-labels-idle');
    if (phone.matches) {
      timer = window.setTimeout(() => {
        rail.setAttribute('data-labels-idle', '');
      }, 2000);
    }
  }

  phone.addEventListener('change', reveal);
  // Also wake when the controls return from full view.
  new ResizeObserver(reveal).observe(rail);
  for (const event of ['pointerdown', 'pointerup', 'pointercancel', 'focusin', 'input', 'scroll']) {
    rail.addEventListener(event, reveal, { capture: true, passive: true });
  }
  for (const target of [rail, globe]) {
    target.addEventListener('wheel', reveal, { capture: true, passive: true });
  }
  globe.addEventListener(
    'pointermove',
    (event) => {
      if (event.buttons !== 0) reveal();
    },
    { capture: true, passive: true },
  );

  // A zoom can keep moving after release. Ignore roundoff in the camera distance
  // while a swipe coasts around the globe, even at the scale of the universe.
  let lastDistance: number | undefined;
  return (distance) => {
    if (lastDistance !== undefined && Math.abs(distance - lastDistance) < lastDistance * 1e-6)
      return;
    reveal();
    lastDistance = distance;
  };
}
