/** The Roman mine nearest the place picked (#2079), for "Why here?". Pure. */

import type { RomanMine, RomanMines } from '../../data/romanMines';
import type { HereFact } from '../../sources/registry';
import type { GeoPoint } from '../../state/viewState';
import { angularDistance } from '../../eclipses/visibility';
import { between, metalsDug, workingIn } from './worked';

/** Mines further than this from the place, in kilometres, are not "here". */
const NEAR_KM = 60;
/** A degree along the ground, in kilometres. */
const DEGREE_KM = 111.2;

function when([, , , , , openedFrom, openedBy, closedFrom, closedBy]: RomanMine): string {
  if (openedFrom === null) return 'no years are known';
  return `opened: ${between(openedFrom, openedBy)}; closed: ${between(closedFrom, closedBy)}`;
}

/** What is said of the nearest mine that shows in `year`; null with none near. */
export function mineNear(file: RomanMines, place: GeoPoint, year: number): HereFact | null {
  const near = file.mines
    .filter((mine) => workingIn(mine, year) !== null)
    .map((mine) => ({
      mine,
      km: DEGREE_KM * angularDistance(place, { latitude: mine[0], longitude: mine[1] }),
    }))
    .filter(({ km }) => km <= NEAR_KM)
    .sort((a, b) => a.km - b.km);
  const [nearest] = near;
  if (nearest === undefined) return null;
  const { mine, km } = nearest;
  const dug = metalsDug(file, mine).join(', ');
  const others = near.length - 1;
  const more = others === 0 ? '' : ` ${String(others)} more within ${String(NEAR_KM)} km.`;
  return {
    title: 'Ancient mining',
    text: `The nearest Roman mine is ${mine[2]}, ${String(Math.round(km))} km away${dug === '' ? '' : `, dug for ${dug}`} (${when(mine)}).${more}`,
    why: 'ancientMining',
  };
}
