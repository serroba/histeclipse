/**
 * What is said of the land's water (#506): the world's, which year's map is shown, and what the
 * map gives round the place picked.
 *
 * Pure.
 */

import { about, type LandWaterWorld, type waterAt } from '../../data/landWater';
import type { LandWaterView } from '../../data/landWaterViews';
import type { Brief } from '../../state/activeLayers';

/** The years whose average each year is told against, as the makers work it out. */
export const AGAINST = '2002–2020';

type Totals = Pick<LandWaterWorld, 'first' | 'last' | 'total'>;

/**
 * The year whose map is shown in `year`: the last one after the maps end, and none before them or
 * in a year with too few months measured.
 */
export function yearMapped({ first, last, total }: Totals, year: number): number | null {
  const at = Math.min(year, last);
  return at < first || (total[at - first] ?? null) === null ? null : at;
}

/** Whether the satellites missed too much of `year` for a map of it. */
export function missed(world: Totals, year: number): boolean {
  return year >= world.first && yearMapped(world, year) === null;
}

function trendBrief({ first, last, drying, wetting }: LandWaterWorld): Brief {
  const [down, up] = [`${drying.toFixed(0)}%`, `${wetting.toFixed(0)}%`];
  return {
    short: `${down} of land drying, ${up} wetting`,
    full: `From ${String(first)} to ${String(last)} the water clearly fell on ${down} of the land mapped, and clearly rose on ${up}. On the rest the change is too small or too unsteady to tell.`,
  };
}

function yearBrief(world: LandWaterWorld, year: number): Brief {
  const at = yearMapped(world, year);
  if (at === null)
    return {
      short: 'too few months measured',
      full: `No satellite weighed the land’s water from July 2017 to May 2018, so there is no map for ${String(year)}.`,
    };
  const total = world.total[at - world.first] ?? 0;
  const stays = year > world.last;
  const amount = `${about(total)} km³ ${total < 0 ? 'less' : 'more'}`;
  return {
    short: `${amount} than average${stays ? `, as in ${String(at)}` : ''}`,
    full: `In ${String(at)} the land held ${about(total)} cubic kilometres ${total < 0 ? 'less' : 'more'} water than on average in ${AGAINST}.${stays ? ` The record ends in ${String(at)}.` : ''}`,
  };
}

/** What is said of the year shown; nothing before the record, where the chip says so itself. */
export function landWaterBrief(
  world: LandWaterWorld,
  view: LandWaterView,
  year: number,
): Brief | null {
  if (year < world.first) return null;
  return view === 'trend' ? trendBrief(world) : yearBrief(world, year);
}

const LIMIT = ' The satellites tell regions some 300 km across apart, not a town from the next.';

const centimetres = (amount: number, figures: number): string =>
  `about ${Math.abs(amount).toFixed(figures)} cm`;

/** What the map gives round the place picked: the trend's, or that of `year`. */
export function placeWords(
  value: ReturnType<typeof waterAt>,
  { first, last }: Pick<LandWaterWorld, 'first' | 'last'>,
  year: number | null,
): string {
  if (value === null)
    return 'The map has nothing here: it leaves out the sea, Greenland and Antarctica.';
  const amount = value.centimetres;
  if (year !== null) {
    const said =
      Math.abs(amount) < 1
        ? 'about as much water as'
        : `${centimetres(amount, 0)} ${amount < 0 ? 'less' : 'more'} water than`;
    return `In ${String(year)} the region round here held ${said} on average in ${AGAINST}, spread over its ground.${LIMIT}`;
  }
  const spell = `From ${String(first)} to ${String(last)} the region round here`;
  if (!value.clear)
    return `${spell} had wetter and drier years, but no clear loss or gain of water.${LIMIT}`;
  return `${spell} ${amount < 0 ? 'lost' : 'gained'} ${centimetres(amount, 1)} of water a year, spread over its ground.${LIMIT}`;
}
