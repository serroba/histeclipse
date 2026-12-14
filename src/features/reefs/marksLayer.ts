/**
 * The reef builders (#1770), in deep time: a marker to tap for each find, coloured by its builder
 * group, dashed where who built it is argued, `reef:<id>` when picked; they drift with their
 * plates. Drawn as every story's finds are (`ui/storyFinds.ts`): `globe.addLayer(reefMarksLayer)`.
 */

import { findMarksLayer } from '../../ui/storyFinds';
import type { ReefFind } from './finds';
import { findClass } from './view';
import './reefs.css';

export const reefMarksLayer = findMarksLayer<ReefFind>({
  className: 'reef-marks',
  countKey: 'reefs',
  picks: 'reef',
  idOf: (find) => find.id,
  nameOf: (find) => find.name,
  classOf: (find) => `reef-mark ${findClass(find)}`,
});
