/**
 * Telling a place's story (#2213): its steps on the card, then its people. Opened from its
 * place's card, or by its marker's name (`story:gurgy`) from Explore.
 */

import { cellRows, type AncientGenomes } from '../../data/ancientGenomes';
import type { MethodId } from '../../sources/datingMethods';
import { keepDated } from './datedOnly';
import { GURGY } from './gurgy';
import type { Back } from './lineCards';
import type { RegionOpener } from './openRegion';
import { storyCard, storyOffer, type SiteStory } from './storyCard';

const STORIES: readonly SiteStory[] = [GURGY];
const PICK = 'story:';

/** The story a pick names, if it names one. */
export function storyPicked(pick: string): SiteStory | undefined {
  if (!pick.startsWith(PICK)) return undefined;
  return STORIES.find(({ id }) => id === pick.slice(PICK.length));
}

/** What is counted on the globe now. */
interface Counted {
  /** The genomes, once loaded. */
  readonly data: AncientGenomes | null;
  readonly year: number;
  readonly dated: MethodId | null;
}

/** Tells a story, with the way back to the card it was opened from, if any. */
export type TellStory = (story: SiteStory, from?: Back) => void;

/** How to meet a story's people, where they are on the globe now; null where they are not. */
function meeting(
  opener: RegionOpener,
  { data, year, dated }: Counted,
  story: SiteStory,
  back: Back,
): (() => void) | null {
  if (data === null) return null;
  const [south, west] = story.corner;
  const cell = data.cells.findIndex(([lat, lon]) => lat === south && lon === west);
  const keep = keepDated(data, dated);
  const rows = cellRows(data, cell, year, keep);
  if (rows.length === 0) return null;
  return () => {
    opener.open(data, { rows, south: south < 0, year, keep, at: { place: story.place, back } });
  };
}

/** Tells stories from their first step to their last, and on to their people. */
export function storyTeller(opener: () => RegionOpener, now: () => Counted): TellStory {
  return (story, from) => {
    const go = (step: number): void => {
      const back = {
        label: story.title,
        run: () => {
          go(step);
        },
      };
      opener().show(storyCard(story, step, go, meeting(opener(), now(), story, back), from));
    };
    go(0);
  };
}

/** The way into a place's story from its card, if it has one. */
export function placeStory(place: string, tell: TellStory, from: Back): HTMLElement | undefined {
  const story = STORIES.find((each) => each.place === place);
  if (story === undefined) return undefined;
  return storyOffer(story, () => {
    tell(story, from);
  });
}
