/**
 * How a cell's fossils were dated (#1485): each find by the interval of rock it was found in,
 * the age range the Paleobiology Database gives it from the geological time scale, counted here
 * at its middle. A fossil is dated by its layer, so the method is "fossils in their layers".
 */

import type { Dating } from '../../ui/datingSteps';
import type { MarkerCardContent } from '../../ui/markerCard';

/** `again` is the cell's card as it is now, for the way back from a method's. */
export function fossilDating(count: number, again: () => MarkerCardContent): Dating {
  return {
    each: [['biostratigraphy']],
    of: () =>
      count === 1
        ? 'The one find here, by the rock it lay in'
        : `All ${count.toLocaleString('en')} finds here, each by the rock it lay in`,
    paper: { label: 'Paleobiology Database', href: 'https://paleobiodb.org' },
    again,
  };
}
