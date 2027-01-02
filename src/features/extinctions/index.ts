/**
 * The great mass extinctions as a feature (#1190), its front (#220): what it watches and when it
 * is wanted, loaded with the site, with the extinctions' parts of the Earth shader, which the
 * globe is made with. Its body (`body.ts`), the places, their stories, clocks and the camera following
 * them, loads the first time the layer is on in deep time.
 */

import type { EarthPart } from '../../globe/earthParts';
import type { ViewState } from '../../state/viewState';
import { movesOverEarth } from '../../ui/told/onEarth';
import { lazyFeature } from '../lazyFeature';
import { ANOXIC_SEAS_PART } from './anoxicSeasPart';
import { LAVA_FLOWS_PART } from './lavaFlowsPart';
import { NEEDS } from './needs';

/**
 * The extinctions' parts of the Earth shader: the flood lavas (#1212), the oxygen-poor seas
 * (#1202).
 */
export const EXTINCTION_EARTH_PARTS: readonly EarthPart[] = [LAVA_FLOWS_PART, ANOXIC_SEAS_PART];

/** On in deep time: it draws on the whole span only, but play eases near each extinction on any. */
const wanted = (state: ViewState): boolean => state.layers.has('extinctions') && state.ma !== null;

export const extinctionsFeature = lazyFeature({
  id: 'extinctions',
  needs: NEEDS,
  picks: 'extinction',
  // While on, where the view is: a place come near to is told of.
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.deepScale,
    state.explore,
    wanted(state) ? movesOverEarth(state) : null,
  ],
  wanted,
  body: () => import('./body').then(({ mountExtinctions }) => mountExtinctions),
});
