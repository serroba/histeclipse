/**
 * Telling a place's story (#2213): its steps on the card, then its people. Opened from its
 * place's card, or by its marker's name (`story:gurgy`) from Explore.
 */

import { cellRows, type AncientGenomes } from '../../data/ancientGenomes';
import type { MethodId } from '../../sources/datingMethods';
import { cardsAreSheets } from '../../ui/mobileSheet';
import { astronomicalYear, formatYear } from '../../time/year';
import type { FeatureContext } from '../feature';
import { CATALHOYUK } from './catalhoyuk';
import { keepDated } from './datedOnly';
import { FRALSEGARDEN } from './fralsegarden';
import { GURGY } from './gurgy';
import { HAZLETON } from './hazleton';
import { KOSZYCE } from './koszyce';
import { atYear } from './key';
import type { Back } from './lineCards';
import { regionView } from './openLines';
import type { RegionOpener } from './openRegion';
import { KULUBNARTI } from './kulubnarti';
import { LA_CALETA } from './laCaleta';
import { LOG_COFFINS } from './logCoffins';
import { MTWAPA } from './mtwapa';
import { NEIGHBOURS } from './neighbours';
import { ROOPKUND } from './roopkund';
import { storyCard, storyOffer, type SiteStory, type StoryPlace } from './storyCard';
import { WINTERBORNE } from './winterborne';

const STORIES: readonly SiteStory[] = [
  GURGY,
  WINTERBORNE,
  NEIGHBOURS,
  FRALSEGARDEN,
  HAZLETON,
  KOSZYCE,
  MTWAPA,
  CATALHOYUK,
  ROOPKUND,
  KULUBNARTI,
  LA_CALETA,
  LOG_COFFINS,
];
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

/** A story's place's region in the genomes file. */
function cellFor(data: AncientGenomes, { corner: [south, west] }: StoryPlace): number {
  return data.cells.findIndex(([lat, lon]) => lat === south && lon === west);
}

/** The globe goes to a story's place, in its time. */
function visit(context: FeatureContext<'camera'>, data: AncientGenomes, story: SiteStory): void {
  context.change((state) => {
    const camera = regionView(data, cellFor(data, story.places[0]), state.camera, cardsAreSheets());
    context.camera.setCamera(camera);
    return { ...atYear(state, story.year), camera };
  }, 'step');
}

/** How to meet a story's people at each of their times: the globe goes there with them. */
function meetingsAt(
  context: FeatureContext<'camera'>,
  opener: RegionOpener,
  { data, dated }: Counted,
  { places: [place], meetAt = [] }: SiteStory,
  back: Back,
): readonly Back[] {
  if (data === null) return [];
  const keep = keepDated(data, dated);
  return meetAt.flatMap((year) => {
    const rows = cellRows(data, cellFor(data, place), year, keep);
    if (rows.length === 0) return [];
    return {
      label: `Meet the people of ${formatYear(astronomicalYear(year))}`,
      run: () => {
        context.change((state) => atYear(state, year), 'step');
        const south = place.corner[0] < 0;
        opener.open(data, { rows, south, year, keep, at: { place: place.name, back } });
      },
    };
  });
}

/** How to meet a story's people, at each of its places where they are on the globe now. */
function meetings(
  opener: RegionOpener,
  { data, year, dated }: Counted,
  { places }: SiteStory,
  back: Back,
): readonly Back[] {
  if (data === null) return [];
  const keep = keepDated(data, dated);
  return places.flatMap((place) => {
    const rows = cellRows(data, cellFor(data, place), year, keep);
    if (rows.length === 0) return [];
    const south = place.corner[0] < 0;
    return {
      label: places.length > 1 ? `Meet the people of ${place.short}` : 'Meet the people',
      run: () => {
        opener.open(data, { rows, south, year, keep, at: { place: place.name, back } });
      },
    };
  });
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
      const meets =
        story.meetAt === undefined
          ? meetings(opener(), now(), story, back)
          : meetingsAt(context, opener(), now(), story, back);
      opener().show(storyCard(story, step, go, meets, after(story), from));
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
