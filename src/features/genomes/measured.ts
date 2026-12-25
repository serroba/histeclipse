/**
 * The radiocarbon measurements of the people on a region's card (#1655): a step for each of the
 * first few, carrying that person's own age across the curve. An age its study calibrated on the
 * marine curve is not carried across the air's. Pure.
 */

import type { Person } from '../../data/genomePeople';
import { measuredIn, measuredText, type Measured } from '../../data/radiocarbonMeasured';
import type { RelatedStep } from '../../ui/markerCard';
import type { Sample } from '../calibrate';

import { personLabel } from './words';

/** People whose measurement is offered, at most. */
const MEASURED_LISTED = 5;

export function measuredSteps(
  people: readonly Person[],
  carry: (sample: Sample) => void,
): RelatedStep[] {
  return people
    .flatMap((person, index) => {
      const measured = measuredIn(person[3]);
      return measured === null || measured.marine ? [] : [{ index, measured }];
    })
    .slice(0, MEASURED_LISTED)
    .map(({ index, measured }) => step(index, measured, carry));
}

function step(index: number, measured: Measured, carry: (sample: Sample) => void): RelatedStep {
  const id = personLabel(index);
  const said = measuredText({ ...measured, sample: null });
  return {
    label: `Carry ${id}’s age across the curve`,
    explain: said,
    run: () => {
      carry({
        age: measured.age,
        sigma: measured.error,
        about: `${id}: ${said}, from the Allen Ancient DNA Resource.`,
      });
    },
  };
}
