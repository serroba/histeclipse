/**
 * The wells drilled for oil and gas (#2077), decade by decade (`data/oilGasWells.ts`): how many
 * had been drilled where by a year, the countries whose wells are in no public list, and what is
 * said of them.
 *
 * They are counted by decade, so a year shows those of the decades before its own, and the last
 * year of the lists all of them. Wells of no known date show only then: where they are is known,
 * and not when they came.
 *
 * Pure.
 */

import type { Wells } from '../../../data/oilGasWells';
import type { Brief } from '../../../state/activeLayers';
import type { Producer } from '../producers';
import { cameIn, DATED_CSS, lightOf, mostIn, total, UNDATED_CSS, undatedIn } from './dated';

/** How many of the file's decades are over by a year; all of them from the lists' last year. */
export const decadesBy = ({ decades, last }: Wells, year: number): number =>
  year >= last ? decades.length : decades.filter((decade) => decade + 10 <= year).length;

/** Whether a year shows every well there is, those of no known date too. */
const everyWell = ({ decades }: Wells, over: number): boolean => over === decades.length;

/** The wells of each cell drilled in the first `over` decades. */
export const drilledIn = ({ cells }: Wells, over: number): readonly number[] => cameIn(cells, over);

/** The most wells of any cell, dated or not: the scale every year's lights share. */
export const mostWells = ({ cells }: Wells): number => mostIn(cells);

export const datedLight = (wells: Wells, over: number, most: number): Float32Array<ArrayBuffer> =>
  lightOf(drilledIn(wells, over), most);

/** The light of the wells of no known date; none until every well is shown. */
export const undatedLight = (
  wells: Wells,
  over: number,
  most: number,
): Float32Array<ArrayBuffer> | null =>
  everyWell(wells, over) ? lightOf(undatedIn(wells.cells), most) : null;

/** The countries named where the globe would otherwise look empty of wells. */
export const notListed = ({ unlisted }: Wells): readonly Producer[] =>
  unlisted.slice(0, 8).map((country) => ({ ...country, words: ': wells not listed' }));

/** Every well in the file with a date, and every one without. */
function bothKinds(wells: Wells): { readonly dated: number; readonly undated: number } {
  return {
    dated: total(drilledIn(wells, wells.decades.length)),
    undated: total(undatedIn(wells.cells)),
  };
}

/** How many in a hundred have no known date. */
function undatedPart(wells: Wells): number {
  const { dated, undated } = bothKinds(wells);
  return Math.round((100 * undated) / (dated + undated));
}

/** What the colours mean in a year, where there are two, and how much of all is undated. */
export function wellsKey(
  wells: Wells,
  year: number,
): readonly { readonly name: string; readonly colour: string }[] {
  if (!everyWell(wells, decadesBy(wells, year))) return [];
  return [
    { name: 'date known', colour: DATED_CSS },
    { name: `date not known (${String(undatedPart(wells))}%)`, colour: UNDATED_CSS },
  ];
}

/** A number of wells, no more exact than the lists are. */
export function howMany(count: number): string {
  if (count >= 1e6) return `${(count / 1e6).toFixed(1)} million`;
  return (count < 1e4 ? count : Math.round(count / 1000) * 1000).toLocaleString('en-GB');
}

const BEFORE = 'The oldest wells with a known date are from the 1850s.';

/** What the list says of the wells, under its curves. */
export function wellsNote(wells: Wells, year: number): string {
  const over = decadesBy(wells, year);
  if (over === 0) return BEFORE;
  if (everyWell(wells, over)) {
    const { dated, undated } = bothKinds(wells);
    return `Lights: ${howMany(dated + undated)} oil and gas wells.`;
  }
  const dated = total(drilledIn(wells, over));
  return `Lights: ${howMany(dated)} oil and gas wells with a known date, drilled before ${String(wells.decades[over])}.`;
}

/** What the layer's chip says: the wells go by decades, and stop at the lists' last year. */
export function wellsBrief(wells: Wells, year: number): Brief | null {
  const { last, decades } = wells;
  const over = decadesBy(wells, year);
  if (over === 0) return { short: 'wells from the 1850s', full: BEFORE };
  if (year === last) return null;
  if (year > last)
    return {
      short: `wells as in ${String(last)}`,
      full: `The wells stay as they were in ${String(last)}, the last year of the lists they are from. The halo follows the year shown.`,
    };
  return {
    short: 'wells by the decade',
    full: `The wells are counted by the decade they were drilled: these are from before ${String(decades[over])}. Those with no known date show only from ${String(last)}.`,
  };
}

/** The wells in words, for those who do not see them. */
export function wellsSaid(wells: Wells, year: number): string {
  if (decadesBy(wells, year) === 0) return BEFORE;
  const held = everyWell(wells, decadesBy(wells, year))
    ? ` ${String(undatedPart(wells))}% have no known date, and show only from ${String(wells.last)}.`
    : '';
  const named = wells.unlisted.slice(0, 5).map(({ name }) => name);
  return `${wellsNote(wells, year)}${held} Countries that dig ${String(Math.round(wells.unlistedShare * 100))}% of the world’s oil and gas have no wells in the database, among them ${named.join(', ')}.`;
}
