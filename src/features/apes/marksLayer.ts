/**
 * The apes before Homo (#1786), in deep time: a marker to tap for each find, coloured by how it
 * walked, dashed where that is argued, `ape:<id>` when picked; they drift with their plates. Drawn
 * as every story's finds are (`ui/storyFinds.ts`): `globe.addLayer(apeMarksLayer)`.
 */

import { findMarksLayer } from '../../ui/storyFinds';
import type { ApeFind } from './finds';
import { findClass } from './view';
import './apes.css';

export const apeMarksLayer = findMarksLayer<ApeFind>({
  className: 'ape-marks',
  countKey: 'apes',
  picks: 'ape',
  idOf: (find) => find.id,
  nameOf: (find) => find.name,
  classOf: (find) => `ape-mark ${findClass(find)}`,
});
