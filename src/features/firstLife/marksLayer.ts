/**
 * First life (#1765), in deep time: a marker to tap for each find, coloured by its kind of
 * evidence, dashed where disputed, hollow where withdrawn, `firstlife:<id>` when picked; each
 * where it lies today. Drawn as every story's finds are (`ui/storyFinds.ts`):
 * `globe.addLayer(lifeMarksLayer)`.
 */

import { findMarksLayer } from '../../ui/storyFinds';
import type { LifeFind } from './finds';
import { findClass } from './view';
import './firstLife.css';

export const lifeMarksLayer = findMarksLayer<LifeFind>({
  className: 'first-life-marks',
  countKey: 'firstLife',
  picks: 'firstlife',
  idOf: (find) => find.id,
  nameOf: (find) => find.name,
  classOf: (find) => `first-life-mark ${findClass(find)}`,
});
