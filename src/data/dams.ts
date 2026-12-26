/**
 * The world's dams (#2081), from Histeclipse Earth: each with the year it was built, where that is
 * known, and the room for water behind it ([Lehner et al. 2024](globalDamWatch), CC BY 4.0). The
 * pipeline's `dams` command writes the file. Fetched only when a reader turns the dams on.
 */

import * as v from 'valibot';

import type { Fetch } from '../util/fetchJson';
import { HEADER } from './header';
import { loadReleaseFile } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

/** Latitude, longitude, the year, and the room in millions of cubic metres, null where unknown. */
export type DatedDam = readonly [number, number, number, number | null];
/** Latitude, longitude and the room. */
export type UndatedDam = readonly [number, number, number | null];

const text = v.pipe(v.string(), v.minLength(1));
const place = v.pipe(v.number(), v.integer(), v.minValue(0));
const year = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(2100));

const within = (value: unknown, least: number, most: number): boolean =>
  typeof value === 'number' && value >= least && value <= most;

/** Checked by hand: there are forty-one thousand of them, and a phone reads them too. */
const placed = (row: readonly unknown[]): boolean =>
  within(row[0], -90, 90) &&
  within(row[1], -180, 180) &&
  (row.at(-1) === null || within(row.at(-1), 0.1, 1e6));

export const isDatedDam = (row: unknown): row is DatedDam =>
  Array.isArray(row) && row.length === 4 && placed(row) && within(row[2], 1, 2100);

export const isUndatedDam = (row: unknown): row is UndatedDam =>
  Array.isArray(row) && row.length === 3 && placed(row);

const dated = v.pipe(v.array(v.custom<DatedDam>(isDatedDam, 'not a dam')), v.minLength(1));
const column = v.pipe(v.array(text), v.minLength(3), v.maxLength(4));

const NamedSchema = v.strictObject({
  /** Its place in `dated`. */
  dam: place,
  name: text,
  countries: v.pipe(v.array(text), v.minLength(1)),
  river: v.nullable(text),
  /** Metres. */
  height: v.nullable(v.pipe(v.number(), v.minValue(1))),
  use: v.nullable(text),
  /** Whether it raised a lake that was there before it. */
  lake: v.boolean(),
});

const DamsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.strictObject({ water: text }),
  note: text,
  columns: v.strictObject({ dated: column, standingBy: column, undated: column }),
  /** Those with the year they were built, the most room first, as in each list. */
  dated,
  /** Those only known to stand by a year, given in the place of the one they were built in. */
  standingBy: dated,
  undated: v.pipe(v.array(v.custom<UndatedDam>(isUndatedDam, 'not a dam')), v.minLength(1)),
  /** A dam's place in `dated`, and the year it was removed or destroyed. */
  gone: v.array(v.tuple([place, year])),
  named: v.pipe(v.array(NamedSchema), v.minLength(1)),
});

export type Dams = v.InferOutput<typeof DamsSchema>;
export type NamedDam = Dams['named'][number];

export function loadDams(fetchJson: Fetch): Promise<Dams> {
  return loadReleaseFile(fetchJson, 'dams', providers.dams, 'dams', DamsSchema);
}
