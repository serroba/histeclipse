/**
 * What is said of a year's fertiliser (#2081): the world's total, which year's map is shown, and
 * how much goes on the fields at the place picked.
 *
 * Pure.
 */

import type { FertiliserMaps } from '../../data/fertiliser';
import { usedText, type FertiliserWorld } from '../../data/fertiliserWorld';
import type { Nutrient } from '../../data/nutrients';
import type { Brief } from '../../state/activeLayers';

/** The years with maps, for what is said without them: Histeclipse Earth may be out of reach. */
export const MAPPED = { first: 1961, last: 2013 } as const;

/** The year whose map is shown in `year`: the last one after the maps end, none before them. */
export function yearMapped(
  { first, last }: Pick<FertiliserMaps, 'first' | 'last'>,
  year: number,
): number | null {
  return year < first ? null : Math.min(year, last);
}

/** What is said of the year shown; nothing before the record, where the chip says so itself. */
export function fertiliserBrief(
  world: FertiliserWorld,
  nutrient: Nutrient,
  year: number,
): Brief | null {
  if (year < world.first) return null;
  const at = Math.min(year, world.last);
  const used = usedText(world, nutrient, at);
  const full = `In ${String(at)} the world’s farms used ${used.replace('tonnes', `tonnes of ${nutrient}`)}.`;
  if (year <= MAPPED.last)
    return { short: `${String(world[nutrient][at - world.first])} million t of ${nutrient}`, full };
  return {
    short: `${nutrient}, map as in ${String(MAPPED.last)}`,
    full: `${full} The maps of where it goes end in ${String(MAPPED.last)}, and stay as they were then.`,
  };
}

/** "285", or "9.8" where it is little. */
const amount = (rate: number): string => (rate < 10 ? rate.toFixed(1) : String(Math.round(rate)));

/** What goes on the fields at the place picked, by the map of `year`. */
export function placeWords(rate: number | null, nutrient: Nutrient, year: number): string {
  if (rate === null) return 'The map has nothing here: it is sea, or the source does not say.';
  if (rate === 0) return `In ${String(year)}, no ${nutrient} here: no fields, or none put on them.`;
  return `In ${String(year)}, about ${amount(rate)} kg of ${nutrient} on each hectare of fields here. It is an estimate for half a degree, about 55 km, from the total for the country.`;
}
