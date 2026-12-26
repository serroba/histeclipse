/**
 * What Ocean oxygen says (#531), worked out apart from the page. The map is packed as the site's
 * other trend maps are (`data/trendColours.ts`), in mol of oxygen in the top 2 km under each
 * square metre, per decade. It is said in grams, which more people can picture.
 */

import type * as v from 'valibot';

import type { OceanOxygenSchema } from '../../data/contracts/trendMaps';
import { trendOf } from '../../data/trendColours';
import type { GeoPoint } from '../../state/viewState';
import { nearestCell } from '../../util/nearestCell';
import type { Packed } from '../../util/packedImage';

export type OxygenFile = v.InferOutput<typeof OceanOxygenSchema>;
export type OxygenMap = OxygenFile['maps'][number];

/** Grams in a mol of oxygen, O₂. */
const GRAMS_PER_MOL = 32;

/** An amount of oxygen in whole grams, from mol. */
export const grams = (mol: number): number => Math.round(mol * GRAMS_PER_MOL);

/** The file's one map; it holds no other. */
export function mapOf({ maps }: OxygenFile): OxygenMap {
  const [map] = maps;
  if (map === undefined) throw new Error('No map of the ocean’s oxygen');
  return map;
}

/** The shares of the sea measured, by area, that have clearly lost oxygen and clearly gained it. */
function clearShares({ width, height, data }: Packed, bound: number): readonly [number, number] {
  let [lost, gained, all] = [0, 0, 0];
  for (let row = 0; row < height; row += 1) {
    const area = Math.cos(((90 - (row / (height - 1)) * 180) * Math.PI) / 180);
    // The last column is the first's meridian again.
    for (let column = 0; column < width - 1; column += 1) {
      const at = (row * width + column) * 4;
      const [byte = 0, , clear = 0, known = 0] = data.subarray(at, at + 4);
      if (known === 0) continue;
      all += area;
      if (clear <= 127) continue;
      if (trendOf(byte, bound) < 0) lost += area;
      else gained += area;
    }
  }
  return [lost / all, gained / all];
}

const percent = (share: number): string => `${String(Math.round(share * 100))}%`;

/** A change in percent, with its sign: "−0.5%". */
function signed(change: number): string {
  const size = Math.abs(change).toFixed(1);
  return `${Number(size) === 0 ? '' : change < 0 ? '−' : '+'}${size}%`;
}

/** The map in words: when, how much was lost, and on how much of the sea that is clear. */
export function oxygenWords(packed: Packed, file: OxygenFile): string {
  const { period, bound } = mapOf(file);
  const [whole] = file.inventory;
  if (whole === undefined) throw new Error('No total of the ocean’s oxygen');
  const [lost, gained] = clearShares(packed, bound);
  const change = whole.trendPercentPerDecade;
  return `${period.join('–')}: the top 2 km of the sea ${change < 0 ? 'lost' : 'gained'} about ${Math.abs(change).toFixed(1)}% of its oxygen each decade. Clearly less on ${percent(lost)} of the area measured, clearly more on ${percent(gained)}. Where it is darker, the change is not clear.`;
}

export interface OxygenDepth {
  readonly depth: string;
  readonly change: string;
}

/** How much each depth lost in a decade, as a share of what it held. */
export function byDepth({ inventory }: OxygenFile): OxygenDepth[] {
  return inventory.slice(1).map(({ top, bottom, trendPercentPerDecade, significant }) => ({
    depth: `${top.toLocaleString('en')}–${bottom.toLocaleString('en')} m`,
    change: `${signed(trendPercentPerDecade)}${significant ? '' : ', not clear'}`,
  }));
}

/** How the oxygen changed at a place, or at the nearest sea measured. */
export function placeWords(packed: Packed, { bound }: OxygenMap, place: GeoPoint): string {
  const found = nearestCell(packed, place);
  if (found === null) return 'At the place picked: no sea measured nearby.';
  const at = found.cell * 4;
  const [byte = 0, , clear = 0] = packed.data.subarray(at, at + 4);
  // The colours stop at the bound: a trend at either end may be larger.
  const least = byte === 0 || byte === 255 ? 'at least ' : '';
  const trend = trendOf(byte, bound);
  const size = `${least}${String(Math.abs(grams(trend)))} g ${trend < 0 ? 'less' : 'more'}`;
  return `${found.where}: ${size} under each square metre each decade, ${clear > 127 ? 'a clear trend' : 'not a clear trend'}.`;
}
