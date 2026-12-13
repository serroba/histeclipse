/**
 * Flowers (#1599), in deep time: a marker to tap for each find, coloured by the kind of evidence
 * it gives and hatched where argued, `flower:<id>` when picked; they drift with their plates.
 * Drawn as every story's finds are (`ui/storyFinds.ts`): `globe.addLayer(flowerMarksLayer)`.
 */

import { findMarksLayer } from '../../ui/storyFinds';
import type { FlowerFind } from './finds';
import { findClass } from './view';
import './flowers.css';

export const flowerMarksLayer = findMarksLayer<FlowerFind>({
  className: 'flower-marks',
  countKey: 'flowers',
  picks: 'flower',
  idOf: (find) => find.id,
  nameOf: (find) => find.name,
  classOf: (find) => `flower-mark ${findClass(find)}`,
});
