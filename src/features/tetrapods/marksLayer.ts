/**
 * The four-limbed animals (#1728), in deep time: a marker to tap for each find, coloured by what
 * its limbs were, `tetrapod:<id>` when picked; they drift with their plates. Drawn as every
 * story's finds are (`ui/storyFinds.ts`): `globe.addLayer(tetrapodMarksLayer)`.
 */

import { findMarksLayer } from '../../ui/storyFinds';
import type { TetrapodFind } from './finds';
import { findClass } from './view';
import './tetrapods.css';

export const tetrapodMarksLayer = findMarksLayer<TetrapodFind>({
  className: 'tetrapod-marks',
  countKey: 'tetrapods',
  picks: 'tetrapod',
  idOf: (find) => find.id,
  nameOf: (find) => find.name,
  classOf: (find) => `tetrapod-mark ${findClass(find)}`,
});
