/**
 * The view over Earth's ground, for what is marked there and told of from near (`markers.ts`).
 * Small, as a layer's front watches it before the layer's code has loaded.
 */

import type { GlobeCamera, ViewState } from '../../state/viewState';

/** From higher than this, Earth radii from its centre, the view is watched in steps. */
const NEAR = 3.5;
/** How many of those steps there are to each doubling of the distance. */
const STEPS = 4;

/** The camera over Earth; null while it is on anything else, or the view is not its own. */
export function overEarth(state: ViewState): GlobeCamera | null {
  return state.mode === 'globe' &&
    state.view === 'free' &&
    state.focus === 'earth' &&
    state.on === null
    ? state.camera
    : null;
}

/** What to watch of the view for the markers on Earth: near it, every move. */
export function movesOverEarth(state: ViewState): GlobeCamera | number | null {
  const camera = overEarth(state);
  if (camera === null || camera.distance < NEAR) return camera;
  return Math.ceil(Math.log2(camera.distance) * STEPS);
}

/**
 * Whether the view alone has moved since: what is marked is where it was. Each other part of the
 * state is kept as it is until it changes, so they are compared as they are.
 */
export function onlyMoved(was: ViewState | null, now: ViewState): boolean {
  if (was === null || was.camera === now.camera) return false;
  return (Object.keys(now) as (keyof ViewState)[]).every(
    (part) => part === 'camera' || was[part] === now[part],
  );
}
