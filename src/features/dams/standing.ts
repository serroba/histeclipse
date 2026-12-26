/**
 * Which of the world's dams stand in a year (#2081), how brightly each is lit, and what is said
 * of them. The list (`data/dams.ts`) gives a year for 15,226 of its 41,137 dams, and for 2,518
 * more only one they stood by. Those of no known year show only from the list's last: where they
 * are is known, and not when they came.
 *
 * Pure.
 */

import type { DamsWorld } from '../../data/damsWorld';
import { damsIn, shareOfLast } from '../../data/damsWorld';
import type { Dams, NamedDam } from '../../data/dams';
import type { Triple } from '../../globe/layerHost';
import type { RingPin } from '../../globe/ringPins';
import type { Brief } from '../../state/activeLayers';
import { astronomicalYear, formatYear } from '../../time/year';

/** The dams drawn alike, the surest last, on top. */
export const GROUPS = ['undated', 'standingBy', 'dated'] as const;
export type Group = (typeof GROUPS)[number];

/** Linear red, green and blue: water's colour, and paler where the year is not known. */
export const DAM_TINT: Readonly<Record<Group, { readonly tint: Triple; readonly heart: Triple }>> =
  {
    undated: { tint: [0.3, 0.4, 0.52], heart: [0.3, 0.4, 0.52] },
    standingBy: { tint: [0.3, 0.4, 0.52], heart: [0.3, 0.4, 0.52] },
    dated: { tint: [0.04, 0.5, 1], heart: [0.6, 0.94, 1] },
  };

/**
 * The least a dam is lit: a small one, or one whose room is not known, still shows. Those of a
 * known year the more, as the few that stood in 1900 were small.
 */
const LEAST: Readonly<Record<Group, number>> = { undated: 0.02, standingBy: 0.06, dated: 0.12 };
/** What the most room adds: wide, so that it stands out from the thousands. */
const MOST = 2.3;

/** The dams, with what drawing each year needs worked out once. */
export interface Standing {
  readonly file: Dams;
  readonly world: DamsWorld;
  /** Each dam's light where it stands, in the list's order. */
  readonly full: Readonly<Record<Group, Float32Array<ArrayBuffer>>>;
  /** The year each of the dated went, by its place among them. */
  readonly gone: ReadonlyMap<number, number>;
}

/** The cube root of the room, so the largest does not hide all the others. */
export function standing(file: Dams, world: DamsWorld): Standing {
  const most = Math.max(1, ...GROUPS.map((group) => file[group][0]?.at(-1) ?? 1));
  const lights = (group: Group): Float32Array<ArrayBuffer> => {
    const rows: readonly (readonly (number | null)[])[] = file[group];
    return Float32Array.from(
      rows,
      (row) => LEAST[group] + MOST * Math.cbrt((row.at(-1) ?? 0) / most),
    );
  };
  return {
    file,
    world,
    full: {
      undated: lights('undated'),
      standingBy: lights('standingBy'),
      dated: lights('dated'),
    },
    gone: new Map(file.gone),
  };
}

/** The year shown: the list's last from there on, so that it is never empty. */
export const damsYear = ({ world }: Pick<Standing, 'world'>, year: number): number =>
  Math.min(year, world.last);

/** Whether the dated dam at `index` stands in `year`. */
export function stands({ file, gone }: Standing, index: number, year: number): boolean {
  const built = file.dated[index]?.[2];
  return built !== undefined && built <= year && year < (gone.get(index) ?? Infinity);
}

/** Each dam's light in `year`: none where it is not known to stand. */
export function damsLight(all: Standing, group: Group, year: number): Float32Array<ArrayBuffer> {
  const full = all.full[group];
  if (group === 'undated') return year < all.world.last ? new Float32Array(full.length) : full;
  if (group === 'dated') return full.map((light, index) => (stands(all, index, year) ? light : 0));
  return full.map((light, index) =>
    (all.file.standingBy[index]?.[2] ?? Infinity) <= year ? light : 0,
  );
}

/** How many of the largest have their names on the globe, and how many are said in words. */
const LARGEST = 8;
const SAID = 3;
/** Named whenever they stand, after the largest: dams a reader is likely to know. */
const KNOWN: ReadonlySet<string> = new Set([
  'Aswan High Dam',
  'Grand Coulee',
  'Hoover',
  'Itaipu',
  'Kakhovka',
  'Three Gorges',
]);

const namedStanding = (all: Standing, year: number): readonly NamedDam[] =>
  all.file.named.filter(({ dam }) => stands(all, dam, year));

/** The names on the globe in `year`, the largest first: they get room in that order. */
export function namedIn(all: Standing, year: number): RingPin[] {
  const there = namedStanding(all, year);
  const known = there.slice(LARGEST).filter(({ name }) => KNOWN.has(name));
  return [...there.slice(0, LARGEST), ...known].flatMap(({ dam, name }) => {
    const row = all.file.dated[dam];
    return row === undefined ? [] : [{ index: dam, label: name, at: [row[0], row[1]] as const }];
  });
}

const many = (count: number): string => count.toLocaleString('en-GB');
export const saidYear = (year: number): string => formatYear(astronomicalYear(year));

/** Room for water in words, from millions of cubic metres. */
export function roomWords(water: number): string {
  if (water < 1000) return `${many(water)} million m³`;
  const cubic = water / 1000;
  return `${cubic < 10 ? cubic.toFixed(1) : many(Math.round(cubic))} km³`;
}

/** What the dams known to stand in `year` can hold. */
function roomSaid({ world }: Pick<Standing, 'world'>, year: number): string | null {
  const now = damsIn(world, year);
  if (now === null) return null;
  const share = shareOfLast(world, year);
  const of = share === null ? '' : `, ${share} of the room in ${String(world.last)}`;
  return `the dams known to stand had room for ${many(now.room)} km³ of water${of}`;
}

/** How many still on the list are known to be as old as a year before the record adds them up. */
const oldest = (all: Standing, year: number): string => {
  const count = all.file.dated.filter((_, index) => stands(all, index, year)).length;
  return count === 0
    ? `No dam on the list is known to be as old as ${saidYear(year)}.`
    : `${many(count)} dam${count === 1 ? '' : 's'} on the list ${count === 1 ? 'is' : 'are'} known to be as old as ${saidYear(year)}.`;
};

const undatedSaid = ({ world: { undated, last } }: Standing): string =>
  `Another ${many(undated.dams)}, mostly small, have no known year` +
  ` and show, paler, only from ${String(last)}.`;

/** What the layer's chip says beside its name. */
export function damsBrief(all: Standing, year: number): Brief {
  const { first, last } = all.world;
  const held = damsYear(all, year);
  const room = roomSaid(all, held);
  if (room === null)
    return {
      short: `the oldest dams, before ${String(first)}`,
      full: `${oldest(all, year)} Others as old may be gone, or have no known year.`,
    };
  if (year > last)
    return {
      short: `dams as in ${String(last)}`,
      full: `The list ends in ${String(last)}, when ${room}. The dams stay as they were then. ${undatedSaid(all)}`,
    };
  const now = damsIn(all.world, held)?.room ?? 0;
  return {
    short: `room for ${many(now)} km³`,
    full: `In ${String(held)} ${room}. ${undatedSaid(all)}`,
  };
}

/** The lights in words, for those who do not see them. */
export function damsSaid(all: Standing, year: number): string {
  const held = damsYear(all, year);
  const room = roomSaid(all, held);
  const said = room === null ? oldest(all, year) : `In ${String(held)} ${room}.`;
  const largest = namedStanding(all, held)
    .slice(0, SAID)
    .map(({ dam, name, countries }) => {
      const water = all.file.dated[dam]?.[3] ?? 0;
      return `${name} (${countries.join(', ')}), ${roomWords(water)}`;
    });
  return largest.length === 0 ? said : `${said} The largest: ${largest.join('; ')}.`;
}
