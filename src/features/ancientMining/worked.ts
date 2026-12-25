/**
 * Which Roman mines show in a year (#2079), how brightly, and what is said of them. Oxford's
 * database (`data/romanMines.ts`) gives a mine the earliest and latest years it can have opened
 * and closed, and most mines none at all, so a mine is at work for sure, perhaps, or undated.
 *
 * Pure.
 */

import type { RomanMine, RomanMines } from '../../data/romanMines';
import type { Brief } from '../../state/activeLayers';
import { astronomicalYear, formatYear } from '../../time/year';

type Tint = readonly [number, number, number];

/** The years of the Roman Empire in the west: a mine with no year shows, faint, through them. */
export const EMPIRE = { first: -26, last: 476 } as const;

/** The mines drawn alike: each by the first of these it dug. */
export const GROUPS = ['gold', 'silver', 'copper', 'other'] as const;
type Group = (typeof GROUPS)[number];

/** Linear red, green and blue. */
export const MINE_TINT: Readonly<Record<Group, Tint>> = {
  gold: [1, 0.6, 0.08],
  silver: [0.62, 0.78, 1],
  copper: [1, 0.24, 0.1],
  other: [0.55, 0.5, 0.45],
};

/** The metals a mine dug, by name, in the file's order. */
export const metalsDug = ({ metals }: Pick<RomanMines, 'metals'>, mine: RomanMine): string[] =>
  mine[4].flatMap((i) => metals[i] ?? []);

function groupOf(file: Pick<RomanMines, 'metals'>, mine: RomanMine): Group {
  const dug = metalsDug(file, mine);
  if (dug.includes('gold')) return 'gold';
  if (dug.includes('silver') || dug.includes('lead')) return 'silver';
  return dug.includes('copper') ? 'copper' : 'other';
}

export function grouped(file: RomanMines): Readonly<Record<Group, readonly RomanMine[]>> {
  const groups: Record<Group, RomanMine[]> = { gold: [], silver: [], copper: [], other: [] };
  for (const mine of file.mines) groups[groupOf(file, mine)].push(mine);
  return groups;
}

type Working = 'surely' | 'perhaps' | 'undated';

/**
 * Whether a mine was at work in `year`: surely between the latest it can have opened and the
 * earliest it can have closed, perhaps in the rest of its years; null when it was not. A mine with
 * no years shows through the Empire's, and one whose end is not known runs to the Empire's.
 */
export function workingIn(mine: RomanMine, year: number): Working | null {
  const [, , , , , openedFrom, openedBy, closedFrom, closedBy] = mine;
  if (openedFrom === null) return year < EMPIRE.first || year > EMPIRE.last ? null : 'undated';
  const last = closedBy ?? Math.max(closedFrom ?? openedFrom, EMPIRE.last);
  if (year < openedFrom || year > last) return null;
  const sure = openedBy !== null && closedFrom !== null && year >= openedBy && year <= closedFrom;
  return sure ? 'surely' : 'perhaps';
}

const LIGHT: Readonly<Record<Working, number>> = { surely: 0.2, perhaps: 0.12, undated: 0.03 };

/** Each mine's light in `year`, 0 to 1, in the mines' order: none where it was not at work. */
export function minesLight(mines: readonly RomanMine[], year: number): Float32Array<ArrayBuffer> {
  return Float32Array.from(mines, (mine) => {
    const working = workingIn(mine, year);
    return working === null ? 0 : LIGHT[working];
  });
}

type Counts = Readonly<Record<Working, number>>;

export function countIn({ mines }: Pick<RomanMines, 'mines'>, year: number): Counts {
  const counts = { surely: 0, perhaps: 0, undated: 0 };
  for (const mine of mines) {
    const working = workingIn(mine, year);
    if (working !== null) counts[working] += 1;
  }
  return counts;
}

const many = (count: number): string => count.toLocaleString('en-GB');
const said = (year: number): string => formatYear(astronomicalYear(year));

const mines = (count: number): string => `${many(count)} mine${count === 1 ? '' : 's'}`;

/** What the layer says of the year, for its row and for those who do not see the globe. */
export function minesSaid(counts: Counts, year: number): string {
  const { surely, perhaps, undated } = counts;
  if (surely + perhaps + undated === 0) return `No Roman mine is known in ${said(year)}.`;
  const dated =
    surely + perhaps === 0
      ? `No mine is dated to ${said(year)}.`
      : `${mines(surely + perhaps)} dated to ${said(year)}, ${many(surely)} of them surely at work.`;
  if (undated === 0) return dated;
  return `${dated} ${many(undated)} more have no date: they show faint through the Empire’s years, ${said(EMPIRE.first)} to ${said(EMPIRE.last)}.`;
}

/** What the layer's chip says beside its name; nothing outside the mines' years. */
export function minesBrief(counts: Counts, year: number): Brief | null {
  const { surely, perhaps, undated } = counts;
  if (surely + perhaps + undated === 0) return null;
  return {
    short: `${mines(surely + perhaps)}${undated === 0 ? '' : `, ${many(undated)} undated`}`,
    full: `${minesSaid(counts, year)} From Oxford’s database of Roman mines.`,
  };
}

/** When something happened, from the earliest and the latest it can have. */
export function between(from: number | null, by: number | null): string {
  if (from === null) return by === null ? 'not known' : `by ${said(by)}`;
  if (by === null) return `not before ${said(from)}`;
  return from === by ? said(from) : `between ${said(from)} and ${said(by)}`;
}

/** The mines named on the globe, best known first: the database’s name, and the one used here. */
const KNOWN: ReadonlyMap<string, string> = new Map([
  ['Las Médulas', 'Las Médulas'],
  ['Riotinto', 'Riotinto'],
  ['Roşia Montană - Cârnicel', 'Roşia Montană'],
  ['Dolaucothi', 'Dolaucothi'],
  ['Charterhouse on Mendip', 'Charterhouse'],
  ['Laurion', 'Laurion'],
  ['Srebrenica', 'Srebrenica'],
  ['Faynan', 'Faynan'],
  ['Skouriotissa', 'Skouriotissa'],
  ['Aljustrel', 'Aljustrel'],
]);

export interface NamedMine {
  /** Its place in the file. */
  readonly index: number;
  readonly label: string;
  readonly mine: RomanMine;
}

/** The well-known mines that show in `year`, best known first: they get room in that order. */
export function namedIn({ mines: all }: Pick<RomanMines, 'mines'>, year: number): NamedMine[] {
  return [...KNOWN].flatMap(([name, label]) => {
    const index = all.findIndex((mine) => mine[2] === name);
    const mine = all[index];
    return mine === undefined || workingIn(mine, year) === null ? [] : [{ index, label, mine }];
  });
}
