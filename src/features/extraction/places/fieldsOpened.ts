/**
 * Today's oil and gas fields and coal mines (#2077), each from the year it opened
 * (`data/fuelFields.ts`): which had opened by a year, how bright each is, the largest named, and
 * what is said of them.
 *
 * The lists are of what is there now, so a past year had more than it shows, and what is said
 * says so. A place of no known year shows only at the lists' end: where it is is known, and not
 * when it came.
 *
 * Pure.
 */

import type { FuelFields, FuelPlace } from '../../../data/fuelFields';
import type { Brief } from '../../../state/activeLayers';
import { FUEL_TINT, heldYear, type Tint } from '../model';
import { percent, producerWords, type Producer } from '../producers';

/** The places drawn alike: those of a fuel with an opening year, and all those without. */
export const GROUPS = ['undated', 'coal', 'oil', 'gas'] as const;
type Group = (typeof GROUPS)[number];
export type Grouped = Readonly<Record<Group, readonly FuelPlace[]>>;

export const FIELD_TINT: Readonly<Record<Group, Tint>> = {
  undated: [0.3, 0.27, 0.36],
  coal: FUEL_TINT.coal,
  oil: FUEL_TINT.oil,
  gas: FUEL_TINT.gas,
};
/** The heart of a light: its colour deepened, so it stands out from sunlit sand as from the night. */
export const hearted = ([red, green, blue]: Tint): Tint => [red ** 2, green ** 2, blue ** 2];

const KEY_NAMES: Readonly<Record<Group, string>> = {
  undated: 'year not known',
  coal: 'coal',
  oil: 'oil',
  gas: 'gas',
};

/** The least a place is lit: one whose output is small, or not known, still shows. */
const LEAST = 0.05;

/** The year shown: held at the lists' last; null before the first of them opened. */
export const fieldsYear = (fields: FuelFields, year: number): number | null =>
  year < fields.first ? null : heldYear(fields, year);

export function grouped({ places, kinds }: FuelFields): Grouped {
  const groups: Record<Group, FuelPlace[]> = { undated: [], coal: [], oil: [], gas: [] };
  for (const place of places)
    groups[place[3] === null ? 'undated' : (kinds[place[2]] ?? 'coal')].push(place);
  return groups;
}

/** Whether a place is known to have been open in a year of the lists. */
export const openIn = ([, , , opened, closed]: FuelPlace, year: number): boolean =>
  opened !== null && opened <= year && (closed === null || year <= closed);

/** The most energy any place gives: the scale every year's lights share. */
export const mostGiven = ({ places }: FuelFields): number =>
  places.reduce((most, [, , , , , energy]) => Math.max(most, energy ?? 0), 1);

/**
 * Each place's light, 0 to 1, as the cube root of its energy, as the mines' glints are: the largest
 * field gives a thousand times what a common mine does. None where it is not `there`.
 */
export function placesLight(
  places: readonly FuelPlace[],
  most: number,
  there: (place: FuelPlace) => boolean,
): Float32Array<ArrayBuffer> {
  return Float32Array.from(places, (place) =>
    there(place) ? Math.max(LEAST, Math.cbrt((place[5] ?? 0) / most)) : 0,
  );
}

/** How many of each named: a mine gives less than a field, and would never be among the largest. */
const FIELDS = 5;
const MINES = 3;

interface Largest extends Producer {
  readonly country: string;
  readonly opened: number;
}

/** The largest fields and mines open in a year, the fields first, each with its opening year. */
export function largestIn(fields: FuelFields, year: number): readonly Largest[] {
  const open = fields.named.flatMap(([i, name, country]) => {
    const place = fields.places[i];
    if (place === undefined || !openIn(place, year)) return [];
    const [latitude, longitude, kind, opened] = place;
    const at = [latitude, longitude] as const;
    const from = opened ?? year;
    return [{ name, country, at, kind, share: 0, opened: from, words: `, from ${String(from)}` }];
  });
  const mines = open.filter(({ kind }) => kind === 0).slice(0, MINES);
  return [...open.filter(({ kind }) => kind !== 0).slice(0, FIELDS), ...mines];
}

/**
 * The names on the globe: the largest, and before the lists' end the countries whose fields'
 * years are mostly not known, where it would otherwise look empty.
 */
export function namedIn(fields: FuelFields, year: number): readonly Producer[] {
  const lacking = year < fields.last ? fields.undated.slice(0, 2) : [];
  return [
    ...largestIn(fields, year),
    ...lacking.map(({ name, at }) => ({
      name,
      at,
      share: 0,
      words: ': most fields’ years not known',
    })),
  ];
}

const css = (tint: Tint): string => `color(srgb-linear ${tint.join(' ')})`;
const KEY = GROUPS.map((group) => ({ name: KEY_NAMES[group], colour: css(FIELD_TINT[group]) }));

/** What the colours mean in a year: places of no known year are only at the lists' end. */
export function fieldsKey(fields: FuelFields, year: number): typeof KEY {
  if (fieldsYear(fields, year) === null) return [];
  return year < fields.last ? KEY.slice(1) : [...KEY.slice(1), ...KEY.slice(0, 1)];
}

const several = (count: number, one: string): string =>
  `${count.toLocaleString('en-GB')} ${one}${count === 1 ? '' : 's'}`;

/** The places a year shows: those of no known year only at the lists' end. */
const shownIn = ({ places, last }: FuelFields, year: number): readonly FuelPlace[] =>
  places.filter((place) => openIn(place, year) || (year === last && place[3] === null));

/** How many fields, and how many mines, of those a year shows. */
function counted(fields: FuelFields, year: number): string {
  const there = shownIn(fields, year);
  const mines = there.filter(([, , kind]) => kind === 0).length;
  return `${several(there.length - mines, 'oil and gas field')} and ${several(mines, 'coal mine')}`;
}

const before = ({ first }: FuelFields): string =>
  `The oldest mine still on the lists opened in ${String(first)}.`;

/** What the list says of them, under its curves and the year; the key follows. */
export function fieldsNote(fields: FuelFields, year: number): string {
  const held = fieldsYear(fields, year);
  if (held === null) return before(fields);
  const count = shownIn(fields, held).length.toLocaleString('en-GB');
  return held < fields.last
    ? `Lights: ${count} of today’s fields and mines:`
    : `Lights: ${count} fields and mines in ${String(held)}:`;
}

/** Why a past year had more than is shown. */
function gaps({ places, undated }: FuelFields): string {
  const wells = places.filter(([, , kind]) => kind !== 0);
  const unknown = wells.filter(([, , , opened]) => opened === null).length;
  const [most] = undated;
  const among =
    most === undefined
      ? ''
      : `, ${most.undated.toLocaleString('en-GB')} of ${most.code === 'USA' ? 'the USA' : most.name}’s ${most.fields.toLocaleString('en-GB')} among them`;
  return `Most that have shut since are not listed, and ${percent(unknown / wells.length)} of the oil and gas fields have no known opening year${among}.`;
}

/** What the layer's chip says: a past year shows only what is still there. */
export function fieldsBrief(fields: FuelFields, year: number): Brief | null {
  const { first, last } = fields;
  if (year === last) return null;
  if (year < first)
    return {
      short: `mines from ${String(first)}`,
      full: `${before(fields)} The halo follows the year shown.`,
    };
  if (year > last)
    return {
      short: `fields as in ${String(last)}`,
      full: `The fields and mines stay as they were in ${String(last)}, the lists’ last year. The halo follows the year shown.`,
    };
  return {
    short: 'today’s fields and mines',
    full: `These are the fields and mines of today, each from the year it opened, so a past year had more than this shows. ${gaps(fields)}`,
  };
}

/** The lights in words, for those who do not see them. */
export function fieldsSaid(fields: FuelFields, year: number): string {
  const held = fieldsYear(fields, year);
  if (held === null) return before(fields);
  const largest = largestIn(fields, held).map(
    (place) => `${producerWords(place)} (${place.country})`,
  );
  return `The lights show ${counted(fields, held)} of today, open by ${String(held)}. The largest: ${largest.join('; ')}. ${gaps(fields)}`;
}
