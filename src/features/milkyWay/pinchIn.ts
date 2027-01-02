/**
 * Two fingers spread over something in the sky, taken from the map to zoom in on that thing
 * instead: a star (`starZoom.ts`), or what is picked beyond the Galaxy (`pickedZoom.ts`).
 */

/** How far two fingers part before they are zooming in, not turning the view. */
const PARTED = 1.08;

/** The middle of two fingers and how far apart they are; null for any other number of them. */
function spread({ touches }: TouchEvent): { x: number; y: number; gap: number } | null {
  const [a, b] = Array.from(touches);
  if (a === undefined || b === undefined || touches.length !== 2) return null;
  return {
    x: (a.clientX + b.clientX) / 2,
    y: (a.clientY + b.clientY) / 2,
    gap: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
  };
}

export interface PinchIn {
  /** The way in to what two fingers were put down round, (x, y) their middle; null for none. It
   * says whether it was taken. */
  readonly over: (x: number, y: number, on: EventTarget | null) => (() => boolean) | null;
  /** Zoomed on by a natural log since, in if positive. */
  readonly zoom?: (by: number) => void;
  readonly letGo?: () => void;
}

export function pinchIn(container: HTMLElement, { over, zoom, letGo }: PinchIn): void {
  let start: (() => boolean) | null = null;
  let gap = 0;
  // From when the fingers are taken until the last is lifted, they no longer move the map.
  let taken = false;
  container.addEventListener(
    'touchstart',
    (event) => {
      const fingers = spread(event);
      if (taken || fingers === null) return;
      start = over(fingers.x, fingers.y, event.target);
      gap = fingers.gap;
    },
    { capture: true, passive: true },
  );
  container.addEventListener(
    'touchmove',
    (event) => {
      const fingers = spread(event);
      if (fingers === null || start === null || gap === 0) return;
      if (!taken) {
        if (fingers.gap < gap * PARTED || !start()) return;
        taken = true;
      }
      event.preventDefault();
      zoom?.(Math.log(fingers.gap / gap));
      gap = fingers.gap;
    },
    { capture: true, passive: false },
  );
  const lifted = (event: TouchEvent) => {
    if (taken && event.touches.length < 2) letGo?.();
    if (event.touches.length === 0) [start, taken] = [null, false];
  };
  container.addEventListener('touchend', lifted, { capture: true });
  container.addEventListener('touchcancel', lifted, { capture: true });
  container.addEventListener(
    'pointermove',
    (event) => {
      if (taken && event.pointerType === 'touch') event.stopImmediatePropagation();
    },
    { capture: true },
  );
}
