/**
 * Each country's part of the carbon budget (#535, [Jones et al.](jones2023)): the CO₂ it emitted each
 * year since 1850, from fossil fuels and land use, and the warming its CO₂, methane and nitrous
 * oxide have caused since. And its outline, to colour: the states Cliopatria draws in 2024, by the
 * emissions' own codes (`countryStates.json`).
 */

import type { CarbonMeasure } from './carbonMeasures';
import { getJson, type Fetch } from '../util/fetchJson';
import { insideWrapped, type Ring } from '../util/polygons';
import { NationalEmissionsSchema, NationalWarmingSchema } from './contracts/carbonBudget';
import STATES from './countryStates.json' with { type: 'json' };
import { labelPoint, territoriesIn, unwrappedRing, type EmpireCentury } from './empires';

/** The year the outlines are of; they stand for every year, as the emissions are by today's states. */
export const OUTLINE_YEAR = 2024;

/** A place's number in a year: its two parts, null where the source has none, and their sum. */
export interface CarbonValue {
  readonly fossil: number | null;
  readonly land: number | null;
  readonly total: number;
}

export interface NationalCarbon {
  readonly measure: CarbonMeasure;
  readonly first: number;
  readonly last: number;
  /** Every place's code and name. */
  readonly names: ReadonlyMap<string, string>;
  /** A place's number, by its code; null where the source has none. */
  value(code: string, year: number): CarbonValue | null;
  world(year: number): CarbonValue | null;
}

interface PlaceFile {
  readonly series: readonly string[];
  readonly first: number;
  readonly countries: Places;
  readonly others: Places;
  readonly groups: Places;
}
type Places = Readonly<
  Record<
    string,
    { readonly name: string; readonly values: readonly (readonly (number | null)[])[] }
  >
>;

/** The names of the two parts in each file; the warming's take in all three gases. */
const PARTS = { emitted: ['co2Fossil', 'co2Land'], warming: ['fossil', 'land'] } as const;

function nationalCarbon(measure: CarbonMeasure, file: PlaceFile): NationalCarbon {
  const [fossilAt = -1, landAt = -1] = PARTS[measure].map((name) => file.series.indexOf(name));
  // Kosovo is among the source's other codes.
  const places = new Map([
    ...Object.entries(file.others),
    ...Object.entries(file.countries),
    ...Object.entries(file.groups).filter(([code]) => code === 'GLOBAL'),
  ]);
  const value = (code: string, year: number): CarbonValue | null => {
    const values = places.get(code)?.values;
    const part = (at: number): number | null => values?.[at]?.[year - file.first] ?? null;
    const [fossil, land] = [part(fossilAt), part(landAt)];
    if (fossil === null && land === null) return null;
    return { fossil, land, total: (fossil ?? 0) + (land ?? 0) };
  };
  const count = places.get('GLOBAL')?.values[0]?.length ?? 1;
  return {
    measure,
    first: file.first,
    last: file.first + count - 1,
    names: new Map([...places].map(([code, { name }]) => [code, name])),
    value,
    world: (year) => value('GLOBAL', year),
  };
}

export async function loadNationalCarbon(
  measure: CarbonMeasure,
  base: string,
  fetchJson: Fetch,
): Promise<NationalCarbon> {
  const folder = `${base}data/carbon-budget/`;
  return nationalCarbon(
    measure,
    measure === 'emitted'
      ? await getJson(fetchJson, `${folder}national-emissions.json`, NationalEmissionsSchema)
      : await getJson(fetchJson, `${folder}national-warming.json`, NationalWarmingSchema),
  );
}

export interface CountryShape {
  readonly code: string;
  readonly rings: readonly Ring[];
}

/**
 * Parts drawn within another state that have numbers of their own: whose outline, and the
 * box, west to east and south to north, that holds the part. (Comoros is drawn with Cabo Verde.)
 */
const PARTS_OF: Readonly<
  Record<
    string,
    { readonly state: string; readonly box: readonly [number, number, number, number] }
  >
> = {
  GRL: { state: 'Denmark', box: [-75, -10, 59, 85] },
  FRO: { state: 'Denmark', box: [-8, -6, 61, 63] },
  NCL: { state: 'French Fifth Republic', box: [163, 169, -23, -19] },
  COM: { state: 'Republic of Cabo Verde', box: [42, 45, -13, -11] },
};

/** Every country's outline, the largest first, so one within another is drawn over it. */
export function countryShapes(century: EmpireCentury): CountryShape[] {
  const states = new Map(territoriesIn(century, OUTLINE_YEAR).map((each) => [each.name, each]));
  const within = (ring: Ring, [west, east, south, north]: (typeof PARTS_OF)[string]['box']) =>
    ring.every(([lon, lat]) => lon >= west && lon <= east && lat >= south && lat <= north);
  const parts = Object.entries(PARTS_OF);
  const shapes: CountryShape[] = [
    ...Object.entries(STATES).map(([code, names]) => ({
      code,
      rings: names.flatMap((name) => {
        const apart = parts.filter(([, { state }]) => state === name);
        return (states.get(name)?.rings ?? []).filter(
          (ring) => !apart.some(([, { box }]) => within(ring, box)),
        );
      }),
    })),
    ...parts.map(([code, { state, box }]) => ({
      code,
      rings: (states.get(state)?.rings ?? []).filter((ring) => within(ring, box)),
    })),
  ];
  const size = ({ code, rings }: CountryShape): number =>
    labelPoint({ name: code, wikipedia: '', rings }).area;
  return shapes
    .filter(({ rings }) => rings.length > 0)
    .map((shape) => ({ shape, area: size(shape) }))
    .sort((a, b) => b.area - a.area)
    .map(({ shape }) => shape);
}

/** The country at a place: the smallest whose outline holds it; null at sea or where none is. */
export function countryAt(
  shapes: readonly CountryShape[],
  { latitude, longitude }: { readonly latitude: number; readonly longitude: number },
): string | null {
  // Each ring on its own: a state's parts may overlap.
  return (
    shapes.findLast(({ rings }) =>
      rings.some((ring) => insideWrapped([unwrappedRing(ring)], longitude, latitude)),
    )?.code ?? null
  );
}
