/**
 * The land cleared for mines (#2078), every five years since 1985 (`data/minedLand.ts`): how much
 * had been cleared where by a year, the countries with the most, and what is said of it.
 *
 * A year shows the steps over by then: the satellites' maps find the year of a change to within
 * about five years, so no single year is given. Land in the mines' outlines that was never seen to
 * change shows only once every step does: where it is is known, and not when it was cleared.
 *
 * Pure.
 */

import type { MinedLand } from '../../../data/minedLand';
import type { Brief } from '../../../state/activeLayers';
import {
  cameIn,
  DATED_CSS,
  inSteps,
  lightOf,
  mostIn,
  REGROWN_CSS,
  total,
  UNDATED_CSS,
  undatedIn,
} from '../places/dated';
import { listedWords, mostFirst, type Producer } from '../producers';

const lastOf = ({ ends }: MinedLand): number => ends.at(-1) ?? 0;

/** How many of the file's steps are over by a year. */
export const stepsBy = ({ ends }: MinedLand, year: number): number =>
  ends.filter((end) => end <= year).length;

const everyStep = ({ ends }: MinedLand, over: number): boolean => over === ends.length;

/** The scale every year's lights share. */
export const mostLand = ({ cells }: MinedLand): number => mostIn(cells);

/**
 * Whether what was seen green again is half or more of what was cleared (#2268). Not what is left
 * bare: land cleared, grown over and cleared again counts each time in both.
 */
export const greenAgain = (cleared: number, regrown: number): boolean =>
  cleared > 0 && 2 * regrown >= cleared;

/** The light of each kind of land, in the cells' order; no unknown until every step is shown. */
interface LandLight {
  readonly cleared: Float32Array<ArrayBuffer>;
  readonly regrown: Float32Array<ArrayBuffer>;
  readonly unknown: Float32Array<ArrayBuffer> | null;
}

/**
 * Each patch in one colour: once the land with no known year is shown, that of the kind it has
 * most of. Most patches have both, and one light over the other is of neither colour.
 */
export function landLight(land: MinedLand, over: number, most: number): LandLight {
  const cleared = cameIn(land.cells, over);
  const every = everyStep(land, over);
  const undated = undatedIn(land.cells);
  const kinds = land.cells.map((_, i): keyof LandLight => {
    const area = cleared[i] ?? 0;
    if (every && (undated[i] ?? 0) > area) return 'unknown';
    return greenAgain(area, inSteps(land.cellsRegrown[i] ?? [], over)) ? 'regrown' : 'cleared';
  });
  const of = (kind: keyof LandLight, areas: readonly number[]): Float32Array<ArrayBuffer> =>
    lightOf(
      areas.map((area, i) => (kinds[i] === kind ? area : 0)),
      most,
    );
  return {
    cleared: of('cleared', cleared),
    regrown: of('regrown', cleared),
    unknown: every ? of('unknown', undated) : null,
  };
}

/** The hectares lit once `over` steps are: those with no known year too, at the last. */
const lit = (
  land: MinedLand,
  { cleared, undated }: { readonly cleared: readonly number[]; readonly undated: number },
  over: number,
): number => total(cleared.slice(0, over)) + (everyStep(land, over) ? undated : 0);

/** The countries with the most of the land lit, each with its share of it. */
export const mostCleared = (land: MinedLand, over: number): readonly Producer[] =>
  mostFirst(
    land.countries.map((country) => ({ ...country, made: lit(land, country, over) })),
    lit(land, land, over),
  );

/** Hectares as square kilometres, no more exact than the maps are. */
export const areaWords = (hectares: number): string =>
  `${Number((hectares / 100).toPrecision(3)).toLocaleString('en-GB')} km²`;

/** What the colours mean, where there are two. */
export function landKey(
  land: MinedLand,
  year: number,
): readonly { readonly name: string; readonly colour: string }[] {
  const over = stepsBy(land, year);
  if (over === 0) return [];
  const key = [
    { name: `cleared since ${String(land.first)}`, colour: DATED_CSS },
    { name: 'and half or more seen green again', colour: REGROWN_CSS },
  ];
  return everyStep(land, over)
    ? [...key, { name: 'mostly of unknown year', colour: UNDATED_CSS }]
    : key;
}

const starts = ({ first, ends }: MinedLand): string =>
  `The record of land cleared for mines starts in ${String(first)}: its first lights are in ${String(ends[0])}.`;

/** What the list says of the land, under the metals. */
export function landNote(land: MinedLand, year: number): string {
  const over = stepsBy(land, year);
  if (over === 0) return starts(land);
  const cleared = areaWords(total(land.cleared.slice(0, over)));
  return `Lights: ${cleared} cleared for mines of every kind, ${String(land.first)} to ${String(land.ends[over - 1])}.`;
}

/** What the list adds of the largest mines' outlines: that they are there, or what they are. */
export function outlinesNote(land: MinedLand, year: number, close: boolean): string {
  if (stepsBy(land, year) === 0) return '';
  return close
    ? ' Outlines: the largest mines as they were by about 2020, fuller the more of each had been cleared.'
    : ' Zoom in for the largest mines’ outlines.';
}

/** What the layer's chip says: the land goes by steps of five years, and stops at the last. */
export function landBrief(land: MinedLand, year: number): Brief | null {
  const over = stepsBy(land, year);
  const last = lastOf(land);
  if (over === 0) return { short: `mined land from ${String(land.first)}`, full: starts(land) };
  if (year === last) return null;
  if (year > last)
    return {
      short: `land as in ${String(last)}`,
      full: `The land stays as it was in ${String(last)}, the last year of its record. The halo follows the year shown.`,
    };
  return {
    short: 'land every five years',
    full: `The land is added up every five years: this is what had been cleared by ${String(land.ends[over - 1])}. Land with no known year shows only from ${String(last)}.`,
  };
}

/** The land in words, for those who do not see it. */
export function landSaid(land: MinedLand, year: number): string {
  const over = stepsBy(land, year);
  if (over === 0) return starts(land);
  const unknown = everyStep(land, over)
    ? ` Another ${areaWords(land.undated)} of mines’ land has no known year.`
    : '';
  const regrown = areaWords(total(land.regrown.slice(0, over)));
  return `${landNote(land, year)}${unknown} Most of it: ${listedWords(mostCleared(land, over))}. Seen green again at some time by then: ${regrown}.`;
}
