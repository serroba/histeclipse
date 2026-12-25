/**
 * Today's oil and gas fields and coal mines (#2077), each with the year it opened, written by the
 * pipeline's `fuel-fields` command from Global Energy Monitor's two trackers
 * (`extraction/fuel-fields.json`, CC BY 4.0). They list what is there now, and coal mines closed
 * mainly since 2015: a year shows which of these had opened by then, not all there were. Fetched
 * only when a reader asks for them.
 */

import * as v from 'valibot';

import { column } from '../util/column';
import { HEADER } from './header';

const integer = v.pipe(v.number(), v.integer());
const text = v.pipe(v.string(), v.minLength(1));
const count = v.pipe(integer, v.minValue(0));
const share = v.pipe(v.number(), v.minValue(0), v.maxValue(1));
const latitude = column('latitude', v.pipe(v.number(), v.minValue(-90), v.maxValue(90)));
const longitude = column('longitude', v.pipe(v.number(), v.minValue(-180), v.maxValue(180)));

const PlaceSchema = v.tuple([
  latitude,
  longitude,
  /** Its place in `kinds`: 0 for coal, 1 for oil, 2 for gas. */
  column('kind', v.pipe(integer, v.minValue(0), v.maxValue(2))),
  /** The year it first sold what it dug; null where the tracker does not know. */
  column('opened', v.nullable(integer)),
  /** The year it closed; null while it has not. */
  column('closed', v.nullable(integer)),
  /** The energy in its latest yearly output, petajoules; null where that is not known. */
  column('energy', v.nullable(v.pipe(v.number(), v.gtValue(0)))),
]);

/** The file's contract, published by `dataContracts.test.ts` (#1320). */
export const FuelFieldsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.strictObject({ energy: v.literal('PJ/yr') }),
  /** What the trackers list, and what they do not. */
  note: text,
  /** The first year any of them opened. */
  first: integer,
  last: v.literal(2025),
  kinds: v.tuple([v.literal('coal'), v.literal('oil'), v.literal('gas')]),
  /** The part of their energy that comes from places with an opening year. */
  dated: v.strictObject({ fields: share, mines: share }),
  /** Large countries where most of the fields' energy has no opening year, the most energy first. */
  undated: v.array(
    v.strictObject({
      code: v.pipe(v.string(), v.regex(/^[A-Z]{3}$/)),
      name: text,
      /** Where its name goes on a map, latitude and longitude in degrees (Natural Earth). */
      at: v.tuple([latitude, longitude]),
      /** Its oil and gas fields listed, and those of them with no opening year. */
      fields: count,
      undated: count,
    }),
  ),
  /** The largest of each year, by their number in `places`: number, name and country. */
  named: v.array(v.tuple([column('place', count), column('name', text), column('country', text)])),
  columns: v.pipe(v.array(text), v.length(6)),
  /** Every field and mine with coordinates, the most energy first. */
  places: v.pipe(v.array(PlaceSchema), v.minLength(1)),
});

export type FuelFields = v.InferOutput<typeof FuelFieldsSchema>;
export type FuelPlace = FuelFields['places'][number];
