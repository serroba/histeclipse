/**
 * Telling a place's story (#2213): its steps on the card, then its people. Opened from its
 * place's card, or by its marker's name (`story:gurgy`) from Explore.
 */

import { cellRows, type AncientGenomes } from '../../data/ancientGenomes';
import type { MethodId } from '../../sources/datingMethods';
import { cardsAreSheets } from '../../ui/mobileSheet';
import type { FeatureContext } from '../feature';
import { keepDated } from './datedOnly';
import { GURGY } from './gurgy';
import { atYear } from './key';
import type { Back } from './lineCards';
import { regionView } from './openLines';
import type { RegionOpener } from './openRegion';
import { storyCard, storyOffer, type SiteStory } from './storyCard';
import { WINTERBORNE } from './winterborne';

const STORIES: readonly SiteStory[] = [GURGY, WINTERBORNE];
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

/** The story's region in the genomes file. */
function cellFor(data: AncientGenomes, { corner: [south, west] }: SiteStory): number {
  return data.cells.findIndex(([lat, lon]) => lat === south && lon === west);
}

/** The globe goes to a story's place, in its time. */
function visit(context: FeatureContext<'camera'>, data: AncientGenomes, story: SiteStory): void {
  context.change((state) => {
    const camera = regionView(data, cellFor(data, story), state.camera, cardsAreSheets());
    context.camera.setCamera(camera);
    return { ...atYear(state, story.year), camera };
  }, 'step');
}

/** How to meet a story's people, where they are on the globe now; null where they are not. */
function meeting(
  opener: RegionOpener,
  { data, year, dated }: Counted,
  story: SiteStory,
  back: Back,
): (() => void) | null {
  if (data === null) return null;
  const [south] = story.corner;
  const cell = cellFor(data, story);
  const keep = keepDated(data, dated);
  const rows = cellRows(data, cell, year, keep);
  if (rows.length === 0) return null;
  return () => {
    opener.open(data, { rows, south: south < 0, year, keep, at: { place: story.place, back } });
  };
}

/** Tells stories from their first step to their last, and on to their people or another story. */
export function storyTeller(
  context: FeatureContext<'camera'>,
  opener: () => RegionOpener,
  now: () => Counted,
): TellStory {
  /** The way on to the story after this one; null until the genomes that place it load. */
  function after(story: SiteStory): Back | null {
    const { data } = now();
    const next = STORIES.find(({ id }) => id === story.next);
    if (data === null || next === undefined) return null;
    return {
      label: next.title,
      run: () => {
        visit(context, data, next);
        tell(next);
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
      const meet = meeting(opener(), now(), story, back);
      opener().show(storyCard(story, step, go, meet, after(story), from));
    };
    go(0);
  };
  return tell;
}

/** The way into a place's story from its card, if it has one. */
export function placeStory(place: string, tell: TellStory, from: Back): HTMLElement | undefined {
  const story = STORIES.find((each) => each.place === place);
  if (story === undefined) return undefined;
  return storyOffer(story, () => {
    tell(story, from);
  });
}
