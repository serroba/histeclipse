/**
 * What is said of a year's built-up land (#2349): the world's total, which year's map is shown,
 * and how much of the ground is built over at the place picked.
 *
 * Pure.
 */

import { builtText, yearCounted, type BuiltUpWorld } from '../../data/builtUpWorld';
import type { Brief } from '../../state/activeLayers';

/** What is said of the year shown; nothing before the maps, where the chip says so itself. */
export function builtUpBrief(world: BuiltUpWorld, year: number): Brief | null {
  const counted = yearCounted(world.years, year);
  if (counted === null) return null;
  const much = builtText(world, counted);
  const full = `By ${String(counted)}, ${much.replace('km²', 'km² of the world was built or paved over')}.`;
  if (year <= (world.years.at(-1) ?? year)) return { short: much.split(',')[0] ?? much, full };
  return {
    short: `map as in ${String(counted)}`,
    full: `${full} The maps end there, and stay as they were then.`,
  };
}

/** "43%", "0.4%", or "less than 0.1%" where it is next to nothing. */
export function percent(share: number): string {
  const hundredths = share * 100;
  if (hundredths < 0.1) return 'less than 0.1%';
  return `${hundredths < 10 ? hundredths.toFixed(1) : String(Math.round(hundredths))}%`;
}

/** What is built over at the place picked, by the map of `year`. */
export function placeWords(share: number | null, year: number): string {
  if (share === null) return 'The maps do not reach here.';
  if (share === 0)
    return `By ${String(year)}, next to nothing here was built or paved over, as far as the satellites could tell.`;
  return `By ${String(year)}, about ${percent(share)} of the ground here was built or paved over: a square of a tenth of a degree, 11 km from north to south.`;
}
