/**
 * Where a group's living kinds are recorded today (`public/data/life-stories/living-<group>.json`),
 * by the pipeline's `life_living`: for each living genus, the cells of a grid over the world
 * with records enough in GBIF, the Global Biodiversity Information Facility. A story ends on
 * them: its fossils stop at a few sites of the last million years, and these say where the
 * animal is found now. Records, not ranges, and of kinds native or brought by people.
 */

import * as v from 'valibot';

import { HEADER } from '../../data/header';
import type { LifeGroup } from '../../data/lifeStories';
import { getJson, type Fetch } from '../../util/fetchJson';
import type { Story } from './story';

/** The groups that have such a file. */
export const LIVING_GROUPS: readonly LifeGroup[] = [
  'birds',
  'mammals',
  'reptiles',
  'amphibians',
  'sharks',
  'fishes',
];

const Count = v.pipe(v.number(), v.integer(), v.minValue(0));
const Size = v.pipe(v.number(), v.integer(), v.minValue(1));

export const LivingSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    source: v.pipe(v.string(), v.url()),
    id: v.pipe(v.string(), v.minLength(1)),
    /** The GBIF download the records were counted in: its key, its DOI, its records, its date. */
    download: v.optional(
      v.strictObject({
        key: v.pipe(v.string(), v.minLength(1)),
        doi: v.pipe(v.string(), v.regex(/^10\.\d{4,9}\/\S+$/)),
        records: Count,
        created: v.pipe(v.string(), v.isoDate()),
      }),
    ),
    /** The grid: its columns from 180° W, its rows from the North Pole. */
    columns: Size,
    rows: Size,
    /** A cell is kept with this many records or more. */
    enough: Size,
    /** The genera, by their numbers in the group's stories. */
    pbdb: v.array(Count),
    /**
     * Each genus's cells (row × columns + column) as runs: cells to pass over, then cells in a
     * row, and so on.
     */
    runs: v.array(
      v.pipe(
        v.array(Count),
        v.check((runs) => runs.length % 2 === 0, 'runs pair up'),
      ),
    ),
  }),
  v.check((file) => file.runs.length === file.pbdb.length, 'each genus has its list of cells'),
);

export interface LifeLiving {
  readonly columns: number;
  readonly rows: number;
  readonly enough: number;
  readonly source: string;
  readonly accessed: string;
  /** The file's licence, as it states it. */
  readonly licence: string;
  /** The DOI of the GBIF download the records were counted in, and its date; null if none. */
  readonly download: { readonly doi: string; readonly created: string } | null;
  /** Each genus's cells, by its number. */
  readonly cells: ReadonlyMap<number, readonly number[]>;
}

export async function loadLifeLiving(url: string, fetchJson: Fetch): Promise<LifeLiving> {
  const file = await getJson(fetchJson, url, LivingSchema);
  const most = file.columns * file.rows;
  const cells = new Map<number, readonly number[]>();
  file.pbdb.forEach((pbdb, at) => {
    const runs = file.runs[at] ?? [];
    const own: number[] = [];
    let cell = 0;
    for (let run = 0; run + 1 < runs.length; run += 2) {
      cell += runs[run] ?? 0;
      for (let taken = runs[run + 1] ?? 0; taken > 0; taken -= 1) own.push(cell++);
    }
    if (cell > most) throw new Error(`a cell of ${String(pbdb)} is off the grid`);
    cells.set(pbdb, own);
  });
  return {
    columns: file.columns,
    rows: file.rows,
    enough: file.enough,
    source: file.source,
    accessed: file.accessed,
    licence: file.licence,
    download:
      file.download === undefined
        ? null
        : { doi: file.download.doi, created: file.download.created },
    cells,
  };
}

/** Where a story's living kinds are recorded: how many of them in each cell. */
export interface LivingShown {
  readonly columns: number;
  readonly rows: number;
  /** The kinds recorded in each cell with any. */
  readonly cells: ReadonlyMap<number, number>;
  /** The most kinds in one cell. */
  readonly most: number;
  /** How many of the story's living kinds are recorded anywhere. */
  readonly kinds: number;
}

/**
 * Where the story's living kinds are recorded today: the picked kind's alone, if one is picked
 * out. Null if none of them is.
 */
export function livingOf(living: LifeLiving, story: Story): LivingShown | null {
  const members = story.members.filter(
    (kind) => kind.node.living && (story.focus === null || kind.node === story.focus),
  );
  const cells = new Map<number, number>();
  let kinds = 0;
  for (const kind of members) {
    const own = living.cells.get(kind.node.pbdb);
    if (own === undefined || own.length === 0) continue;
    kinds += 1;
    for (const cell of own) cells.set(cell, (cells.get(cell) ?? 0) + 1);
  }
  if (kinds === 0) return null;
  return {
    columns: living.columns,
    rows: living.rows,
    cells,
    most: Math.max(...cells.values()),
    kinds,
  };
}

/** A cell's colour: stronger where more of the kinds are recorded. */
export function cellColour(count: number, most: number): string {
  const share = most <= 1 ? 1 : Math.log1p(count) / Math.log1p(most);
  return `rgb(255 214 90 / ${(0.16 + 0.42 * share).toFixed(2)})`;
}

/** Paint the cells on a map of the world in plain latitude and longitude, as the globe wears. */
export function paintLiving(canvas: HTMLCanvasElement, shown: LivingShown): void {
  const context = canvas.getContext('2d');
  if (context === null) return;
  const [wide, high] = [canvas.width / shown.columns, canvas.height / shown.rows];
  for (const [cell, count] of shown.cells) {
    context.fillStyle = cellColour(count, shown.most);
    context.fillRect(
      (cell % shown.columns) * wide,
      Math.floor(cell / shown.columns) * high,
      wide,
      high,
    );
  }
}

/** What is said of them in the story's panel, at today. */
export function livingSaid(shown: LivingShown, focus: boolean): string {
  const whose = focus
    ? 'it has been recorded'
    : shown.kinds === 1
      ? 'its one living kind with records has been recorded'
      : `its ${String(shown.kinds)} living kinds with records have been recorded`;
  const more = focus || shown.kinds === 1 ? '' : ', stronger where more of them';
  return `Shaded on the globe: where ${whose} in our time${more}. Records, not ranges: of animals native there or brought by people, and more where more people look. From `;
}

/**
 * How the records are credited: GBIF's citation of its download, by DOI, where there is one;
 * else GBIF and the date the counts were read. With the licence the file states.
 */
export function livingCredit(living: LifeLiving): {
  readonly label: string;
  readonly href: string;
  readonly after: string;
} {
  const { download } = living;
  return download === null
    ? {
        label: 'GBIF',
        href: living.source,
        after: ` (${living.licence}), read ${living.accessed}.`,
      }
    : {
        label: `GBIF.org (${download.created}) GBIF Occurrence Download doi:${download.doi}`,
        href: `https://doi.org/${download.doi}`,
        after: ` (${living.licence}).`,
      };
}
