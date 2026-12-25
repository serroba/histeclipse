/**
 * A place's story (#2213): one step to a card, with the way on and back, and at its end the people
 * themselves. Its place's card offers it, and so does Explore.
 */

import { element } from '../../ui/dom';
import type { MarkerCardContent } from '../../ui/markerCard';
import { backButton } from './card';
import type { Back } from './lineCards';

interface StoryStep {
  readonly title: string;
  readonly text: string;
  /** How it is known, or what is not: a few words, and the rest. */
  readonly aside?: readonly [string, string];
}

export interface SiteStory {
  /** Its marker's pick after `genome:story:`. */
  readonly id: string;
  /** Its place's name in the AADR. */
  readonly place: string;
  /** The south-west corner of its region in the genomes file, degrees. */
  readonly corner: readonly [number, number];
  /** The year it is told at, astronomical. */
  readonly year: number;
  /** The story to read after it. */
  readonly next: string;
  readonly title: string;
  readonly question: string;
  readonly steps: readonly StoryStep[];
  readonly note: string;
  readonly source: { readonly label: string; readonly href: string };
}

function button(label: string, run: () => void, name = 'genome-story-go'): HTMLElement {
  const go = element('button', { type: 'button', class: name }, label);
  go.addEventListener('click', run);
  return go;
}

/** The way into a story, at the top of its place's card. */
export function storyOffer({ title, question }: SiteStory, run: () => void): HTMLElement {
  return element(
    'div',
    { class: 'genome-story-offer' },
    element('p', {}, question),
    button(`Read the story: ${title}`, run),
  );
}

/** The ways on from a step: back and next, and from the last, its people and another story. */
function waysOn(
  { steps }: SiteStory,
  at: number,
  go: (step: number) => void,
  meet: (() => void) | null,
  next: Back | null,
): readonly HTMLElement[] {
  const step = (label: string, to: number): HTMLElement =>
    button(label, () => {
      go(to);
    });
  const back = at > 0 ? [step('Back', at - 1)] : [];
  if (at < steps.length - 1) return [...back, step('Next', at + 1)];
  return [
    ...back,
    ...(meet === null ? [] : [button('Meet the people', meet)]),
    ...(next === null ? [] : [button(`Another story: ${next.label}`, next.run)]),
  ];
}

export function storyCard(
  story: SiteStory,
  at: number,
  /** Show another step, counted from 0. */
  go: (step: number) => void,
  /** Meet its people; null while they cannot be shown. */
  meet: (() => void) | null,
  /** The story to read after it, and how to go there. */
  next: Back | null,
  /** The card it was opened from, if any. */
  from?: Back,
): MarkerCardContent {
  const { steps } = story;
  const step = steps[at];
  return {
    title: story.title,
    guide: [
      ...(at === 0 && from !== undefined ? [backButton(from)] : []),
      element('p', { class: 'genome-story-at' }, `${String(at + 1)} of ${String(steps.length)}`),
      ...(at === 0 ? [element('p', { class: 'genome-story-question' }, story.question)] : []),
      element('h3', { class: 'genome-story-title' }, step?.title ?? ''),
      element('p', { class: 'genome-lead' }, step?.text ?? ''),
      ...(step?.aside === undefined
        ? []
        : [
            element(
              'p',
              { class: 'genome-story-aside' },
              element('strong', {}, step.aside[0]),
              ` ${step.aside[1]}`,
            ),
          ]),
      element('div', { class: 'genome-story-ways' }, ...waysOn(story, at, go, meet, next)),
    ],
    facts: [],
    links: [story.source],
    note: story.note,
  };
}
