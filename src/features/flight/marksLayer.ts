/**
 * Flight, four times (#1763), in deep time: a marker to tap for each find, coloured by what its
 * wing is made of, `flight:<id>` when picked; they drift with their plates. Drawn as every story's
 * finds are (`ui/storyFinds.ts`): `globe.addLayer(flightMarksLayer)`.
 */

import { findMarksLayer } from '../../ui/storyFinds';
import type { FlightFind } from './finds';
import { findClass } from './view';
import './flight.css';

export const flightMarksLayer = findMarksLayer<FlightFind>({
  className: 'flight-marks',
  countKey: 'flight',
  picks: 'flight',
  idOf: (find) => find.id,
  nameOf: (find) => find.name,
  classOf: (find) => `flight-mark ${findClass(find)}`,
});
