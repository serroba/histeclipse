/**
 * How the people on a region's card were dated (#1485): each person's AADR note read as methods,
 * with the AADR's own words for each, the first few. Pure.
 */

import type { Person } from '../../data/genomePeople';
import { methodsOfGenomeDating, type MethodId } from '../../sources/datingMethods';
import type { Dating } from '../../ui/datingSteps';

/** The AADR's own words listed for a method, at most. */
const WORDS_LISTED = 3;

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
      const words = [
        ...new Set(
          howDated.filter(
            (note): note is string => note !== null && methodsOfGenomeDating(note).includes(method),
          ),
        ),
      ];
      if (words.length === 0) return undefined;
      const listed = words.slice(0, WORDS_LISTED).join('; ');
      const more =
        words.length > WORDS_LISTED ? `; and ${String(words.length - WORDS_LISTED)} more` : '';
      return `${listed}${more} (Allen Ancient DNA Resource)`;
    },
  };
}
