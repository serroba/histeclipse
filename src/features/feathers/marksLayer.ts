/**
 * Feathered animals (#1575), in deep time: a marker to tap for each find, coloured by its
 * feathers' stage, `feather:<id>` when picked; they drift with their plates. Drawn as every
 * story's finds are (`ui/storyFinds.ts`): `globe.addLayer(featherMarksLayer)`.
 */

import { findMarksLayer } from '../../ui/storyFinds';
import type { FeatherFind } from './finds';
import './feathers.css';

export const featherMarksLayer = findMarksLayer<FeatherFind>({
  className: 'feather-marks',
  countKey: 'feathers',
  picks: 'feather',
  idOf: (find) => find.id,
  nameOf: (find) => find.taxon,
  classOf: (find) =>
    `feather-mark is-stage-${find.stage}${find.stage === 'argued' ? ' is-argued' : ''}`,
});
