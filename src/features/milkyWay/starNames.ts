/**
 * The bright stars' own names among the stars round the Sun: Sirius, Vega, Alpha Centauri. Each
 * is offered to the one rule for names in space (`nameRule.ts`), brightest as seen from the Sun
 * first, and the rule draws those it has room for. A star with planets and a name of its own is
 * named by its system's marker (`systemMarkers.ts`): it is left to that. A tap on either flies to
 * the star (`starFlights.ts`). If the names' file does not load, no star is named and nothing else
 * changes.
 */

import { Vector3, type Matrix4 } from 'three';

import type { StarPoints } from '../../data/nearbyStars';
import type { NamedStar } from '../../data/starNames';
import type { LayerHost } from '../../globe/layerHost';
import { nameSource, type Offered } from './nameBoard';
import { inRange, isCatalogueNumber } from './nameRule';
import { hostKey, type StarFlights } from './starFlights';
import { LY } from './topicLight';
import './starNames.css';

/** At most this many are offered at once: the rule's budget is 12 for every kind together. */
const MOST = 24;

/** A star nearer the Sun than this share of the camera's distance is one point with the Sun, and
 * the name there is the Sun's. */
const APART = 0.06;

interface Named {
  readonly hip: number;
  readonly index: number;
  readonly name: string;
  /** Light-years from the Sun, in the stars' own frame. */
  readonly position: Vector3;
  readonly distance: number;
}

/** The stars to name, brightest first, less those in `taken` (Hipparcos numbers). */
export function starsToName(
  stars: StarPoints,
  named: readonly NamedStar[],
  taken: ReadonlySet<number>,
): Named[] {
  return named.flatMap(({ index, hip, shown }) => {
    if (shown === null || taken.has(hip) || index >= stars.count) return [];
    const position = new Vector3().fromArray(stars.positions, index * 3);
    return [{ hip, index, name: shown, position, distance: position.length() }];
  });
}

/** Those worth offering from `range` light-years out: the brightest of the stars in view. */
export function offered(all: readonly Named[], matrix: Matrix4, range: number): Offered[] {
  if (!inRange('star', range)) return [];
  const reach = Math.max(24, range * 1.5);
  return all
    .filter(({ distance }) => distance <= reach && distance >= range * APART)
    .slice(0, MOST)
    .map(({ hip, name, position }, order) => ({
      key: String(hip),
      kind: 'star',
      data: { host: hostKey(hip) },
      name,
      at: position.clone().applyMatrix4(matrix),
      weight: -order,
    }));
}

/** The Hipparcos numbers of the stars whose system's marker already carries a proper name. */
async function namedHosts(): Promise<ReadonlySet<number>> {
  const { systems } = await import('../../data/planetarySystems');
  return new Set(systems.filter(({ name }) => !isCatalogueNumber(name)).map(({ hip }) => hip));
}

/** Names the bright stars while `matrix` (the stars' place in the scene) is given. */
export function starNames(
  host: LayerHost,
  stars: StarPoints,
  want: Promise<readonly NamedStar[]>,
  flights: Pick<StarFlights, 'add'>,
  hosts: () => Promise<ReadonlySet<number>> = namedHosts,
): (matrix: Matrix4 | null) => void {
  const names = nameSource(host, {
    className: 'star-names',
    labelClass: 'star-space-name',
    testId: 'star-names',
  });
  let all: Named[] = [];
  let matrix: Matrix4 | null = null;
  void Promise.all([want, hosts()]).then(
    ([named, taken]) => {
      all = starsToName(stars, named, taken);
      flights.add(all);
      host.requestRender();
    },
    () => undefined,
  );
  host.afterRender(() => {
    names.offer(matrix === null ? null : offered(all, matrix, host.camera.position.length() / LY));
  });
  return (next) => {
    matrix = next;
  };
}
