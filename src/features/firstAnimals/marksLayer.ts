/**
 * First animals (#1757), in deep time: a marker to tap for each find, coloured by its body plan,
 * `firstanimal:<id>` when picked; they drift with their plates. Drawn as every story's finds are
 * (`ui/storyFinds.ts`): `globe.addLayer(animalMarksLayer)`.
 */

import { findMarksLayer } from '../../ui/storyFinds';
import type { AnimalFind } from './finds';
import { findClass } from './view';
import './firstAnimals.css';

export const animalMarksLayer = findMarksLayer<AnimalFind>({
  className: 'first-animal-marks',
  countKey: 'firstAnimals',
  picks: 'firstanimal',
  idOf: (find) => find.id,
  nameOf: (find) => find.name,
  classOf: (find) => `first-animal-mark ${findClass(find)}`,
});
