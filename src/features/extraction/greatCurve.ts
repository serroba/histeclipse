/**
 * Six of the Great Acceleration's curves as the halo carries them (#2184): each one's record from
 * its first year (`data/greatAcceleration.ts`), the five paths that carry it on to 2100
 * (`data/curvePaths.ts`), and its words. People, city dwellers and GDP stand on zero; the gases
 * and the sea's acidity were never near it, so the halo shows their rise since 1750.
 *
 * Pure.
 */

import type { CurvePath } from '../../data/curvePaths';
import type { MeasuredCurve } from '../../data/greatAcceleration';
import { HALO_NAMES, type HaloCurveId } from '../../data/haloCurves';
import { SCENARIO_LABELS, type ScenarioId } from '../../data/warmingTypes';
import type { HaloCurve } from './curve';
import { heldYear, valueAt, type Tint } from './model';
import {
  NOT_A_FORECAST,
  pathEnd,
  pathFollowed,
  yearly,
  type PathAhead,
  type YearAhead,
} from './paths';

/** The curves the halo may carry from the Great Acceleration's file. */
export type GreatId = Exclude<HaloCurveId, 'co2' | 'taken' | 'made' | 'forcing'>;

/** How a curve is said and drawn. */
interface Saying {
  /** Whether its band starts from zero, or shows the rise since the record's first year. */
  readonly fromZero: boolean;
  /** A value in short, for the list; and said in full, on the halo. */
  readonly short: (value: number, first: number) => string;
  readonly full: (short: string) => string;
}

const whole = (value: number) => Math.round(value).toLocaleString('en');

/** Millions of people: to a tenth of a billion, or whole millions below one. */
function people(millions: number): string {
  return millions >= 1000
    ? `${(millions / 1000).toFixed(1)} billion`
    : `${whole(millions)} million`;
}

/** Billions of dollars: whole trillions from ten, and quadrillions from one. */
function dollars(billions: number): string {
  if (billions >= 1e6) return `$${(billions / 1e6).toFixed(2)} quadrillion`;
  const trillions = billions / 1000;
  return `$${trillions >= 10 ? whole(trillions) : trillions.toFixed(1)} trillion`;
}

const SAYINGS: Readonly<Record<GreatId, Saying>> = {
  population: { fromZero: true, short: people, full: (said) => `${said} people` },
  urban: { fromZero: true, short: people, full: (said) => `${said} in cities` },
  gdp: { fromZero: true, short: dollars, full: (said) => `${said} of GDP a year` },
  ch4: {
    fromZero: false,
    short: (ppb) => `${whole(ppb)} ppb`,
    full: (said) => `${said} of methane`,
  },
  n2o: {
    fromZero: false,
    short: (ppb) => `${whole(ppb)} ppb`,
    full: (said) => `${said} of nitrous oxide`,
  },
  acidification: {
    fromZero: false,
    short: (ions, first) => `+${whole((ions / first - 1) * 100)}%`,
    full: (said) => `ocean acidity ${said} on 1750`,
  },
};

/** Whether a curve's band starts from zero; if not, it shows the rise since 1750. */
export const fromZero = (id: GreatId): boolean => SAYINGS[id].fromZero;

/** The years round the circle: the same for every curve, so they can be told apart by shape. */
const OPENS = 1750;
const CLOSES = 2100;

/** One band from blue at the circle to near white at the most the record reached. */
const NEAR: Tint = [0.37, 0.5, 0.77];
const FAR: Tint = [0.93, 0.95, 1];

function mixed(part: number): Tint {
  const at = (i: 0 | 1 | 2) => NEAR[i] + (FAR[i] - NEAR[i]) * part;
  return [at(0), at(1), at(2)];
}

/** A curve's record and paths, as their files give them. */
export interface GreatCurve {
  readonly measured: MeasuredCurve;
  readonly ahead: CurvePath;
}

const names = (ids: readonly ScenarioId[]) => ids.map((id) => SCENARIO_LABELS[id]).join(' and ');

/**
 * A curve's lines ahead, a value a year. Two paths of one society share a line, named for both,
 * in the colour of the one picked if it is one of them.
 */
function linesAhead(
  { first, step, lines }: CurvePath,
  picked: ScenarioId | null,
): readonly PathAhead[] {
  return lines.flatMap(({ paths, values }) => {
    const id = paths.find((each) => each === picked) ?? paths.at(-1);
    if (id === undefined) return [];
    return [
      {
        id,
        name: names(paths),
        first,
        values: yearly(values.map((value, i) => [first + i * step, value] as const)),
        belowZeroBy: null,
      },
    ];
  });
}

/** The record's own value in a year, held to its years. */
function recordIn({ first, last, values }: MeasuredCurve, year: number): number {
  return valueAt(values, heldYear({ first, last }, year) - first);
}

/**
 * A curve's value in the year shown, in short: the record's, or past today the picked path's.
 * Null before the record starts.
 */
export function shortValue(
  id: GreatId,
  { measured, ahead }: GreatCurve,
  year: number,
  follows: YearAhead | null,
): string | null {
  const { short } = SAYINGS[id];
  const start = valueAt(measured.values, 0);
  const followed = pathFollowed(linesAhead(ahead, follows?.picked ?? null), follows);
  if (followed !== null)
    return short(valueAt(followed.path.values, followed.year - followed.path.first), start);
  return year < measured.first ? null : short(recordIn(measured, year), start);
}

/** The curve as the halo draws it, `picked` the path followed past today, or null. */
export function greatCurve(
  id: GreatId,
  { measured, ahead }: GreatCurve,
  picked: ScenarioId | null,
): HaloCurve {
  const start = valueAt(measured.values, 0);
  const { full, short, fromZero: onZero } = SAYINGS[id];
  const base = onZero ? 0 : start;
  const values = measured.values.map((value) => value - base);
  const most = Math.max(...values);
  const say = (value: number) => full(short(value, start));
  return {
    id,
    first: measured.first,
    last: measured.last,
    opens: OPENS,
    closes: CLOSES,
    bands: [{ name: null, values, inner: NEAR, outer: (value) => mixed(value / most) }],
    totals: values,
    halfway: null,
    paths: linesAhead(ahead, picked).map((path) => ({
      ...path,
      values: path.values.map((value) => value - base),
    })),
    close: true,
    nowWords: (year) =>
      year < measured.first
        ? `${HALO_NAMES[id]}: known from ${String(measured.first)}`
        : `${String(heldYear(measured, year))}: ${say(recordIn(measured, year))}`,
    aheadWords: (path, year) =>
      `${String(year)} · ${SCENARIO_LABELS[path.id]} path\n${say(valueAt(path.values, year - path.first) + base)}\n${NOT_A_FORECAST}`,
  };
}

/** The curve in words, for those who do not see the halo: the year's value and the paths' ends. */
export function greatSaid(curve: HaloCurve, year: number, follows: YearAhead | null): string {
  const followed = pathFollowed(curve.paths, follows);
  const now =
    followed === null
      ? curve.nowWords(year).replaceAll('\n', ', ')
      : curve.aheadWords(followed.path, followed.year).replaceAll('\n', ', ');
  const ends = curve.paths.map((path) => {
    const [, value = ''] = curve.aheadWords(path, pathEnd(path)).split('\n');
    return `${value} on the ${path.name} path${path.name.includes(' and ') ? 's' : ''}`;
  });
  return `The halo carries ${HALO_NAMES[curve.id]}. ${now}. From 2015 to 2100 it follows paths, not forecasts, which end at: ${ends.join('; ')}.`;
}

/**
 * How the record stands among its paths in its last year: said where it is outside them all, too
 * little to see on the halo for nitrous oxide.
 */
export function standsWords(id: GreatId, { measured, ahead }: GreatCurve): string {
  const { last, values } = measured;
  const start = valueAt(values, 0);
  const now = valueAt(values, values.length - 1);
  const then = linesAhead(ahead, null).map((path) => valueAt(path.values, last - path.first));
  const [least, most] = [Math.min(...then), Math.max(...then)];
  const { short } = SAYINGS[id];
  const range = `${short(least, start)} to ${short(most, start)}`;
  if (now > most)
    return `In ${String(last)} the record, ${short(now, start)}, was a little above every path (${range}).`;
  if (now < least)
    return `In ${String(last)} the record, ${short(now, start)}, was below every path (${range}).`;
  return `In ${String(last)} the record, ${short(now, start)}, stood among the paths (${range}).`;
}
