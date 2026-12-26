/**
 * How much land was cleared for mines where, every five years since 1985 (#2078), from Histeclipse
 * Earth: the outlines of 74,726 mines of every kind ([Xu et al. 2026](xu2026MinedLand)), their land
 * added up in cells of a quarter of a degree, in hectares. The pipeline's `mined-land` command
 * writes the file. Fetched only when a reader asks for the mined land.
 */

import * as v from 'valibot';

import { column } from '../util/column';
import type { Fetch } from '../util/fetchJson';
import { isDatedCell, type DatedCell } from './datedCells';
import { HEADER } from './header';
import { loadReleaseFile } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

const STEPS = 8;
const text = v.pipe(v.string(), v.minLength(1));
const year = v.pipe(v.number(), v.integer());
const hectares = v.pipe(v.number(), v.integer(), v.minValue(0));
const steps = v.pipe(v.array(hectares), v.length(STEPS));

/** The first step's place in the list, and what grew back in it and each after; empty for none. */
const isRegrown = (row: unknown): row is readonly number[] =>
  Array.isArray(row) &&
  row.every((each) => Number.isInteger(each) && each >= 0) &&
  (row.length === 0 || (row.length > 1 && (row[0] as number) + row.length - 1 <= STEPS));

const MinedLandSchema = v.strictObject({
  schemaVersion: v.literal(2),
  ...HEADER,
  units: v.literal('hectares'),
  note: text,
  first: year,
  /** The last year of each step. */
  ends: v.pipe(
    v.array(year),
    v.length(STEPS),
    v.check(
      (ends) => ends.every((end, i) => i === 0 || end > (ends[i - 1] ?? end)),
      'not in order',
    ),
  ),
  /** Degrees of latitude and longitude to a cell. */
  cell: v.pipe(v.number(), v.gtValue(0)),
  /** All the land in the outlines, and what of it was never seen to change. */
  outlines: hectares,
  undated: hectares,
  /** The world's land cleared in each step, and what of the mines' land was green again. */
  cleared: steps,
  regrown: steps,
  /** The countries with a hundredth of the outlines' land or more, the most first. */
  countries: v.pipe(
    v.array(
      v.strictObject({
        code: v.pipe(v.string(), v.regex(/^[A-Z]{3}$/)),
        name: text,
        at: v.tuple([
          column('latitude', v.pipe(v.number(), v.minValue(-90), v.maxValue(90))),
          column('longitude', v.pipe(v.number(), v.minValue(-180), v.maxValue(180))),
        ]),
        undated: hectares,
        cleared: steps,
      }),
    ),
    v.minLength(1),
  ),
  columns: v.array(text),
  cells: v.pipe(
    v.array(v.custom<DatedCell>((row) => isDatedCell(row, STEPS), 'not a cell of land')),
    v.minLength(1),
  ),
  /** What of each cell's land turned green again, in the cells' order. */
  cellsRegrown: v.array(v.custom<readonly number[]>(isRegrown, 'not land that grew back')),
});

export type MinedLand = v.InferOutput<typeof MinedLandSchema>;

export function loadMinedLand(fetchJson: Fetch): Promise<MinedLand> {
  return loadReleaseFile(fetchJson, 'mines', providers.mines, 'mined-land', MinedLandSchema);
}
