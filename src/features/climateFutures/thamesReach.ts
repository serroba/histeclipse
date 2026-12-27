/**
 * Where a step of London's plan applies (#2396): the areas whose walls it is about, a place beside
 * them for the map to say what happens there, and what it means for the Thames Barrier.
 *
 * Which areas a date is for is each area's own word (`raiseBy`, from its page of the plan), never
 * read off the map: the barrier stands between two of them, and both have walls on either side.
 */

import type { ThamesArea, ThamesAreas } from '../../data/thamesAreas';
import { finerCorners } from '../../util/packedRings';
import { REACH } from './overThames';
import type { Step } from './thamesModel';

/**
 * The Thames Barrier, across the river at Woolwich, to a thousandth of a degree
 * ([Wikidata](thamesBarrierWikidata)). The plan's pages put it in Greenwich's area and just south
 * of the Royal Docks': a test holds this place to their edges.
 */
export const BARRIER = { latitude: 51.498, longitude: 0.037 };

/**
 * What a step says of walls is said beside their areas, not over them: seen whole on a phone the
 * estuary is some 60 pixels tall, and a line of words over it would hide what it is about. South
 * of them, where every screen has room: north, a short phone has its bars. This is how far south,
 * in degrees: room for half the line's height from as far up as the plan is seen whole.
 */
const SOUTH_OF = 0.055;

export interface Reach {
  /**
   * For each area, in the file's order: whether the step is about its walls. Null when it is
   * about no walls: then no area stands out from the others.
   */
  readonly lit: readonly boolean[] | null;
  /** What happens to those walls, and a place just south of their areas to say it at. */
  readonly walls: {
    readonly says: string;
    readonly point: { readonly latitude: number; readonly longitude: number };
  } | null;
  /** Whether the step is about the barrier itself. */
  readonly barrier: boolean;
}

const NOWHERE: Reach = { lit: null, walls: null, barrier: false };

/** Under the areas' middle from west to east, and just south of the southernmost of them. */
function southOf(
  areas: readonly ThamesArea[],
  perDegree: number,
): { latitude: number; longitude: number } {
  const east = areas.reduce((sum, { middle }) => sum + middle[1], 0) / Math.max(areas.length, 1);
  const souths = areas.flatMap(({ pieces }) =>
    pieces.flat().map((ring) => {
      // A ring is latitude, longitude, and so on: the latitudes are the even ones.
      const flat = finerCorners(ring, perDegree);
      return flat.reduce((least, value, i) => (i % 2 === 0 && value < least ? value : least), 90);
    }),
  );
  return { latitude: Math.min(...souths, REACH.north) - SOUTH_OF, longitude: east };
}

/** Where `step` applies; nowhere in particular with no step followed. */
export function reachOf({ areas, perDegree }: ThamesAreas, step: Step | null): Reach {
  if (step === null) return NOWHERE;
  const barrier = step.barrier === true;
  const { walls } = step;
  if (walls === undefined) return { lit: null, walls: null, barrier };
  const lit = areas.map(({ raiseBy }) => raiseBy.includes(walls.by));
  return {
    lit,
    walls: {
      says: walls.here,
      point: southOf(
        areas.filter((_, index) => lit[index] === true),
        perDegree,
      ),
    },
    barrier,
  };
}
