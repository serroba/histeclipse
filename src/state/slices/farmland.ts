/**
 * How the Farmland layer is shown (#503): part of how things are shown (`display.ts`). In a link,
 * `farmland=cropland` or `farmland=grazing`. Absent is `both`.
 */

import { FARMLAND_VIEWS, type FarmlandView } from '../../data/farmlandViews';
import { choice, type Params } from '../slice';

export interface FarmlandState {
  readonly farmland: FarmlandView;
}

export const FARMLAND_DEFAULTS: FarmlandState = { farmland: 'both' };

export const FARMLAND_PARAMS: Params<FarmlandState> = {
  farmland: choice('farmland', FARMLAND_VIEWS, FARMLAND_DEFAULTS.farmland),
};
