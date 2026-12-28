/**
 * How the Haze and dust layer is shown (#507): part of how things are shown (`display.ts`). In a
 * link, `haze=change` or `haze=years`. Absent is `average`.
 */

import { HAZE_VIEWS, type HazeView } from '../../data/hazeViews';
import { choice, type Params } from '../slice';

export interface HazeState {
  readonly haze: HazeView;
}

export const HAZE_DEFAULTS: HazeState = { haze: 'average' };

export const HAZE_PARAMS: Params<HazeState> = {
  haze: choice('haze', HAZE_VIEWS, HAZE_DEFAULTS.haze),
};
