/**
 * What a cave's uranium–thorium measurements say (#1656): for each speleothem, how many dates,
 * how many with the ratios they were worked out from, its uranium-234 to spare, and how far the
 * correction for thorium washed in with dirt moved its ages; and the drawing's numbers, each
 * date's ²³⁰Th/²³⁸U against its age with the ingrowth curves it follows. Pure.
 */

import { ageText, type Cave } from '../../data/caves';
import { ingrown, type CaveDate, type CaveDates } from '../../data/caveDates';
import type { MarkerCardContent } from '../../ui/markerCard';

/** The database, last among the card's links. */
const SISAL = {
  label: 'SISALv3 database (CC BY 4.0)',
  href: 'https://doi.org/10.5287/ora-2nanwp4rk',
};
const CHENG = {
  label: 'The half-lives, Cheng and others 2013 (doi:10.1016/j.epsl.2013.04.006)',
  href: 'https://doi.org/10.1016/j.epsl.2013.04.006',
};
/** Points along each curve drawn. */
const CURVE_POINTS = 60;
/** Room past the oldest date drawn, and the ratio's axis at least to equilibrium and a little. */
const ROOM = 1.1;
const LEAST_RATIO = 1.3;

/** A date with its ratios, as the drawing places it. */
interface Measured {
  readonly years: number;
  readonly th230: number;
  readonly u234: number;
}

export interface ChemistryDrawing {
  /** The oldest age drawn, years, and the highest ratio. */
  readonly years: number;
  readonly ratio: number;
  readonly dates: readonly Measured[];
  /** Ingrowth with no uranium-234 to spare, and with the cave's middle amount. */
  readonly curves: readonly {
    readonly u234: number;
    readonly points: readonly { years: number; th230: number }[];
  }[];
}

/** The cave's dates, each speleothem's by its name. */
export function caveDatesOf(
  cave: Cave,
  data: CaveDates,
): readonly (readonly [string, readonly CaveDate[]])[] {
  return cave.speleothems.flatMap((each) => {
    const dates = data.speleothems[String(each.id)];
    return dates === undefined || dates.length === 0 ? [] : [[each.name, dates] as const];
  });
}

function measured(dates: readonly CaveDate[]): Measured[] {
  return dates.flatMap(([, , uncorrected, th230, , u234]) =>
    uncorrected === null || th230 === null || u234 === null
      ? []
      : [{ years: uncorrected, th230, u234 }],
  );
}

function middle(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 1;
}

const ratioText = (value: number) => value.toLocaleString('en', { maximumFractionDigits: 3 });

/** One speleothem's measurements in words. */
export function speleothemChemistry(dates: readonly CaveDate[]): string {
  const youngest = Math.min(...dates.map(([corrected]) => corrected));
  const oldest = Math.max(...dates.map(([corrected]) => corrected));
  // "14,800 to 1,000 years ago", as a speleothem's span reads; to a year CE in full.
  const span =
    youngest === oldest
      ? ageText(oldest)
      : youngest < 0
        ? `${ageText(oldest)} to ${ageText(youngest)}`
        : `${ageText(oldest).replace(/ years ago$/, '')} to ${ageText(youngest)}`;
  const withRatios = measured(dates);
  const u234 = withRatios.map((each) => each.u234);
  const ratios =
    withRatios.length === 0
      ? 'none with the ratios they were worked out from'
      : `${String(withRatios.length)} with their ratios, ²³⁴U/²³⁸U ${
          withRatios.length === 1
            ? ratioText(u234[0] ?? 1)
            : `${ratioText(Math.min(...u234))} to ${ratioText(Math.max(...u234))}`
        }`;
  return `${countOf(dates)}, ${span}; ${ratios}${correctionText(dates)}`;
}

const countOf = (dates: readonly CaveDate[]) =>
  `${String(dates.length)} ${dates.length === 1 ? 'date' : 'dates'}`;
const yearsOf = (years: number) => `${Math.round(years).toLocaleString('en')} years`;

/**
 * How far the correction for thorium washed in moved the ages, from the dates whose ratios give
 * their uncorrected age, so a mistyped one is not read as a correction; it makes them younger.
 */
function correctionText(dates: readonly CaveDate[]): string {
  const moved = dates
    .flatMap(([corrected, , uncorrected, th230]) =>
      uncorrected === null || th230 === null || uncorrected < corrected
        ? []
        : [uncorrected - corrected],
    )
    .sort((a, b) => a - b);
  if (moved.length === 0) return '';
  const most = moved.at(-1) ?? 0;
  if (most === 0) return '; the correction for thorium washed in did not move them';
  return `; the correction for thorium washed in made them younger by up to ${yearsOf(most)} (${yearsOf(middle(moved))} in the middle case)`;
}

/** The drawing's numbers: every date with its ratios, and the two curves. */
export function chemistryDrawing(
  speleothems: readonly (readonly [string, readonly CaveDate[]])[],
): ChemistryDrawing | null {
  const dates = speleothems.flatMap(([, each]) => measured(each));
  if (dates.length === 0) return null;
  const years = Math.max(...dates.map((each) => each.years)) * ROOM;
  const curve = (u234: number) => ({
    u234,
    points: Array.from({ length: CURVE_POINTS + 1 }, (_, step) => {
      const at = (years * step) / CURVE_POINTS;
      return { years: at, th230: ingrown(at, u234) };
    }),
  });
  const spare = middle(dates.map((each) => each.u234));
  const curves = Math.abs(spare - 1) < 0.01 ? [curve(1)] : [curve(1), curve(spare)];
  const ratio = Math.max(
    LEAST_RATIO,
    ...dates.map((each) => each.th230 * ROOM),
    ...curves.flatMap((each) => each.points.map((point) => point.th230)),
  );
  return { years, ratio, dates, curves };
}

/** The card of a cave's measurements. */
export function chemistryCard(
  cave: Cave,
  speleothems: readonly (readonly [string, readonly CaveDate[]])[],
): MarkerCardContent {
  return {
    title: `${cave.name}: its uranium–thorium dates`,
    facts: speleothems.map(([name, dates]): [string, string] => [name, speleothemChemistry(dates)]),
    links: [CHENG, SISAL],
    note: 'Calcite takes in uranium from the water it grows from, but almost no thorium. Uranium-238 and uranium-234 decay to thorium-230, so the ratio of thorium-230 to uranium-238 grows with age, towards 1, the balance where it decays as fast as it is made: that ratio, and how much uranium-234 there is to spare, give the age. Thorium-232 flags dirt washed in, which brings thorium-230 of its own; the corrected age takes it out. Ratios are shown only where they give the database’s own uncorrected age: some entries hold other quantities under their names.',
  };
}
