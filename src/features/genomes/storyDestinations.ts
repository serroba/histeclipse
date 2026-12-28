/** The people and next story offered on the last card, in the order the reader can choose them. */

import { cellRows, type AncientGenomes, type KeepDating } from '../../data/ancientGenomes';
import type { MethodId } from '../../sources/datingMethods';
import type { SiteStory, StoryPlace } from './storyCard';
import { CATALHOYUK } from './catalhoyuk';
import { keepDated } from './datedOnly';
import { FRALSEGARDEN } from './fralsegarden';
import { GURGY } from './gurgy';
import { HAZLETON } from './hazleton';
import { KOSZYCE } from './koszyce';
import { KULUBNARTI } from './kulubnarti';
import { LA_CALETA } from './laCaleta';
import { LOG_COFFINS } from './logCoffins';
import { MTWAPA } from './mtwapa';
import { NEIGHBOURS } from './neighbours';
import { ROOPKUND } from './roopkund';
import { WINTERBORNE } from './winterborne';

export const STORIES: readonly SiteStory[] = [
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

/** What is counted on the globe now. */
export interface Counted {
  /** The genomes, once loaded. */
  readonly data: AncientGenomes | null;
  readonly year: number;
  readonly dated: MethodId | null;
}

export interface StoryDestinations {
  readonly data: AncientGenomes;
  readonly keep: KeepDating;
  readonly meetings: readonly {
    readonly place: StoryPlace;
    readonly year: number;
    readonly rows: readonly number[];
  }[];
  readonly next: { readonly story: SiteStory; readonly cell: number } | null;
}

/** A story's place's region in the genomes file. */
function cellFor(data: AncientGenomes, { corner: [south, west] }: StoryPlace): number {
  return data.cells.findIndex(([lat, lon]) => lat === south && lon === west);
}

/** Meet people at the year shown, unless a story names distinct times for the same place. */
export function storyDestinations(
  story: SiteStory,
  { data, year, dated }: Counted,
): StoryDestinations | null {
  if (data === null) return null;
  const keep = keepDated(data, dated);
  const choices =
    story.meetAt?.map((when) => ({ place: story.places[0], year: when })) ??
    story.places.map((place) => ({ place, year }));
  const meetings = choices.flatMap(({ place, year }) => {
    const rows = cellRows(data, cellFor(data, place), year, keep);
    return rows.length === 0 ? [] : [{ place, year, rows }];
  });

  const next = STORIES.find(({ id }) => id === story.next);
  const cell = next === undefined ? -1 : cellFor(data, next.places[0]);
  return {
    data,
    keep,
    meetings,
    next: next !== undefined && cell >= 0 ? { story: next, cell } : null,
  };
}
