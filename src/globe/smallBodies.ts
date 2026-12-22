import { PLANETS_SHOWN_BEYOND, type ViewState } from '../state/viewState';
import { BODY_RADIUS } from './bodyRadius';
import { focusOf } from './focus';

/** From the Saturn stop out to the stars, in Earth radii. */
export const OUTER_BODIES_FROM = 300_000;
export const SMALL_BODY_LIMIT = 10_000_000;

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
