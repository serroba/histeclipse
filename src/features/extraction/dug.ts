/**
 * The coal, oil and gas each country digs up (#2077), 1900 to 2025, as lights in place of the CO₂
 * of what it burns: the energy in it, from two files that meet in 1980 (`data/fuelDug.ts`). A
 * share is always of the world's in the same file and year, so the change of source moves none.
 *
 * Pure.
 */

import type * as v from 'valibot';

import type { FuelDugBefore1980Schema, FuelDugSchema } from '../../data/fuelDug';
import { FUEL_TINT, heldYear, type Extraction } from './model';
import { glowOf, mineGlint, type Glow, type Mark } from './lightsMarks';
import { listedWords, mostFirst, type Producer } from './producers';

export interface Dug {
  readonly older: v.InferOutput<typeof FuelDugBefore1980Schema>;
  readonly recent: v.InferOutput<typeof FuelDugSchema>;
}

const DUG_FUELS = ['coal', 'oil', 'gas'] as const;
type DugFuel = (typeof DUG_FUELS)[number];

interface Yearly {
  readonly from: number;
  readonly energy: readonly (number | null)[];
}
type Digger = Dug['older']['countries'][number] | Dug['recent']['countries'][number];

/** The energy in a list's year, PJ; none where the source gives none. */
const energyIn = (list: Yearly | undefined, year: number): number =>
  list?.energy[year - list.from] ?? 0;

const allOf = (country: Digger, year: number): number =>
  DUG_FUELS.reduce((sum, fuel) => sum + energyIn(country[fuel], year), 0);

/** The fuel with the most energy of those a country dug up in a year. */
function mostly(country: Digger, year: number): DugFuel {
  let best: DugFuel = 'coal';
  for (const fuel of DUG_FUELS)
    if (energyIn(country[fuel], year) > energyIn(country[best], year)) best = fuel;
  return best;
}

/** The world's energy dug up in a year, PJ, as that year's source gives it. */
function worldIn({ older, recent }: Dug, year: number): number {
  return DUG_FUELS.reduce((sum, fuel) => {
    const list =
      year < recent.first
        ? { from: older.first, energy: older.world[fuel] }
        : { from: recent.first, energy: recent.world[fuel].energy };
    return sum + energyIn(list, year);
  }, 0);
}

/** The countries of the file a year is in. */
const countriesIn = ({ older, recent }: Dug, year: number): readonly Digger[] =>
  year < recent.first ? older.countries : recent.countries;

/** The year whose lights are shown: held at the record's last; null before it starts. */
export function dugYear({ older, recent }: Dug, year: number): number | null {
  return year < older.first ? null : heldYear({ first: older.first, last: recent.last }, year);
}

/** The most energy any country dug up in a year: the scale every year's lights share. */
export function mostDug({ older, recent }: Dug): number {
  let most = 1e-9;
  for (const { first, last, countries } of [older, recent])
    for (const country of countries)
      for (let year = first; year <= last; year += 1) most = Math.max(most, allOf(country, year));
  return most;
}

/** Each country's light in a year, in its file's order, in the colour of the fuel it dug most of. */
export function dugGlow(dug: Dug, year: number, most: number): readonly Glow[] {
  return countriesIn(dug, year).map((country) =>
    glowOf(country.at, allOf(country, year) / most, FUEL_TINT[mostly(country, year)]),
  );
}

/** The coal mines among those that report what they dig. */
export function coalGlint(extraction: Extraction, year: number): readonly Mark[] {
  return mineGlint({ mines: extraction.mines.filter(({ what }) => what === 'Coal') }, year);
}

/** The older table gives one list for the empire and the union that came after it. */
const EMPIRE = 'Russia/USSR';

/** The countries that dug up the most energy in a year. */
export function topDiggers(dug: Dug, year: number): readonly Producer[] {
  return mostFirst(
    countriesIn(dug, year).map((country) => ({
      ...country,
      name: country.code === 'SUN' && year < dug.recent.first ? EMPIRE : country.name,
      made: allOf(country, year),
    })),
    worldIn(dug, year),
  );
}

/** The lights' colours, as the globe mixes them: in linear light. */
export const DUG_KEY = DUG_FUELS.map((name) => ({
  name,
  colour: `color(srgb-linear ${FUEL_TINT[name].join(' ')})`,
}));

/** What the list says of the lights, under its curves; the key follows while there are some. */
export function dugNote(dug: Dug, year: number): string {
  const held = dugYear(dug, year);
  return held === null
    ? `The record of who dug fuel up starts in ${String(dug.older.first)}.`
    : `Lights: the energy each country dug up in ${String(held)}, by main fuel:`;
}

/** What the layer's chip says where the lights are not the year shown's. */
export function dugBrief(
  dug: Dug,
  year: number,
): { readonly short: string; readonly full: string } | null {
  const { first } = dug.older;
  const { last } = dug.recent;
  if (year < first)
    return {
      short: `lights from ${String(first)}`,
      full: `The record of who dug fuel up starts in ${String(first)}, so there are no lights before it. The halo follows the year shown.`,
    };
  if (year <= last) return null;
  return {
    short: `lights as in ${String(last)}`,
    full: `The lights stay as they were in ${String(last)}, the record’s last year: no path says what each country will dig up. The halo follows the year shown.`,
  };
}

/** The lights in words, for those who do not see them. */
export function dugSaid(dug: Dug, year: number): string {
  const held = dugYear(dug, year);
  if (held === null) return dugNote(dug, year);
  return `The lights show who digs fuel up. Most of the energy in ${String(held)}: ${listedWords(topDiggers(dug, held))}.`;
}
