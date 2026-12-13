/**
 * A drawing of a sediment core (#1502), as numbers: the core from its top down, in centimetres,
 * the depths of its caesium-137 markers as its study gives them, and, where the study gives an
 * average lead-210 rate in cm a year, the excess lead-210 left at each depth at that rate
 * (halving every 22.3 years). That curve follows from the one average: not the measured profile,
 * which the compilation does not hold, and a study's average may not fit its own markers. Pure.
 */

import type { CoreProfile } from '../../data/coreProfiles';
import { MARKER_YEARS, type Core, type MarkerYear } from '../../data/cores';

/** Lead-210's half-life, years ([Foucher et al.](foucher2021) 2021). */
export const LEAD_HALF_LIFE = 22.3;
/** Years down the core drawn at its average rate, with no marker to fit: as far as lead-210 dates. */
const YEARS_DRAWN = 150;
/** Room below the deepest marker, as a share of its depth. */
const BELOW = 1.4;
/** Room below the deepest measured depth, as a share of it. */
const MEASURED_BELOW = 1.05;
/** The steps a depth scale may take, cm, and about how many marks it has. */
const STEPS = [0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 500] as const;
const MARKS = 5;
const LARGEST_STEP = 500;

export interface CoreDrawing {
  /** The depth drawn, cm from the top. */
  readonly depth: number;
  readonly markers: readonly { readonly year: MarkerYear; readonly cm: number }[];
  /** The depth scale's marks, cm. */
  readonly scale: readonly number[];
  /** With an average rate: the share of the top's excess lead-210 left at each depth. */
  readonly lead: readonly { readonly cm: number; readonly left: number }[];
  /**
   * With a measured profile (#1657): each depth's excess lead-210 and caesium-137, each as a share
   * of its highest in the core (below none, as a count can fall, drawn at none), with errors.
   */
  readonly measured: readonly {
    readonly cm: number;
    readonly lead: number | null;
    readonly leadError: number | null;
    readonly caesium: number | null;
  }[];
}

/** Marks every so many cm down to `depth`, about MARKS of them. */
export function depthScale(depth: number): readonly number[] {
  const step = STEPS.find((each) => depth / each <= MARKS) ?? LARGEST_STEP;
  const marks: number[] = [];
  for (let cm = step; cm <= depth; cm += step) marks.push(cm);
  return marks;
}

/** Each measured depth, its activities as shares of the core's highest. */
function measuredShares(profile: CoreProfile | undefined): CoreDrawing['measured'] {
  if (profile === undefined) return [];
  const most = (values: readonly (number | null)[]) =>
    Math.max(0, ...values.filter((value): value is number => value !== null));
  const lead = most(profile.rows.map((row) => row[1]));
  const caesium = most(profile.rows.map((row) => row[3]));
  const share = (value: number | null, of: number) =>
    value === null || of === 0 ? null : Math.max(0, value) / of;
  return profile.rows.map(([cm, excess, error, cs]) => ({
    cm,
    lead: share(excess, lead),
    leadError: error === null || lead === 0 ? null : error / lead,
    caesium: share(cs, caesium),
  }));
}

/**
 * The drawing of `core`: to fit its markers and any measured profile, else 150 years at its rate;
 * null with none of them.
 */
export function coreDrawing(core: Core, profile?: CoreProfile): CoreDrawing | null {
  const markers = MARKER_YEARS.flatMap((year) => {
    const cm = core.peaks[year];
    return cm === undefined ? [] : [{ year, cm }];
  });
  const { rate } = core;
  const measured = measuredShares(profile);
  if (markers.length === 0 && rate === null && measured.length === 0) return null;
  const deepest = Math.max(0, ...markers.map((marker) => marker.cm));
  const measuredDeepest = Math.max(0, ...measured.map((row) => row.cm));
  const depth =
    markers.length > 0 || measured.length > 0 || rate === null
      ? Math.max(deepest * BELOW, measuredDeepest * MEASURED_BELOW, 1)
      : rate * YEARS_DRAWN;
  const steps = 40;
  const lead =
    rate === null
      ? []
      : Array.from({ length: steps + 1 }, (_, step) => {
          const cm = (depth * step) / steps;
          return { cm, left: 0.5 ** (cm / rate / LEAD_HALF_LIFE) };
        });
  return { depth, markers, scale: depthScale(depth), lead, measured };
}

/**
 * Where each marker's label goes, as a share of the depth drawn: at its marker, pushed down just
 * enough that none overlaps the one above (`gap`, as a share too).
 */
export function labelPlaces(
  markers: CoreDrawing['markers'],
  depth: number,
  gap: number,
): readonly number[] {
  const order = markers.map((marker, at) => ({ at, place: marker.cm / depth }));
  order.sort((a, b) => a.place - b.place);
  const places: number[] = new Array<number>(markers.length).fill(0);
  let last = -Infinity;
  for (const { at, place } of order) {
    last = Math.max(place, last + gap);
    places[at] = last;
  }
  return places;
}
