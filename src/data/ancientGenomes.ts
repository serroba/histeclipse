/**
 * Dated ancient genomes (`public/data/genomes/aadr.json`), from the Allen Ancient DNA Resource
 * (Mallick et al. 2024; Reich lab; CC0), by the pipeline's `genomes` command: ancient
 * individuals that pass its assessment, each by 2° cell and date, with the lab's group label
 * and the paper that published it. A place is given to about 10 km; labels are the lab's, not peoples.
 */

import * as v from 'valibot';

import { astronomicalYear, toHistoricalYear } from '../time/year';
import { elementAt } from '../util/arrays';
import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER_ADDED } from './header';
import { column } from '../util/column';

const index = v.pipe(v.number(), v.integer(), v.minValue(0));

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const GenomesSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_ADDED,
  credit: v.pipe(v.string(), v.minLength(1)),
  source: v.pipe(v.string(), v.url()),
  version: v.pipe(v.string(), v.minLength(1)),
  cellDegrees: v.pipe(v.number(), v.gtValue(0)),
  /** Row n's person is in `people/{n / peopleChunk}.json` (#1059). */
  peopleChunk: v.pipe(v.number(), v.integer(), v.minValue(1)),
  /** South-west corners of the cells, degrees. */
  cells: v.array(v.tuple([column('south', v.number()), column('west', v.number())])),
  groups: v.array(v.string()),
  papers: v.array(
    v.strictObject({
      name: v.string(),
      doi: v.string(),
      /** First author, year and journal, from Crossref; null where it has no record (#2210). */
      cite: v.nullable(v.pipe(v.string(), v.minLength(1))),
    }),
  ),
  /** How they were dated, in the AADR's words, null where it does not say (#1485). */
  datings: v.array(v.nullable(v.pipe(v.string(), v.minLength(1)))),
  /** Where people were found: approximate, to 0.1° (about 10 km), never the site itself (#2209). */
  places: v.array(
    v.tuple([
      column('name', v.pipe(v.string(), v.minLength(1))),
      column('latitude', v.pipe(v.number(), v.minValue(-90), v.maxValue(90))),
      column('longitude', v.pipe(v.number(), v.minValue(-180), v.maxValue(180))),
    ]),
  ),
  /** Each: cell, years before 1950, lab label, paper, dating, place (indexes into the tables). */
  genomes: v.array(
    v.tuple([
      column('cell', index),
      column('yearsBP', v.pipe(v.number(), v.gtValue(0))),
      column('group', index),
      column('paper', index),
      column('dating', index),
      column('place', index),
    ]),
  ),
});

export type AncientGenomes = v.InferOutput<typeof GenomesSchema>;

export async function loadAncientGenomes(url: string, fetchJson: Fetch): Promise<AncientGenomes> {
  return getJson(fetchJson, url, GenomesSchema);
}

/** Years either side of the year shown that count as "near then". */
const GENOME_WINDOW = 250;

/** A region's genomes near the year shown. */
export interface GenomeCell {
  /** The cell's index in the file, to find its genomes again for its card. */
  readonly cell: number;
  readonly latitude: number;
  readonly longitude: number;
  readonly count: number;
}

export interface GenomesNear {
  readonly cells: readonly GenomeCell[];
  readonly total: number;
  /** The span counted, astronomical years. */
  readonly from: number;
  readonly to: number;
}

/** Which datings (indexes into the file's table) to count: all, unless one method is picked. */
export type KeepDating = (dating: number) => boolean;

const EVERY: KeepDating = () => true;

/** The genomes dated within GENOME_WINDOW years of `year` (astronomical), by region. */
export function genomesNear(
  data: AncientGenomes,
  year: number,
  keep: KeepDating = EVERY,
): GenomesNear {
  const from = year - GENOME_WINDOW;
  const to = year + GENOME_WINDOW;
  // Years before 1950, the AADR's count, as a calendar year: 1950 − BP (no year zero aside).
  const byCell = new Map<number, number>();
  let total = 0;
  for (const [cell, bp, , , dating] of data.genomes) {
    const when = 1950 - bp;
    if (when < from || when > to || !keep(dating)) continue;
    total += 1;
    byCell.set(cell, (byCell.get(cell) ?? 0) + 1);
  }
  const half = data.cellDegrees / 2;
  const cells = [...byCell.entries()]
    .map(([cell, count]): GenomeCell => {
      const [south, west] = elementAt(data.cells, cell);
      return { cell, latitude: south + half, longitude: west + half, count };
    })
    .sort((a, b) => b.count - a.count);
  return { cells, total, from, to };
}

/** A span of years as "2750–2250 BCE", "1000–1500 CE", or "250 BCE–250 CE". */
export function yearSpanText(from: number, to: number): string {
  const first = toHistoricalYear(astronomicalYear(from));
  const last = toHistoricalYear(astronomicalYear(to));
  return first.era === last.era
    ? `${String(first.year)}–${String(last.year)} ${last.era}`
    : `${String(first.year)} ${first.era}–${String(last.year)} ${last.era}`;
}

/** What the Layers panel says about the genomes counted. */
export function genomesNote(near: GenomesNear): string {
  const regions = near.cells.length;
  return `${near.total.toLocaleString('en')} genomes dated ${yearSpanText(near.from, near.to)}, in ${String(regions)} regions: where genomes have been sequenced, not how many people lived. Labels are the lab’s, not peoples.`;
}

/** The rows of the genomes file in a region near the year shown (astronomical). */
export function cellRows(
  data: AncientGenomes,
  cell: number,
  year: number,
  keep: KeepDating = EVERY,
): readonly number[] {
  const rows: number[] = [];
  data.genomes.forEach(([at, bp, , , dating], row) => {
    const when = 1950 - bp;
    if (at === cell && Math.abs(when - year) <= GENOME_WINDOW && keep(dating)) rows.push(row);
  });
  return rows;
}

/** The files of people a region's card needs, by number (`people/{n}.json`). */
export function peopleFilesFor(data: AncientGenomes, rows: readonly number[]): readonly number[] {
  return [...new Set(rows.map((row) => Math.floor(row / data.peopleChunk)))];
}
