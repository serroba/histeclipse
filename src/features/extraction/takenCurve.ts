/**
 * All that people take from the land and the ground each year, by weight, as the halo carries it
 * (#2080): crops, wood and grazing next to the Earth, then fossil fuels, ores, and sand, stone and
 * other minerals, 1900 to 2015 (`data/materialsTaken.ts`). It is what the weight of all we've made
 * (`madeCurve.ts`) is built from, a year at a time. It stands on the same years as the other curves,
 * and on none of their paths: past 2015 the halo stays as it was that year.
 *
 * Pure.
 */

import type { InferOutput } from 'valibot';

import type { MaterialsTakenSchema } from '../../data/materialsTaken';
import { cssOf, type HaloBand, type HaloCurve } from './curve';
import { asLight } from './haloShape';
import { heavy } from './madeCurve';
import { heldYear, valueAt, type Tint } from './model';

export type MaterialsTaken = InferOutput<typeof MaterialsTakenSchema>;
type Material = keyof MaterialsTaken['of'];

/** A band: its name, what is in it, and its colour on the page. */
interface Part {
  readonly name: string;
  readonly of: Material;
  readonly tint: Tint;
}

/** From the circle outwards. Told apart by colour-blind readers too. */
const PARTS: readonly Part[] = [
  { name: 'Crops, wood, grazing', of: 'biomass', tint: [0.184, 0.682, 0.416] },
  { name: 'Fossil fuels', of: 'fossil', tint: [0.596, 0.529, 0.937] },
  { name: 'Ores', of: 'ores', tint: [0.725, 0.227, 0.227] },
  { name: 'Sand, stone, other minerals', of: 'minerals', tint: [0.749, 0.553, 0.078] },
];

/** The years round the circle: the same as the other curves'. */
const OPENS = 1750;
const CLOSES = 2100;
/** How much of its colour a band keeps at its inner edge. */
const INNER_EDGE = 0.8;

/** What each band's colour means, for the list's key and a phone's. */
export const TAKEN_KEY = PARTS.map(({ name, tint }) => ({ name, colour: cssOf(tint) }));

function band(taken: MaterialsTaken, { name, of, tint }: Part): HaloBand {
  const [red, green, blue] = asLight(tint);
  return {
    name,
    values: taken.of[of],
    inner: [red * INNER_EDGE, green * INNER_EDGE, blue * INNER_EDGE],
    outer: () => [red, green, blue],
  };
}

/** Two figures, as sure as they are. */
const rough = (value: number) => String(Number(value.toPrecision(2)));
const sum = (values: readonly number[]) => values.reduce((all, value) => all + value, 0);
const inYear = ({ first }: MaterialsTaken, values: readonly number[], year: number) =>
  valueAt(values, year - first);

/** The year by which half of all taken since the first had been. */
function halfwayYear({ first, total }: MaterialsTaken): number {
  const half = sum(total) / 2;
  let running = 0;
  return first + total.findIndex((value) => (running += value) >= half);
}

/** The curve as the halo draws it. */
export function takenCurve(taken: MaterialsTaken): HaloCurve {
  return {
    id: 'taken',
    first: taken.first,
    last: taken.last,
    opens: OPENS,
    closes: CLOSES,
    bands: PARTS.map((part) => band(taken, part)),
    totals: taken.total,
    halfway: halfwayYear(taken),
    halfWords: (year) => `Half of it all\ntaken since ${String(year)}`,
    paths: [],
    close: false,
    nowWords(year) {
      if (year < taken.first) return `All we take: known from ${String(taken.first)}`;
      const held = heldYear(taken, year);
      return `${String(held)}: ${heavy(inYear(taken, taken.total, held))} taken\n${eachPerson(taken, held)} for each person`;
    },
    // It ends before the paths start to part.
    aheadWords: () => '',
  };
}

const eachPerson = (taken: MaterialsTaken, year: number) =>
  `${rough(inYear(taken, taken.eachPerson, year))} tonnes`;

/** Its value in the year shown, for the list; past its last year, that one's, and named. */
export function takenShort(taken: MaterialsTaken, year: number): string {
  if (year < taken.first) return '–';
  const held = heldYear(taken, year);
  const when = year > taken.last ? `in ${String(held)}` : 'a year';
  return `${rough(inYear(taken, taken.total, held))} Gt ${when}`;
}

/** Whether there is a figure for the year, and what it is of, in one line under the list. */
export function takenNote(taken: MaterialsTaken, year: number): string {
  const what = 'Harvested, mined, quarried.';
  if (year < taken.first) return `Known from ${String(taken.first)}. ${what}`;
  if (year > taken.last) return `Known to ${String(taken.last)}. ${what}`;
  return `${String(heldYear(taken, year))}, estimated. ${what}`;
}

/** The curve in words, for those who do not see the halo. */
export function takenSaid(taken: MaterialsTaken, year: number): string {
  const held = heldYear(taken, year);
  const shares = PARTS.map(
    ({ name, of }) => `${name.toLowerCase()} ${share(taken, of, held)}`,
  ).join('; ');
  return [
    'The halo carries all that people take from the land and the ground each year.',
    year < taken.first
      ? `The estimates start in ${String(taken.first)}.`
      : `${takenCurve(taken).nowWords(year).replaceAll('\n', ', ')}: ${shares}.`,
    `Half of all taken since ${String(taken.first)} was taken since ${String(halfwayYear(taken))}.`,
  ].join(' ');
}

function share(taken: MaterialsTaken, of: Material, year: number): string {
  const part = inYear(taken, taken.of[of], year) / inYear(taken, taken.total, year);
  return `${String(Math.round(part * 100))}%`;
}

/** The first year from which there was always more of the first than of the second. */
function passedFor(taken: MaterialsTaken, one: Material, other: Material): number {
  const behind = taken.of[one].findLastIndex((value, i) => value <= valueAt(taken.of[other], i));
  return taken.first + behind + 1;
}

/** What the sources' card says of the figures: what they count, how they grew, how sure they are. */
export function takenFacts(taken: MaterialsTaken): readonly (readonly [string, string])[] {
  const { first, last, within } = taken;
  const at = (year: number) => inYear(taken, taken.total, year);
  const [from, to] = [String(first), String(last)];
  return [
    [
      'The bands',
      'Crops, wood and what farm animals graze; coal, oil and gas; ores, with the rock their metal is in; and sand, stone, clay and other minerals. Water, air and what was moved but not used are not counted.',
    ],
    [
      'How it grew',
      `From ${heavy(at(first))} in ${from} to ${heavy(at(last))} in ${to}, ${String(Math.round(at(last) / at(first)))} times as much. For each person, from ${eachPerson(taken, first)} to ${eachPerson(taken, last)}. Crops, wood and grazing were ${share(taken, 'biomass', first)} of it in ${from} and ${share(taken, 'biomass', last)} in ${to}; sand, stone and other minerals passed them in ${String(passedFor(taken, 'minerals', 'biomass'))}.`,
    ],
    [
      'Half of it all',
      `Of the ${heavy(sum(taken.total))} taken from ${from} to ${to}, half was taken since ${String(halfwayYear(taken))}.`,
    ],
    [
      'How sure it is',
      `These are estimates. The authors put the world’s total within ${String(within.first)}% either way in ${from}, and ${String(within.last)}% in ${to}. In ${to} sand and stone are the least certain, within 20%, and fuel the surest, within 5%. From 1980 to 2010 other estimates are within 7% of this one, without the sand and gravel it adds for the beds of roads and buildings.`,
    ],
    [
      'Beside fossil CO₂',
      `The fuel here is weighed as it leaves the ground, ${heavy(inYear(taken, taken.of.fossil, last))} in ${to}. Burned, it takes oxygen from the air, so its CO₂ weighs more.`,
    ],
    [
      'The lights',
      'They show fuel alone, country by country. These figures are for the whole world.',
    ],
  ];
}
