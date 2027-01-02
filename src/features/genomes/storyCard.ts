/**
 * A place's story (#2213): a step at a time, with the way on and back, and at its end the people
 * themselves. What is told of its place offers it, and so does Explore.
 */

import { element } from '../../ui/dom';
import type { MarkerCardContent } from '../../ui/markerCard';
import { wayBack, type Back } from './card';

interface StoryStep {
  readonly title: string;
  readonly text: string;
  /** How it is known, what is not, or who thinks what: a few words, and the rest. */
  readonly asides?: readonly (readonly [string, string])[];
}

export interface StoryPlace {
  /** Its name in the AADR. */
  readonly name: string;
  /** The south-west corner of its region in the genomes file, degrees. */
  readonly corner: readonly [number, number];
  /** What the story calls it. */
  readonly short: string;
}

export interface SiteStory {
  /** Its marker's pick after `genome:story:`. */
  readonly id: string;
  /** Where it is told of, the first where the globe goes. */
  readonly places: readonly [StoryPlace, ...StoryPlace[]];
  /** The year it is told at, astronomical. */
  readonly year: number;
  /** The years its people are met at, astronomical, when they did not live at one time. */
  readonly meetAt?: readonly number[];
  /** The story to read after it. */
  readonly next: string;
  readonly title: string;
  readonly question: string;
  readonly steps: readonly StoryStep[];
  readonly note: string;
  /** The study it is told from, then any that see it otherwise. */
  readonly sources: MarkerCardContent['links'];
}

function button(label: string, run: () => void, name = 'genome-story-go'): HTMLElement {
  const go = element('button', { type: 'button', class: name }, label);
  go.addEventListener('click', run);
  return go;
}

/** The way into a story, at the top of what is told of its place. */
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
  meets: readonly Back[],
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
    ...meets.map(({ label, run }) => button(label, run)),
    ...(next === null ? [] : [button(`Another story: ${next.label}`, next.run)]),
  ];
}

/** What is said beside a step. */
function asidesOf(step: StoryStep | undefined): readonly HTMLElement[] {
  return (step?.asides ?? []).map(([lead, rest]) =>
    element('p', { class: 'genome-story-aside' }, element('strong', {}, lead), ` ${rest}`),
  );
}

export function storyCard(
  story: SiteStory,
  at: number,
  /** Show another step, counted from 0. */
  go: (step: number) => void,
  /** Meet its people, place by place; none while they cannot be shown. */
  meets: readonly Back[],
  /** The story to read after it, and how to go there. */
  next: Back | null,
  /** What it was opened from, if anything. */
  from?: Back,
): MarkerCardContent {
  const { steps } = story;
  const step = steps[at];
  return {
    // Each step under a name of its own: the corner then starts it at its top.
    title: step?.title ?? story.title,
    guide: [
      element(
        'p',
        { class: 'genome-story-at' },
        `${story.title} · ${String(at + 1)} of ${String(steps.length)}`,
      ),
      ...(at === 0 ? [element('p', { class: 'genome-story-question' }, story.question)] : []),
      element('p', { class: 'genome-lead' }, step?.text ?? ''),
      ...asidesOf(step),
      element('div', { class: 'genome-story-ways' }, ...waysOn(story, at, go, meets, next)),
    ],
    facts: [],
    links: story.sources,
    note: story.note,
    related: from === undefined ? [] : [wayBack(from)],
  };
}
