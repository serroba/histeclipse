/**
 * What the Metals layer shows of one metal (#2075): the world's tonnes each year as the halo draws
 * them, the countries that produced it and the mines that report it as lights, and all of it in
 * words. The world's record runs from 1900, steel's from 1943; the countries' covers 2024 and 2025
 * alone, so in any other year the lights are those of the nearest of the two, dimmer.
 *
 * Pure.
 */

import type * as v from 'valibot';

import { METAL_NAMES, METALS, type MetalId } from '../../../data/metals';
import {
  halfwayYear,
  shareSince,
  type Mineral,
  type MineralsByCountrySchema,
  type MineralsSchema,
} from '../../../data/minerals';
import type { HaloDrawing } from '../curve';
import type { CurveRow } from '../curveList';
import type { Glow, Mark } from '../lightsMarks';
import { heldYear, type Extraction, type Tint } from '../model';
import { listedWords, mostFirst, percent, type Producer } from '../producers';

export type Minerals = v.InferOutput<typeof MineralsSchema>;
export type MineralsByCountry = v.InferOutput<typeof MineralsByCountrySchema>;
export type Mines = Extraction['mines'];

interface MetalLook {
  /** Its colour on the halo and on the ground, in linear light, as three.js mixes it. */
  readonly tint: Tint;
  /** Dug as a metal in its ore, or made from one. */
  readonly how: 'mined' | 'made';
  /** What the mines that glint with it dig, as their list says; none of them reports cobalt. */
  readonly dug: string | null;
}

export const LOOKS: Readonly<Record<MetalId, MetalLook>> = {
  steel: { tint: [0.25, 0.33, 0.43], how: 'made', dug: 'Iron' },
  aluminium: { tint: [0.55, 0.62, 0.72], how: 'made', dug: 'Aluminium' },
  copper: { tint: [0.69, 0.22, 0.08], how: 'mined', dug: 'Copper' },
  nickel: { tint: [0.46, 0.5, 0.33], how: 'mined', dug: 'Nickel' },
  cobalt: { tint: [0.07, 0.19, 0.82], how: 'mined', dug: null },
  silver: { tint: [0.72, 0.77, 0.82], how: 'mined', dug: 'Silver' },
  gold: { tint: [0.89, 0.5, 0.05], how: 'mined', dug: 'Gold' },
};

/** How much of its colour the band keeps at its inner edge. */
const INNER_EDGE = 0.45;

/** One of the metals in a file's list. */
export function materialOf<Of extends { readonly code: string }>(
  { materials }: { readonly materials: readonly Of[] },
  id: MetalId,
): Of {
  const found = materials.find(({ code }) => code === id);
  if (found === undefined) throw new Error(`no ${id} in the metals’ record`);
  return found;
}

/** Tonnes as a reader says them: 3,300 tonnes, 23 million tonnes, 1.9 billion tonnes. */
export function tonnesWords(tonnes: number, unit = 'tonnes'): string {
  const said = (value: number) => value.toLocaleString('en-GB');
  // Rounded first, so 999,600,000 is 1 billion and not 1,000 million.
  const rounded = Number(tonnes.toPrecision(2));
  if (rounded >= 1e9) return `${said(rounded / 1e9)} billion ${unit}`;
  if (rounded >= 1e6) return `${said(rounded / 1e6)} million ${unit}`;
  return `${said(rounded)} ${unit}`;
}

/** The last year of a metal's record. */
const lastOf = ({ from, tonnes }: Mineral): number => from + tonnes.length - 1;

/** A metal's tonnes in a year, held to its record. */
function tonnesIn(metal: Mineral, year: number): number {
  const held = heldYear({ first: metal.from, last: lastOf(metal) }, year);
  return metal.tonnes[held - metal.from] ?? 0;
}

/** How much of all the metal recorded had been produced by the end of a year. */
const shareBy = (metal: Mineral, year: number): number => 1 - shareSince(metal, year);

/** The metal as the halo draws it: one band in its colour, round the years of the whole file. */
export function metalCurve(id: MetalId, minerals: Minerals): HaloDrawing {
  const metal = materialOf(minerals, id);
  const { tint, how } = LOOKS[id];
  const [r, g, b] = tint;
  const totals = metal.tonnes.map((tonnes) => tonnes ?? 0);
  const last = lastOf(metal);
  const name = METAL_NAMES[id];
  return {
    first: metal.from,
    last,
    opens: minerals.first,
    closes: minerals.last,
    bands: [
      {
        name: null,
        values: totals,
        inner: [r * INNER_EDGE, g * INNER_EDGE, b * INNER_EDGE],
        outer: () => tint,
      },
    ],
    totals,
    halfway: halfwayYear(metal),
    halfWords: (year) => `Half since ${String(year)}`,
    paths: [],
    close: false,
    withinOnTall: true,
    nowWords(year) {
      if (year < metal.from) return `${name}: known from ${String(metal.from)}`;
      const held = Math.min(year, last);
      const that = `${name} in ${String(held)}\n${tonnesWords(tonnesIn(metal, held))}`;
      if (held === last) return that;
      return `${that}\n${percent(shareBy(metal, held))} of all ${how} to ${String(last)}`;
    },
    // The record has no paths ahead: after its last year the halo stays as it is.
    aheadWords: () => '',
  };
}

/** The metals in the list, each with its tonnes in the year shown; a dash before its record. */
export function metalRows(minerals: Minerals, year: number): readonly CurveRow<MetalId>[] {
  return METALS.map((id) => {
    const metal = materialOf(minerals, id);
    const value = year < metal.from ? '–' : tonnesWords(tonnesIn(metal, year), 't');
    return { id, name: METAL_NAMES[id], value };
  });
}

/** The selected record's own dates. Steel and cobalt start later than copper. */
export function productionDate(
  id: MetalId,
  minerals: Minerals,
  year: number,
): { label: string; goTo: number | null } {
  const metal = materialOf(minerals, id);
  const name = METAL_NAMES[id];
  const last = lastOf(metal);
  if (year < metal.from)
    return { label: `${name} record starts ${String(metal.from)}`, goTo: metal.from };
  if (year > last) return { label: `${name} record ends ${String(last)}`, goTo: last };
  const estimate = metal.estimated.includes(year) ? ' est.' : '';
  return { label: `${name} ${String(year)}${estimate}`, goTo: null };
}

/** Each point appears when a mine first reports. These are neither opening nor closure dates. */
export function mineReports(mines: Mines, id: MetalId): string {
  const { dug } = LOOKS[id];
  const first = Math.min(...mines.filter(({ what }) => what === dug).map(({ from }) => from));
  if (!Number.isFinite(first)) return 'No mine reports';
  const what = id === 'steel' ? 'Iron mines' : 'Mine reports';
  return `${what} from ${String(first)}`;
}

/** The year whose countries light up: the nearest the file has. */
export function countriesYear({ years: [before, last] }: MineralsByCountry, year: number): number {
  return year >= last ? last : before;
}

/** What the list says under it: whose year each figure is, and what the lights are. */
export function metalNote(
  id: MetalId,
  minerals: Minerals,
  byCountry: MineralsByCountry | null,
  year: number,
): string {
  const { from, tonnes } = materialOf(minerals, id);
  const shown = Math.min(year, from + tonnes.length - 1);
  const lights =
    byCountry === null
      ? ''
      : ` The lights are ${METAL_NAMES[id].toLowerCase()} by country in ${String(countriesYear(byCountry, year))}.`;
  if (year < minerals.first) return `Records start in ${String(minerals.first)}.${lights}`;
  return `Tonnes a year in ${String(shown)}.${lights}`;
}

/** What the layer's chip says where the lights are not the year shown's. */
export function lightsAsIn(
  byCountry: MineralsByCountry,
  year: number,
): { readonly short: string; readonly full: string } | null {
  const [before, last] = byCountry.years;
  if (year === before || year === last) return null;
  const held = String(countriesYear(byCountry, year));
  return {
    short: `lights as in ${held}`,
    full:
      year > last
        ? `The record ends in ${String(last)}: the halo and the lights stay as they were then.`
        : `The halo follows the year shown. The lights stay as in ${held}: the US Geological Survey’s tables name the countries for ${String(before)} and ${String(last)} alone here.`,
  };
}

/** The widest light, for the country with the most, and the least one shown, Earth radii. */
const WIDEST = 0.3;
const LEAST = 0.03;
/** How bright the lights are in a year that is not theirs. */
const HELD = 0.55;

/** A country's tonnes of a metal in the year its lights are for. */
function producedIn(byCountry: MineralsByCountry, id: MetalId, year: number) {
  const at = countriesYear(byCountry, year) === byCountry.years[0] ? 0 : 1;
  const metal = materialOf(byCountry, id);
  return {
    world: metal.world[at] ?? 0,
    tonnes: new Map(metal.countries.map(({ code, tonnes }) => [code, tonnes[at] ?? 0])),
  };
}

/**
 * Each country's light, in the file's order: as wide as the square root of its tonnes against
 * the most any country has of that metal, none for a country USGS does not name.
 */
export function metalGlows(
  byCountry: MineralsByCountry,
  id: MetalId,
  year: number,
): readonly Glow[] {
  const { tonnes } = producedIn(byCountry, id, year);
  const most = Math.max(...tonnes.values(), 1e-9);
  const its = byCountry.years.some((each) => each === year) || year > byCountry.years[1];
  const [r, g, b] = LOOKS[id].tint;
  return byCountry.countries.map(({ code, at }) => {
    const part = Math.sqrt((tonnes.get(code) ?? 0) / most);
    const light = (0.4 + 0.6 * part) * (its ? 1 : HELD);
    return {
      at,
      size: part === 0 ? 0 : LEAST + WIDEST * part,
      tint: [r * light, g * light, b * light],
    };
  });
}

/** Each mine's glint, in the file's order: this metal's, from the first year each reports. */
export function metalGlints(mines: Mines, id: MetalId, year: number): readonly Mark[] {
  const { dug } = LOOKS[id];
  const its = mines.filter(({ what }) => what === dug);
  const most = Math.max(...its.map(({ tonnes }) => tonnes), 1);
  return mines.map(({ at, what, from, tonnes }) => ({
    at,
    size: what === dug && from <= year ? 0.01 + 0.035 * Math.cbrt(tonnes / most) : 0,
  }));
}

/** The mines named beside their glints: those that reported the most ore, the most first. */
const NAMED = 8;

/**
 * The mines of a metal that reported the most ore in any one year, of those that had reported by
 * this one. Not the world's largest: many report no ore, Escondida and Grasberg among them.
 */
export function topMines(mines: Mines, id: MetalId, year: number): Mines {
  const { dug } = LOOKS[id];
  return mines
    .filter(({ what, from }) => what === dug && from <= year)
    .sort((a, b) => b.tonnes - a.tonnes)
    .slice(0, NAMED);
}

/** What the list and the words say of the mines named; nothing where there are none. */
export const minesNote = (named: Mines): string =>
  named.length === 0 ? '' : 'Mines named: those that reported the most ore.';

/** The first few of them in words, for those who do not see the globe. */
export const minesSaid = (named: Mines): string =>
  named.length === 0
    ? ''
    : `Of the mines that report their ore, the most: ${named
        .slice(0, 5)
        .map(({ name }) => name)
        .join(', ')}.`;

export function topProducers(
  byCountry: MineralsByCountry,
  id: MetalId,
  year: number,
): readonly Producer[] {
  const { world, tonnes } = producedIn(byCountry, id, year);
  return mostFirst(
    byCountry.countries.map((country) => ({ ...country, made: tonnes.get(country.code) ?? 0 })),
    world,
  );
}

/** The halo and the lights in words, for those who do not see them. */
export function metalSaid(
  id: MetalId,
  minerals: Minerals,
  byCountry: MineralsByCountry | null,
  year: number,
): string {
  const metal = materialOf(minerals, id);
  const { how } = LOOKS[id];
  const name = METAL_NAMES[id].toLowerCase();
  const last = lastOf(metal);
  const held = heldYear({ first: metal.from, last }, year);
  const parts = [
    year < metal.from
      ? `The record of ${name} starts in ${String(metal.from)}.`
      : `In ${String(held)} the world ${how === 'mined' ? 'mined' : 'made'} ${tonnesWords(tonnesIn(metal, held))} of ${name}. ${percent(shareBy(metal, held))} of all ${how} from ${String(metal.from)} to ${String(last)} had been ${how} by then; half has been ${how} since ${String(halfwayYear(metal))}.`,
  ];
  if (byCountry !== null) {
    const most = listedWords(topProducers(byCountry, id, year));
    parts.push(`Most in ${String(countriesYear(byCountry, year))}: ${most}.`);
  }
  return parts.join(' ');
}
