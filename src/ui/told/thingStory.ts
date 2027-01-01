/**
 * A thing's story: what it is, in one short text, then the pictures it took and where to go next.
 * The rest of what is known of it, with the sources, is folded under that and opens in place.
 */

import { citedText } from '../citedText';
import { element } from '../dom';
import {
  cardFacts,
  cardLinks,
  cardPicture,
  type CardModel,
  type MarkerCardContent,
  type RelatedStep,
} from '../markerCard';
import { firstWays, waysOn } from './waysOn';
import { thingPictures } from './thingPictures';

interface Story {
  readonly body: readonly HTMLElement[];
  /** Stops what its model draws. */
  readonly stop: (() => void) | null;
}

/** A model or a chart of its own, drawn once it is in the page and has a width. */
function drawn(model: CardModel): { figure: HTMLElement; stop: () => void } {
  const host = element('div', {
    class: 'marker-card-model-view',
    role: model.controls === true ? 'group' : 'img',
    'aria-label': model.label,
  });
  let stop: (() => void) | null = null;
  let gone = false;
  queueMicrotask(() => {
    if (!gone) stop = model.mount(host);
  });
  return {
    figure: element(
      'figure',
      { class: 'marker-card-model' },
      host,
      element('figcaption', {}, ...citedText(model.caption)),
    ),
    stop: () => {
      gone = true;
      stop?.();
    },
  };
}

/** `open`: what is folded was open when the same thing was last told of. */
export function thingStory(card: MarkerCardContent, open: boolean): Story {
  const [lead, ...rest] = card.facts;
  const steps: readonly RelatedStep[] = [
    ...(card.action === undefined ? [] : [{ ...card.action, explain: '' }]),
    ...(card.related ?? []),
  ];
  const model = card.model === undefined ? null : drawn(card.model);
  // What a thing is needs no label. Anything else told first does.
  const named = lead === undefined || lead[0] === 'What' ? '' : `${lead[0]} `;
  return {
    stop: model?.stop ?? null,
    body: [
      ...(lead === undefined
        ? []
        : [
            element(
              'p',
              {},
              ...(named === '' ? [] : [element('strong', {}, named)]),
              ...citedText(lead[1]),
            ),
          ]),
      ...cardPicture(card.image),
      ...(model === null ? [] : [model.figure]),
      ...(card.pictures === undefined ? [] : [thingPictures(card.pictures)]),
      ...firstWays(steps.slice(0, 2)),
      element(
        'details',
        { class: 'told-more thing-more', ...(open ? { open: '' } : {}) },
        element('summary', {}, 'More about it'),
        cardFacts(rest),
        ...(card.note === undefined
          ? []
          : [element('p', { class: 'heart-credit' }, ...citedText(card.note))]),
        ...cardLinks(card.links),
      ),
      ...waysOn(steps.slice(2)),
    ],
  };
}
