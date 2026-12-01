/**
 * "How was this dated?" on a find's card (#1485): its methods, as its claim lists them, each
 * opening the method's card with the claim's own words on how it was dated.
 */

import type { HumanClaims } from '../../data/humanClaims';
import { knownMethods } from '../../sources/datingMethods';
import { withDating } from '../../ui/datingSteps';
import type { MarkerCardContent } from '../../ui/markerCard';

/**
 * The find's card with a step for each method that dated it. `show` opens a method's card, and
 * the find's again from there, as `again` builds it now; `aside` says whether what it opened is the
 * find's card or not.
 */
export function datedFind(
  card: MarkerCardContent,
  find: HumanClaims['claims'][number],
  show: (content: MarkerCardContent, aside: boolean) => void,
  again: () => MarkerCardContent | null,
): MarkerCardContent {
  return withDating(
    card,
    {
      each: [knownMethods(find.methods)],
      of: () => 'This find',
      said: () => find.dating,
      // Back, with its picture and DNA if they loaded while the method's card was open.
      again: () => again() ?? card,
    },
    (content) => {
      show(content, content.title !== card.title);
    },
  );
}
