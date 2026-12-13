/**
 * Back to the water (#1753), in deep time: a marker to tap for each find, coloured by how far back
 * to the sea it went, `seareturn:<id>` when picked; they drift with their plates. Drawn as every
 * story's finds are (`ui/storyFinds.ts`): `globe.addLayer(seaMarksLayer)`.
 */

import { findMarksLayer } from '../../ui/storyFinds';
import type { SeaFind } from './finds';
import { findClass } from './view';
import './seaReturns.css';

export const seaMarksLayer = findMarksLayer<SeaFind>({
  className: 'sea-return-marks',
  countKey: 'seaReturns',
  picks: 'seareturn',
  idOf: (find) => find.id,
  nameOf: (find) => find.name,
  classOf: (find) => `sea-return-mark ${findClass(find)}`,
});
