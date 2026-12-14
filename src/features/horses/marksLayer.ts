/**
 * The horses (#1772), in deep time: a marker to tap for each find, coloured by its key stage,
 * dashed where its place, stage or claim is argued, `horse:<id>` when picked; they drift with their
 * plates. Drawn as every story's finds are (`ui/storyFinds.ts`): `globe.addLayer(horseMarksLayer)`.
 */

import { findMarksLayer } from '../../ui/storyFinds';
import type { HorseFind } from './finds';
import { findClass } from './view';
import './horses.css';

export const horseMarksLayer = findMarksLayer<HorseFind>({
  className: 'horse-marks',
  countKey: 'horses',
  picks: 'horse',
  idOf: (find) => find.id,
  nameOf: (find) => find.name,
  classOf: (find) => `horse-mark ${findClass(find)}`,
});
