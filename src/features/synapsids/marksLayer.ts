/**
 * The road to mammals (#1759), in deep time: a marker to tap for each find, coloured by its jaw
 * joint and ear, `synapsid:<id>` when picked; they drift with their plates. Drawn as every story's
 * finds are (`ui/storyFinds.ts`): `globe.addLayer(synapsidMarksLayer)`.
 */

import { findMarksLayer } from '../../ui/storyFinds';
import type { SynapsidFind } from './finds';
import { findClass } from './view';
import './synapsids.css';

export const synapsidMarksLayer = findMarksLayer<SynapsidFind>({
  className: 'synapsid-marks',
  countKey: 'synapsids',
  picks: 'synapsid',
  idOf: (find) => find.id,
  nameOf: (find) => find.name,
  classOf: (find) => `synapsid-mark ${findClass(find)}`,
});
