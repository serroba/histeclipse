/**
 * Dated ancient genomes (`public/data/genomes/aadr.json`), from the Allen Ancient DNA Resource
 * (Mallick et al. 2024; Reich lab; CC0), by the pipeline's `genomes` command: ancient
 * individuals that pass its assessment, each by 2° cell and date, with the lab's group label
 * and the paper that published it. A region, never a site; labels are the lab's, not peoples.
 */

import * as v from 'valibot';

import { PRESENT_YEAR } from '../time/present';
import { astronomicalYear, formatYear, toHistoricalYear } from '../time/year';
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
  papers: v.array(v.strictObject({ name: v.string(), doi: v.string() })),
  /** How they were dated, in the AADR's words, null where it does not say (#1485). */
  datings: v.array(v.nullable(v.pipe(v.string(), v.minLength(1)))),
  /** Each: cell, years before 1950, lab label, paper, dating (indexes into the tables). */
  genomes: v.array(
    v.tuple([
      column('cell', index),
      column('yearsBP', v.pipe(v.number(), v.gtValue(0))),
      column('group', index),
      column('paper', index),
      column('dating', index),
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

/** "1 person", "4 people". */
export function peopleCount(count: number): string {
  return `${count.toLocaleString('en')} ${count === 1 ? 'person' : 'people'}`;
}

/** A span counted, as "2750–2250 BCE", or "1776 CE to today" where it reaches this year. */
export function whenText(from: number, to: number, present = PRESENT_YEAR): string {
  return to >= present ? `${formatYear(astronomicalYear(from))} to today` : yearSpanText(from, to);
}

/** What the numbers on the globe are (#2212): how many people, and when they are dated to. */
export function genomesLead(near: GenomesNear, present = PRESENT_YEAR): string {
  const when = whenText(near.from, near.to, present);
  return near.total === 0
    ? `No one in this collection is dated ${when}`
    : `DNA read from ${peopleCount(near.total)}, dated ${when}`;
}

/** What the Layers panel says about the genomes counted. */
export function genomesNote(near: GenomesNear): string {
  const regions = near.cells.length;
  if (regions === 0) return `${genomesLead(near)}.`;
  return `${genomesLead(near)}, in ${String(regions)} ${regions === 1 ? 'region' : 'regions'}. A bigger number means more people have been studied there, not that more people lived there.`;
}

/** A year to go to, and how many people are dated near it. */
export interface FullYear {
  /** Astronomical. */
  readonly year: number;
  readonly total: number;
}

/** The centuries the years' bar reaches back over: 9600 BCE is the first whole one. */
const FIRST_CENTURY = -96;

/** The round year of a century, astronomical: 9 is 900 CE, -9 is 900 BCE; for 0, 1 CE. */
export const roundYear = (century: number): number =>
  century > 0 ? century * 100 : century * 100 + 1;

/** The first round year the years' bar reaches: 9600 BCE. */
export const FIRST_ROUND_YEAR = roundYear(FIRST_CENTURY);

/** The round year with the most people dated near it, the earliest if tied; null with none. */
export function fullestYear(data: AncientGenomes, keep: KeepDating = EVERY): FullYear | null {
  const near = new Map<number, number>();
  for (const [, bp, , , dating] of data.genomes) {
    if (!keep(dating)) continue;
    const when = 1950 - bp;
    const last = Math.ceil((when + GENOME_WINDOW) / 100);
    const first = Math.floor((when - GENOME_WINDOW) / 100) - 1;
    for (let century = Math.max(FIRST_CENTURY, first); century <= last; century += 1) {
      const year = roundYear(century);
      if (century === 0 || year > PRESENT_YEAR || Math.abs(year - when) > GENOME_WINDOW) continue;
      near.set(year, (near.get(year) ?? 0) + 1);
    }
  }
  let best: FullYear | null = null;
  for (const [year, total] of near)
    if (best === null || total > best.total || (total === best.total && year < best.year))
      best = { year, total };
  return best;
}

/** A time is thin with under a tenth of the people of the fullest: worth offering that one. */
const THIN = 0.1;

/** Where to offer to go from a time with few people, or null where it has enough (#2212). */
export function fullerYear(near: GenomesNear, fullest: FullYear | null): FullYear | null {
  return fullest !== null && near.total < fullest.total * THIN ? fullest : null;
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

/** The rows of everyone dated near the year (astronomical), wherever they were found. */
export function rowsNear(
  data: AncientGenomes,
  year: number,
  keep: KeepDating = EVERY,
): readonly number[] {
  return data.genomes.flatMap(([, bp, , , dating], row) =>
    Math.abs(1950 - bp - year) <= GENOME_WINDOW && keep(dating) ? [row] : [],
  );
}

/** The files of people a region's card needs, by number (`people/{n}.json`). */
export function peopleFilesFor(data: AncientGenomes, rows: readonly number[]): readonly number[] {
  return [...new Set(rows.map((row) => Math.floor(row / data.peopleChunk)))];
}
