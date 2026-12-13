/**
 * "How was this dated?" on any record's card (#1485): a step for each method that dated what the
 * card shows, opening that method's card, which leads back to the record. Radiocarbon's card can
 * also carry an age across the calibration curve, where the feature lends the way to.
 */

import { methodCard, METHODS, tallyMethods, type MethodId } from '../sources/datingMethods';
import type { MarkerCardContent, RelatedStep } from './markerCard';

export interface Dating {
  /** The methods of each part the card shows (each eruption, each person). */
  readonly each: readonly (readonly MethodId[])[];
  /** What the parts are, counted: "3 of these 5 eruptions". */
  readonly of: (count: number, all: number) => string;
  /** How the record's source put a method, if in words of its own. */
  readonly said?: (method: MethodId) => string | undefined;
  /** Open the radiocarbon calibration card, where the feature can. */
  readonly calibrate?: () => void;
  /** Steps carrying the record's own radiocarbon measurements across the curve (#1655). */
  readonly measured?: readonly RelatedStep[];
  /**
   * The record's card as it is now, for the way back: what loaded while a method's card was open
   * (a summary, a photo) shows. Without it, the card as it was.
   */
  readonly again?: () => MarkerCardContent;
  /** The paper the record's date comes from, first among the method's card's links. */
  readonly paper?: { readonly label: string; readonly href: string };
  /** Show only what a method dated, on the layers that can (#1485), where the feature can. */
  readonly only?: (method: MethodId) => void;
}

/** The step on a method’s card to show only what it dated, on the layers that can. */
function onlyStep(method: MethodId, only: (method: MethodId) => void): RelatedStep {
  return {
    label: `Show only what ${METHODS[method].name} dated`,
    explain:
      'The eruptions, human finds, caves, craters, fossils and ancient genomes it dated, alone, until you show them all again.',
    run: () => {
      only(method);
    },
  };
}

/** The record's card with a step for each method that dated it, opening on `show`. */
export function withDating(
  card: MarkerCardContent,
  dating: Dating,
  show: (content: MarkerCardContent) => void,
): MarkerCardContent {
  const tallies = tallyMethods(dating.each);
  if (tallies.length === 0) return card;
  const back: RelatedStep = {
    label: `Back to ${card.title}`,
    explain: 'The card this came from.',
    run: () => {
      show(dating.again?.() ?? withDating(card, dating, show));
    },
  };
  const steps = tallies.map(({ method, count }): RelatedStep => {
    const of = dating.of(count, dating.each.length);
    return {
      label: `How was this dated? ${METHODS[method].name}`,
      explain: of,
      run: () => {
        const methodsCard = methodCard(method, of, dating.said?.(method));
        show({
          ...methodsCard,
          links: [...(dating.paper === undefined ? [] : [dating.paper]), ...methodsCard.links],
          ...(method === 'radiocarbon' && dating.calibrate !== undefined
            ? {
                action: {
                  label: 'Carry a radiocarbon age across the curve',
                  run: dating.calibrate,
                },
              }
            : {}),
          related: [
            ...(method === 'radiocarbon' ? (dating.measured ?? []) : []),
            ...(dating.only === undefined ? [] : [onlyStep(method, dating.only)]),
            back,
          ],
        });
      },
    };
  });
  return { ...card, related: [...steps, ...(card.related ?? [])] };
}
