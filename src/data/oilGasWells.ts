/**
 * Where oil and gas wells have been drilled, decade by decade (#2077), from Histeclipse Earth:
 * the wells of the [OGIM database](obrien2026Ogim) (Environmental Defense Fund and MethaneSAT,
 * CC BY 4.0), counted in cells of a quarter of a degree. The pipeline's `oil-gas-wells` command
 * writes the file. Fetched only when a reader asks for the wells.
 */

import * as v from 'valibot';

import { column } from '../util/column';
import type { Fetch } from '../util/fetchJson';
import { HEADER } from './header';
import { loadReleaseFile } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

const FIRST = 1850;
const DECADES = 18;
const text = v.pipe(v.string(), v.minLength(1));
const count = v.pipe(v.number(), v.integer(), v.minValue(0));
const share = v.pipe(v.number(), v.minValue(0), v.maxValue(1));
const code = v.pipe(v.string(), v.regex(/^[A-Z]{3}$/));
/** Where its name goes on a map, latitude and longitude in degrees (Natural Earth). */
const at = v.tuple([
  column('latitude', v.pipe(v.number(), v.minValue(-90), v.maxValue(90))),
  column('longitude', v.pipe(v.number(), v.minValue(-180), v.maxValue(180))),
]);

/**
 * Latitude, longitude, and the wells of no known date; then, where some have one, the first
 * one's decade as its place in `decades`, and the wells of that decade and each after it.
 */
export type WellCell = readonly [number, number, number, ...number[]];

const whole = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;
const within = (value: unknown, most: number): boolean =>
  typeof value === 'number' && Math.abs(value) <= most;

/** Checked by hand: there are sixteen thousand of them, and a phone reads them too. */
export function isWellCell(row: unknown): row is WellCell {
  if (!Array.isArray(row) || row.length < 3 || row.length === 4) return false;
  const [latitude, longitude, ...counts] = row as unknown[];
  return (
    within(latitude, 90) &&
    within(longitude, 180) &&
    counts.every(whole) &&
    // The decades from the first one on are all in the list.
    (counts[1] ?? 0) + counts.length - 2 <= DECADES
  );
}

const WellsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: text,
  note: text,
  /** The last year of the lists the wells are from. */
  last: v.pipe(v.number(), v.integer()),
  /** The first year of each decade. */
  decades: v.pipe(
    v.array(v.pipe(v.number(), v.integer())),
    v.length(DECADES),
    v.check((years) => years.every((year, i) => year === FIRST + 10 * i), 'not every decade'),
  ),
  /** Degrees of latitude and longitude to a cell. */
  cell: v.pipe(v.number(), v.gtValue(0)),
  /** Permits with no date of drilling, left out. */
  planned: count,
  /** The part of the world's oil and gas dug by countries with no well in the database. */
  unlistedShare: share,
  /** Those of them that dig a hundredth of it or more, the most first. */
  unlisted: v.array(v.strictObject({ code, name: text, at, share })),
  /** The countries with wells in it, the most first. */
  countries: v.pipe(
    v.array(v.strictObject({ code, name: text, at, wells: count, undated: count })),
    v.minLength(1),
  ),
  columns: v.array(text),
  cells: v.pipe(v.array(v.custom<WellCell>(isWellCell, 'not a cell of wells')), v.minLength(1)),
});

export type Wells = v.InferOutput<typeof WellsSchema>;

export function loadWells(fetchJson: Fetch): Promise<Wells> {
  return loadReleaseFile(fetchJson, 'wells', providers.wells, 'wells', WellsSchema);
}
