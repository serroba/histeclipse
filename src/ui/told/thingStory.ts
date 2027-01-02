/**
 * A thing's story: what it is, in one short text, then its pictures and where to go next. What its
 * card is led by (a journey's step, what a number counts) comes before that. The rest of what is
 * known of it, with the sources, is folded under it and opens in place. A step within a story, such
 * as how it was dated, was asked for: its drawing comes first, and all of it is open.
 */

import { citedText } from '../citedText';
import { element } from '../dom';
import { eventVignette } from '../eventVignette';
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

/** A model or a chart of its own, as it stands in the page. */
export interface DrawnModel {
  readonly model: CardModel;
  readonly figure: HTMLElement;
  readonly stop: () => void;
}

interface Story {
  readonly body: readonly HTMLElement[];
  readonly drawn: DrawnModel | null;
}

interface Before {
  /** How many of its facts are in sight. */
  readonly inSight: number;
  /** What is folded was open when the same thing was last told of. */
  readonly open: boolean;
  /** Its model: told again with the same one, it keeps the view it has. */
  readonly drawn: DrawnModel | null;
}

/** The model, drawn once it is in the page and has a width. */
function drawing(model: CardModel): DrawnModel {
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
    model,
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

/** What is told first: what the thing is needs no label, anything else does. */
export function leading([label, text]: MarkerCardContent['facts'][number]): HTMLElement {
  const named = label === 'What' ? [] : [element('strong', {}, `${label} `)];
  return element('p', {}, ...named, ...citedText(text));
}

/** The rest of what is known, folded; nothing where there is no more. */
function folded(
  { note, links }: MarkerCardContent,
  rest: MarkerCardContent['facts'],
  open: boolean,
): HTMLElement[] {
  const more = [
    ...(rest.length === 0 ? [] : [cardFacts(rest)]),
    ...(note === undefined ? [] : [element('p', { class: 'heart-credit' }, ...citedText(note))]),
    ...cardLinks(links),
  ];
  if (more.length === 0) return [];
  return [
    element(
      'details',
      { class: 'told-more thing-more', ...(open ? { open: '' } : {}) },
      element('summary', {}, 'More about it'),
      ...more,
    ),
  ];
}

function onward(card: MarkerCardContent): readonly RelatedStep[] {
  return [
    ...(card.action === undefined ? [] : [{ ...card.action, explain: '' }]),
    // The way back stands over its title (`thingName.ts`).
    ...(card.related ?? []).filter(({ back }) => back !== true),
  ];
}

export function thingStory(card: MarkerCardContent, before: Before): Story {
  const count = card.primaryWays ?? 2;
  const leads = card.facts.slice(0, before.inSight);
  const steps = onward(card);
  // A step within a story was asked for: it opens in full.
  const asked = card.related?.some(({ back }) => back === true) === true;
  const kept = before.drawn !== null && before.drawn.model === card.model ? before.drawn : null;
  const drawn = kept ?? (card.model === undefined ? null : drawing(card.model));
  const figure = drawn === null ? [] : [drawn.figure];
  return {
    drawn,
    body: [
      ...(card.guide ?? []),
      ...(asked ? figure : []),
      ...leads.map(leading),
      ...(card.vignette === undefined ? [] : [eventVignette(card.vignette)]),
      ...cardPicture(card.image),
      ...(asked ? [] : figure),
      ...(card.pictures === undefined ? [] : [thingPictures(card.pictures)]),
      ...firstWays(steps.slice(0, count), true),
      ...folded(card, card.facts.slice(before.inSight), before.open || asked),
      ...waysOn(steps.slice(count), asked),
    ],
  };
}
