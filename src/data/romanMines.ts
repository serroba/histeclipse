/**
 * The mines of the Roman Empire (#2079, `public/data/roman-mines.json`), written by the
 * pipeline's `roman-mines` command from the Oxford Roman Economy Project's database, version 3.0.
 * Its page states no licence. Most mines have no year; the rest have up to four, kept as given.
 */

import * as v from 'valibot';

import { column } from '../util/column';
import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER } from './header';

const text = v.pipe(v.string(), v.minLength(1));
/** Astronomical: 1 BCE is 0. */
const year = v.nullable(v.pipe(v.number(), v.integer()));

const MineSchema = v.tuple([
  column('latitude', v.pipe(v.number(), v.minValue(-90), v.maxValue(90))),
  column('longitude', v.pipe(v.number(), v.minValue(-180), v.maxValue(180))),
  column('name', text),
  column('country', v.string()),
  /** What it dug, by place in the file's `metals`; none where the database does not say. */
  column('metals', v.array(v.pipe(v.number(), v.integer(), v.minValue(0)))),
  /** The earliest and the latest year it can have opened, then closed; null where not known. */
  column('openedFrom', year),
  column('openedBy', year),
  column('closedFrom', year),
  column('closedBy', year),
]);

/** The file's contract, published by `dataContracts.test.ts` (#1320). */
export const RomanMinesSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.strictObject({ years: text }),
  metals: v.pipe(v.array(text), v.minLength(1)),
  columns: v.array(text),
  mines: v.pipe(v.array(MineSchema), v.minLength(1)),
});

export type RomanMines = v.InferOutput<typeof RomanMinesSchema>;
export type RomanMine = RomanMines['mines'][number];

export async function loadRomanMines(base: string, fetchJson: Fetch): Promise<RomanMines> {
  return getJson(fetchJson, `${base}data/roman-mines.json`, RomanMinesSchema);
}
