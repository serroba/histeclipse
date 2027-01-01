/**
 * Zooming in on a star goes to it. Elsewhere in the sky a zoom heads for the Sun, which the camera
 * turns about, and a star pointed at slid out of view. So a wheel over a star's name, its dot or
 * its point, or two fingers spread round it, draws the star in instead (`starFlights.ts`): far
 * enough and the way goes on by itself, let go sooner and the star goes back to its place.
 */

import type { Box } from '../../globe/spaceFrame';
import { starOf, type StarFlights } from './starFlights';

/** How near a star's point the pointer is on it, CSS px. */
const POINTER_REACH = 22;
/** And the middle of two fingers, which cover what they are put round. */
const FINGERS_REACH = 56;
/** How far two fingers part before they are zooming in, not turning the view. */
const PARTED = 1.08;
/** The wheel has stopped this long after its last notch, ms: longer than a slow hand's pauses. */
const WHEEL_RESTS = 500;
/** A wheel's zoom per px, a natural log: as the map's own among the stars (`controlSpeeds.ts`). */
const PER_PX = 0.00308;
/** A wheel's lines and pages in px, and a trackpad's pinch, sent as a wheel in small steps: as the
 * orbit controls take them. */
const LINE = 16;
const PAGE = 100;
const TRACKPAD_PINCH = 10;

const STAR_NAMES = ':is(.star-space-name, .host-star-name)[data-host]';

/** How far (x, y) is from `box`, 0 inside it. */
function distanceTo(x: number, y: number, { x: left, y: top, w, h }: Box): number {
  return Math.hypot(Math.max(left - x, 0, x - left - w), Math.max(top - y, 0, y - top - h));
}

function boxOf(node: Element): Box {
  const { left: x, top: y, width: w, height: h } = node.getBoundingClientRect();
  return { x, y, w, h };
}

/** The star named nearest (x, y) on the page, within `reach` px of its point or its name: its
 * Hipparcos number. Null for none, or where the Sun is nearer. */
export function starUnder(
  container: HTMLElement,
  x: number,
  y: number,
  reach: number,
): number | null {
  const origin = container.getBoundingClientRect();
  let star: number | null = null;
  let nearest = reach;
  for (const name of container.querySelectorAll<HTMLElement>(STAR_NAMES)) {
    const [left = NaN, top = NaN] = (name.dataset['mark'] ?? '').split(',').map(Number);
    const mark = { x: origin.left + left, y: origin.top + top, w: 0, h: 0 };
    const far = Math.min(distanceTo(x, y, mark), distanceTo(x, y, boxOf(name)));
    if (!(far < nearest)) continue;
    nearest = far;
    star = starOf(name);
  }
  const sun = star === null ? null : container.querySelector('.space-marker.is-sun:not([hidden])');
  return sun !== null && distanceTo(x, y, boxOf(sun)) < nearest ? null : star;
}

/** How far a turn of the wheel zooms in, a natural log; negative for out. */
function wheelZoom({ deltaY, deltaMode, ctrlKey }: WheelEvent): number {
  const unit = deltaMode === 1 ? LINE : deltaMode === 2 ? PAGE : 1;
  return -deltaY * unit * (ctrlKey ? TRACKPAD_PINCH : 1) * PER_PX;
}

function onWheel(container: HTMLElement, flights: StarFlights): void {
  let rest: ReturnType<typeof setTimeout> | undefined;
  const wheel = (event: WheelEvent) => {
    const over = starOf(event.target);
    const onSky = event.target instanceof HTMLCanvasElement;
    const going = flights.active();
    if (!going && over === null && !onSky) return;
    const by = wheelZoom(event);
    const star =
      over ??
      (going || by <= 0 ? null : starUnder(container, event.clientX, event.clientY, POINTER_REACH));
    if (going || (star !== null && by > 0)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!going && star !== null) flights.zoomIn(star);
      flights.zoom(by);
      clearTimeout(rest);
      rest = setTimeout(() => {
        flights.letGo();
      }, WHEEL_RESTS);
    } else if (over !== null) {
      // A name or a dot lies over the sky, and zooming out there is zooming out of the sky.
      event.preventDefault();
      container.querySelector('canvas')?.dispatchEvent(new WheelEvent('wheel', event));
    }
  };
  container.addEventListener('wheel', wheel, { capture: true, passive: false });
}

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

function onPinch(container: HTMLElement, flights: StarFlights): void {
  let star: number | null = null;
  let gap = 0;
  // From when the fingers draw the star in until the last is lifted, they no longer move the map.
  let taken = false;
  container.addEventListener(
    'touchstart',
    (event) => {
      const fingers = spread(event);
      if (taken || fingers === null) return;
      const onSky = event.target instanceof HTMLCanvasElement || starOf(event.target) !== null;
      star = onSky ? starUnder(container, fingers.x, fingers.y, FINGERS_REACH) : null;
      gap = fingers.gap;
    },
    { capture: true, passive: true },
  );
  container.addEventListener(
    'touchmove',
    (event) => {
      const fingers = spread(event);
      if (fingers === null || star === null || gap === 0) return;
      if (!taken) {
        if (fingers.gap < gap * PARTED || flights.active()) return;
        taken = true;
        flights.zoomIn(star);
      }
      event.preventDefault();
      flights.zoom(Math.log(fingers.gap / gap));
      gap = fingers.gap;
    },
    { capture: true, passive: false },
  );
  const lifted = (event: TouchEvent) => {
    if (taken && event.touches.length < 2) flights.letGo();
    if (event.touches.length === 0) [star, taken] = [null, false];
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

/** Take a wheel or a pinch in on a star to that star, over the globe in `container`. */
export function zoomOnStars(container: HTMLElement, flights: StarFlights): void {
  onWheel(container, flights);
  onPinch(container, flights);
}
