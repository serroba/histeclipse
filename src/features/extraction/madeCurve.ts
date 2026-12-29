/**
 * Everything people have made and still use, by weight, as the halo carries it (#2080): concrete,
 * sand and gravel, bricks and asphalt, and the rest, from 1900, against a green ring that is the dry
 * weight of all living things. The halo grows through the ring about 2020. Counted to 2015 and
 * then its authors' projection to 2037, striped so that it does not read as a count
 * (`data/materialStocks.ts`). Another study's total is a white line over the bands, once loaded.
 *
 * Pure.
 */

import type { InferOutput } from 'valibot';

import type { HumanMadeMassSchema, MaterialStocksSchema } from '../../data/materialStocks';
import { cssOf, type HaloBand, type HaloCurve, type HaloLine } from './curve';
import { asLight } from './haloShape';
import { heldYear, valueAt, type Tint } from './model';
import { yearly } from './paths';

export type HumanMadeMass = InferOutput<typeof HumanMadeMassSchema>;
export type MaterialStocks = InferOutput<typeof MaterialStocksSchema>;
type Material = keyof HumanMadeMass['madeOf'];

/** A band: its name, the materials in it, and its colour on the page. */
interface Part {
  readonly name: string;
  readonly of: readonly Material[];
  readonly tint: Tint;
}

/** From the circle outwards. Told apart by colour-blind readers too, the grey for what is left. */
const PARTS: readonly Part[] = [
  { name: 'Concrete', of: ['concrete'], tint: [0.373, 0.561, 0.839] },
  { name: 'Sand and gravel', of: ['aggregates'], tint: [0.749, 0.553, 0.078] },
  { name: 'Bricks and asphalt', of: ['bricks', 'asphalt'], tint: [0.725, 0.227, 0.227] },
  { name: 'Metals and the rest', of: ['metals', 'other'], tint: [0.553, 0.576, 0.631] },
];
const LIVING: Tint = [0.184, 0.682, 0.416];
const OTHER_STUDY: Tint = [1, 1, 1];
/** How much of its colour a band keeps at its inner edge. */
const INNER_EDGE = 0.8;

/** What each band's colour means, for the list's key; the list's note says what the lines are. */
export const MADE_KEY = PARTS.map(({ name, tint }) => ({ name, colour: cssOf(tint) }));
/** The same on a phone, which has no note: the green ring is named beside it. */
export const MADE_KEY_PHONE = [...MADE_KEY, { name: 'Another study', colour: cssOf(OTHER_STUDY) }];

/** A weight in Gt, a billion tonnes, as a reader says it: 240 billion tonnes, 1.5 trillion tonnes. */
export function heavy(gt: number, unit = 'tonnes'): string {
  const [size, name] = gt >= 995 ? [gt / 1000, 'trillion'] : [gt, 'billion'];
  return `${String(Number(size.toPrecision(2)))} ${name} ${unit}`;
}

function band({ madeOf }: HumanMadeMass, { name, of, tint }: Part): HaloBand {
  const [red, green, blue] = asLight(tint);
  return {
    name,
    values: madeOf.concrete.map((_, i) =>
      of.reduce((sum, material) => sum + valueAt(madeOf[material], i), 0),
    ),
    inner: [red * INNER_EDGE, green * INNER_EDGE, blue * INNER_EDGE],
    outer: () => [red, green, blue],
  };
}

/** The dry weight of all living things, a value a year: straight lines between the years given. */
function livingEachYear({ living }: HumanMadeMass): readonly number[] {
  return yearly(living.years.map((year, i) => [year, valueAt(living.dry.mass, i)] as const));
}

/** When what people made comes to outweigh living things, by what is counted. */
function crossingOf({ crossings }: HumanMadeMass, living: 'dry' | 'wet', withWaste: boolean) {
  return crossings.find((each) => each.living === living && each.withWaste === withWaste);
}

const give = (within: number) => `give or take ${String(within)} years`;

/** The curve as the halo draws it; without the other study's line until that has loaded. */
export function madeCurve(mass: HumanMadeMass, other: MaterialStocks | null): HaloCurve {
  const living = livingEachYear(mass);
  const crossing = crossingOf(mass, 'dry', false);
  const ring: HaloLine = {
    name: 'All life, dry weight',
    first: mass.living.years[0] ?? mass.first,
    values: living,
    tint: LIVING,
  };
  return {
    id: 'made',
    first: mass.first,
    last: mass.last,
    // The whole circle, for the ring to go all the way round the Earth.
    opens: mass.first,
    closes: mass.last,
    bands: PARTS.map((part) => band(mass, part)),
    totals: mass.inUse,
    projectedFrom: mass.projectedFrom,
    lines: [
      ring,
      ...(other === null
        ? []
        : [{ name: null, first: other.first, values: other.total, tint: OTHER_STUDY }]),
    ],
    halfway: crossing?.year ?? null,
    halfWords: (year) =>
      `Heavier than all life\nsince about ${String(year)} (±${String(crossing?.within ?? 0)} years)`,
    paths: [],
    close: false,
    withinOnTall: true,
    nowWords(year) {
      if (year < mass.first) return `All we’ve made: known from ${String(mass.first)}`;
      const held = heldYear(mass, year);
      const projected = held >= mass.projectedFrom ? ', projected' : '';
      return `${String(held)}: ${heavy(valueAt(mass.inUse, held - mass.first))}${projected}\n${String(shareOfLife(mass, held))}% of all life’s dry weight`;
    },
    // Its projection is one line, on none of the paths.
    aheadWords: () => '',
  };
}

/** What people made and still use in a year, as a whole per cent of living things' dry weight. */
function shareOfLife(mass: HumanMadeMass, year: number): number {
  const i = year - mass.first;
  return Math.round((valueAt(mass.inUse, i) / valueAt(livingEachYear(mass), i)) * 100);
}

/** Its value in the year shown, for the list: a dash outside its years. */
export function madeShort(mass: HumanMadeMass, year: number): string {
  if (year < mass.first || year > mass.last) return '–';
  return heavy(valueAt(mass.inUse, year - mass.first), 't');
}

/** Whether a year's figure is an estimate or a projection, and what the ring is, under the list. */
export function madeNote(mass: HumanMadeMass, year: number): string {
  const held = heldYear(mass, year);
  const ring = 'Green ring: the dry weight of all living things.';
  if (year < mass.first) return `The estimates start in ${String(mass.first)}. ${ring}`;
  if (held < mass.projectedFrom) return `${String(held)}, estimated. ${ring}`;
  const on =
    year > mass.last
      ? `The projection ends in ${String(held)}.`
      : `${String(held)}, projected from ${String(mass.projectedFrom)} on.`;
  return `${on} ${ring}`;
}

/** The curve in words, for those who do not see the halo. */
export function madeSaid(mass: HumanMadeMass, other: MaterialStocks | null, year: number): string {
  const crossing = crossingOf(mass, 'dry', false);
  const parts = [
    `The halo carries the weight of everything people have made and still use.`,
    year < mass.first
      ? `The estimates start in ${String(mass.first)}.`
      : `${madeCurve(mass, other).nowWords(year).replaceAll('\n', ', ')}.`,
    crossing === undefined
      ? ''
      : `It passes the dry weight of all living things about ${String(crossing.year)}, ${give(crossing.within)}.`,
    other === null
      ? ''
      : `Another study has ${heavy(valueAt(other.total, other.last - other.first))} in ${String(other.last)}.`,
  ];
  return parts.filter(Boolean).join(' ');
}

/** What the sources' card says of the figures: how they were got, and what they depend on. */
export function madeFacts(mass: HumanMadeMass): readonly (readonly [string, string])[] {
  const counted = mass.projectedFrom - 1;
  const known = mass.living.dry.within.length - 1;
  const when = (living: 'dry' | 'wet', withWaste: boolean) => {
    const crossing = crossingOf(mass, living, withWaste);
    return crossing === undefined
      ? 'no year they give'
      : `${String(crossing.year)}, ${give(crossing.within)}`;
  };
  return [
    [
      'The bands',
      `Worked out to ${String(counted)} from what was made each year less what has worn out. From ${String(mass.projectedFrom)} to ${String(mass.last)}, striped, they are the authors’ projection, not a count. What we have thrown away is not in them.`,
    ],
    [
      'The green ring',
      `Plants, animals, microbes and all, without the water in them: ${heavy(valueAt(mass.living.dry.mass, known))} in ${String(mass.living.years[known])}, give or take ${String(valueAt(mass.living.dry.within, known))} billion.`,
    ],
    [
      'When they cross',
      `It depends on what is counted. As drawn: ${when('dry', false)}. With all we have thrown away: ${when('dry', true)}. Against living things with their water, about twice as heavy: ${when('wet', false)}. With both: ${when('wet', true)}.`,
    ],
  ];
}

/** How far the two studies are apart, in the last year both have. */
export function studiesApart(mass: HumanMadeMass, other: MaterialStocks): string {
  const year = mass.projectedFrom - 1;
  const [first, second] = [other, mass].map((study) =>
    valueAt('total' in study ? study.total : study.inUse, year - study.first),
  );
  const more = Math.round(((first ?? 0) / (second ?? 1) - 1) * 100);
  return `Another study, a model called MAT_STOCKS, weighs much the same things country by country and gets more: ${heavy(first ?? 0)} at the end of ${String(year)}, against ${heavy(second ?? 0)} here, ${String(more)}% more. Its total is the white line, and its countries are the lights. It ends in ${String(other.last)}.`;
}
