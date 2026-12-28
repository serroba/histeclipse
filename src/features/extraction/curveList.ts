/**
 * The list of what the halo may carry (#2184): each curve's name, its shape from 1750 to 2100 in a
 * drawing the size of a word, and its value in the year shown; and a line on whose year it is and
 * what the band starts from.
 *
 * Pure.
 */

import { HALO_CURVES, HALO_NAMES, type HaloCurveId } from '../../data/haloCurves';
import { pathColour, SCENARIO_LABELS } from '../../data/warmingTypes';
import { cssOf, type HaloCurve, type HaloDrawing } from './curve';
import { fromZero, shortValue, type GreatCurve, type GreatId } from './greatCurve';
import { heldYear } from './model';
import { pathFollowed, type YearAhead } from './paths';

/** The small drawings' size, pixels. */
export const SPARK = { width: 48, height: 18 } as const;
/** Pixels kept clear over and under a drawing's lines. */
const EDGE = 1.5;

/** One line of a small drawing, as an SVG path; the record's in no colour of its own. */
export interface SparkLine {
  readonly d: string;
  readonly colour: string | null;
}

/** A curve's shape: what it is measured against and its paths ahead, then its record over them. */
export function sparkLines(curve: HaloDrawing): readonly SparkLine[] {
  const { paths, opens, closes, first } = curve;
  // Of the gases and aerosols (#2062), what is left of the two.
  const totals = curve.split?.net ?? curve.totals;
  const against = (curve.lines ?? []).filter(({ name }) => name !== null);
  const every = [...totals, ...[...paths, ...against].flatMap(({ values }) => values)];
  const least = Math.min(0, ...every);
  const most = Math.max(...every);
  const across = (year: number) => ((year - opens) / (closes - opens)) * SPARK.width;
  const up = (value: number) =>
    SPARK.height - EDGE - ((value - least) / (most - least)) * (SPARK.height - 2 * EDGE);
  // Every fifth year is as fine as a drawing this small can show, and the last.
  const line = (from: number, values: readonly number[]) =>
    values
      .flatMap((value, i) =>
        i % 5 === 0 || i === values.length - 1
          ? [`${across(from + i).toFixed(1)} ${up(value).toFixed(1)}`]
          : [],
      )
      .join('L');
  return [
    ...against.map(({ first: from, values, tint }) => ({
      d: `M${line(from, values)}`,
      colour: cssOf(tint),
    })),
    ...paths.map((path) => ({
      d: `M${line(path.first, path.values)}`,
      colour: pathColour(path.id),
    })),
    { d: `M${line(first, totals)}`, colour: null },
  ];
}

/** A row of the list. */
export interface CurveRow<Id extends string = HaloCurveId> {
  readonly id: Id;
  readonly name: string;
  /** Its value in the year shown; a dash before its record starts, nothing until loaded. */
  readonly value: string;
}

/** The rows, in their one order: `own` the values said elsewhere, `greats` the others' once loaded. */
export function curveRows(
  own: Readonly<Record<Exclude<HaloCurveId, GreatId>, string>>,
  greats: ReadonlyMap<GreatId, GreatCurve>,
  year: number,
  follows: YearAhead | null,
): readonly CurveRow[] {
  return HALO_CURVES.map((id) => {
    if (id === 'co2' || id === 'taken' || id === 'made' || id === 'forcing')
      return { id, name: HALO_NAMES[id], value: own[id] };
    const great = greats.get(id);
    const value = great === undefined ? '' : (shortValue(id, great, year, follows) ?? '–');
    return { id, name: HALO_NAMES[id], value };
  });
}

/** Name the figure and date it independently of the lights and the clock (#2495). */
export function curveDate(
  id: HaloCurveId,
  curve: HaloCurve | null,
  year: number,
  follows: YearAhead | null,
): string {
  const name = HALO_NAMES[id];
  if (curve === null) return `${name} unavailable`;
  const onPath = pathFollowed(curve.paths, follows);
  if (onPath !== null) return `${name} scenario ${String(onPath.year)}`;
  if (year < curve.first) return `${name} from ${String(curve.first)}`;
  const held = heldYear(curve, year);
  // All we've made has the authors' own projection, independent of the emissions path.
  if (curve.projectedFrom !== undefined && held >= curve.projectedFrom)
    return `${name} projected ${String(held)}`;
  if (year > curve.last) return `${name} through ${String(held)}`;
  return `${name} ${String(held)}`;
}

/** Whose year the values are, and what the picked curve's band starts from. */
export function listNote(picked: HaloCurve, year: number, follows: YearAhead | null): string {
  const onPath = pathFollowed(picked.paths, follows);
  const whose =
    onPath === null
      ? `${String(heldYear(picked, year))}, from the record.`
      : `${String(onPath.year)}, ${SCENARIO_LABELS[onPath.path.id]} path: a scenario, not a forecast.`;
  if (picked.id === 'forcing')
    return `${whose} Gases warm, outwards; aerosols cool, inwards. White: what is left.`;
  const band =
    picked.id === 'co2' || picked.id === 'taken' || picked.id === 'made' || fromZero(picked.id)
      ? 'The band starts from zero.'
      : 'The band shows the rise since 1750.';
  return `${whose} ${band}`;
}
