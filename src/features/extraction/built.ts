/**
 * Where what people have made stands (#2080), as Extraction's lights while the halo carries its
 * weight: each country's, 1900 to 2016, from the study whose total is the halo's white line
 * (`data/materialStocks.ts`). The most are named with their shares of the world's.
 *
 * Pure.
 */

import type { InferOutput } from 'valibot';

import type { MaterialStocksByCountrySchema } from '../../data/materialStocks';
import { glowOf, type Glow } from './lightsMarks';
import type { MaterialStocks } from './madeCurve';
import { heldYear, valueAt, type Tint } from './model';
import { listedWords, mostFirst, type Producer } from './producers';

export interface Stocks {
  readonly world: MaterialStocks;
  readonly byCountry: InferOutput<typeof MaterialStocksByCountrySchema>;
}
type Country = Stocks['byCountry']['countries'][number];

/** The white of the study's line on the halo, a little warm, as lamps are. */
const TINT: Tint = [1, 0.93, 0.82];
const MT_PER_GT = 1000;

/** All that stands in a country, Mt: its metal is in these already. */
const standing = ({ buildings, infrastructure, machinesAndGoods }: Country, i: number): number =>
  valueAt(buildings, i) + valueAt(infrastructure, i) + valueAt(machinesAndGoods, i);

/** The year whose lights are shown: held at the study's last; null before it starts. */
export function builtYear({ byCountry }: Stocks, year: number): number | null {
  return year < byCountry.first ? null : heldYear(byCountry, year);
}

/** The most that stood in any country: the scale every year's lights share. */
export function mostBuilt({ byCountry: { first, last, countries } }: Stocks): number {
  let most = 1e-9;
  for (const country of countries)
    for (let i = 0; i <= last - first; i += 1) most = Math.max(most, standing(country, i));
  return most;
}

/** Each country's light in a year, in its file's order. */
export function builtGlow({ byCountry }: Stocks, year: number, most: number): readonly Glow[] {
  return byCountry.countries.map((country) =>
    glowOf(country.at, standing(country, year - byCountry.first) / most, TINT),
  );
}

/** The countries where the most stood in a year. */
export function topBuilt({ world, byCountry }: Stocks, year: number): readonly Producer[] {
  const i = year - byCountry.first;
  return mostFirst(
    byCountry.countries.map((country) => ({ ...country, made: standing(country, i) })),
    valueAt(world.total, i) * MT_PER_GT,
  );
}

/** How unevenly it is shared: a person's tonnes, least and most, among the countries named. */
export function eachPerson(stocks: Stocks): string {
  const { countries, last } = stocks.byCountry;
  const named = new Set(topBuilt(stocks, last).map(({ at }) => at.join()));
  const shares = countries
    .filter(({ at }) => named.has(at.join()))
    .flatMap(({ name, eachPerson: tonnes }) => (tonnes === undefined ? [] : [{ name, tonnes }]))
    .sort((a, b) => a.tonnes - b.tonnes);
  const [least] = shares;
  const most = shares.at(-1);
  if (least === undefined || most === undefined || least === most) return '';
  const each = ({ name, tonnes }: { name: string; tonnes: number }) =>
    `${String(Math.round(tonnes))} t a person in ${name}`;
  return `Among the ${String(named.size)} countries with the most in ${String(last)}, it comes to between ${each(least)} and ${each(most)}.`;
}

/** What the list says of the lights, under its curves; the chip says when they are held. */
export function builtNote(stocks: Stocks, year: number): string {
  return builtYear(stocks, year) === null ? '' : 'White line and lights: another study.';
}

/** What the layer's chip says where the lights are not the year shown's. */
export function builtBrief(
  { byCountry: { first, last } }: Stocks,
  year: number,
): { readonly short: string; readonly full: string } | null {
  if (year < first)
    return {
      short: `from ${String(first)}`,
      full: `Neither the halo nor the lights have a figure from before ${String(first)}.`,
    };
  if (year <= last) return null;
  return {
    short: `lights as in ${String(last)}`,
    full: `The lights stay as they were in ${String(last)}, the last year of the study they come from. The halo follows the year shown as far as its own study projects.`,
  };
}

/** The lights in words, for those who do not see them. */
export function builtSaid(stocks: Stocks, year: number): string {
  const held = builtYear(stocks, year);
  if (held === null) return '';
  return `The lights show where it stands. The most in ${String(held)}: ${listedWords(topBuilt(stocks, held))}.`;
}
