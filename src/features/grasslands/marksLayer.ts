/**
 * The grasslands (#1781), in deep time: a marker to tap for each find, coloured by its kind of
 * evidence, dashed where its reading is argued, `grass:<id>` when picked; they drift with their
 * plates. Drawn as every story's finds are (`ui/storyFinds.ts`): `globe.addLayer(grassMarksLayer)`.
 */

import { findMarksLayer } from '../../ui/storyFinds';
import type { GrassFind } from './finds';
import { findClass } from './view';
import './grasslands.css';

export const grassMarksLayer = findMarksLayer<GrassFind>({
  className: 'grass-marks',
  countKey: 'grasslands',
  picks: 'grass',
  idOf: (find) => find.id,
  nameOf: (find) => find.name,
  classOf: (find) => `grass-mark ${findClass(find)}`,
});
