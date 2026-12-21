import type { Globe } from '../../globe/globe';
import { nearestDistance, type ViewState } from '../../state/viewState';

/** Cross the surface only on further input. A camera flight, an incoming link and
 * arriving at the closest available imagery should all leave the map in view. */
export function enterAtSurface(
  { canvas, tileLimits }: Pick<Globe, 'canvas' | 'tileLimits'>,
  current: () => ViewState,
  enter: () => void,
): void {
  const near = nearestDistance('earth', tileLimits !== null);
  function atSurface() {
    const s = current();
    return (
      s.interior === null &&
      s.mode === 'globe' &&
      s.projection === 'globe' &&
      s.view === 'free' &&
      s.focus === 'earth' &&
      s.on === null &&
      s.camera.distance <= near + 1e-6
    );
  }

  // Accumulate fine trackpad deltas but ignore a stray pixel of inertia.
  let inward = 0;
  let last = 0;
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (event.deltaY >= 0 || !atSurface()) {
        inward = 0;
        return;
      }
      if (event.timeStamp - last > 250) inward = 0;
      last = event.timeStamp;
      const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 800 : 1;
      inward -= event.deltaY * units * (event.ctrlKey ? 10 : 1);
      if (inward < 45) return;
      inward = 0;
      event.preventDefault();
      event.stopImmediatePropagation();
      enter();
    },
    { capture: true, passive: false },
  );

  // Let orbit controls finish a pinch on the canvas where it began. Opening the
  // dialog in the middle of a pinch can strand a captured pointer on the old globe.
  const fingers = new Map<number, PointerEvent>();
  let start = 0;
  let spread = false;
  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') fingers.set(event.pointerId, event);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!fingers.has(event.pointerId)) return;
    if (fingers.size === 2 && atSurface()) {
      const other = [...fingers.values()].find((p) => p.pointerId !== event.pointerId);
      const previous = fingers.get(event.pointerId);
      if (other && previous) {
        if (!start)
          start = Math.hypot(previous.clientX - other.clientX, previous.clientY - other.clientY);
        const distance = Math.hypot(event.clientX - other.clientX, event.clientY - other.clientY);
        spread = distance > start * 1.12 && distance > start + 8;
      }
    }
    fingers.set(event.pointerId, event);
  });
  canvas.addEventListener('pointercancel', () => {
    fingers.clear();
    start = 0;
    spread = false;
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!fingers.delete(event.pointerId) || fingers.size !== 0) return;
    start = 0;
    if (spread && atSurface()) enter();
    spread = false;
  });
}
