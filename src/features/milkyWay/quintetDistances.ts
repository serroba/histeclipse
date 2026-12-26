/**
 * How far the galaxies of Stephan's Quintet are, by every published estimate made without their
 * redshifts (#2038), as the NASA/IPAC Extragalactic Database lists them (read 2026-12-26 from
 * `nDistance?name=NGC+7320` and the same for the other four; Steer et al. 2017 describe the lists).
 * They are not all independent: many papers use the same observations again, on their own scales.
 *
 * Pure: no DOM.
 */

import { LY_PER_KPC } from '../../astro/milkyWay';
import { famousByKey, famousDistanceMly } from './famousObjects';

/** The galaxy in front, as a nearby galaxy's id. */
export const FOREGROUND = 'ngc7320';

const mly = (mpc: number) => (mpc * LY_PER_KPC) / 1000;

/** NGC 7320, Mpc: from how fast it spins (Tully–Fisher), but for the last, from its infrared
 * light. */
export const FOREGROUND_MPC: readonly number[] = [
  9.4, 12, 12.1, 12.1, 12.2, 12.5, 12.5, 12.7, 12.9, 13.2, 13.2, 13.4, 13.8, 13.8, 16.4, 17.2, 18.1,
  19.1, 13.7,
];

/** NGC 7319, Mpc, from how fast it spins, by its hydrogen: as two papers had it in the 1980s
 * (Bottinelli et al. 1984 and 1986), beside NGC 7320. */
const NGC_7319_NEAR_MPC: readonly number[] = [14.1, 16.1, 17.3, 17.3];

/** The other estimates for the four, Mpc: NGC 7319, by Theureau et al. 2007, and NGC 7318B from
 * how fast they spin; NGC 7318A and NGC 7317 from how fast their stars move (Faber–Jackson). */
const GROUP_FAR_MPC: readonly number[] = [
  ...[67.4, 73.2, 75.4],
  60,
  ...[61.7, 65, 77.6, 80.5],
  ...[65, 80.9, 107, 108],
];

export const foregroundMly: readonly number[] = FOREGROUND_MPC.map(mly);
export const ngc7319NearMly: readonly number[] = NGC_7319_NEAR_MPC.map(mly);
export const groupFarMly: readonly number[] = GROUP_FAR_MPC.map(mly);

/** Where this map has the group, from its redshift. */
export function groupOnMapMly(): number {
  const group = famousByKey('famous-stephans-quintet');
  if (group === undefined) throw new Error('No Stephan’s Quintet');
  return famousDistanceMly(group);
}

/** `values` as dots along a line, `size` wide each: any that would lie over another is stacked
 * on it, `level` high, and keeps its own place along the line. */
export function stacked(
  values: readonly number[],
  size: number,
): readonly { readonly at: number; readonly level: number }[] {
  const tops: number[] = [];
  return [...values]
    .sort((a, b) => a - b)
    .map((at) => {
      const free = tops.findIndex((last) => at - last >= size);
      const level = free === -1 ? tops.length : free;
      tops[level] = at;
      return { at, level };
    });
}
