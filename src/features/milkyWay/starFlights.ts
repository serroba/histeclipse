/**
 * The ways in to the stars round the Sun (`flight.ts`), one at a time: a tap on a star's name or
 * its dot flies there, and so does zooming in on it (`starZoom.ts`). The stars' names and the
 * systems' markers say which stars there are to go to.
 */

import { Color, type Points, type Vector3 } from 'three';
import type { StarPoints } from '../../data/nearbyStars';
import type { LayerHost } from '../../globe/layerHost';
import { approach, type Approach } from './flight';

/** A star to go to: its row among the stars, and where it is from the Sun, light-years. */
interface StarThere {
  readonly hip: number;
  readonly index: number;
  readonly name: string;
  readonly position: Vector3;
}

export interface StarFlights {
  /** These can be gone to as well. */
  add(stars: readonly StarThere[]): void;
  /** Start in on the star with this Hipparcos number as the reader zooms, unless on the way to one
   * already: `zoom` takes it on from there. */
  zoomIn(hip: number): void;
  /** Zoom by a natural log, in if positive, on the way to the star. */
  zoom(by: number): void;
  letGo(): void;
  active(): boolean;
  cancel(): void;
}

/** What a star's name and its dot both carry, for whoever asks which star they are. */
export const hostKey = (hip: number): string => 'host-' + String(hip);

/** The Hipparcos number of the star whose name or dot `target` is or lies in; null for none. */
export function starOf(target: EventTarget | null): number | null {
  const key =
    target instanceof Element
      ? target.closest<HTMLElement>('button[data-host]')?.dataset['host']
      : undefined;
  return key === undefined ? null : Number(key.slice(hostKey(0).length - 1));
}

export function starFlights(
  host: LayerHost,
  stars: Pick<StarPoints, 'colours'>,
  cloud: Points,
  visit: (hip: number) => void,
): StarFlights {
  const { container } = host;
  const known = new Map<number, StarThere>();
  let flight: Approach | undefined;
  function show() {
    container.classList.toggle('to-star', flight !== undefined);
  }
  function start(hip: number, byHand: boolean) {
    const star = known.get(hip);
    if (star === undefined || flight !== undefined) return;
    flight = approach(host, cloud, star.position, {
      name: star.name,
      tint: new Color().fromArray(stars.colours, star.index * 3).getStyle(),
      byHand,
      arrive: () => {
        visit(hip);
      },
      restored: () => {
        flight = undefined;
        show();
      },
    });
    show();
  }
  container.addEventListener('click', (event) => {
    const hip = starOf(event.target);
    if (hip !== null) start(hip, false);
  });
  return {
    add(more) {
      for (const star of more) known.set(star.hip, star);
    },
    zoomIn(hip) {
      start(hip, true);
    },
    zoom(by) {
      flight?.zoom(by);
    },
    letGo() {
      flight?.letGo();
    },
    active: () => flight !== undefined,
    cancel() {
      flight?.cancel();
    },
  };
}
