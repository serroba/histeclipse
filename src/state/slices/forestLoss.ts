/**
 * How the Forest loss layer is shown (#503): part of how things are shown (`display.ts`). In a
 * link, `forest=cause` or `forest=years`. Absent is `lost`.
 */

import { FOREST_VIEWS, type ForestView } from '../../data/forestLossViews';
import { choice, type Params } from '../slice';

export interface ForestLossState {
  readonly forest: ForestView;
}

export const FOREST_LOSS_DEFAULTS: ForestLossState = { forest: 'lost' };

export const FOREST_LOSS_PARAMS: Params<ForestLossState> = {
  forest: choice('forest', FOREST_VIEWS, FOREST_LOSS_DEFAULTS.forest),
};
