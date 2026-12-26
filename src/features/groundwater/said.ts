/**
 * What is said of the world's groundwater (#2081): how many aquifers drop or rise, how a year
 * compares with 2000, and what is known at the place picked.
 *
 * Pure.
 */

import type { Aquifer, Groundwater } from '../../data/groundwater';
import type { GroundwaterView } from '../../data/groundwaterViews';
import type { Brief } from '../../state/activeLayers';
import { FEW_WELLS, STEPS } from './steps';

export interface Place {
  readonly latitude: number;
  readonly longitude: number;
}

/**
 * The year the squares are shown for: the record's last after it ends. For the trends, nothing;
 * undefined where the view has nothing to show, as the trends start in 2000.
 */
export function yearShown(
  { first, last, against }: Pick<Groundwater, 'first' | 'last' | 'against'>,
  view: GroundwaterView,
  year: number,
): number | null | undefined {
  if (view === 'trend') return year < against ? undefined : null;
  return year < first ? undefined : Math.min(year, last);
}

/** How many are over `limit`, and how many under it the other way. */
function both(values: readonly number[], limit: number): readonly [number, number] {
  return [
    values.filter((each) => each > limit).length,
    values.filter((each) => each < -limit).length,
  ];
}

function trendBrief({ aquifers, against, last }: Groundwater): Brief {
  const [dropped, rose] = both(
    aquifers.map(({ trend }) => trend),
    STEPS.trend[0],
  );
  const all = aquifers.length.toLocaleString('en');
  return {
    short: `trends since ${String(against)}`,
    full: `From ${String(against)} to ${String(last)} the water dropped by more than 10 cm a year in ${String(dropped)} of ${all} aquifers, and rose as fast in ${String(rose)}.`,
  };
}

function yearBrief(
  { squares, first, last, against }: Groundwater,
  shown: number,
  year: number,
): Brief {
  if (shown === against)
    return {
      short: `the year the others are set against`,
      full: `The water’s depth in every other year is set against ${String(against)}, so in ${String(against)} it is the same everywhere.`,
    };
  const known = squares.flatMap(({ change }) => change[shown - first] ?? []);
  const [lower, higher] = both(known, STEPS.years[0]);
  const stays = year > last ? ` The record ends in ${String(last)}, and stays as it was then.` : '';
  return {
    short:
      year > last
        ? `as in ${String(last)}, against ${String(against)}`
        : `against ${String(against)}`,
    full: `In ${String(shown)}, of ${String(known.length)} squares with enough wells, the water was more than a metre higher than in ${String(against)} in ${String(higher)}, and more than a metre lower in ${String(lower)}.${stays}`,
  };
}

/** What is said of the view in the year shown. */
export function groundwaterBrief(
  water: Groundwater,
  view: GroundwaterView,
  year: number,
): Brief | null {
  const shown = yearShown(water, view, year);
  if (shown === null) return trendBrief(water);
  if (shown !== undefined) return yearBrief(water, shown, year);
  if (view === 'years') return null;
  const from = String(water.against);
  return {
    short: `trends start in ${from}`,
    full: `The trends start in ${from}. Pick “Year by year” to see how deep the water was before then.`,
  };
}

/** Whether the place is within an aquifer's rings, and not in a hole of theirs. */
export function within({ rings }: Pick<Aquifer, 'rings'>, { latitude, longitude }: Place): boolean {
  let inside = false;
  for (const ring of rings)
    for (let at = 0, from = ring.length - 2; at < ring.length; from = at, at += 2) {
      const [y1, x1, y2, x2] = [ring[from], ring[from + 1], ring[at], ring[at + 1]].map(Number) as [
        number,
        number,
        number,
        number,
      ];
      const crosses = y1 > latitude !== y2 > latitude;
      if (crosses && longitude < ((x2 - x1) * (latitude - y1)) / (y2 - y1) + x1) inside = !inside;
    }
  return inside;
}

const metres = (depth: number): string => {
  const size = Math.abs(depth);
  return size < 1 ? `${String(Math.round(size * 100))} cm` : `${size.toFixed(1)} m`;
};

function aquiferWords({ name, trend, wells }: Aquifer, { against, last }: Groundwater): string {
  const spell = `from ${String(against)} to ${String(last)}`;
  const moved =
    trend === 0
      ? `the water stayed level ${spell}`
      : `the water ${trend > 0 ? 'dropped' : 'rose'} by ${metres(trend)} a year ${spell}`;
  const from =
    wells === 1
      ? 'It is from one well.'
      : `It is the middle trend of ${wells.toLocaleString('en')} wells.`;
  return `${name}: ${moved}. ${from}${wells < FEW_WELLS ? ' So few wells may not speak for the whole aquifer.' : ''}`;
}

/** What is known at the place picked, in the view shown. */
export function placeWords(
  water: Groundwater,
  view: GroundwaterView,
  year: number,
  place: Place,
): string | null {
  const shown = yearShown(water, view, year);
  if (shown === undefined) return null;
  if (shown === null) {
    // The smallest it is in, as they come the largest first.
    const aquifer = water.aquifers.findLast((each) => within(each, place));
    return aquifer === undefined
      ? 'No aquifer studied here, which does not mean there is no groundwater.'
      : aquiferWords(aquifer, water);
  }
  const [south, west] = [Math.floor(place.latitude), Math.floor(place.longitude)];
  const square = water.squares.find((each) => each.south === south && each.west === west);
  const change = square?.change[shown - water.first] ?? null;
  if (square === undefined || change === null)
    return `Too few wells shared here for ${String(shown)}.`;
  const against = String(water.against);
  const moved =
    Math.abs(change) < 0.05
      ? `as deep as in ${against}`
      : `${metres(change)} ${change > 0 ? 'lower' : 'higher'} than in ${against}`;
  return `In ${String(shown)} the water in this square was ${moved}. It is fitted from ${square.wells.toLocaleString('en')} wells, over about 100 km.`;
}
