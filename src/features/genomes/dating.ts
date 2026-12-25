/** Read dating methods from the source without quoting free text that can name places. */

import type { Person } from '../../data/genomePeople';
import { methodsOfGenomeDating, type MethodId } from '../../sources/datingMethods';
import type { Dating } from '../../ui/datingSteps';

export function genomeDating(people: readonly Person[]): Omit<Dating, 'calibrate'> {
  const howDated = people.map((person) => person[4]);
  return {
    each: howDated.map(methodsOfGenomeDating),
    of: (count, all) =>
      all === 1
        ? 'The one person here'
        : count === all
          ? `All ${String(all)} people here`
          : `${String(count)} of the ${String(all)} people here`,
    said: (method: MethodId) => {
      const note = howDated.find(
        (value): value is string =>
          (value === 'radiocarbon on the remains' || value === 'archaeological context') &&
          methodsOfGenomeDating(value).includes(method),
      );
      return note === undefined ? undefined : note + ' (Allen Ancient DNA Resource)';
    },
  };
}
