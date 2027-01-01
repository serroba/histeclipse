/**
 * A place in the Galaxy told beside the view once the camera is there: a spiral arm, the Sun, or
 * the ring of a black hole a star left. What it is comes first, in one short text. The rest of
 * what is known, the papers and the ways on are folded under it, to open in place.
 */

import { citedText } from '../../../ui/citedText';
import { element } from '../../../ui/dom';
import { cardFacts, cardLinks, cardPicture, type MarkerCardContent } from '../../../ui/markerCard';
import { firstWays, waysOn } from '../../../ui/told/waysOn';
// The story looks as the ways in to M87 and Omega Centauri do.
import '../../../ui/told/story.css';
import '../heart/story.css';
import '../../../ui/told/told.css';

/** How many ways on are buttons of their own. */
const FIRST = 2;

function lead([label, text]: readonly [string, string]): HTMLElement {
  // What a place is needs no label. What follows from a name does.
  const named = label === 'What' ? [] : [element('strong', {}, `${label} `)];
  return element('p', {}, ...named, ...citedText(text));
}

function body(told: MarkerCardContent): HTMLElement {
  const [first, ...rest] = told.facts;
  const steps = told.related ?? [];
  return element(
    'div',
    { class: 'heart-body' },
    ...(first === undefined ? [] : [lead(first)]),
    ...cardPicture(told.image),
    ...firstWays(steps.slice(0, FIRST)),
    element(
      'details',
      { class: 'told-more' },
      element('summary', {}, 'How do we know?'),
      cardFacts(rest),
      ...(told.note === undefined
        ? []
        : [element('p', { class: 'heart-credit' }, ...citedText(told.note))]),
      ...cardLinks(told.links),
    ),
    ...waysOn(steps.slice(FIRST)),
  );
}

export function placeStory(told: MarkerCardContent): HTMLElement {
  return element(
    'section',
    { class: 'heart-story place-story', 'aria-label': told.title },
    element('h3', {}, told.title),
    body(told),
  );
}

/** The same, folded under its name: for a place with panels of its own, which leave little room. */
export function placeFold(told: MarkerCardContent): HTMLElement {
  return element(
    'details',
    { class: 'place-fold' },
    element('summary', {}, told.title),
    element('div', { class: 'heart-story place-story' }, body(told)),
  );
}

/** While what is measured of a place is still to come. */
export function placeWaiting(name: string): HTMLElement {
  return element(
    'section',
    { class: 'heart-story place-story', 'aria-label': name },
    element('h3', {}, name),
    element(
      'p',
      { class: 'heart-credit', role: 'status' },
      'What is measured of it is on its way…',
    ),
  );
}
