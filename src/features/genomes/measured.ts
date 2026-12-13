/**
 * The radiocarbon measurements of the people on a region's card (#1655): a step for each of the
 * first few, carrying that person's own age across the curve. An age its study calibrated on the
 * marine curve is not carried across the air's. Pure.
 */

import type { Person } from '../../data/genomePeople';
import { measuredIn, measuredText, type Measured } from '../../data/radiocarbonMeasured';
import type { RelatedStep } from '../../ui/markerCard';
import type { Sample } from '../calibrate';

/** People whose measurement is offered, at most. */
const MEASURED_LISTED = 5;

export function measuredSteps(
  people: readonly Person[],
  carry: (sample: Sample) => void,
): RelatedStep[] {
  return people
    .flatMap((person) => {
      const measured = measuredIn(person[3]);
      return measured === null || measured.marine ? [] : [{ person, measured }];
    })
    .slice(0, MEASURED_LISTED)
    .map(({ person, measured }) => step(person, measured, carry));
}

function step(person: Person, measured: Measured, carry: (sample: Sample) => void): RelatedStep {
  const [id, place] = person;
  const said = measuredText(measured);
  return {
    label: `Carry ${id}’s age across the curve`,
    explain: said,
    run: () => {
      carry({
        age: measured.age,
        sigma: measured.error,
        about: `${id} from ${place}: ${said}, from the Allen Ancient DNA Resource.`,
      });
    },
  };
}
