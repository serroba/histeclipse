/**
 * A figure papers disagree on, as a card shows it: every published value with how it was found and
 * who found it, and none chosen. The famous objects (`famousSky.ts`) and the nearby galaxies
 * (`neighbourCard.ts`) list theirs this way.
 */

import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import './estimates.css';

/** One published value of a figure papers disagree on. */
export interface Estimate {
  /** As printed, in words: "66 billion Suns". */
  readonly value: string;
  /** How it was found, and how directly: "from the speed of gas round it (Hβ line)". */
  readonly method: string;
  /** Cited, `[Label](sourceId)`. */
  readonly source: string;
}

/** A figure, with every estimate of it. */
export interface Estimates {
  readonly quantity: string;
  readonly values: readonly Estimate[];
}

export function estimatesList({ quantity, values }: Estimates): HTMLElement {
  return element(
    'div',
    { class: 'famous-estimates' },
    element('p', {}, element('strong', {}, quantity), ': estimates differ.'),
    element(
      'ul',
      {},
      ...values.map((estimate) =>
        element(
          'li',
          {},
          element('strong', {}, estimate.value),
          ', ',
          estimate.method,
          ' · ',
          ...citedText(estimate.source),
        ),
      ),
    ),
  );
}
