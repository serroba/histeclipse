/**
 * Which map Rain, drought and heat paints (#530): part of how things are shown (`display.ts`). In
 * a link, `rain=drought`. Absent is `gpcc-1951`, yearly rain on land by its gauges since 1951.
 */

import { RAIN_MAPS, type RainMapId } from '../../data/rainMaps';
import { choice, type Params } from '../slice';

export interface RainState {
  readonly rainMap: RainMapId;
}

export const RAIN_DEFAULTS: RainState = { rainMap: 'gpcc-1951' };

export const RAIN_PARAMS: Params<RainState> = {
  rainMap: choice('rain', RAIN_MAPS, RAIN_DEFAULTS.rainMap),
};
