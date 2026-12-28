/**
 * What Sea level rise paints and says (#528), worked out apart from the page. The image's red
 * channel is the trend, from `lowest` to `highest` mm a year; its alpha is 0 where there is none.
 *
 * Nearly all the sea has risen, so colours split at no change would paint it all as one. The scale
 * grades how fast it rose, and keeps a colour apart for where it fell.
 */

import type * as v from 'valibot';

import type { SeaLevelModernSchema } from '../../data/contracts/deepSeries';
import type { GeoPoint } from '../../state/viewState';
import { nearestCell } from '../../util/nearestCell';
import type { Packed } from '../../util/packedImage';

type Rgb = readonly [number, number, number];
export type SeaTrends = v.InferOutput<typeof SeaLevelModernSchema>['trends'];

/** The rise at which the colours stop, mm a year: 99% of the sea is under it. */
export const FASTEST = 7;
/** From no rise to `FASTEST`, evenly spaced; lighter is faster. */
export const RISING: readonly Rgb[] = [
  [38, 24, 84],
  [50, 74, 140],
  [32, 134, 142],
  [84, 197, 104],
  [250, 231, 60],
];
export const FALLING: Rgb = [226, 104, 158];
const OPACITY = 235;

const RADIANS = Math.PI / 180;

/** The trend at a cell, mm a year; null where there is none. */
function trendAt({ data }: Packed, { lowest, highest }: SeaTrends, cell: number): number | null {
  const [byte = 0, , , known = 0] = data.subarray(cell * 4, cell * 4 + 4);
  return known === 0 ? null : lowest + (byte / 255) * (highest - lowest);
}

function colourOf(trend: number): Rgb {
  if (trend < 0) return FALLING;
  const at = Math.min(1, trend / FASTEST) * (RISING.length - 1);
  const from = RISING[Math.floor(at)] ?? FALLING;
  const to = RISING[Math.ceil(at)] ?? from;
  const share = at - Math.floor(at);
  const step = (a: number, b: number): number => Math.round(a + (b - a) * share);
  return [step(from[0], to[0]), step(from[1], to[1]), step(from[2], to[2])];
}

/** The map's colours, RGBA: nothing where there is no trend. */
export function seaColours(packed: Packed, trends: SeaTrends): Uint8ClampedArray {
  const out = new Uint8ClampedArray(packed.data.length);
  for (let cell = 0; cell < packed.width * packed.height; cell += 1) {
    const trend = trendAt(packed, trends, cell);
    if (trend !== null) out.set([...colourOf(trend), OPACITY], cell * 4);
  }
  return out;
}

/** The share of the sea measured, by area, that has risen. */
function risenShare(packed: Packed, trends: SeaTrends): number {
  let [risen, all] = [0, 0];
  for (let row = 0; row < packed.height; row += 1) {
    const area = Math.cos((90 - (row / (packed.height - 1)) * 180) * RADIANS);
    for (let column = 0; column < packed.width; column += 1) {
      const trend = trendAt(packed, trends, row * packed.width + column);
      if (trend === null) continue;
      all += area;
      if (trend > 0) risen += area;
    }
  }
  return risen / all;
}

/** The years a period runs between, from its decimal years: "1992.96–2025.10". */
export function periodOf({ period }: SeaTrends): readonly [first: number, last: number] {
  const [first = NaN, last = NaN] = period.split('–').map(Number);
  if (!(last > first)) throw new Error(`Unexpected sea-level period ${period}`);
  return [first, last];
}

/** The map in words: when, how fast on average, and how much of the sea rose. */
export function seaWords(packed: Packed, trends: SeaTrends): string {
  const [first, last] = periodOf(trends);
  const share = Math.round(risenShare(packed, trends) * 100);
  const total = Math.round((trends.mean * (last - first)) / 10);
  return `${String(Math.round(first))}–${String(Math.round(last))}: up ${trends.mean.toFixed(1)} mm a year on average, about ${String(total)} cm in all. The sea has risen on ${String(share)}% of the area measured, but not evenly.`;
}

/** How fast the sea rose at a place, or at the nearest sea measured. */
export function placeWords(packed: Packed, trends: SeaTrends, place: GeoPoint): string {
  const found = nearestCell(packed, place);
  const trend = found && trendAt(packed, trends, found.cell);
  if (found === null || trend === null) return 'At the place picked: no sea measured nearby.';
  const { where } = found;
  const [first, last] = periodOf(trends);
  const total = Math.round(Math.abs(trend * (last - first)) / 10);
  const size = `${Math.abs(trend).toFixed(1)} mm a year, about ${String(total)} cm since ${String(Math.round(first))}`;
  if (trend < 0) return `${where}: down ${size}, while the world’s average rose.`;
  return `${where}: up ${size}, ${(trend / trends.mean).toFixed(1)} times the average.`;
}
