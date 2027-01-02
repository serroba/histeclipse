/**
 * Zooming in with something beyond the Galaxy picked goes to it, as its card's "Zoom to it" does.
 * The camera turns about us until it has gone, so a wheel came to a stop on the way there, and
 * two fingers, which zoom further, went all the way home to Earth and let go of what was picked.
 */

import type { ZoomRail } from '../../ui/zoomRail';
import { neighbourClose } from './closeTargets';
import { type FamousObject, famousByKey } from './famousObjects';
import { type Neighbour, NEIGHBOURS } from './neighbours';
import { pinchIn } from './pinchIn';

type WayIn = () => void;

/** The way in to what `key` picks; null for nothing, or for what is seen only from about Earth. */
export function wayInTo(
  key: string | null,
  toFamous: (item: FamousObject) => void,
  toGalaxy: (item: Neighbour) => void,
): WayIn | null {
  const famous = famousByKey(key);
  if (famous !== undefined)
    return () => {
      toFamous(famous);
    };
  const galaxy = NEIGHBOURS.find(({ id }) => `galaxy-${id}` === key);
  if (galaxy === undefined || neighbourClose(galaxy) === null) return null;
  return () => {
    toGalaxy(galaxy);
  };
}

/** Over the sky or a name on it: not over the card, which scrolls. */
function overSky(on: EventTarget | null): boolean {
  return on instanceof Element && on.closest('.sky-notes') === null;
}

/** On a name or a marker of something beyond the Galaxy. */
function onName(on: EventTarget | null): boolean {
  return (
    on instanceof Element &&
    !(on instanceof HTMLCanvasElement) &&
    on.closest('.outside-sky') !== null
  );
}

/** Take a wheel, two fingers and the ruler's + in to what is picked, over the globe in
 * `container`. Gives back how to say what that is, once a frame. */
export function pickedZoom(
  container: HTMLElement,
  rail: Pick<ZoomRail, 'setWayIn'>,
): (way: WayIn | null) => void {
  let offered: WayIn | null = null;
  function go(): boolean {
    const way = offered;
    if (way === null) return false;
    offered = null;
    way();
    return true;
  }
  container.addEventListener(
    'wheel',
    (event) => {
      if (!overSky(event.target)) return;
      if (event.deltaY < 0 && go()) {
        event.preventDefault();
        event.stopImmediatePropagation();
      } else if (onName(event.target)) {
        // A name or a marker lies over the sky, often of the very thing zoomed in on.
        event.preventDefault();
        container.querySelector('canvas')?.dispatchEvent(new WheelEvent('wheel', event));
      }
    },
    { capture: true, passive: false },
  );
  pinchIn(container, { over: (_x, _y, on) => (offered !== null && overSky(on) ? go : null) });
  rail.setWayIn(go);
  return (way) => {
    offered = way;
  };
}
