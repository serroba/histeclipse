/**
 * The bodies beyond the Galaxy the camera can go to and turn round (#2036): a famous object or a
 * nearby galaxy, each with the target its view stands back from.
 *
 * Pure: no DOM.
 */

import type { CloseTarget } from '../../state/slices/display';
import { type FamousObject, famousByKey, famousTarget } from './famousObjects';
import type { Target } from './galaxyViews';
import { NEIGHBOURS, type Neighbour } from './neighbours';

/**
 * Nearer than this, in millions of light-years, a galaxy lies inside the Milky Way's own view:
 * the Magellanic Clouds. Turning round one would swing the camera back in among the Galaxy's
 * stars, so their zoom stays about Earth.
 */
const NEAREST_MLY = 1;

/** A nearby galaxy's view: far enough beyond it to see it whole. */
export function neighbourTarget(item: Neighbour): Target {
  return { ...item, standOff: Math.max(0.32, item.diameterKly * 0.0052) };
}

export function famousClose(item: Pick<FamousObject, 'id'>): CloseTarget {
  return { kind: 'famous', id: item.id };
}

/** A nearby galaxy's close-up; null for one the camera stays about Earth for. */
export function neighbourClose(item: Pick<Neighbour, 'id' | 'distanceMly'>): CloseTarget | null {
  return item.distanceMly < NEAREST_MLY ? null : { kind: 'galaxy', id: item.id };
}

/** The target a close-up stands back from: none for a body not known, or one too near. */
export function closeTarget(close: CloseTarget): Target | undefined {
  if (close.kind === 'famous') {
    const item = famousByKey(`famous-${close.id}`);
    return item === undefined ? undefined : famousTarget(item);
  }
  const item = NEIGHBOURS.find((galaxy) => galaxy.id === close.id);
  return item === undefined || neighbourClose(item) === null ? undefined : neighbourTarget(item);
}
