/**
 * Telling a place's story (#2213): its steps on the card, then its people. Opened from its
 * place's card, or by its marker's name (`story:gurgy`) from Explore.
 */

import { cardsAreSheets } from '../../ui/mobileSheet';
import { astronomicalYear, formatYear } from '../../time/year';
import type { FeatureContext } from '../feature';
import { atYear } from './key';
import type { Back } from './lineCards';
import { regionView } from './openLines';
import type { RegionOpener } from './openRegion';
import { storyCard, storyOffer, type SiteStory, type StoryPlace } from './storyCard';
import {
  STORIES,
  storyDestinations,
  type Counted,
  type StoryDestinations,
} from './storyDestinations';

const PICK = 'story:';

/** The story a pick names, if it names one. */
export function storyPicked(pick: string): SiteStory | undefined {
  if (!pick.startsWith(PICK)) return undefined;
  return STORIES.find(({ id }) => id === pick.slice(PICK.length));
}

/** Tells a story, with the way back to the card it was opened from, if any. */
export type TellStory = (story: SiteStory, from?: Back) => void;

function meetingLabel(story: SiteStory, place: StoryPlace, year: number): string {
  if (story.meetAt !== undefined) return `Meet the people of ${formatYear(astronomicalYear(year))}`;
  return story.places.length > 1 ? `Meet the people of ${place.short}` : 'Meet the people';
}

/** Tells stories from their first step to their last, and on to their people or another story. */
export function storyTeller(
  context: FeatureContext<'camera'>,
  opener: () => RegionOpener,
  now: () => Counted,
): TellStory {
  function after(destinations: StoryDestinations | null): Back | null {
    if (destinations === null || destinations.next === null) return null;
    const { data, next } = destinations;
    return {
      label: next.story.title,
      run: () => {
        context.change((state) => {
          const camera = regionView(data, next.cell, state.camera, cardsAreSheets());
          context.camera.setCamera(camera);
          return { ...atYear(state, next.story.year), camera };
        }, 'step');
        tell(next.story);
      },
    };
  }

  const tell: TellStory = (story, from) => {
    const go = (step: number): void => {
      const back = {
        label: story.title,
        run: () => {
          go(step);
        },
      };
      const destinations = step === story.steps.length - 1 ? storyDestinations(story, now()) : null;
      const meets =
        destinations?.meetings.map(({ place, year, rows }) => ({
          label: meetingLabel(story, place, year),
          run: () => {
            if (story.meetAt !== undefined) context.change((state) => atYear(state, year), 'step');
            const south = place.corner[0] < 0;
            opener().open(destinations.data, {
              rows,
              south,
              year,
              keep: destinations.keep,
              at: { place: place.name, back },
            });
          },
        })) ?? [];
      opener().show(storyCard(story, step, go, meets, after(destinations), from));
    };
    go(0);
  };
  return tell;
}

/** The way into a place's story from its card, if it has one. */
export function placeStory(place: string, tell: TellStory, from: Back): HTMLElement | undefined {
  const story = STORIES.find(({ places }) => places.some(({ name }) => name === place));
  if (story === undefined) return undefined;
  return storyOffer(story, () => {
    tell(story, from);
  });
}
