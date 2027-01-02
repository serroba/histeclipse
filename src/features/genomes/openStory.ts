/**
 * Telling a place's story (#2213): a step at a time, then its people. Opened from what is told of
 * its place, or by its marker's name (`story:gurgy`) from Explore: then the view goes to the place,
 * and it is told there.
 */

import type { MarkerCardContent } from '../../ui/markerCard';
import { astronomicalYear, formatYear } from '../../time/year';
import type { Back } from './card';
import type { Arrival } from './openRegion';
import { storyCard, storyOffer, type SiteStory, type StoryPlace } from './storyCard';
import { STORIES, storyDestinations, type Counted } from './storyDestinations';

export const STORY_PICK = 'story:';

/** The story a pick names, if it names one. */
export function storyPicked(pick: string): SiteStory | undefined {
  if (!pick.startsWith(STORY_PICK)) return undefined;
  return STORIES.find(({ id }) => id === pick.slice(STORY_PICK.length));
}

/** Tells a story where its place is, or as a step within what it was opened from. */
export type TellStory = (story: SiteStory, from?: Back) => void;

/** What telling a story needs of the corner and the view. */
interface StoryHost {
  /** What is counted on the globe now. */
  readonly counted: () => Counted;
  /** Tells of a step within what is told of. */
  readonly show: (card: MarkerCardContent) => void;
  /** Goes to a story's place and year, and tells it there. */
  readonly go: (story: SiteStory) => void;
  /** Goes to a region, unless the view is with it, and tells of its people. */
  readonly open: (cell: number, arrival: Arrival) => void;
}

interface Stories {
  readonly tell: TellStory;
  /** The story read at its own place, by its pick: the step the reader is at. */
  readonly card: (pick: string) => MarkerCardContent | null;
}

function meetingLabel(story: SiteStory, place: StoryPlace, year: number): string {
  if (story.meetAt !== undefined) return `Meet the people of ${formatYear(astronomicalYear(year))}`;
  return story.places.length > 1 ? `Meet the people of ${place.short}` : 'Meet the people';
}

/** Tells stories from their first step to their last, and on to their people or another story. */
export function storyTeller(host: StoryHost): Stories {
  let reading: { readonly story: SiteStory; readonly step: number } | null = null;

  function cardAt(story: SiteStory, step: number, from: Back | undefined): MarkerCardContent {
    const last = step === story.steps.length - 1;
    const destinations = last ? storyDestinations(story, host.counted()) : null;
    const back: Back = {
      label: story.title,
      run: () => {
        read(story, step, from);
      },
    };
    const meets =
      destinations?.meetings.map(({ place, year, cell }) => ({
        label: meetingLabel(story, place, year),
        run: () => {
          host.open(cell, { year, at: { place: place.name, back } });
        },
      })) ?? [];
    const next = destinations?.next ?? null;
    const after =
      next === null
        ? null
        : {
            label: next.title,
            run: () => {
              tell(next);
            },
          };
    const go = (to: number): void => {
      read(story, to, from);
    };
    return storyCard(story, step, go, meets, after, from);
  }

  function read(story: SiteStory, step: number, from: Back | undefined): void {
    if (from === undefined) reading = { story, step };
    host.show(cardAt(story, step, from));
  }

  function tell(story: SiteStory, from?: Back): void {
    if (from !== undefined) {
      read(story, 0, from);
      return;
    }
    reading = { story, step: 0 };
    host.go(story);
  }

  return {
    tell,
    card: (pick) =>
      reading !== null && reading.story === storyPicked(pick)
        ? cardAt(reading.story, reading.step, undefined)
        : null,
  };
}

/** The way into a place's story from what is told of the place, if it has one. */
export function placeStory(place: string, tell: TellStory, from: Back): HTMLElement | undefined {
  const story = STORIES.find(({ places }) => places.some(({ name }) => name === place));
  if (story === undefined) return undefined;
  return storyOffer(story, () => {
    tell(story, from);
  });
}
