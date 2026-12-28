/**
 * "What is here?" as the Milky Way's feature has it (`index.ts`, #2334): the layer that hears the
 * tap and draws the ring (`hereLayer.ts`), and what it found for the phone's drawer to list
 * (`galaxyTopics.ts`). What was found is kept here, not in the view's state: a patch of the
 * screen is no part of a link.
 */

import type { BlackHole } from '../../data/blackHoles';
import type { StarPoints } from '../../data/nearbyStars';
import { withLayer } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import type { GalaxyFound } from './hereBody';
import { hereLayer, type HereInput } from './hereLayer';

/** The Galaxy as it is shown now. */
type Space = Pick<HereInput, 'ma' | 'sunKm' | 'topic'>;

/** What the drawer lists under "Here", and how it is shut. */
export interface HereShown {
  readonly found: GalaxyFound;
  readonly close: () => void;
}

export function galaxyHere(
  context: FeatureContext<'cards'>,
  /** The phone's drawer, told when what was found changes. */
  drawer: () => { refill(): void },
  holes: () => readonly BlackHole[],
): {
  /** The stars round the Sun have come. */
  readonly stars: (points: StarPoints) => void;
  /** What the drawer lists; null for nothing. */
  readonly shown: () => HereShown | null;
  /** The Galaxy as it is shown now, null where it is not: given back, for who shows it next. */
  readonly update: <Shown extends Space | null>(space: Shown) => Shown;
} {
  let found: GalaxyFound | null = null;
  let stars: StarPoints | null = null;
  let last: Space | null = null;
  const tell = (): void => {
    layer.update(last && { ...last, holes: holes(), stars, open: found !== null });
  };
  function set(next: GalaxyFound | null): void {
    if (next === found) return;
    found = next;
    tell();
    drawer().refill();
  }
  /** Shut the topic or the map the drawer has open: what was found takes its place, or nothing. */
  function rest(): void {
    context.change((state) =>
      state.topic === null && !state.layers.has('milkyWay')
        ? state
        : { ...state, topic: null, layers: withLayer(state.layers, 'milkyWay', false) },
    );
  }
  const layer = context.globe.addLayer(
    hereLayer({
      found(next) {
        rest();
        set(next);
      },
      none() {
        rest();
        set(null);
      },
      gone() {
        set(null);
      },
    }),
  );
  const close = (): void => {
    set(null);
  };
  return {
    stars(points) {
      stars = points;
      tell();
    },
    shown: () => found && { found, close },
    update(space) {
      last = space;
      // A topic opened, or the Galaxy left: what was found is not what is looked at.
      if (space?.topic !== 'rest') found = null;
      tell();
      return space;
    },
  };
}
