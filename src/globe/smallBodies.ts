import { layerEntry } from '../layers/layers';
import { layerTurned, PLANETS_SHOWN_BEYOND, type Layer, type ViewState } from '../state/viewState';
import { BODY_RADIUS } from './bodyRadius';
import { focusOf } from './focus';

/** From the Saturn stop out to the stars, in Earth radii. */
export const OUTER_BODIES_FROM = 300_000;
export const SMALL_BODY_LIMIT = 10_000_000;

/** Where something the zoom draws starts to show, shows in full, starts to fade and is gone. */
export type FadeRange = readonly [start: number, full: number, fade: number, end: number];

/** How strongly it shows at `distance`, 0 to 1, by the rail's logarithmic scale. */
export function fadeAt(distance: number, [start, full, fade, end]: FadeRange): number {
  if (distance <= start || distance >= end) return 0;
  if (distance < full) return Math.log(distance / start) / Math.log(full / start);
  if (distance > fade) return Math.log(end / distance) / Math.log(end / fade);
  return 1;
}

/**
 * How strongly a layer the zoom draws shows in `state` (#2245), 0 to 1: in full wherever the
 * view is once it is turned on, else by the camera's distance.
 */
export function followed(state: ViewState, layer: Layer): number {
  if (state.mode !== 'globe' || state.ma !== null) return 0;
  if (state.layers.has(layer)) return 1;
  if (layer === 'orbits' && state.orbits === 'off') return 0;
  const range = layerEntry(layer).follows?.range;
  return range === undefined ? 0 : fadeAt(smallBodyDistance(state), range);
}

/**
 * The planets' orbits hidden if they show, else shown (#2245): by the zoom where it draws them,
 * or by their layer nearer in, as round a planet, where it does not.
 */
export function orbitsToggled(state: ViewState): ViewState {
  if (followed(state, 'orbits') > 0) return layerTurned(state, 'orbits', false);
  const zoomed: ViewState = { ...state, orbits: 'zoom' };
  return followed(zoomed, 'orbits') > 0 ? zoomed : layerTurned(state, 'orbits', true);
}

/** The scale of a free orbit, in Earth radii, or zero outside the Solar System view. */
export function smallBodyDistance(state: ViewState): number {
  if (
    state.mode !== 'globe' ||
    state.ma !== null ||
    state.view !== 'free' ||
    focusOf(state) !== state.focus
  ) {
    return 0;
  }
  const distance = state.camera.distance * BODY_RADIUS[state.focus];
  return distance > PLANETS_SHOWN_BEYOND && distance < SMALL_BODY_LIMIT ? distance : 0;
}
