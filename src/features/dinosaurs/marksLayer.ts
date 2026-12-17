/**
 * The dinosaurs (#1767), in deep time: a marker to tap for each find, coloured by its lineage,
 * dashed where its place or claim is argued, `dinosaur:<id>` when picked; they drift with their
 * plates. Drawn as every story's finds are (`ui/storyFinds.ts`):
 * `globe.addLayer(dinosaurMarksLayer)`.
 */

import { findMarksLayer } from '../../ui/storyFinds';
import type { DinosaurFind } from './finds';
import { findClass } from './view';
import './dinosaurs.css';

export const dinosaurMarksLayer = findMarksLayer<DinosaurFind>({
  className: 'dinosaur-marks',
  countKey: 'dinosaurs',
  picks: 'dinosaur',
  idOf: (find) => find.id,
  nameOf: (find) => find.name,
  classOf: (find) => `dinosaur-mark ${findClass(find)}`,
});
